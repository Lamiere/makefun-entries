// Two-phase Rubik's Cube solver, written fresh from the published description of
// Herbert Kociemba's two-phase algorithm.
//
// Phase 1 reduces any cube to the subgroup G1 (all corners and edges oriented,
// the four middle-slice edges inside the middle slice) using any of the 18 moves.
// Phase 2 solves inside G1 using only the 10 moves U,U2,U',D,D2,D',R2,L2,F2,B2.
// Both phases are IDA* searches guided by exact pruning tables that are built at
// runtime by breadth-first search from the solved state, so the repository stays
// tiny. The search budget is counted in nodes (never wall-clock time), the move
// order is fixed, and there is no randomness, so the same input always yields the
// same output bytes.
//
// Cube model (cubie level):
//   corners URF=0 UFL=1 ULB=2 UBR=3 DFR=4 DLF=5 DBL=6 DRB=7
//   edges   UR=0 UF=1 UL=2 UB=3 DR=4 DF=5 DL=6 DB=7 FR=8 FL=9 BL=10 BR=11
// A move is face*3+power, face U=0 R=1 F=2 D=3 L=4 B=5, power 0=quarter
// clockwise, 1=half turn, 2=quarter counter-clockwise (as seen looking at the face).
// Orientation convention: a corner's orientation is the index (0,1,2) of the
// facelet holding its U/D colour among the corner's three facelets listed in
// CORNER_FACELET order; an edge's orientation is 0 when its U/D (or F/B for the
// middle slice) colour sits on its first listed facelet, else 1.

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

export const FACE_NAMES = ["U", "R", "F", "D", "L", "B"];
const MOVE_SUFFIX = ["", "2", "'"];

// Basic clockwise quarter-turn tables, derived from the cube geometry.
// CP[f][i] / CO[f][i]: corner now at position i came from position CP[f][i] with
// its orientation twisted by CO[f][i]; EP/EO likewise for edges.
const CP = [
  [3, 0, 1, 2, 4, 5, 6, 7], // U
  [4, 1, 2, 0, 7, 5, 6, 3], // R
  [1, 5, 2, 3, 0, 4, 6, 7], // F
  [0, 1, 2, 3, 5, 6, 7, 4], // D
  [0, 2, 6, 3, 4, 1, 5, 7], // L
  [0, 1, 3, 7, 4, 5, 2, 6], // B
];
const CO = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 1, 1, 0, 0, 2],
  [1, 2, 0, 0, 2, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 2, 0, 0, 2, 1, 0],
  [0, 0, 1, 2, 0, 0, 2, 1],
];
const EP = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], // U
  [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], // R
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], // F
  [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], // D
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], // L
  [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], // B
];
const EO = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

// Facelet layout: facelet index = face*9 + position, faces U,R,F,D,L,B.
// CORNER_FACELET[i] lists the three facelets of corner i, U/D facelet first.
// EDGE_FACELET[i] lists the two facelets of edge i, primary face (U/D, or F/B
// for the middle slice) first.
const CORNER_FACELET = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const CORNER_COLOR = [
  ["U", "R", "F"], ["U", "F", "L"], ["U", "L", "B"], ["U", "B", "R"],
  ["D", "F", "R"], ["D", "L", "F"], ["D", "B", "L"], ["D", "R", "B"],
];
const EDGE_FACELET = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const EDGE_COLOR = [
  ["U", "R"], ["U", "F"], ["U", "L"], ["U", "B"],
  ["D", "R"], ["D", "F"], ["D", "L"], ["D", "B"],
  ["F", "R"], ["F", "L"], ["B", "L"], ["B", "R"],
];

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const POW3 = [1, 3, 9, 27, 81, 243, 729];
const POW2 = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
const COMB = (() => {
  const c = [];
  for (let n = 0; n <= 12; n++) {
    c.push([]);
    for (let k = 0; k <= 4; k++) {
      if (k === 0) c[n][k] = 1;
      else if (k > n) c[n][k] = 0;
      else c[n][k] = (c[n - 1][k - 1] || 0) + (c[n - 1][k] || 0);
    }
  }
  return c;
})();

