// diff-speed: a faster drop-in for makefun-diff 1.0.0.
// run(input) returns exactly makefun-diff 1.0.0's diffPatch for { old, new }.
//
// Two implementations, same answer:
//  - Native (diff.node, a Linux x86-64 N-API addon built from diff.cc): the
//    Myers search in C++ — tight integer loops, no GC, no interpreter
//    overhead. Used whenever the addon loads.
//  - Pure JS (below): interned line ids + a flat V-array Myers, exact same
//    tie-break. Used when the addon cannot load, so the entry still answers
//    correctly (just slower) on any platform.
// Deterministic: no clock, no randomness; the same input gives the same output.
import { createRequire } from 'node:module';

let nativeRun = null;
try {
  const require = createRequire(import.meta.url);
  const native = require('./diff.node');
  if (native && typeof native.run === 'function') nativeRun = native.run;
} catch {
  nativeRun = null;
}

/** makefun-diff 1.0.0's answer for one case's input. */
export function run(input) {
  if (nativeRun !== null) return nativeRun(input);
  return runJs(input);
}

const FORMAT = 'makefun-diff/1';
const CONTEXT = 3;
const KEEP = '=';
const DELETE = '-';
const INSERT = '+';
/** Sentinel for an unreached diagonal: large, so `x + 1 < N` and `x - k < M` fail on it. */
const UNDEF = 1000000000;

/** A text's lines, each with its "\n" (the last one without, when the text does not end in one). */
function tokenize(text) {
  const parts = text.split('\n');
  const lines = [];
  const last = parts.length - 1;
  for (let i = 0; i < last; i++) lines.push(`${parts[i]}\n`);
  if (parts[last] !== '') lines.push(parts[last]);
  return lines;
}

/** Intern old and new lines to integer ids in one shared map. */
function intern(a, b) {
  const map = new Map();
  const ids = (lines) => {
    const out = new Int32Array(lines.length);
    for (let i = 0; i < lines.length; i++) {
      const s = lines[i];
      let id = map.get(s);
      if (id === undefined) {
        id = map.size;
        map.set(s, id);
      }
      out[i] = id;
    }
    return out;
  };
  return [ids(a), ids(b)];
}

// ---- Myers forward (V arrays, j-indexed), optimized: flat storage, edges split ----
function myersForward(oldIds, newIds) {
  const N = oldIds.length;
  const M = newIds.length;
  // Flat V storage: Vs[d] starts at off(d) = d*(d+1)/2, length d+1. Grows by doubling.
  let cap = 1024;
  let flat = new Int32Array(cap);
  const off = (d) => (d * (d + 1)) >> 1;
  const ensure = (need) => {
    if (need <= cap) return;
    let nc = cap;
    while (nc < need) nc *= 2;
    const nf = new Int32Array(nc);
    nf.set(flat);
    flat = nf;
    cap = nc;
  };
  // d = 0
  let x = -1;
  let y = -1;
  while (x + 1 < N && y + 1 < M && oldIds[x + 1] === newIds[y + 1]) {
    x++;
    y++;
  }
  flat[0] = x;
  if (x + 1 >= N && y + 1 >= M) return { D: 0, flat, finalJ: 0 };
  const maxD = N + M;
  for (let d = 1; d <= maxD; d++) {
    ensure(off(d) + d + 1);
    const base = off(d);
    const pbase = off(d - 1);
    let found = false;
    let foundJ = 0;
    // j = 0 (k = -d): only insertion from Vp[0].
    {
      const j = 0;
      const k = -d;
      const xIns = flat[pbase + 0];
      if (xIns - k < M) {
        let xx = xIns;
        let yy = xx - k;
        while (xx + 1 < N && yy + 1 < M && oldIds[xx + 1] === newIds[yy + 1]) {
          xx++;
          yy++;
        }
        flat[base + j] = xx;
        if (xx + 1 >= N && yy + 1 >= M) {
          found = true;
          foundJ = j;
        }
      } else {
        flat[base + j] = UNDEF;
      }
    }
    if (!found) {
      // interior j = 1..d-1: both neighbours exist, no bounds checks.
      let k = 2 - d; // k for j=1
      for (let j = 1; j < d; j++, k += 2) {
        const xDel = flat[pbase + j - 1];
        const xIns = flat[pbase + j];
        const byDel = xDel + 1 < N ? xDel + 1 : -2;
        const byIns = xIns - k < M ? xIns : -2;
        if (byDel === -2 && byIns === -2) {
          flat[base + j] = UNDEF;
          continue;
        }
        let xx = byDel >= byIns ? byDel : byIns;
        let yy = xx - k;
        while (xx + 1 < N && yy + 1 < M && oldIds[xx + 1] === newIds[yy + 1]) {
          xx++;
          yy++;
        }
        flat[base + j] = xx;
        if (xx + 1 >= N && yy + 1 >= M) {
          found = true;
          foundJ = j;
          break;
        }
      }
    }
    if (!found) {
      // j = d (k = d): only deletion from Vp[d-1].
      const j = d;
      const k = d;
      const xDel = flat[pbase + d - 1];
      if (xDel + 1 < N) {
        let xx = xDel + 1;
        let yy = xx - k;
        while (xx + 1 < N && yy + 1 < M && oldIds[xx + 1] === newIds[yy + 1]) {
          xx++;
          yy++;
        }
        flat[base + j] = xx;
        if (xx + 1 >= N && yy + 1 >= M) {
          found = true;
          foundJ = j;
        }
      } else {
        flat[base + j] = UNDEF;
      }
    }
    if (found) return { D: d, flat, finalJ: foundJ };
  }
  throw new Error('no path');
}

