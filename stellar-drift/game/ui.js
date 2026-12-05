// STELLAR DRIFT — DOM user interface.
// HUD numbers, discovery log, mission list, feats/medals and banners.
// All text is English; numbers are set as plain text.
import { MISSIONS } from './data.js';
import { FEATS, LEG_TARGETS } from './systems.js';

function el(id) {
  return document.getElementById(id);
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return 'T+' + String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

function setVital(id, barId, value, max) {
  const node = el(id);
  if (node) node.textContent = String(Math.max(0, Math.round(value ?? 0)));
  const bar = el(barId);
  if (bar) {
    const pct = Math.max(0, Math.min(100, ((value ?? 0) / (max || 100)) * 100));
    bar.style.width = pct + '%';
  }
  const wrap = node ? node.closest('.vital') : null;
  if (wrap) {
    const pct = ((value ?? 0) / (max || 100)) * 100;
    wrap.classList.toggle('low', pct < 25);
  }
}

export function updateHUD(state) {
  const ship = state.ship || {};
  setVital('hud-fuel', 'bar-fuel', ship.fuel, ship.maxFuel || 100);
  setVital('hud-hull', 'bar-hull', ship.hull, ship.maxHull || 100);
  setVital('hud-oxygen', 'bar-oxygen', ship.oxygen, 100);
  setVital('hud-crew', 'bar-crew', ship.crew, 10);
  setVital('hud-credits', 'bar-credits', ship.credits, 5000);

  const mode = el('mode-label');
  if (mode) {
    const m = (state.mode || 'story').toUpperCase();
    mode.textContent = m === 'FREE' ? 'FREE EXPLORE' : m === 'DAILY' ? 'DAILY RUN' : 'STORY';
  }
  const leg = el('leg-label');
  if (leg) leg.textContent = 'LEG ' + (state.leg || 1) + ' / 7';
  const time = el('time-label');
  if (time) time.textContent = fmtTime(state.time);
  const found = el('discovered-count');
  if (found) found.textContent = (state.discovered ? state.discovered.length : 0) + ' / 24 found';
  const sys = el('system-label');
  if (sys) sys.textContent = 'System: ' + (state.currentSystem || '—');

  const fc = el('feats-count');
  if (fc) {
    fc.textContent =
      (state.feats ? state.feats.length : 0) + ' feats · ' +
      (state.medals ? state.medals.length : 0) + ' medals';
  }
  const fl = el('feats-list');
  if (fl && state.feats) {
    fl.innerHTML = '';
    for (const f of state.feats.slice(-8)) {
      const li = document.createElement('li');
      const def = (FEATS || []).find((x) => x.id === f);
      li.textContent = '★ ' + (def ? def.name : f);
      fl.appendChild(li);
    }
  }
  const next = el('next-leg');
  if (next) {
    // Enabled when the ship has arrived at the current leg's target system.
    // (Missions carry no leg field, so the old per-leg check could never pass.)
    const target = LEG_TARGETS[(state.leg || 1) - 1];
    next.disabled = !(state.mode === 'story' && state.currentSystem === target);
  }
}

export function addLog(state, text, kind) {
  if (state.log) state.log.push(text);
  const list = el('log-list');
  if (!list) return;
  const li = document.createElement('li');
  if (kind) li.classList.add(kind);
  const t = document.createElement('span');
  t.className = 'log-time';
  t.textContent = fmtTime(state.time);
  li.appendChild(t);
  li.appendChild(document.createTextNode(text));
  list.appendChild(li);
  while (list.children.length > 40) list.removeChild(list.firstChild);
  list.scrollTop = list.scrollHeight;
}

let bannerTimer = null;
export function showBanner(text) {
  const b = el('banner');
  if (!b) return;
  b.textContent = text;
  b.classList.add('show');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove('show'), 2400);
}

export function showMissionList(state) {
  const list = el('missions-list');
  if (!list) return;
  const done = new Set(state.missionsDone || []);
  list.innerHTML = '';
  const firstUndone = (MISSIONS || []).find((mm) => !done.has(mm.id));
  for (const m of MISSIONS || []) {
    const li = document.createElement('li');
    const isDone = done.has(m.id);
    const isActive = !isDone && firstUndone && m.id === firstUndone.id;
    li.className = isDone ? 'done' : isActive ? 'active' : '';
    const mark = isDone ? '✓ ' : isActive ? '▸ ' : '· ';
    li.textContent = mark + (m.title || m.id) + (m.reward ? '  +' + m.reward + ' cr' : '');
    li.title = m.description || '';
    list.appendChild(li);
  }
  const mc = el('missions-count');
  if (mc) mc.textContent = done.size + ' / ' + (MISSIONS || []).length;
}

export function setModeScreen(mode) {
  const menu = el('menu');
  const end = el('end-screen');
  if (mode === 'menu') {
    if (menu) menu.classList.remove('hidden');
    if (end) end.classList.add('hidden');
  } else if (mode === 'playing') {
    if (menu) menu.classList.add('hidden');
    if (end) end.classList.add('hidden');
  } else if (mode === 'end') {
    if (end) end.classList.remove('hidden');
  }
}