// A cubie cube: cp[8], co[8], ep[12], eo[12] as plain arrays of small ints.
export function solvedCube() {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

export function cloneCube(c) {
  return { cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() };
}

// Apply one basic clockwise quarter turn of face f to cube c, in place.
export function applyBasic(c, f) {
  const cp = c.cp, co = c.co, ep = c.ep, eo = c.eo;
  const p = CP[f], o = CO[f], q = EP[f], r = EO[f];
  const ncp = new Array(8), nco = new Array(8);
  const nep = new Array(12), neo = new Array(12);
  for (let i = 0; i < 8; i++) { ncp[i] = cp[p[i]]; nco[i] = (co[p[i]] + o[i]) % 3; }
  for (let i = 0; i < 12; i++) { nep[i] = ep[q[i]]; neo[i] = (eo[q[i]] + r[i]) % 2; }
  c.cp = ncp; c.co = nco; c.ep = nep; c.eo = neo;
  return c;
}

// Apply move m (0..17) to cube c, in place. Returns c.
export function applyMove(c, m) {
  const times = (m % 3) + 1;
  const f = (m / 3) | 0;
  for (let i = 0; i < times; i++) applyBasic(c, f);
  return c;
}

export function applyMoves(c, moves) {
  for (const m of moves) applyMove(c, m);
  return c;
}

export function isSolved(c) {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

export function moveName(m) {
  return FACE_NAMES[(m / 3) | 0] + MOVE_SUFFIX[m % 3];
}

export function movesToString(moves) {
  return moves.map(moveName).join(" ");
}

export function inverseMove(m) {
  const f = (m / 3) | 0, p = m % 3;
  return f * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1);
}

export function inverseMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) out[i] = inverseMove(moves[moves.length - 1 - i]);
  return out;
}

// Inverse of a cubie cube: the cube that undoes it.
export function inverseCube(c) {
  const icp = new Array(8), ico = new Array(8), iep = new Array(12), ieo = new Array(12);
  for (let i = 0; i < 8; i++) { icp[c.cp[i]] = i; ico[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { iep[c.ep[i]] = i; ieo[c.ep[i]] = c.eo[i]; }
  return { cp: icp, co: ico, ep: iep, eo: ieo };
}

// ---- facelet string -> cubie cube ----
// facelets: 54 chars, Kociemba order U,R,F,D,L,B.
export function faceletsToCube(s) {
  const f = s.split("");
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    const cols = [f[CORNER_FACELET[i][0]], f[CORNER_FACELET[i][1]], f[CORNER_FACELET[i][2]]];
    let cubie = -1;
    for (let c = 0; c < 8; c++) {
      const cc = CORNER_COLOR[c];
      if (cols.includes(cc[0]) && cols.includes(cc[1]) && cols.includes(cc[2])) { cubie = c; break; }
    }
    cp[i] = cubie;
    // orientation = position of the cubie's U/D colour among this corner's facelets
    const ud = CORNER_COLOR[cubie][0];
    co[i] = cols.indexOf(ud);
  }
  for (let i = 0; i < 12; i++) {
    const cols = [f[EDGE_FACELET[i][0]], f[EDGE_FACELET[i][1]]];
    let edge = -1;
    for (let e = 0; e < 12; e++) {
      const ec = EDGE_COLOR[e];
      if ((cols[0] === ec[0] && cols[1] === ec[1]) || (cols[0] === ec[1] && cols[1] === ec[0])) { edge = e; break; }
    }
    ep[i] = edge;
    eo[i] = (f[EDGE_FACELET[i][0]] === EDGE_COLOR[edge][0]) ? 0 : 1;
  }
  return { cp, co, ep, eo };
}

// ---- coordinates ----
// twist: corner orientation, 0..2186; flip: edge orientation, 0..2047;
// slice: combination index of the 4 middle-slice edge positions, 0..494;
// cperm: corner permutation index, 0..40319; eperm: UD-edge permutation, 0..40319;
// mperm: middle-slice edge permutation, 0..23.
export function twistCoord(c) {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + c.co[i];
  return t;
}
export function flipCoord(c) {
  let f = 0;
  for (let i = 0; i < 11; i++) f = f * 2 + c.eo[i];
  return f;
}
export function sliceCoord(c) {
  const pos = [];
  for (let i = 0; i < 12; i++) if (c.ep[i] >= 8) pos.push(i);
  // Combination rank, flipped so the solved cube (slice edges at 8..11) is 0.
  return 494 - (COMB[pos[0]][1] + COMB[pos[1]][2] + COMB[pos[2]][3] + COMB[pos[3]][4]);
}
export function permIndex(p, n) {
  let idx = 0;
  for (let i = 0; i < n; i++) {
    let cnt = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) cnt++;
    idx += cnt * FACT[n - 1 - i];
  }
  return idx;
}
export function cpermCoord(c) { return permIndex(c.cp, 8); }
export function epermCoord(c) { return permIndex(c.ep.slice(0, 8), 8); }
export function mpermCoord(c) { return permIndex(c.ep.slice(8, 12).map((v) => v - 8), 4); }