// ---- Myers backtrack: rebuild runs (kind,count) in forward order ----
function myersRuns(oldIds, newIds) {
  const N = oldIds.length;
  const M = newIds.length;
  const { D, flat, finalJ } = myersForward(oldIds, newIds);
  const off = (d) => (d * (d + 1)) >> 1;
  const Vs = { get: (d, j) => flat[off(d) + j] };
  // Collect (kind,count) in reverse order, merging adjacent same kinds.
  const rev = [];
  const push = (kind, count) => {
    if (count <= 0) return;
    const last = rev[rev.length - 1];
    if (last !== undefined && last.kind === kind) last.count += count;
    else rev.push({ kind, count });
  };
  let j = finalJ;
  for (let d = D; d >= 1; d--) {
    const k = 2 * j - d;
    const x = flat[off(d) + j];
    const y = x - k;
    // Decide the edit into (d,j): deletion from j-1, or insertion from j.
    let prevJ;
    let isDel;
    if (j === 0) {
      prevJ = 0;
      isDel = false;
    } else if (j === d) {
      prevJ = d - 1;
      isDel = true;
    } else {
      const xDel = flat[off(d - 1) + j - 1];
      const xIns = flat[off(d - 1) + j];
      const canRemove = xDel + 1 < N;
      const canAdd = xIns - k < M;
      const byDel = canRemove ? xDel + 1 : -2;
      const byIns = canAdd ? xIns : -2;
      if (byDel >= byIns) {
        prevJ = j - 1;
        isDel = true;
      } else {
        prevJ = j;
        isDel = false;
      }
    }
    const xPrev = flat[off(d - 1) + prevJ];
    const kPrev = 2 * prevJ - (d - 1);
    const yPrev = xPrev - kPrev;
    // Point after the edit, before the snake.
    const xEdit = isDel ? xPrev + 1 : xPrev;
    const snake = x - xEdit;
    // Reverse order: snake first, then the edit.
    push(KEEP, snake);
    push(isDel ? DELETE : INSERT, 1);
    j = prevJ;
  }
  // d = 0 snake: from (-1,-1) to (Vs[0][0], Vs[0][0]).
  push(KEEP, flat[0] + 1);
  rev.reverse();
  return rev;
}

/** A line as the patch writes it: its op, the line, a newline, and "%" on a line of its own when it had none. */
function written(op, line) {
  return line.endsWith('\n') ? `${op}${line}` : `${op}${line}\n%\n`;
}

/** The pure-JS implementation (fallback when the native addon cannot load). */
function runJs(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const a = tokenize(input.old);
  const b = tokenize(input.new);
  const n = a.length;
  const m = b.length;
  const [ai, bi] = intern(a, b);
  // The common prefix, then the common suffix of what is left.
  let prefix = 0;
  while (prefix < n && prefix < m && ai[prefix] === bi[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && ai[n - 1 - suffix] === bi[m - 1 - suffix]) suffix++;
  const runs = [];
  if (prefix > 0) runs.push({ kind: KEEP, count: prefix });
  runs.push(...myersRuns(ai.subarray(prefix, n - suffix), bi.subarray(prefix, m - suffix)));
  if (suffix > 0) runs.push({ kind: KEEP, count: suffix });

  // The change runs: each a stretch of deletions and insertions between two kept lines, at old line o and new line p.
  const changes = [];
  let o = 0;
  let p = 0;
  let deleted = 0;
  let inserted = 0;
  for (const r of runs) {
    if (r.kind === KEEP) {
      o += r.count;
      p += r.count;
      continue;
    }
    let c = changes.at(-1);
    if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) {
      c = { o, p, dels: 0, ins: 0 };
      changes.push(c);
    }
    if (r.kind === DELETE) {
      c.dels += r.count;
      o += r.count;
      deleted += r.count;
    } else {
      c.ins += r.count;
      p += r.count;
      inserted += r.count;
    }
  }

  // The hunks: change runs at most 2 * CONTEXT kept lines apart share one.
  const hunks = [];
  for (const c of changes) {
    const h = hunks.at(-1);
    const prev = h?.at(-1);
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 2 * CONTEXT) h.push(c);
    else hunks.push([c]);
  }
  const out = [`${FORMAT} old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  for (const h of hunks) {
    const first = h[0];
    const last = h.at(-1);
    const oldStart = Math.max(0, first.o - CONTEXT);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(CONTEXT, n - (last.o + last.dels));
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (const c of h) {
      for (; at < c.o; at++) out.push(written(KEEP, a[at]));
      for (let i = 0; i < c.dels; i++) out.push(written(DELETE, a[c.o + i]));
      for (let i = 0; i < c.ins; i++) out.push(written(INSERT, b[c.p + i]));
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) out.push(written(KEEP, a[at]));
  }
  return out.join('');
}
