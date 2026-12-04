// Deterministic screenshot scenes: ?shot=menu|play|complete|daily&seed=N
import { state, startLevel, submitGuess, dailyLevel } from './game.js';
import { LADDERS, ANAGRAMS } from './words.js';
import { render } from './render.js';
export function applyShot() {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot'); if (!shot) return false;
  const seed = +(q.get('seed') || 3);
  if (shot === 'menu') { state.showHow = false; startLevel(0, 'classic'); state.msg = 'Pick a mode and start chaining!'; state.msgKind = 'good'; }
  if (shot === 'how') { startLevel(0, 'classic'); state.showHow = true; }
  if (shot === 'play') {
    const i = seed % 48; startLevel(i, 'classic');
    submitGuess(LADDERS[i][1]); submitGuess(LADDERS[i][2]);
    state.msg = `Nice! Chain growing — ${state.chain.join(' → ')}`; state.msgKind = 'good';
  }
  if (shot === 'complete') { startLevel(0, 'classic'); ['CORD', 'CARD', 'WARD', 'WARM'].forEach(w => submitGuess(w)); }
  if (shot === 'daily') { startLevel(dailyLevel(), 'daily'); state.msg = 'Daily Word — one fresh chain today!'; state.msgKind = 'good'; }
  if (shot === 'anagram') {
    // Timed anagram level in progress: LIVE -> EVIL (level 59), countdown live.
    const ai = 10; startLevel(LADDERS.length + ai, 'timed');
    state.timeLeft = 47; // show a live countdown, not the full 60
    state.msg = `Unscramble the letters before time runs out! (${ANAGRAMS[ai][0]} → ?)`;
    state.msgKind = 'good';
  }
  render(); window.__shotReady = true; return true;
}