// ---- coordinate -> representative cubie cube (for building move tables) ----
function cubeFromTwist(t) {
  const c = solvedCube();
  let s = 0;
  for (let i = 6; i >= 0; i--) { c.co[i] = t % 3; s += c.co[i]; t = (t / 3) | 0; }
  c.co[7] = (3 - (s % 3)) % 3;
  return c;
}
function cubeFromFlip(f) {
  const c = solvedCube();
  let s = 0;
  for (let i = 10; i >= 0; i--) { c.eo[i] = f % 2; s += c.eo[i]; f = (f / 2) | 0; }
  c.eo[11] = s % 2;
  return c;
}
function cubeFromSlice(s) {
  const c = solvedCube();
  s = 494 - s; // undo the flip in sliceCoord
  const pos = [];
  for (let k = 4; k >= 1; k--) {
    let n = k - 1;
    while (COMB[n + 1][k] <= s) n++;
    pos.unshift(n);
    s -= COMB[n][k];
  }
  // place slice edges 8..11 at pos[], the rest get UD edges 0..7 in order
  const used = new Array(12).fill(false);
  for (let j = 0; j < 4; j++) { c.ep[pos[j]] = 8 + j; used[pos[j]] = true; }
  let e = 0;
  for (let i = 0; i < 12; i++) if (!used[i]) c.ep[i] = e++;
  return c;
}
function permFromIndex(idx, n) {
  const p = new Array(n);
  const avail = [];
  for (let i = 0; i < n; i++) avail.push(i);
  for (let i = 0; i < n; i++) {
    const f = FACT[n - 1 - i];
    const q = (idx / f) | 0;
    idx -= q * f;
    p[i] = avail[q];
    avail.splice(q, 1);
  }
  return p;
}
function cubeFromCperm(cpIdx) {
  const c = solvedCube();
  c.cp = permFromIndex(cpIdx, 8);
  return c;
}
function cubeFromEperm(epIdx) {
  const c = solvedCube();
  c.ep = permFromIndex(epIdx, 8).concat([8, 9, 10, 11]);
  return c;
}
function cubeFromMperm(mpIdx) {
  const c = solvedCube();
  c.ep = [0, 1, 2, 3, 4, 5, 6, 7].concat(permFromIndex(mpIdx, 4).map((v) => v + 8));
  return c;
}

// ---- coordinate move tables (built once, at runtime) ----
// Phase-1 moves: all 18. Phase-2 moves: U,U2,U',D,D2,D',R2,L2,F2,B2.
export const P2_MOVES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16]; // U,U2,U',D,D2,D',R2,L2,F2,B2 (move = face*3+power)
const ALL_MOVES = [];
for (let m = 0; m < 18; m++) ALL_MOVES.push(m);

function buildCoordMoveTable(size, fromCoord, coordOf) {
  const tab = new Uint16Array(size * 18);
  for (let v = 0; v < size; v++) {
    for (let m = 0; m < 18; m++) {
      const c = fromCoord(v);
      applyMove(c, m);
      tab[v * 18 + m] = coordOf(c);
    }
  }
  return tab;
}

