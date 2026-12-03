// Nonogram solver for make.fun nonogram-solver-01-run-20261202.
//
// Fresh implementation written for this entry: exact DP line solving,
// propagation to a fixed point, full single-cell probing, and backtracking
// search with propagation at every node. Node builtins only, no installs.
//
// Determinism: no wall clock, no randomness, no environment-dependent
// branching. All budgets are counted in work (line solves / search nodes),
// never in time, so two executions produce byte-identical output.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const UNKNOWN = 0;
const FILLED = 1;
const EMPTY = 2;

const SOLVED = 0;
const STUCK = 1;
const CONTRADICTION = 2;

// ---------------------------------------------------------------------------
// Exact line solver: given one line's known cells and its clue, find every
// cell that is the same in all consistent placements (forward/backward DP
// over block placements). Writes forced values into this.out, UNKNOWN where
// the line does not force a cell. Returns false when no placement fits.
// ---------------------------------------------------------------------------
class LineSolver {
  constructor(maxLen, maxK) {
    this.S1 = maxLen + 1; // forward table stride
    this.S2 = maxLen + 2; // backward table stride
    this.fwd = new Uint8Array((maxK + 1) * this.S1);
    this.bwd = new Uint8Array((maxK + 1) * this.S2);
    this.canEmpty = new Uint8Array(maxLen);
    this.mark = new Int32Array(maxLen + 1);
    this.emptyBefore = new Int32Array(maxLen + 1);
    this.filledBefore = new Int32Array(maxLen + 1);
    this.line = new Int8Array(maxLen);
    this.out = new Int8Array(maxLen);
  }

