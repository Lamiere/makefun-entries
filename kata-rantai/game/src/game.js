// game.js — aturan Kata Rantai: graf tangga kata, level, skor, pencapaian.
import { CONFIG, ACHIEVEMENTS, mulberry32, hashSeed } from './config.js';
import { UNIQUE_WORDS, WORD_SET } from './words.js';

export function differByOne(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++d > 1) return false;
  return d === 1;
}

export function neighboursOf(word, words) {
  return words.filter((w) => differByOne(word, w));
}

// BFS: jarak terpendek start -> target di dalam kamus.
export function shortestPath(words, start, target) {
  if (start === target) return [start];
  const prev = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    for (const nb of neighboursOf(cur, words)) {
      if (prev.has(nb)) continue;
      prev.set(nb, cur);
      if (nb === target) {
        const path = [target];
        let p = cur;
        while (p !== null) { path.unshift(p); p = prev.get(p); }
        return path;
      }
      queue.push(nb);
    }
  }
  return null;
}

export function wordsOfLength(len) {
  return UNIQUE_WORDS.filter((w) => w.length === len);
}

function pickAtDistance(words, rng, from, minD, maxD) {
  // BFS dari `from`, kumpulkan kata pada jarak minD..maxD, pilih acak.
  const dist = new Map([[from, 0]]);
  const queue = [from];
  const cand = [];
  while (queue.length) {
    const cur = queue.shift();
    const d = dist.get(cur);
    if (d >= minD && d <= maxD && cur !== from) cand.push(cur);
    if (d >= maxD) continue;
    for (const nb of neighboursOf(cur, words)) {
      if (!dist.has(nb)) { dist.set(nb, d + 1); queue.push(nb); }
    }
  }
  if (!cand.length) return null;
  return cand[Math.floor(rng() * cand.length)];
}

// Bangun 60 level Classic sebagai SATU rantai: target level n = awal level n+1.
// Tiap level ke-5 adalah ronde anagram (acak huruf kata 5 huruf).
export function generateClassicLevels(seed = 20261203) {
  const rng = mulberry32(seed);
  const levels = [];
  const byLen = { 3: wordsOfLength(3), 4: wordsOfLength(4), 5: wordsOfLength(5) };
  let current = null;
  let guard = 0;
  while (levels.length < CONFIG.levels && guard++ < 4000) {
    const n = levels.length + 1;
    if (n % CONFIG.anagramEvery === 0) {
      const pool = byLen[5];
      const word = pool[Math.floor(rng() * pool.length)];
      levels.push({ n, kind: 'anagram', word, scrambled: scramble(word, rng) });
      continue;
    }
    const len = n <= 12 ? 3 : n <= 36 ? 4 : 5;
    const pool = byLen[len];
    let start = current;
    if (!start || start.length !== len) {
      start = pool[Math.floor(rng() * pool.length)];
    }
    const target = pickAtDistance(pool, rng, start, CONFIG.minLadderSteps, CONFIG.maxLadderSteps);
    if (!target) { current = null; continue; }
    const path = shortestPath(pool, start, target);
    levels.push({ n, kind: 'ladder', start, target, minSteps: path.length - 1, len });
    current = target;
  }
  return levels;
}

export function scramble(word, rng) {
  const letters = word.split('');
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const out = letters.join('');
  return out === word ? scramble(word, rng) : out;
}

// Daily Word: satu tangga + satu anagram, seed dari tanggal (YYYYMMDD).
// Coba beberapa kata awal sampai dapat target yang terjangkau (jarak 4–5);
// JANGAN pernah fallback ke kata sembarang — itu bisa jadi tangga yang
// tidak bisa diselesaikan (dulu: pool[0] "aura" tak terjangkau dari "kupu").
export function dailyLevels(dateStr) {
  const seed = hashSeed('kata-rantai-' + dateStr);
  const rng = mulberry32(seed);
  const pool = wordsOfLength(4);
  let start = null, target = null, path = null;
  for (let tries = 0; tries < 200 && !target; tries++) {
    const cand = pool[Math.floor(rng() * pool.length)];
    const t = pickAtDistance(pool, rng, cand, 4, 5);
    if (!t) continue;
    const p = shortestPath(pool, cand, t);
    if (!p || p.length - 1 < 4 || p.length - 1 > 5) continue;
    start = cand; target = t; path = p;
  }
  if (!target) {
    // Fallback deterministik: pindai pool sampai dapat pasangan terjangkau.
    for (const cand of pool) {
      const t = pickAtDistance(pool, mulberry32(seed + 1), cand, 4, 5);
      if (!t) continue;
      const p = shortestPath(pool, cand, t);
      if (p && p.length - 1 >= 4 && p.length - 1 <= 5) { start = cand; target = t; path = p; break; }
    }
  }
  const pool5 = wordsOfLength(5);
  const word = pool5[Math.floor(rng() * pool5.length)];
  return [
    { n: 1, kind: 'ladder', start, target, minSteps: path ? path.length - 1 : 4, len: 4 },
    { n: 2, kind: 'anagram', word, scrambled: scramble(word, rng) },
  ];
}