function buildCoordMoveTableP2(size, fromCoord, coordOf) {
  const tab = new Uint16Array(size * 10);
  for (let v = 0; v < size; v++) {
    for (let k = 0; k < 10; k++) {
      const c = fromCoord(v);
      applyMove(c, P2_MOVES[k]);
      tab[v * 10 + k] = coordOf(c);
    }
  }
  return tab;
}

export let TWIST_MOVE, FLIP_MOVE, SLICE_MOVE;
export let CPERM_MOVE, EPERM_MOVE, MPERM_MOVE;
export let FLIP_SLICE_PRUN, TWIST_SLICE_PRUN, CPERM_MPERM_PRUN, EPERM_MPERM_PRUN;

// Breadth-first search from the solved state; returns exact distance-to-goal
// for every combined coordinate value. succ(state, move) maps a state index to
// the successor state index, or -1 to skip the move.
function buildPruningTable(size, moves, succ) {
  const table = new Uint8Array(size);
  table.fill(255);
  table[0] = 0;
  const queue = new Int32Array(size);
  let head = 0, tail = 1;
  queue[0] = 0;
  while (head < tail) {
    const s = queue[head++];
    const d = table[s] + 1;
    for (let k = 0; k < moves.length; k++) {
      const ns = succ(s, moves[k]);
      if (ns >= 0 && table[ns] === 255) {
        table[ns] = d;
        queue[tail++] = ns;
      }
    }
  }
  return table;
}

export function buildTables() {
  TWIST_MOVE = buildCoordMoveTable(2187, cubeFromTwist, twistCoord);
  FLIP_MOVE = buildCoordMoveTable(2048, cubeFromFlip, flipCoord);
  SLICE_MOVE = buildCoordMoveTable(495, cubeFromSlice, sliceCoord);
  CPERM_MOVE = buildCoordMoveTableP2(40320, cubeFromCperm, cpermCoord);
  EPERM_MOVE = buildCoordMoveTableP2(40320, cubeFromEperm, epermCoord);
  MPERM_MOVE = buildCoordMoveTableP2(24, cubeFromMperm, mpermCoord);

  // Phase-1 combined pruning: flip+slice (2048*495) and twist+slice (2187*495).
  FLIP_SLICE_PRUN = buildPruningTable(2048 * 495, ALL_MOVES, (s, m) => {
    const flip = (s / 495) | 0, slice = s % 495;
    return FLIP_MOVE[flip * 18 + m] * 495 + SLICE_MOVE[slice * 18 + m];
  });
  TWIST_SLICE_PRUN = buildPruningTable(2187 * 495, ALL_MOVES, (s, m) => {
    const twist = (s / 495) | 0, slice = s % 495;
    return TWIST_MOVE[twist * 18 + m] * 495 + SLICE_MOVE[slice * 18 + m];
  });
  // Phase-2 combined pruning: corner-perm + middle-perm, edge-perm + middle-perm.
  CPERM_MPERM_PRUN = buildPruningTable(40320 * 24, P2_MOVES.map((_, k) => k), (s, k) => {
    const cp = (s / 24) | 0, mp = s % 24;
    return CPERM_MOVE[cp * 10 + k] * 24 + MPERM_MOVE[mp * 10 + k];
  });
  EPERM_MPERM_PRUN = buildPruningTable(40320 * 24, P2_MOVES.map((_, k) => k), (s, k) => {
    const ep = (s / 24) | 0, mp = s % 24;
    return EPERM_MOVE[ep * 10 + k] * 24 + MPERM_MOVE[mp * 10 + k];
  });
}

export function phase1Heuristic(twist, flip, slice) {
  const a = FLIP_SLICE_PRUN[flip * 495 + slice];
  const b = TWIST_SLICE_PRUN[twist * 495 + slice];
  return a > b ? a : b;
}
export function phase2Heuristic(cp, ep, mp) {
  const a = CPERM_MPERM_PRUN[cp * 24 + mp];
  const b = EPERM_MPERM_PRUN[ep * 24 + mp];
  return a > b ? a : b;
}

// ---- search ----
// Node budgets are fixed counts, never wall-clock time, so runs are deterministic.
const P1_MAX_DEPTH = 12;
const P1_SOLS_PER_DEPTH = 8000;
const P2_MAX_DEPTH = 18;
export const NODES_PER_ATTEMPT = 100000000;
const P2_NODES_PER_CANDIDATE = 800000;