  solve(line, L, clue) {
    const k = clue.length;
    const S1 = this.S1;
    const S2 = this.S2;
    const fwd = this.fwd;
    const bwd = this.bwd;
    const emptyBefore = this.emptyBefore;
    const filledBefore = this.filledBefore;
    emptyBefore[0] = 0;
    filledBefore[0] = 0;
    for (let i = 0; i < L; i++) {
      emptyBefore[i + 1] = emptyBefore[i] + (line[i] === EMPTY ? 1 : 0);
      filledBefore[i + 1] = filledBefore[i] + (line[i] === FILLED ? 1 : 0);
    }
    // Prefix counts let every interval test below run in O(1) with plain
    // array reads, inlined (no per-call closures: this line solver runs
    // millions of times inside the search, and closure calls were its
    // bottleneck).

    // fwd[j * S1 + i]: blocks 0..j-1 fit inside the first i cells.
    for (let i = 0; i <= L; i++) fwd[i] = filledBefore[i] === 0 ? 1 : 0;
    for (let j = 1; j <= k; j++) {
      const len = clue[j - 1];
      const base = j * S1;
      const prev = (j - 1) * S1;
      for (let i = 1; i <= L; i++) {
        let ok = 0;
        if (line[i - 1] !== FILLED && fwd[base + i - 1]) ok = 1;
        if (!ok) {
          const s = i - len;
          if (s >= 0 && emptyBefore[i] - emptyBefore[s] === 0) {
            if (j === 1) {
              if (fwd[s]) ok = 1;
            } else if (s >= 1 && line[s - 1] !== FILLED && fwd[prev + s - 1]) {
              ok = 1;
            }
          }
        }
        fwd[base + i] = ok;
      }
    }
    if (!fwd[k * S1 + L]) return false;

    // Boundary entries the loops below never write, reset every call: blocks
    // j..k-1 cannot fit in the empty range [L, L), and j >= 1 blocks cannot
    // fit in zero cells. A previous call on a longer line may have left 1s
    // in these slots, which would corrupt this call's tables.
    for (let j = 0; j < k; j++) bwd[j * S2 + L] = 0;
    for (let j = 1; j <= k; j++) fwd[j * S1] = 0;

    // bwd[j * S2 + i]: blocks j..k-1 fit inside cells [i, L).
    for (let i = 0; i <= L; i++) bwd[k * S2 + i] = filledBefore[L] - filledBefore[i] === 0 ? 1 : 0;
    for (let j = k - 1; j >= 0; j--) {
      const len = clue[j];
      const base = j * S2;
      const next = (j + 1) * S2;
      for (let i = L - 1; i >= 0; i--) {
        let ok = 0;
        if (line[i] !== FILLED && bwd[base + i + 1]) ok = 1;
        if (!ok) {
          const e = i + len;
          if (e <= L && emptyBefore[e] - emptyBefore[i] === 0) {
            if (j === k - 1) {
              if (bwd[k * S2 + e]) ok = 1;
            } else if (e < L && line[e] !== FILLED && bwd[next + e + 1]) {
              ok = 1;
            }
          }
        }
        bwd[base + i] = ok;
      }
    }

    // canEmpty[c]: some consistent placement leaves cell c empty. A cell
    // already filled can never be empty, so it is not considered.
    const canEmpty = this.canEmpty;
    for (let c = 0; c < L; c++) {
      if (line[c] === FILLED) {
        canEmpty[c] = 0;
        continue;
      }
      let e = 0;
      for (let j = 0; j <= k; j++) {
        if (fwd[j * S1 + c] && bwd[j * S2 + c + 1]) {
          e = 1;
          break;
        }
      }
      canEmpty[c] = e;
    }

    // Every consistent placement of every block marks its cells; a cell
    // covered by at least one placement can be filled.
    const mark = this.mark;
    for (let i = 0; i <= L; i++) mark[i] = 0;
    for (let j = 0; j < k; j++) {
      const len = clue[j];
      for (let s = 0; s + len <= L; s++) {
        if (emptyBefore[s + len] - emptyBefore[s] !== 0) continue;
        let left;
        if (j === 0) {
          left = fwd[s] === 1;
        } else {
          // Blocks 0..j-1 must fit in [0, s-1), with cell s-1 the separator.
          left = s >= 1 && line[s - 1] !== FILLED && fwd[j * S1 + s - 1] === 1;
        }
        if (!left) continue;
        const e = s + len;
        let right;
        if (j === k - 1) {
          right = bwd[k * S2 + e] === 1;
        } else {
          right = e < L && line[e] !== FILLED && bwd[(j + 1) * S2 + e + 1] === 1;
        }
        if (!right) continue;
        mark[s]++;
        mark[e]--;
      }
    }

    const out = this.out;
    let run = 0;
    for (let c = 0; c < L; c++) {
      run += mark[c];
      const f = run > 0;
      const e = canEmpty[c] === 1;
      if (!f && !e) return false;
      out[c] = f && e ? UNKNOWN : f ? FILLED : EMPTY;
    }
    return true;
  }
}

// ---------------------------------------------------------------------------
// Whole-puzzle solver: propagation, probing, search.
// ---------------------------------------------------------------------------
class PuzzleSolver {
  constructor(puzzle, limits) {
    this.W = puzzle.width;
    this.H = puzzle.height;
    this.rows = puzzle.rows;
    this.cols = puzzle.cols;
    const maxLen = Math.max(this.W, this.H);
    let maxK = 0;
    for (const c of this.rows) if (c.length > maxK) maxK = c.length;
    for (const c of this.cols) if (c.length > maxK) maxK = c.length;
    this.ls = new LineSolver(maxLen, maxK);
    this.rowDirty = new Uint8Array(this.H);
    this.colDirty = new Uint8Array(this.W);
    this.work = 0; // line solves spent
    this.nodes = 0; // search nodes visited
    this.budgetHit = false;
    this.workLimit = limits.work;
    this.nodeLimit = limits.nodes;
    this.probeDepth = limits.probeDepth;
    this.useProbe = limits.probe !== false;
  }

