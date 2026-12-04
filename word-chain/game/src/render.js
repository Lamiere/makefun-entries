// Rendering: menu, board, how-to-play, complete screen, HUD, achievements.
import { state, levelData, totalLevels } from './game.js';
import { MODES, ACHIEVEMENTS } from './config.js';
const $ = (id) => document.getElementById(id);
export function render() {
  $('score').textContent = state.score; $('streak').textContent = state.streak;
  $('level').textContent = `${state.level + 1}/${totalLevels()}`;
  $('timer').textContent = state.timeLeft ? `${state.timeLeft}s` : '—';
  $('best').textContent = state.best;
  document.querySelectorAll('#modes button[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === state.mode));
  const m = $('msg'); m.textContent = state.msg; m.className = state.msgKind;
  $('ach').innerHTML = ACHIEVEMENTS.map(a => `<span class="${state.unlocked.has(a.id) ? '' : 'lock'}">${state.unlocked.has(a.id) ? '🏆' : '🔒'} ${a.name}</span>`).join('');
  const s = $('screen');
  if (state.showHow) { s.innerHTML = howHtml(); bindHow(s); return; }
  if (state.done) { s.innerHTML = doneHtml(); bindDone(s); return; }
  const d = levelData(state.level);
  s.innerHTML = d.type === 'anagram' ? anagramHtml(d) : ladderHtml(d);
  bindBoard(s, d);
}
function howHtml() {
  return `<div class="how"><h2>📖 How to Play Word Chain</h2>
<p><b>The twist:</b> every level is a chain of real words. In ladders you change <b>exactly one letter</b> per step — COLD → CORD → CARD → WARD → WARM — until you reach the target. In anagrams you unscramble the letters into a real word. Timed mode adds a 60-second clock; Classic has no timer.</p>
<p><b>Rules:</b> 60 levels — 48 ladders + 12 anagrams. Ladders grow as you climb: 4 links early, up to 6 links with 5-letter words later. Each guess must be a real English word and differ by one letter from the last word. Wrong guesses break your streak. Hints cost 15 points.</p>
<p><b>Controls:</b> type a word and press <b>Enter</b> (or click Submit). <b>Hint</b> reveals the next link. <b>Next Level</b> advances. Keyboard + mouse.</p>
<p><b>Modes:</b> Classic (relaxed), Timed 60s (beat the clock), Daily Word (one fresh chain a day).</p>
<p><b>Score:</b> +10 per link, +100 per ladder, +150 per anagram. Streaks and 12 achievements reward bold play.</p>
<button id="backBtn">← Back to game</button></div>`;
}
function ladderHtml(d) {
  const pct = Math.round((state.chain.length - 1) / (d.steps.length - 1) * 100);
  return `<h2>🔗 Level ${state.level + 1} — Word Ladder <span class="small">(${MODES[state.mode].label})</span></h2>
<p class="rule">RULE: change exactly ONE letter per step. Climb from <b>${d.start}</b> to <b>${d.target}</b> in ${d.steps.length - 1} links.</p>
<div class="progress"><i style="width:${pct}%"></i></div>
<div class="chain">${state.chain.map((w, i) => `<span class="word ${i === state.chain.length - 1 ? 'cur' : ''}">${w}</span>`).join('<span>→</span>')}<span>→</span><span class="word tgt">${d.target}</span></div>
<div class="row"><input id="guess" maxlength="6" placeholder="NEXT WORD" autofocus><button id="submitBtn">Submit ⏎</button><button id="hintBtn">💡 Hint (−15)</button></div>
<p class="small">You are on <b>${state.chain[state.chain.length - 1]}</b> — change one letter to a real word.</p>`;
}
function anagramHtml(d) {
  return `<h2>🔀 Level ${state.level + 1} — Anagram <span class="small">(${MODES[state.mode].label})</span></h2>
<p class="rule">RULE: unscramble these letters into a real English word. One word, no extra letters.</p>
<div class="letters">${state.anagramLetters.split('').map(c => `<span>${c}</span>`).join('')}</div>
<div class="row"><input id="guess" maxlength="6" placeholder="YOUR ANSWER" autofocus><button id="submitBtn">Submit ⏎</button><button id="hintBtn">💡 Hint (−15)</button></div>
<p class="small">Letters: ${state.anagramLetters} — rearrange them all.</p>`;
}
function doneHtml() {
  const unlocked = ACHIEVEMENTS.filter(a => state.unlocked.has(a.id)).length;
  return `<h2>🎉 Level ${state.level + 1} complete!</h2>
<p class="rule">Chain: <b>${state.anagram ? `Unscrambled: ${state.target}` : state.chain.join(' → ')}</b></p>
<p>Score: <b>${state.score}</b> · Streak: <b>${state.streak}</b> · Solved: <b>${state.solved}/60</b></p>
<p class="rule">🏆 Achievements: <b>${unlocked}/${ACHIEVEMENTS.length}</b> unlocked · Best score: <b>${state.best}</b> · ${state.solved >= 60 ? 'You finished every level — Grand Chain!' : `${60 - state.solved} levels to go. Next up: level ${Math.min(state.level + 2, 60)}.`}</p>
<div class="row"><button id="nextBtn">Next Level →</button><button id="menuBtn2">Menu</button></div>`;
}
function bindHow(s) { s.querySelector('#backBtn').onclick = () => { state.showHow = false; render(); }; }
function bindDone(s) {
  s.querySelector('#nextBtn').onclick = () => { import('./game.js').then(g => { g.nextLevel(); render(); }); };
  s.querySelector('#menuBtn2').onclick = () => {
    import('./game.js').then(g => {
      g.startLevel(0, 'classic');
      state.msg = 'Pick a mode and start chaining!'; state.msgKind = 'good'; render();
    });
  };
}
function bindBoard(s, d) {
  const inp = s.querySelector('#guess');
  const go = () => { import('./game.js').then(g => { g.submitGuess(inp.value); inp.value = ''; render(); const n = document.getElementById('guess'); if (n) n.focus(); }); };
  s.querySelector('#submitBtn').onclick = go;
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  s.querySelector('#hintBtn').onclick = () => { import('./game.js').then(g => { g.hint(); render(); }); };
}