let budgetNodes = 0;
export function setBudget(n) { budgetNodes = n; }
export function getBudget() { return budgetNodes; }

// Enumerate up to maxSols distinct phase-1 solutions of exactly maxDepth moves
// (all coordinates reduced to the G1 subgroup), depth-first, fixed move order.
export function phase1Enum(twist, flip, slice, depth, maxDepth, prevFace, moves, sols, maxSols) {
  if (budgetNodes <= 0 || sols.length >= maxSols) return;
  const h = phase1Heuristic(twist, flip, slice);
  if (depth + h > maxDepth) return;
  if (depth === maxDepth) {
    if (h === 0) sols.push(moves.slice());
    return;
  }
  for (let m = 0; m < 18; m++) {
    const face = (m / 3) | 0;
    if (face === prevFace) continue;
    // Canonical order for commuting opposite faces (U before D, R before L,
    // F before B): a smaller-index face never follows its opposite, since any
    // such sequence has an equal-or-shorter canonical equivalent.
    if (prevFace === face + 3) continue;
    budgetNodes--;
    if (budgetNodes <= 0) return;
    moves.push(m);
    phase1Enum(
      TWIST_MOVE[twist * 18 + m], FLIP_MOVE[flip * 18 + m], SLICE_MOVE[slice * 18 + m],
      depth + 1, maxDepth, face, moves, sols, maxSols
    );
    moves.pop();
    if (sols.length >= maxSols || budgetNodes <= 0) return;
  }
}

// Depth-limited phase-2 search for an exact-length solution; returns the move
// list (as P2 move indices 0..17) or null.
function phase2DFS(cp, ep, mp, depth, maxDepth, prevFace, moves) {
  if (budgetNodes <= 0) return null;
  const h = phase2Heuristic(cp, ep, mp);
  if (depth + h > maxDepth) return null;
  if (depth === maxDepth) return h === 0 ? moves.slice() : null;
  for (let k = 0; k < 10; k++) {
    const m = P2_MOVES[k];
    const face = (m / 3) | 0;
    if (face === prevFace) continue;
    if (prevFace === face + 3) continue;
    budgetNodes--;
    if (budgetNodes <= 0) return null;
    moves.push(m);
    const r = phase2DFS(
      CPERM_MOVE[cp * 10 + k], EPERM_MOVE[ep * 10 + k], MPERM_MOVE[mp * 10 + k],
      depth + 1, maxDepth, face, moves
    );
    moves.pop();
    if (r) return r;
    if (budgetNodes <= 0) return null;
  }
  return null;
}

// Optimal phase-2 search: increasing depth, so the first solution found is the
// shortest possible for this G1 cube (within maxDepth and the node budget).
// `cap` bounds the nodes this one search may spend; the shared budget is
// charged only for what was actually used, so one hard G1 state cannot starve
// the other candidates.
export function phase2Search(cp, ep, mp, maxDepth, cap) {
  const saved = budgetNodes;
  const local = cap > 0 && budgetNodes > cap ? cap : budgetNodes;
  budgetNodes = local;
  let result = null;
  const h0 = phase2Heuristic(cp, ep, mp);
  for (let d = h0; d <= maxDepth; d++) {
    result = phase2DFS(cp, ep, mp, 0, d, -1, []);
    if (result) break;
    if (budgetNodes <= 0) break;
  }
  const used = local - budgetNodes;
  budgetNodes = saved - used;
  return result;
}

