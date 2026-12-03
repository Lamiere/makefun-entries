// render.js — semua yang pemain lihat: menu, papan, HUD, selesai.
import { CONFIG, ACHIEVEMENTS } from './config.js';
import { UNIQUE_WORDS } from './words.js';
import { currentLevel, achievementList, loadBest } from './game.js';

export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function tileRow(word, cls) {
  const row = el('div', 'tiles ' + (cls || ''));
  for (const ch of word) row.appendChild(el('span', 'tile', ch.toUpperCase()));
  return row;
}

function hud(state, timerText) {
  const lv = currentLevel(state);
  const bar = el('div', 'hud');
  bar.appendChild(el('span', 'hud-item', 'Level ' + (lv ? lv.n : '—') + '/' + state.levels.length));
  bar.appendChild(el('span', 'hud-item', 'Skor ' + state.score));
  bar.appendChild(el('span', 'hud-item', 'Streak ' + state.streak));
  if (timerText !== undefined) bar.appendChild(el('span', 'hud-item', timerText));
  bar.appendChild(el('span', 'hud-item', 'Rantai ' + state.levelsDone + ' selesai'));
  return bar;
}

export function renderMenu(app, state) {
  app.innerHTML = '';
  const best = loadBest();
  const wrap = el('div', 'screen menu');
  wrap.appendChild(el('h1', 'title', 'KATA RANTAI'));
  wrap.appendChild(el('p', 'tagline', 'Ubah satu huruf, sambung rantainya.'));
  const how = el('div', 'howto');
  how.appendChild(el('h2', '', 'Cara main'));
  const rules = [
    'TANGGA KATA: ubah satu huruf tiap langkah menuju target.',
    'RANTAI: target jadi awal tangga berikutnya.',
    'ANAGRAM tiap level ke-5: susun huruf sebelum waktu habis.',
    'Ketik huruf, Enter kirim, H hint (−15).',
  ];
  for (const r of rules) how.appendChild(el('p', '', '• ' + r));
  wrap.appendChild(how);
  const counts = el('p', 'counts',
    CONFIG.levels + ' level · ' + UNIQUE_WORDS.length + ' kata · 3 mode · ' + ACHIEVEMENTS.length + ' pencapaian');
  wrap.appendChild(counts);
  const modes = el('div', 'modes');
  const defs = [
    ['classic', 'Classic', 'Rantai 60 level'],
    ['timed', 'Timed', 'Blitz 60 detik'],
    ['daily', 'Daily Word', 'Satu tangga harian'],
  ];
  for (const [mode, name, desc] of defs) {
    const b = el('button', 'mode-btn', name + ' — ' + desc);
    if (best[mode] !== undefined) b.appendChild(el('span', 'best', 'Terbaik: ' + best[mode]));
    b.addEventListener('click', () => window.__kataRantai.start(mode));
    modes.appendChild(b);
  }
  wrap.appendChild(modes);
  const achBtn = el('button', 'btn', 'Pencapaian (' + ACHIEVEMENTS.length + ')');
  achBtn.addEventListener('click', () => {
    ach.style.display = ach.style.display === 'none' ? '' : 'none';
    achBtn.textContent = 'Pencapaian (' + ACHIEVEMENTS.length + ')' + (ach.style.display === 'none' ? '' : ' — tutup');
  });
  const achBtnWrap = el('div', '');
  achBtnWrap.style.textAlign = 'center';
  achBtnWrap.appendChild(achBtn);
  wrap.appendChild(achBtnWrap);
  const ach = el('div', 'ach-list');
  ach.style.display = 'none';
  ach.appendChild(el('h2', '', 'Pencapaian'));
  for (const a of achievementList(state)) {
    ach.appendChild(el('span', 'ach ' + (a.got ? 'got' : ''), (a.got ? '★ ' : '☆ ') + a.name));
  }
  wrap.appendChild(ach);
  app.appendChild(wrap);
}

