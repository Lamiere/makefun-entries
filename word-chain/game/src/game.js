// Game state + rules for Word Chain.
import { LADDERS, ANAGRAMS, WORDS } from './words.js';
import { MODES, POINTS, ACHIEVEMENTS, dailySeed, mulberry } from './config.js';
import { good, win } from './audio.js';
export const state = {
  mode: 'classic', level: 0, score: 0, streak: 0, best: +(localStorage.getItem('wc-best') || 0),
  chain: [], target: '', guess: '', msg: '', msgKind: '', timeLeft: 0, timerId: 0,
  hintsUsed: 0, solved: 0, solvedSet: new Set(),
  unlocked: new Set(JSON.parse(localStorage.getItem('wc-ach') || '[]')),
  anagram: null, anagramLetters: '', done: false, showHow: false,
};
export const totalLevels = () => LADDERS.length + ANAGRAMS.length;
export function levelData(i) {
  if (i < LADDERS.length) return { type: 'ladder', start: LADDERS[i][0], target: LADDERS[i][LADDERS[i].length - 1], steps: LADDERS[i] };
  const a = ANAGRAMS[i - LADDERS.length]; return { type: 'anagram', start: a[0], target: a[1] };
}
export function startLevel(i, mode) {
  state.mode = mode; state.level = i; state.done = false; state.hintsUsed = 0; state.msg = ''; state.guess = '';
  const d = levelData(i);
  state.target = d.target; state.chain = [d.start]; state.anagram = null;
  if (d.type === 'anagram') { state.anagram = d; state.anagramLetters = shuffle(d.target, i + 7, d.start); }
  stopTimer();
  if (MODES[mode].time) { state.timeLeft = MODES[mode].time; state.timerId = setInterval(tick, 1000); }
  else state.timeLeft = 0;
  return d;
}
// Shuffle the target's letters so the result is NOT the target, NOT the start
// word, and (where possible) not any real word in WORDS — a degenerate shuffle
// that spells the pair's other word (e.g. EVIL -> LIVE) gives the answer away.
export function shuffle(w, seed, start = '') {
  for (let attempt = 0; attempt < 200; attempt++) {
    const r = mulberry(seed + attempt * 101);
    const a = w.split('');
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; }
    const s = a.join('');
    if (s !== w && s !== start && !WORDS.has(s)) return s;
  }
  // Fallback: try the reversal, then rotations, then any shuffle that at least
  // differs from both words.
  const cands = [w.split('').reverse().join('')];
  for (let k = 1; k < w.length; k++) cands.push(w.slice(k) + w.slice(0, k));
  for (const s of cands) if (s !== w && s !== start && !WORDS.has(s)) return s;
  for (const s of cands) if (s !== w && s !== start) return s;
  return w;
}
function tick() {
  state.timeLeft--;
  if (state.timeLeft <= 0) {
    stopTimer(); state.streak = 0;
    startLevel(state.level, state.mode);
    // Set the message AFTER startLevel (it clears msg) so the player sees it.
    state.msg = 'Time up! The chain resets.'; state.msgKind = 'bad';
  }
  import('./render.js').then(m => m.render()).catch(() => {});
}
function stopTimer() { if (state.timerId) { clearInterval(state.timerId); state.timerId = 0; } }
export function diff1(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d === 1; }
export function submitGuess(raw) {
  const g = raw.trim().toUpperCase(); if (!g) return;
  const d = levelData(state.level);
  if (d.type === 'anagram') {
    if (g === d.target) return completeLevel(true);
    state.msg = `"${g}" is not the word. Try again!`; state.msgKind = 'bad'; state.streak = 0; return;
  }
  const cur = state.chain[state.chain.length - 1];
  if (g === cur) { state.msg = 'That is the word you are on.'; state.msgKind = 'bad'; return; }
  if (!WORDS.has(g)) { state.msg = `"${g}" is not in our word list.`; state.msgKind = 'bad'; state.streak = 0; return; }
  if (!diff1(cur, g)) { state.msg = 'Change exactly ONE letter!'; state.msgKind = 'bad'; state.streak = 0; return; }
  state.chain.push(g); state.streak++; state.score += POINTS.step; good();
  state.msg = `Nice! ${cur} → ${g}`; state.msgKind = 'good';
  if (g === d.target) completeLevel(false); else checkStreak();
}
function completeLevel(isAnagram) {
  stopTimer(); state.done = true; win();
  // Count only first-time solves: replaying a level must not farm `solved`
  // (and the achievements gated on it).
  if (!state.solvedSet.has(state.level)) { state.solvedSet.add(state.level); state.solved++; }
  state.score += isAnagram ? POINTS.anagram : POINTS.level;
  if (state.score > state.best) { state.best = state.score; localStorage.setItem('wc-best', String(state.best)); }
  state.msg = isAnagram ? `🎉 Unscrambled! +${POINTS.anagram}` : `🎉 Chain complete! +${POINTS.level}`;
  state.msgKind = 'good'; unlock('first');
  if (isAnagram) unlock('anagram'); if (state.hintsUsed === 0) unlock('nohint');
  if (state.mode === 'timed') unlock('timed'); if (state.mode === 'daily') unlock('daily');
  if (state.solved >= 10) unlock('ten'); if (state.solved >= 25) unlock('twentyfive');
  if (state.solved >= 50) unlock('fifty'); if (state.solved >= 60) unlock('all');
  if (state.score >= 500) unlock('score500');
  saveAch();
}
function checkStreak() { if (state.streak >= 5) unlock('streak5'); if (state.streak >= 10) unlock('streak10'); saveAch(); }
export function unlock(id) { if (!state.unlocked.has(id)) { state.unlocked.add(id); state.msg += ` 🏆 ${ACHIEVEMENTS.find(a => a.id === id).name}!`; } }
function saveAch() { localStorage.setItem('wc-ach', JSON.stringify([...state.unlocked])); }
export function hint() {
  const d = levelData(state.level);
  if (d.type === 'anagram') { state.msg = `Hint: it starts with "${d.target[0]}" (-${POINTS.hintCost})`; }
  else {
    const idx = state.chain.length; const next = d.steps[Math.min(idx, d.steps.length - 1)];
    state.msg = `Hint: next link is ${next[0]}…${next.slice(1)} (-${POINTS.hintCost})`;
  }
  state.score = Math.max(0, state.score - POINTS.hintCost); state.hintsUsed++; state.msgKind = 'good';
}
export function nextLevel() { if (state.level + 1 < totalLevels()) startLevel(state.level + 1, state.mode); else { state.msg = '🏆 You finished all 60 levels!'; state.msgKind = 'good'; } }
export function dailyLevel() { return dailySeed() % LADDERS.length; }