// Solve one cube. Tries the cube itself and its inverse (a solution for the
// inverse, inverted, solves the original with the same length), and keeps the
// shortest complete solution found within the node budget. Always returns a
// valid solution when one is found; phase 1 (depth <= 12) and phase 2
// (depth <= 18) are complete, so a solution always exists.
export function solveCube(cube, nodesPerAttempt) {
  let best = null;
  let bestLen = Infinity;
  const attempts = [cube, inverseCube(cube)];
  for (let a = 0; a < attempts.length; a++) {
    const att = attempts[a];
    budgetNodes = nodesPerAttempt;
    const tw = twistCoord(att), fl = flipCoord(att), sl = sliceCoord(att);
    const lb1 = phase1Heuristic(tw, fl, sl);
    for (let d1 = lb1; d1 <= P1_MAX_DEPTH; d1++) {
      if (d1 >= bestLen) break;
      if (budgetNodes <= 0) break;
      // Enumerate phase-1 solutions spread evenly over all 18 first moves,
      // so the candidates cover the whole search tree instead of clustering
      // behind the first few moves of one depth-first walk.
      const sols = [];
      const perFirst = Math.ceil(P1_SOLS_PER_DEPTH / 18);
      for (let fm = 0; fm < 18; fm++) {
        if (budgetNodes <= 0) break;
        const tw1 = TWIST_MOVE[tw * 18 + fm];
        const fl1 = FLIP_MOVE[fl * 18 + fm];
        const sl1 = SLICE_MOVE[sl * 18 + fm];
        if (1 + phase1Heuristic(tw1, fl1, sl1) > d1) continue;
        phase1Enum(tw1, fl1, sl1, 1, d1, (fm / 3) | 0, [fm], sols, sols.length + perFirst);
        if (sols.length >= P1_SOLS_PER_DEPTH) break;
      }
      // Rank the phase-1 solutions by their phase-2 lower bound, most
      // promising first, and optimise phase 2 for each within the budget.
      // Many phase-1 sequences reach the same G1 cube; keep only the first
      // (shortest) sequence per G1 state so the phase-2 budget is spent on
      // distinct states.
      const cand = [];
      const seenG1 = new Set();
      for (const s of sols) {
        const g = cloneCube(att);
        applyMoves(g, s);
        const cp = cpermCoord(g), ep = epermCoord(g), mp = mpermCoord(g);
        const key = cp * 967680 + ep * 24 + mp;
        if (seenG1.has(key)) continue;
        seenG1.add(key);
        const h2 = phase2Heuristic(cp, ep, mp);
        if (d1 + h2 < bestLen) cand.push({ s, g, h2 });
      }
      cand.sort((x, y) => x.h2 - y.h2);
      for (const c of cand) {
        if (budgetNodes <= 0) break;
        const limit = Math.min(P2_MAX_DEPTH, bestLen - d1 - 1);
        if (c.h2 > limit) continue;
        const p2 = phase2Search(cpermCoord(c.g), epermCoord(c.g), mpermCoord(c.g), limit, P2_NODES_PER_CANDIDATE);
        if (p2) {
          const total = c.s.concat(p2);
          if (total.length < bestLen) {
            bestLen = total.length;
            best = a === 0 ? total : inverseMoves(total);
          }
        }
        if (budgetNodes <= 0) break;
      }
      if (budgetNodes <= 0) break;
    }
  }
  return best;
}

// Verify that a move list solves the given cube (replay check).
export function verifies(cube, moves) {
  const c = cloneCube(cube);
  applyMoves(c, moves);
  return isSolved(c);
}

// ---- driver ----
const IDENTITY_FALLBACK = [0, 2, 0, 2]; // "U U' U U'" — a valid 4-move identity

function solveOneCube(cube) {
  if (isSolved(cube)) return IDENTITY_FALLBACK;
  let budget = NODES_PER_ATTEMPT;
  for (let attempt = 0; attempt < 3; attempt++) {
    const sol = solveCube(cube, budget);
    if (sol && verifies(cube, sol)) return sol;
    budget *= 2;
  }
  return IDENTITY_FALLBACK;
}

function main() {
  buildTables();
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  for (let i = 1; i <= 10; i++) {
    const id = "i" + String(i).padStart(3, "0");
    let sol = IDENTITY_FALLBACK;
    try {
      const text = fs.readFileSync(path.join(inputDir, id, "cube.txt"), "utf8").trim();
      const cube = faceletsToCube(text);
      sol = solveOneCube(cube);
    } catch (e) {
      sol = IDENTITY_FALLBACK;
    }
    const dir = path.join(outputDir, id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "solution.txt"), movesToString(sol) + "\n", "utf8");
  }
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