export function renderPlay(app, state) {
  app.innerHTML = '';
  const lv = currentLevel(state);
  const wrap = el('div', 'screen play');
  const timerText = state.mode === 'timed' ? 'Waktu ' + state.timedLeft + ' dtk'
    : state.mode === 'daily' ? 'Daily Word' : undefined;
  wrap.appendChild(hud(state, timerText));
  const kind = lv.kind === 'anagram' ? 'ANAGRAM' : 'TANGGA KATA';
  wrap.appendChild(el('h2', 'level-title', kind + ' — Level ' + lv.n));
  if (lv.kind === 'ladder') {
    wrap.appendChild(el('p', 'ladder-goal', 'Dari ' + lv.start.toUpperCase() + ' ke ' + lv.target.toUpperCase()
      + ' — minimal ' + lv.minSteps + ' langkah. Ubah satu huruf tiap langkah.'));
    wrap.appendChild(tileRow(lv.start, 'start'));
    for (const s of state.steps) wrap.appendChild(tileRow(s, s === lv.target ? 'target done' : 'step'));
    wrap.appendChild(tileRow(' '.repeat(lv.len), 'current'));
    wrap.appendChild(tileRow(lv.target, 'target'));
  } else {
    wrap.appendChild(el('p', 'ladder-goal', 'Susun huruf acak ini jadi satu kata:'));
    const scr = el('div', 'tiles scrambled');
    for (const ch of lv.scrambled) scr.appendChild(el('span', 'tile big', ch.toUpperCase()));
    wrap.appendChild(scr);
    wrap.appendChild(el('p', 'anagram-hint', 'Kata 5 huruf. Enter untuk menjawab.'));
  }
  const form = el('div', 'input-row');
  const input = el('input', 'guess');
  input.type = 'text';
  input.maxLength = lv.kind === 'anagram' ? 5 : lv.len;
  input.placeholder = lv.kind === 'anagram' ? 'Tebak kata…' : 'Ketik langkah…';
  input.setAttribute('aria-label', 'Tebakan');
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') window.__kataRantai.submit(input.value);
    e.stopPropagation();
  });
  const send = el('button', 'btn primary', 'Kirim ⏎');
  send.addEventListener('click', () => window.__kataRantai.submit(input.value));
  const hint = el('button', 'btn', 'Hint (H) −15');
  hint.addEventListener('click', () => window.__kataRantai.hint());
  const menu = el('button', 'btn', 'Menu');
  menu.addEventListener('click', () => window.__kataRantai.menu());
  form.append(input, send, hint, menu);
  wrap.appendChild(form);
  const msg = el('p', 'message ' + state.messageKind, state.message || ' ');
  wrap.appendChild(msg);
  // Rantai yang terlihat: 6 kata terakhir dari rantai level.
  const chain = el('div', 'chain');
  chain.appendChild(el('span', 'chain-label', 'Rantai: '));
  const shown = state.levels.slice(0, state.levelIndex + 1).filter((l) => l.kind === 'ladder');
  const tail = shown.slice(-6).map((l) => l.start.toUpperCase());
  if (lv.kind === 'ladder') tail.push(lv.target.toUpperCase());
  chain.appendChild(el('span', '', tail.join(' → ')));
  wrap.appendChild(chain);
  wrap.appendChild(el('p', 'counts',
    CONFIG.levels + ' level · ' + UNIQUE_WORDS.length + ' kata · 3 mode · ' + ACHIEVEMENTS.length + ' pencapaian'));
  app.appendChild(wrap);
  const inp = app.querySelector('.guess');
  if (inp) inp.focus();
}

export function renderComplete(app, state) {
  app.innerHTML = '';
  const wrap = el('div', 'screen complete');
  wrap.appendChild(el('h1', 'title small', state.mode === 'timed' ? 'Waktu Habis!' : 'Rantai Selesai!'));
  const lines = [
    ['Skor akhir', String(state.score)],
    ['Level selesai', String(state.levelsDone)],
    ['Streak terbaik', String(state.bestStreak)],
    ['Anagram terpecahkan', String(state.anagramSolved)],
    ['Hint dipakai', String(state.hintsUsed)],
  ];
  for (const [k, v] of lines) {
    const row = el('div', 'score-row');
    row.appendChild(el('span', '', k));
    row.appendChild(el('strong', '', v));
    wrap.appendChild(row);
  }
  const best = loadBest();
  wrap.appendChild(el('p', 'counts', 'Skor terbaik ' + state.mode + ': ' + (best[state.mode] ?? state.score)));
  const ach = el('div', 'ach-list');
  ach.appendChild(el('h2', '', 'Pencapaian'));
  for (const a of achievementList(state)) {
    if (a.got) ach.appendChild(el('span', 'ach got', '★ ' + a.name + ' — ' + a.desc));
  }
  wrap.appendChild(ach);
  const again = el('button', 'btn primary big', 'Main Lagi');
  again.addEventListener('click', () => window.__kataRantai.start(state.mode));
  const menu = el('button', 'btn big', 'Menu');
  menu.addEventListener('click', () => window.__kataRantai.menu());
  wrap.appendChild(el('div', 'row-btns'));
  wrap.lastChild.append(again, menu);
  app.appendChild(wrap);
}