// --- State permainan ---
export function newState(mode, opts = {}) {
  const seed = opts.seed ?? 20261203;
  const levels = mode === 'daily'
    ? dailyLevels(opts.dateStr || new Date().toISOString().slice(0, 10))
    : generateClassicLevels(seed);
  return {
    mode,
    levels,
    levelIndex: 0,
    steps: [],          // langkah tangga yang sudah benar
    score: 0,
    streak: 0,
    bestStreak: 0,
    hintsUsed: 0,
    wrongGuesses: 0,
    anagramSolved: 0,
    levelsDone: 0,
    message: '',
    messageKind: '',
    finished: false,
    timedLeft: mode === 'timed' ? CONFIG.timedSeconds : null,
    timedSteps: 0,
    unlocked: loadUnlocked(),
    totalPoints: loadTotal(),
    startedAt: Date.now(),
  };
}

export function currentLevel(state) {
  return state.levels[state.levelIndex];
}

export function currentWord(state) {
  const lv = currentLevel(state);
  if (!lv) return '';
  return state.steps.length ? state.steps[state.steps.length - 1] : lv.start;
}

// Kirim satu langkah tangga. Kembalikan {ok, reason}.
export function submitStep(state, guess) {
  const lv = currentLevel(state);
  if (!lv || lv.kind !== 'ladder' || state.finished) return { ok: false, reason: 'bukan ronde tangga' };
  const word = (guess || '').trim().toLowerCase();
  const cur = currentWord(state);
  if (word.length !== cur.length) return fail(state, 'Panjang kata harus ' + cur.length + ' huruf.');
  if (!WORD_SET.has(word)) return fail(state, '"' + word + '" tidak ada di kamus.');
  if (!differByOne(cur, word)) return fail(state, 'Ubah SATU huruf saja dari "' + cur + '".');
  if (state.steps.includes(word)) return fail(state, '"' + word + '" sudah dipakai.');
  state.steps.push(word);
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.score += CONFIG.stepPoints;
  state.message = '"' + word + '" benar! +' + CONFIG.stepPoints;
  state.messageKind = 'good';
  if (word === lv.target) return completeLevel(state);
  return { ok: true, done: false };
}

function fail(state, reason) {
  state.wrongGuesses += 1;
  state.streak = 0;
  state.message = reason;
  state.messageKind = 'bad';
  return { ok: false, reason };
}

export function submitAnagram(state, guess) {
  const lv = currentLevel(state);
  if (!lv || lv.kind !== 'anagram' || state.finished) return { ok: false, reason: 'bukan ronde anagram' };
  const word = (guess || '').trim().toLowerCase();
  if (word === lv.word) {
    state.anagramSolved += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.score += CONFIG.anagramBonus;
    state.message = '"' + word + '" benar! +' + CONFIG.anagramBonus;
    state.messageKind = 'good';
    return completeLevel(state);
  }
  return fail(state, '"' + word + '" bukan jawabannya. Coba lagi.');
}