  // Solve one row of grid in place; false on contradiction. Marks changed
  // columns dirty. A line with no unknown cells is already settled.
  solveRow(grid, y) {
    const W = this.W;
    const ls = this.ls;
    const line = ls.line;
    const out = ls.out;
    const base = y * W;
    let unknown = 0;
    for (let x = 0; x < W; x++) {
      const v = grid[base + x];
      line[x] = v;
      if (v === UNKNOWN) unknown++;
    }
    if (unknown === 0) return true;
    if (++this.work > this.workLimit) {
      this.budgetHit = true;
      return true;
    }
    if (!ls.solve(line, W, this.rows[y])) return false;
    for (let x = 0; x < W; x++) {
      if (out[x] !== UNKNOWN && out[x] !== line[x]) {
        grid[base + x] = out[x];
        this.colDirty[x] = 1;
      }
    }
    return true;
  }

  solveCol(grid, x) {
    const W = this.W;
    const H = this.H;
    const ls = this.ls;
    const line = ls.line;
    const out = ls.out;
    let unknown = 0;
    for (let y = 0; y < H; y++) {
      const v = grid[y * W + x];
      line[y] = v;
      if (v === UNKNOWN) unknown++;
    }
    if (unknown === 0) return true;
    if (++this.work > this.workLimit) {
      this.budgetHit = true;
      return true;
    }
    if (!ls.solve(line, H, this.cols[x])) return false;
    for (let y = 0; y < H; y++) {
      if (out[y] !== UNKNOWN && out[y] !== line[y]) {
        grid[y * W + x] = out[y];
        this.rowDirty[y] = 1;
      }
    }
    return true;
  }

