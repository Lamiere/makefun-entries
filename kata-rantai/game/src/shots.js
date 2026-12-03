// shots.js — adegan deterministik untuk screenshot (?shot=menu|play|complete&seed=N).
// Setiap shot memainkan game lewat logika aslinya, lalu set window.__shotReady=true.
import { newState, submitStep, submitAnagram, currentLevel, shortestPath, wordsOfLength } from './game.js';
import { renderMenu, renderPlay, renderComplete } from './render.js';

function pathToTarget(state, lv) {
  const pool = wordsOfLength(lv.len);
  const path = shortestPath(pool, lv.start, lv.target);
  return path ? path.slice(1) : [];
}

// Selesaikan level saat ini sepenuhnya lewat logika game asli.
function solveCurrentLevel(state) {
  const lv = currentLevel(state);
  if (lv.kind === 'anagram') submitAnagram(state, lv.word);
  else for (const w of pathToTarget(state, lv)) submitStep(state, w);
}

export function runShot(app, params) {
  const shot = params.get('shot') || 'menu';
  const seed = Number(params.get('seed') || 20261203);
  if (shot === 'daily') {
    const state = newState('daily', { dateStr: '2026-12-03' });
    const lv = currentLevel(state);
    for (const w of pathToTarget(state, lv).slice(0, 1)) submitStep(state, w);
    state.message = 'Daily Word — satu tangga baru setiap hari.';
    state.messageKind = 'good';
    renderPlay(app, state);
    window.__kataRantai = window.__kataRantai || {};
    window.__kataRantai.state = state;
    window.__shotReady = true;
    return;
  }
  if (shot === 'timed') {
    const state = newState('timed', { seed });
    const lv = currentLevel(state);
    for (const w of pathToTarget(state, lv).slice(0, 2)) submitStep(state, w);
    state.message = 'Blitz 60 detik — tiap langkah +10 poin!';
    state.messageKind = 'good';
    renderPlay(app, state);
    window.__kataRantai = window.__kataRantai || {};
    window.__kataRantai.state = state;
    window.__shotReady = true;
    return;
  }
  const state = newState('classic', { seed });
  if (shot === 'play') {
    // Mainkan 11 level pertama sampai tuntas, lalu 2 langkah benar di level 12:
    // cover terlihat seperti permainan yang sudah berjalan jauh (skor, streak,
    // rantai 11 selesai, ekor rantai panjang), bukan Level 1.
    for (let i = 0; i < 11; i++) solveCurrentLevel(state);
    const lv = currentLevel(state);
    for (const w of pathToTarget(state, lv).slice(0, 2)) submitStep(state, w);
    state.message = 'Level 12 — rantai makin panjang!';
    state.messageKind = 'good';
    renderPlay(app, state);
  } else if (shot === 'complete') {
    // Selesaikan level 1 sepenuhnya lewat logika game asli.
    const lv = currentLevel(state);
    for (const w of pathToTarget(state, lv)) submitStep(state, w);
    state.finished = true;
    state.levelsDone = 1;
    renderComplete(app, state);
  } else {
    renderMenu(app, state);
  }
  window.__kataRantai = window.__kataRantai || {};
  window.__kataRantai.state = state;
  window.__shotReady = true;
}