// Hint: ungkap satu huruf/langkah benar berikutnya, potong poin.
export function useHint(state) {
  const lv = currentLevel(state);
  if (!lv || state.finished) return null;
  if (state.score < CONFIG.hintCost) {
    state.message = 'Hint butuh ' + CONFIG.hintCost + ' poin.';
    state.messageKind = 'bad';
    return null;
  }
  state.score -= CONFIG.hintCost;
  state.hintsUsed += 1;
  if (lv.kind === 'anagram') {
    const i = Math.floor(Math.random() * lv.word.length);
    state.message = 'Hint: huruf ke-' + (i + 1) + ' adalah "' + lv.word[i] + '". -' + CONFIG.hintCost;
    state.messageKind = 'hint';
    return { kind: 'letter', pos: i, letter: lv.word[i] };
  }
  const pool = wordsOfLength(lv.len);
  const path = shortestPath(pool, currentWord(state), lv.target);
  const next = path && path.length > 1 ? path[1] : null;
  if (!next) return null;
  state.steps.push(next);
  state.streak += 1;
  state.score += CONFIG.stepPoints;
  state.message = 'Hint: langkah berikut "' + next + '". -' + CONFIG.hintCost;
  state.messageKind = 'hint';
  if (next === lv.target) return completeLevel(state);
  return { kind: 'step', word: next };
}

function completeLevel(state) {
  const lv = currentLevel(state);
  state.levelsDone += 1;
  state.score += CONFIG.levelBonus;
  state.message = 'Level ' + lv.n + ' selesai! Bonus +' + CONFIG.levelBonus;
  state.messageKind = 'good';
  checkAchievements(state);
  if (state.mode === 'timed') {
    // Timed: rantai baru langsung, waktu jalan terus.
    state.timedSteps += 1;
    const pool = wordsOfLength(4);
    const start = lv.kind === 'ladder' ? lv.target : pool[Math.floor(Math.random() * pool.length)];
    const target = pickAtDistance(pool, Math.random, start, 3, 5) || start;
    state.levels.push({ n: state.levels.length + 1, kind: 'ladder', start, target, minSteps: 3, len: 4 });
    state.levelIndex += 1;
    state.steps = [];
    return { ok: true, done: true, next: true };
  }
  if (state.levelIndex + 1 >= state.levels.length) {
    state.finished = true;
    saveBest(state);
    return { ok: true, done: true, finished: true };
  }
  state.levelIndex += 1;
  state.steps = [];
  return { ok: true, done: true, next: true };
}

export function tickTimed(state) {
  if (state.mode !== 'timed' || state.finished) return;
  state.timedLeft -= 1;
  if (state.timedLeft <= 0) {
    state.timedLeft = 0;
    state.finished = true;
    saveBest(state);
  }
}

// --- Pencapaian & skor terbaik (localStorage, dijaga) ---
function store() {
  try { return window.localStorage; } catch { return null; }
}
function loadUnlocked() {
  try { return JSON.parse(store()?.getItem('kata-rantai-ach') || '[]'); } catch { return []; }
}
function loadTotal() {
  try { return Number(store()?.getItem('kata-rantai-total') || 0); } catch { return 0; }
}
export function loadBest() {
  try { return JSON.parse(store()?.getItem('kata-rantai-best') || '{}'); } catch { return {}; }
}
function saveBest(state) {
  const s = store();
  if (!s) return;
  try {
    const best = loadBest();
    if (state.score > (best[state.mode] || 0)) best[state.mode] = state.score;
    s.setItem('kata-rantai-best', JSON.stringify(best));
    s.setItem('kata-rantai-total', String(state.totalPoints + state.score));
    s.setItem('kata-rantai-ach', JSON.stringify(state.unlocked));
  } catch { /* abaikan */ }
}

export function checkAchievements(state) {
  const has = (id) => state.unlocked.includes(id);
  const add = (id) => { if (!has(id)) state.unlocked.push(id); };
  if (state.levelsDone >= 1) add('first');
  if (state.levelsDone >= 10) add('ten');
  if (state.levelsDone >= 25) add('twentyfive');
  if (state.mode === 'classic' && state.levelsDone >= 60) add('sixty');
  if (state.anagramSolved >= 1) add('anagram');
  if (state.anagramSolved >= 3) add('anagram3');
  if (state.levelsDone >= 5 && state.wrongGuesses === 0) add('five');
  if (state.hintsUsed === 0 && state.levelsDone >= 1) add('nohint');
  if (state.bestStreak >= 10) add('streak10');
  if (state.mode === 'timed' && state.score >= 200) add('timed200');
  if (state.mode === 'daily' && state.finished) add('daily');
  if (state.totalPoints + state.score >= 1000) add('thousand');
}

export function achievementList(state) {
  return ACHIEVEMENTS.map((a) => ({ ...a, got: state.unlocked.includes(a.id) }));
}