  // Propagate grid to a fixed point. seedAll solves every line; otherwise
  // only the row and column of seedCell. Returns SOLVED / STUCK /
  // CONTRADICTION; a spent work budget returns STUCK with budgetHit set.
  propagate(grid, seedAll, seedCell) {
    this.rowDirty.fill(0);
    this.colDirty.fill(0);
    if (seedAll) {
      this.rowDirty.fill(1);
      this.colDirty.fill(1);
    } else if (seedCell >= 0) {
      this.rowDirty[(seedCell / this.W) | 0] = 1;
      this.colDirty[seedCell % this.W] = 1;
    }
    for (;;) {
      for (let y = 0; y < this.H; y++) {
        if (!this.rowDirty[y]) continue;
        this.rowDirty[y] = 0;
        if (!this.solveRow(grid, y)) return CONTRADICTION;
        if (this.budgetHit) return STUCK;
      }
      for (let x = 0; x < this.W; x++) {
        if (!this.colDirty[x]) continue;
        this.colDirty[x] = 0;
        if (!this.solveCol(grid, x)) return CONTRADICTION;
        if (this.budgetHit) return STUCK;
      }
      let anyDirty = false;
      for (let y = 0; y < this.H; y++) {
        if (this.rowDirty[y]) {
          anyDirty = true;
          break;
        }
      }
      if (!anyDirty) {
        for (let x = 0; x < this.W; x++) {
          if (this.colDirty[x]) {
            anyDirty = true;
            break;
          }
        }
      }
      if (!anyDirty) break;
    }
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === UNKNOWN) return STUCK;
    }
    return this.verify(grid) ? SOLVED : CONTRADICTION;
  }

  lineMatches(grid, start, len, stride, clue) {
    let run = 0;
    let bi = 0;
    for (let i = 0; i < len; i++) {
      const v = grid[start + i * stride];
      if (v === FILLED) {
        run++;
      } else if (run > 0) {
        if (bi >= clue.length || clue[bi] !== run) return false;
        bi++;
        run = 0;
      }
    }
    if (run > 0) {
      if (bi >= clue.length || clue[bi] !== run) return false;
      bi++;
    }
    return bi === clue.length;
  }

  verify(grid) {
    const W = this.W;
    const H = this.H;
    for (let y = 0; y < H; y++) {
      if (!this.lineMatches(grid, y * W, W, 1, this.rows[y])) return false;
    }
    for (let x = 0; x < W; x++) {
      if (!this.lineMatches(grid, x, H, W, this.cols[x])) return false;
    }
    return true;
  }

  // Full single-cell probing: try every unknown cell both ways with
  // propagation; a contradicting value is ruled out, the cells both trials
  // agree on are kept. Repeats until a whole pass moves nothing.
  probe(grid) {
    const st = this.propagate(grid, true, -1);
    if (st !== STUCK) return st;
    const N = grid.length;
    for (;;) {
      let moved = false;
      for (let cell = 0; cell < N; cell++) {
        if (grid[cell] !== UNKNOWN) continue;
        if (this.budgetHit) return STUCK;
        const g1 = grid.slice();
        g1[cell] = FILLED;
        const s1 = this.propagate(g1, false, cell);
        if (s1 === SOLVED) {
          grid.set(g1);
          return SOLVED;
        }
        if (this.budgetHit) return STUCK;
        const g2 = grid.slice();
        g2[cell] = EMPTY;
        const s2 = this.propagate(g2, false, cell);
        if (s2 === SOLVED) {
          grid.set(g2);
          return SOLVED;
        }
        if (this.budgetHit) return STUCK;
        if (s1 === CONTRADICTION && s2 === CONTRADICTION) return CONTRADICTION;
        if (s1 === CONTRADICTION) {
          grid.set(g2);
          moved = true;
        } else if (s2 === CONTRADICTION) {
          grid.set(g1);
          moved = true;
        } else {
          let changed = false;
          for (let i = 0; i < N; i++) {
            if (grid[i] === UNKNOWN && g1[i] !== UNKNOWN && g1[i] === g2[i]) {
              grid[i] = g1[i];
              changed = true;
            }
          }
          if (changed) {
            const s = this.propagate(grid, true, -1);
            if (s !== STUCK) return s;
            if (this.budgetHit) return STUCK;
            moved = true;
          }
        }
      }
      if (!moved) return STUCK;
    }
  }

  // The unknown cell to branch on: first unknown cell of the line (row or
  // column) with the fewest unknown cells. Deterministic.
  branchCell(g) {
    const W = this.W;
    const H = this.H;
    let best = -1;
    let bestCount = Infinity;
    for (let y = 0; y < H; y++) {
      let n = 0;
      let first = -1;
      const base = y * W;
      for (let x = 0; x < W; x++) {
        if (g[base + x] === UNKNOWN) {
          n++;
          if (first < 0) first = base + x;
        }
      }
      if (n > 0 && n < bestCount) {
        bestCount = n;
        best = first;
      }
    }
    for (let x = 0; x < W; x++) {
      let n = 0;
      let first = -1;
      for (let y = 0; y < H; y++) {
        if (g[y * W + x] === UNKNOWN) {
          n++;
          if (first < 0) first = y * W + x;
        }
      }
      if (n > 0 && n < bestCount) {
        bestCount = n;
        best = first;
      }
    }
    return best;
  }

  // Depth-first search with propagation (and probing at shallow depths) at
  // every node. Writes the solution into grid and returns SOLVED, or STUCK
  // when the tree is exhausted or a budget is spent.
  search(grid) {
    let done = false;
    const visit = (g, depth, seedCell) => {
      if (done || this.budgetHit) return;
      if (++this.nodes > this.nodeLimit) {
        this.budgetHit = true;
        return;
      }
      let st;
      if (depth <= this.probeDepth) {
        st = this.probe(g);
      } else {
        st = this.propagate(g, seedCell < 0, seedCell);
      }
      if (st === SOLVED) {
        grid.set(g);
        done = true;
        return;
      }
      if (st !== STUCK || this.budgetHit) return;
      const cell = this.branchCell(g);
      if (cell < 0) return;
      for (const v of [FILLED, EMPTY]) {
        const g2 = g.slice();
        g2[cell] = v;
        visit(g2, depth + 1, cell);
        if (done || this.budgetHit) return;
      }
    };
    visit(grid, 0, -1);
    return done ? SOLVED : STUCK;
  }

  solve(grid) {
    if (this.useProbe) {
      const st = this.probe(grid);
      if (st === SOLVED) return SOLVED;
      if (st === CONTRADICTION) return CONTRADICTION;
      if (this.budgetHit) return STUCK;
    } else {
      // Large instances: probing costs far more than it returns (it leaves
      // ~all cells unknown), so only propagate to the fixed point.
      const st = this.propagate(grid, true, -1);
      if (st === SOLVED) return SOLVED;
      if (st === CONTRADICTION) return CONTRADICTION;
      if (this.budgetHit) return STUCK;
    }
    return this.search(grid);
  }
}

