// STELLAR DRIFT — entry point.
// Game loop, keyboard + mouse input, mode screens, win / lose flow.
// Imports data + systems (MEKANIK) and render + ui (TAMPILAN).
import {
  PLANETS,
  STAR_SYSTEMS,
  SHIP_CLASSES,
  MISSIONS,
  UPGRADES,
} from './data.js';
import {
  createState,
  update,
  slingshot,
  scan,
  dock,
  checkFeats,
  nextLeg,
  enterSystem,
  buyUpgrade,
  FEATS,
} from './systems.js';
import { drawScene, drawMinimap } from './render.js';
import {
  updateHUD,
  addLog,
  showBanner,
  showMissionList,
  setModeScreen,
} from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const minimapCtx = minimap ? minimap.getContext('2d') : null;

const camera = { x: 0, y: 0, zoom: 1 };
let state = null;
let running = false;
let selectedMode = 'story';
let selectedShip = (SHIP_CLASSES && SHIP_CLASSES[0] && SHIP_CLASSES[0].id) || 'scout';
let lastTime = 0;
let minimapTick = 0;

const keys = new Set();
const input = { thrust: false, left: false, right: false, brake: false, scan: false, targetX: null, targetY: null };

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dailySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function nearestPlanet(wx, wy, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of PLANETS || []) {
    const dx = (p.x ?? 0) - wx;
    const dy = (p.y ?? 0) - wy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function toWorld(cx, cy) {
  const rect = canvas.getBoundingClientRect();
  const px = ((cx - rect.left) / rect.width) * canvas.width;
  const py = ((cy - rect.top) / rect.height) * canvas.height;
  return {
    x: camera.x + (px - canvas.width / 2) / camera.zoom,
    y: camera.y + (py - canvas.height / 2) / camera.zoom,
  };
}

function startGame() {
  state = createState(selectedShip, selectedMode);
  if (selectedMode === 'daily') {
    const rnd = mulberry32(dailySeed());
    const sys = (STAR_SYSTEMS || [])[Math.floor(rnd() * (STAR_SYSTEMS || []).length)];
    if (sys) {
      state.currentSystem = sys.id;
      state.ship.x = sys.x;
      state.ship.y = sys.y;
    }
    state.dailySeed = dailySeed();
  }
  state.log = [];
  running = true;
  lastTime = performance.now();
  setModeScreen('playing');
  showMissionList(state);
  updateHUD(state);
  addLog(state, 'Launch confirmed. Chart the drift, captain.', 'found');
  addLog(state, 'Slingshot past a planet: closer pass, more fuel — more hull risk.');
  showBanner('LEG 1 — DEPARTURE');
  requestAnimationFrame(loop);
}

function endGame(won, title, text) {
  running = false;
  const t = document.getElementById('end-title');
  const x = document.getElementById('end-text');
  const s = document.getElementById('end-stats');
  if (t) t.textContent = title;
  if (x) x.textContent = text;
  if (s && state) {
    s.textContent =
      'Legs ' + (state.leg || 1) + '/7 · ' +
      (state.discovered ? state.discovered.length : 0) + ' planets found · ' +
      (state.missionsDone ? state.missionsDone.length : 0) + ' missions · ' +
      (state.feats ? state.feats.length : 0) + ' feats · ' +
      (state.medals ? state.medals.length : 0) + ' medals';
  }
  setModeScreen('end');
  if (won) showBanner('HOMECOMING — YOU MADE IT');
}

function loop(now) {
  if (!running || !state) return;
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  input.thrust = keys.has('KeyW') || keys.has('ArrowUp');
  input.left = keys.has('KeyA') || keys.has('ArrowLeft');
  input.right = keys.has('KeyD') || keys.has('ArrowRight');
  input.brake = keys.has('Space');

  update(state, input, dt);
  if (state.ship) state.ship.thrusting = input.thrust;

  // Entering a star system: the ship's position decides the current one.
  // Without this the story arc can never advance past leg 1.
  const nearSys = (STAR_SYSTEMS || []).find((s) => Math.hypot((s.x ?? 0) - (state.ship.x ?? 0), (s.y ?? 0) - (state.ship.y ?? 0)) < 130);
  if (nearSys && nearSys.id !== state.currentSystem) enterSystem(state, nearSys.id);

  // Feats: announce any newly earned feat.
  const before = (state.feats || []).length;
  checkFeats(state);
  const after = (state.feats || []).length;
  if (after > before) {
    const fid = state.feats[after - 1];
    const fdef = (FEATS || []).find((x) => x.id === fid);
    const fname = fdef ? fdef.name : fid;
    showBanner('FEAT — ' + fname);
    addLog(state, 'Feat earned: ' + fname, 'found');
  }

  // Win: Story arc finished (leg 7 complete and boss defeated).
  if (state.won) {
    endGame(true, 'HOMECOMING', 'Seven legs, one long drift home. The chart is complete — every world logged, every crew member home.');
    return;
  }

  // Lose: a vital hits zero.
  const ship = state.ship || {};
  if ((ship.hull ?? 100) <= 0) {
    endGame(false, 'HULL LOST', 'The hull gave out in the dark. The drift keeps the wreck — fly again, captain.');
    return;
  }
  if ((ship.fuel ?? 100) <= 0) {
    endGame(false, 'OUT OF FUEL', 'The tanks ran dry between stars. Next time, slingshot closer — fuel is free if you dare.');
    return;
  }
  if ((ship.oxygen ?? 100) <= 0) {
    endGame(false, 'OUT OF OXYGEN', 'The air ran out before the stars did. Watch the oxygen gauge on long legs.');
    return;
  }

  // Camera follows the ship with a gentle ease.
  camera.x += ((ship.x ?? 0) - camera.x) * 0.12;
  camera.y += ((ship.y ?? 0) - camera.y) * 0.12;

  drawScene(canvas, ctx, state, camera);
  minimapTick += dt;
  if (minimap && minimapCtx && minimapTick > 0.2) {
    minimapTick = 0;
    drawMinimap(minimap, minimapCtx, state);
  }
  updateHUD(state);
  showMissionList(state);

  requestAnimationFrame(loop);
}

// ---------- input: keyboard ----------
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  if (!running || !state) return;
  if (e.repeat) return;
  keys.add(e.code);

  if (e.code === 'KeyM') {
    const w = document.getElementById('minimap-wrap');
    if (w) w.classList.toggle('enlarged');
  }
  if (e.code === 'KeyE') {
    const ship = state.ship || {};
    const near = nearestPlanet(ship.x ?? 0, ship.y ?? 0, 90);
    if (near) {
      const mined = dock(state, near.id);
      if (mined) {
        showBanner('DOCKED — ' + (near.name || 'PLANET'));
        addLog(state, 'Docked at ' + (near.name || 'planet') + '. Mined: ' + mined.join(', ') + '.', 'found');
      } else {
        const scanned = scan(state, near.id);
        if (scanned) {
          showBanner('SCANNED — ' + (near.name || 'PLANET'));
          addLog(state, 'Scanned ' + (near.name || 'planet') + ': ' + (near.fact || 'data logged.'), 'found');
        } else {
          addLog(state, 'Too far to dock at ' + (near.name || 'planet') + '. Fly closer.');
        }
      }
    } else {
      const near2 = nearestPlanet(ship.x ?? 0, ship.y ?? 0, 320);
      if (near2) {
        scan(state, near2.id);
        showBanner('SCANNED — ' + (near2.name || 'PLANET'));
        addLog(state, 'Scanned ' + (near2.name || 'planet') + ': ' + (near2.fact || 'data logged.'), 'found');
      } else {
        addLog(state, 'Scan found nothing in range. Fly closer to a world.');
      }
    }
    showMissionList(state);
  }
  if (e.code === 'KeyU') {
    const next = (UPGRADES || []).find((u) => !(state.upgrades || []).includes(u.id) && (state.ship.credits ?? 0) >= u.cost);
    if (next && buyUpgrade(state, next.id)) {
      showBanner('UPGRADE — ' + next.name);
      addLog(state, 'Installed upgrade: ' + next.name + ' (' + next.description + ')', 'found');
    } else {
      addLog(state, 'No affordable upgrade right now. Earn credits from missions.');
    }
    updateHUD(state);
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

// ---------- input: mouse (click = set course / slingshot) ----------
canvas.addEventListener('click', (e) => {
  if (!running || !state) return;
  const w = toWorld(e.clientX, e.clientY);
  input.targetX = w.x;
  input.targetY = w.y;
  if (state.ship) {
    state.ship.targetX = w.x;
    state.ship.targetY = w.y;
  }
  const near = nearestPlanet(w.x, w.y, 130);
  if (near) {
    const before = (state.ship || {}).fuel ?? 0;
    const result = slingshot(state, near);
    if (result && result.type === 'assist') {
      const gained = Math.round(((state.ship || {}).fuel ?? 0) - before);
      showBanner('SLINGSHOT — ' + (near.name || 'PLANET') + (gained > 0 ? '  +' + gained + ' FUEL' : ''));
      addLog(state, 'Slingshot past ' + (near.name || 'planet') + ': gravity stole speed, fuel gained, hull strained.', 'found');
    } else if (result && result.type === 'scrape') {
      showBanner('TOO CLOSE — HULL -' + result.damage);
      addLog(state, 'Scraped ' + (near.name || 'planet') + ' too close. Hull -' + result.damage + '.', 'warn');
    } else {
      addLog(state, 'Slingshot needs a closer pass by ' + (near.name || 'planet') + '.');
    }
  } else {
    addLog(state, 'Course set. Hold W to thrust toward the marker.');
  }
});

// ---------- menu wiring ----------
function buildShipButtons() {
  const wrap = document.getElementById('ship-buttons');
  if (!wrap) return;
  wrap.innerHTML = '';
  for (const c of SHIP_CLASSES || []) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice' + (c.id === selectedShip ? ' selected' : '');
    b.dataset.ship = c.id;
    b.textContent = c.name || c.id;
    const sub = document.createElement('span');
    sub.textContent = c.description || '';
    b.innerHTML = '';
    b.appendChild(document.createTextNode(c.name || c.id));
    b.appendChild(sub);
    b.addEventListener('click', () => {
      selectedShip = c.id;
      wrap.querySelectorAll('.choice').forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected');
    });
    wrap.appendChild(b);
  }
}

document.querySelectorAll('#mode-buttons .choice').forEach((b) => {
  b.addEventListener('click', () => {
    selectedMode = b.dataset.mode || 'story';
    document.querySelectorAll('#mode-buttons .choice').forEach((x) => x.classList.remove('selected'));
    b.classList.add('selected');
  });
});

const startBtn = document.getElementById('start-btn');
if (startBtn) startBtn.addEventListener('click', startGame);

const restartBtn = document.getElementById('restart-btn');
if (restartBtn) {
  restartBtn.addEventListener('click', () => {
    setModeScreen('menu');
    buildShipButtons();
  });
}

const nextBtn = document.getElementById('next-leg');
if (nextBtn) {
  nextBtn.addEventListener('click', () => {
    if (!state || state.mode !== 'story') return;
    const legBefore = state.leg || 1;
    nextLeg(state);
    if ((state.leg || 1) > legBefore) {
      showBanner('LEG ' + state.leg + ' — ' + (state.leg === 7 ? 'FINAL APPROACH' : 'NEW COURSE'));
      addLog(state, 'Leg ' + state.leg + ' begins. The chart grows stranger.', 'found');
      showMissionList(state);
    } else if (state.bossDefeated && (state.leg || 1) === 7) {
      showBanner('THE WARDEN BEATEN — FLY HOME TO SOL');
      addLog(state, 'The Warden is beaten. Fly home to Sol to finish the journey.', 'found');
    }
  });
}

buildShipButtons();
setModeScreen('menu');
