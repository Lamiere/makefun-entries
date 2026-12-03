// main.js — bootstrap: keyboard + mouse, timer Timed, penghubung render & game.
import { CONFIG } from './config.js';
import {
  newState, submitStep, submitAnagram, useHint, currentLevel,
  tickTimed, shortestPath, wordsOfLength,
} from './game.js';
import { renderMenu, renderPlay, renderComplete } from './render.js';
import { sfx } from './audio.js';
import { runShot } from './shots.js';

const app = document.getElementById('app');
let state = newState('classic');
let screen = 'menu';
let timerId = null;

function stopTimer() {
  if (timerId) { clearInterval(timerId); timerId = null; }
}

function startTimer() {
  stopTimer();
  if (state.mode !== 'timed') return;
  timerId = setInterval(() => {
    tickTimed(state);
    if (state.finished) { stopTimer(); showComplete(); return; }
    if (screen === 'play') renderPlay(app, state);
  }, 1000);
}

function showMenu() {
  stopTimer();
  screen = 'menu';
  state = newState(state.mode);
  renderMenu(app, state);
}

function showPlay() {
  screen = 'play';
  renderPlay(app, state);
  startTimer();
}

function showComplete() {
  stopTimer();
  screen = 'complete';
  renderComplete(app, state);
}

function startMode(mode) {
  state = newState(mode);
  showPlay();
}

function submit(value) {
  const lv = currentLevel(state);
  if (!lv || state.finished) return;
  const res = lv.kind === 'anagram' ? submitAnagram(state, value) : submitStep(state, value);
  if (res.ok) {
    if (res.done && res.finished) { sfx.win(); showComplete(); return; }
    if (res.done) sfx.win(); else sfx.good();
  } else {
    sfx.bad();
  }
  if (screen === 'play') renderPlay(app, state);
}

function hint() {
  const res = useHint(state);
  if (res) {
    sfx.hint();
    if (res.done && res.finished) { showComplete(); return; }
  }
  if (screen === 'play') renderPlay(app, state);
}

window.__kataRantai = {
  state: () => state,
  start: startMode,
  menu: showMenu,
  submit,
  hint,
  shortestPath,
  wordsOfLength,
  config: CONFIG,
};

document.addEventListener('keydown', (e) => {
  if (screen !== 'play') return;
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.key === 'h' || e.key === 'H') hint();
});

const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  runShot(app, params);
  screen = params.get('shot');
} else {
  renderMenu(app, state);
}
window.__shotReady = window.__shotReady || true;