// ---------------------------------------------------------------------------
// Driver: one run answers every instance in the input directory.
// Instances are solved smallest-first so cheap ones never starve behind a
// hard one; the work budget is shared across the whole set and counted in
// line solves, never in time.
// ---------------------------------------------------------------------------
function parsePuzzle(text) {
  const lines = text.split('\n');
  const parts = lines[0].trim().split(/\s+/);
  const w = Number(parts[0]);
  const h = Number(parts[1]);
  const parseClue = (s) => {
    const t = (s ?? '').trim();
    if (t === '' || t === '0') return [];
    return t.split(/\s+/).map(Number);
  };
  const rows = [];
  const cols = [];
  let idx = 1;
  for (let y = 0; y < h; y++) rows.push(parseClue(lines[idx++]));
  for (let x = 0; x < w; x++) cols.push(parseClue(lines[idx++]));
  return { width: w, height: h, rows, cols };
}

function writeSolution(outDir, id, puzzle, grid) {
  const lines = [];
  for (let y = 0; y < puzzle.height; y++) {
    let s = '';
    const base = y * puzzle.width;
    for (let x = 0; x < puzzle.width; x++) {
      s += grid[base + x] === FILLED ? '#' : '.';
    }
    lines.push(s);
  }
  mkdirSync(join(outDir, id), { recursive: true });
  writeFileSync(join(outDir, id, 'solution.txt'), lines.join('\n') + '\n');
}

function main() {
  const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const ids = readdirSync(I).sort();
  const jobs = [];
  for (const id of ids) {
    const text = readFileSync(join(I, id, 'puzzle.txt'), 'utf8');
    jobs.push({ id, puzzle: parsePuzzle(text) });
  }
  // Smallest first: cheap instances are banked before hard ones.
  jobs.sort((a, b) => a.puzzle.width * a.puzzle.height - b.puzzle.width * b.puzzle.height);

  // Shared work budget for the whole set (line solves). Per-instance caps
  // keep one hard puzzle from eating the set's budget. Search uses
  // propagation only (probeDepth -1): the root probe in solve() already ran,
  // and probing inside the search is far too slow per node on the big
  // instances. Large instances (>2500 cells) skip probing entirely — it
  // leaves ~all cells unknown there — and get a small search budget, so the
  // whole set stays well inside the 60 s wall even when they cannot be solved.
  // (Tested 2 Dec: raising the big-instance caps ~6x tripled the wall to
  // ~17 s and solved no additional puzzle on the practice set or three
  // generated sets, so the small caps stay.)
  let globalWorkLeft = 900000;

  for (const { id, puzzle } of jobs) {
    const grid = new Int8Array(puzzle.width * puzzle.height);
    const big = puzzle.width * puzzle.height > 2500;
    const perInstanceWork = big ? 50000 : 200000;
    const nodeLimit = big ? 1000 : 3000;
    const probeDepth = -1;
    const workCap = Math.max(20000, Math.min(perInstanceWork, globalWorkLeft));
    const solver = new PuzzleSolver(puzzle, {
      work: workCap,
      nodes: nodeLimit,
      probeDepth,
      probe: !big,
    });
    solver.solve(grid);
    globalWorkLeft -= solver.work;
    // Always write a valid-format answer, solved or not: an unanswered
    // instance ranks below every entry that passes.
    writeSolution(O, id, puzzle, grid);
  }
}

main();
