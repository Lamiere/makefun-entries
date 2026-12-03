// main.js — one job: run the game. State machine (menu -> race -> finish),
// input, race setup, championship points, upgrades, achievements, best
// times, HUD updates and the frame loop. Everything else lives in its module.
import { GAME_TITLE, TRACKS, CAR_CLASSES, MODES, CHAMP_POINTS, UPGRADES, ACHIEVEMENTS, RIVALS, FIELD_SIZE, clamp, fmtTime, seededRandom, angleDiff } from './config.js';
import { Track } from './tracks.js';
import { Car } from './car.js';
import { AiDriver } from './ai.js';
import { surfaceAt, hazardsAt, updateLap, updatePositions, collideCars } from './physics.js';
import { Renderer } from './render.js';
import { SoundEngine } from './audio.js';
import { parseShot, setupRaceShot, setupFinishShot, markShotReady } from './shots.js';

const SAVE_KEY = 'velocity-rush-save-v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* storage unavailable */ }
  return { best: {}, coins: 0, upgrades: { engine: 0, tires: 0, nitro: 0 }, achievements: [], wins: 0, champWins: 0, races: 0, driftMs: 0, totalCoins: 0 };
}
function storeSave(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

class Game {
  constructor() {
    this.save = loadSave();
    this.sound = new SoundEngine();
    this.canvas = document.getElementById('game');
    this.minimap = document.getElementById('minimap');
    this.renderer = new Renderer(this.canvas, this.minimap);
    this.state = 'menu'; // menu | selecting | racing | paused | finished
    this.mode = 'quick';
    this.trackIdx = 0;
    this.carIdx = 0;
    this.track = new Track(TRACKS[0]);
    this.cars = [];
    this.drivers = [];
    this.player = null;
    this.zoom = 0.85;
    this.countdown = 0;
    this.countdownShown = '';
    this.raceClock = 0;
    this.champ = null; // { round, points: Map name->pts, results: [] }
    this.hazardState = new Map();
    this.keys = {};
    this.events = [];
    this.frames = 0;
    this.hudVisible = false;
    this.finishResults = null;
    this.finishTimer = 0;
    this.winStreak = 0;
    this.lastGainCheck = 0;
    this.shot = parseShot();
    this.bindInput();
    this.buildMenus();
    this.showMenu();
    window.__game = this;
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  // ---------- setup ----------
  buildCar(classIdx, isPlayer, name, color, dark, number) {
    const cls = CAR_CLASSES[classIdx];
    const up = this.save.upgrades;
    const eng = UPGRADES[0].levels[up.engine];
    const tir = UPGRADES[1].levels[up.tires];
    const nit = UPGRADES[2].levels[up.nitro];
    return new Car({
      name, color, dark, number, isPlayer,
      topSpeed: cls.topSpeed + (isPlayer ? eng.topSpeed : 0),
      accel: cls.accel + (isPlayer ? eng.accel : 0),
      grip: Math.min(0.98, cls.grip + (isPlayer ? tir.grip : 0)),
      steer: cls.steer + (isPlayer ? tir.steer : 0),
      nitro: cls.nitro + (isPlayer ? nit.nitro : 0),
    });
  }

  startRace(mode, trackIdx, carIdx) {
    this.mode = mode;
    this.trackIdx = trackIdx;
    this.carIdx = carIdx;
    this.track = new Track(TRACKS[trackIdx]);
    this.cars = [];
    this.drivers = [];
    this.hazardState = new Map();
    this.events = [];
    const isTrial = mode === 'trial';
    const field = isTrial ? 1 : FIELD_SIZE;
    const start = this.track.samples[0];
    const heading = Math.atan2(start.ty, start.tx);
    // Grid: two columns behind the line, staggered.
    for (let i = 0; i < field; i++) {
      const isPlayer = i === 0;
      let car;
      if (isPlayer) {
        const cls = CAR_CLASSES[carIdx];
        car = this.buildCar(carIdx, true, 'YOU', cls.color, cls.dark, 1);
      } else {
        const rival = RIVALS[i - 1];
        const clsIdx = (i + carIdx) % CAR_CLASSES.length;
        const cls = CAR_CLASSES[clsIdx];
        car = this.buildCar(clsIdx, false, rival.name, rival.color, cls.dark, i + 1);
      }
      const row = Math.floor(i / 2);
      const col = i % 2;
      const back = 50 + row * 55;
      const lat = (col === 0 ? -32 : 32);
      const gx = start.x - start.tx * back + start.nx * lat;
      const gy = start.y - start.ty * back + start.ny * lat;
      car.placeAt(gx, gy, heading);
      car.sampleIdx = 0;
      car._prevIdx = 0;
      this.cars.push(car);
      if (!isPlayer) {
        this.drivers.push(new AiDriver(car, this.track, {
          skill: 0.82 + (i % 3) * 0.05,
          lateral: (i % 2 ? -1 : 1) * (10 + (i * 7) % 30),
          wobble: 0.4 + (i % 3) * 0.3,
        }));
      }
    }
    this.player = this.cars[0];
    this.state = 'racing';
    this.countdown = 3.6;
    this.countdownShown = '';
    this.raceClock = 0;
    this.finishResults = null;
    this.finishTimer = 0;
    this.renderer.snapTo(this.player.x, this.player.y);
    this.zoom = this.shot ? 0.62 : 0.85;
    this.hudVisible = true;
    this.showScreen('race');
    this.sound.resume();
    this.sound.startEngine();
    this.updateHud();
  }

  startChampionship() {
    this.champ = { round: 0, points: {}, results: [] };
    for (const c of ['YOU', ...RIVALS.map((r) => r.name)]) this.champ.points[c] = 0;
    this.startRace('champ', 0, this.carIdx);
  }

  // ---------- input ----------
  bindInput() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'KeyP' && this.state === 'racing') this.togglePause();
      if (e.code === 'KeyM') { this.sound.muted = !this.sound.muted; }
      if (e.code === 'Enter' && this.state === 'menu') this.startRace('quick', this.trackIdx, this.carIdx);
      if (e.code === 'Escape' && this.state === 'racing') this.togglePause();
      this.sound.resume();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('pointerdown', () => this.sound.resume(), { once: true });
    document.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', () => this.handleAction(el.dataset.action, el.dataset));
    });
  }

  handleAction(action, data) {
    this.sound.resume();
    if (action === 'quick') this.startRace('quick', this.trackIdx, this.carIdx);
    else if (action === 'champ') this.startChampionship();
    else if (action === 'trial') this.startRace('trial', this.trackIdx, this.carIdx);
    else if (action === 'track') { this.trackIdx = Number(data.idx); this.buildMenus(); }
    else if (action === 'car') { this.carIdx = Number(data.idx); this.buildMenus(); }
    else if (action === 'upgrade') this.buyUpgrade(data.id);
    else if (action === 'menu') this.showMenu();
    else if (action === 'next-champ') this.nextChampRace();
    else if (action === 'retry') this.startRace(this.mode, this.trackIdx, this.carIdx);
    else if (action === 'resume') this.togglePause();
    else if (action === 'mute') { this.sound.muted = !this.sound.muted; this.buildMenus(); }
  }

  buyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    const lvl = this.save.upgrades[id];
    if (lvl >= 2) return;
    const cost = up.levels[lvl + 1].cost;
    if (this.save.coins < cost) return;
    this.save.coins -= cost;
    this.save.upgrades[id] = lvl + 1;
    storeSave(this.save);
    this.buildMenus();
  }

  togglePause() {
    if (this.state === 'racing') { this.state = 'paused'; this.showScreen('pause'); }
    else if (this.state === 'paused') { this.state = 'racing'; this.showScreen('race'); }
  }

  // ---------- menus ----------
  buildMenus() {
    const trackList = document.getElementById('track-list');
    trackList.innerHTML = TRACKS.map((t, i) => `
      <button class="track-card ${i === this.trackIdx ? 'sel' : ''}" data-action="track" data-idx="${i}">
        <b>${t.name}</b><span>${t.surface} · ${t.laps} laps</span><span class="muted">${t.desc}</span>
      </button>`).join('');
    const carList = document.getElementById('car-list');
    carList.innerHTML = CAR_CLASSES.map((c, i) => `
      <button class="car-card ${i === this.carIdx ? 'sel' : ''}" data-action="car" data-idx="${i}">
        <span class="swatch" style="background:${c.color}"></span><b>${c.name}</b>
        <span>Top ${c.topSpeed} · Grip ${Math.round(c.grip * 100)}%</span><span class="muted">${c.desc}</span>
      </button>`).join('');
    const upEl = document.getElementById('upgrade-list');
    upEl.innerHTML = UPGRADES.map((u) => {
      const lvl = this.save.upgrades[u.id];
      const next = lvl < 2 ? u.levels[lvl + 1] : null;
      return `<div class="up-row"><b>${u.name}</b><span>Lv ${lvl}/2</span>
        ${next ? `<button data-action="upgrade" data-id="${u.id}" ${this.save.coins < next.cost ? 'disabled' : ''}>Upgrade · ${next.cost} coins</button>` : '<span class="muted">MAX</span>'}</div>`;
    }).join('');
    document.getElementById('coins').textContent = this.save.coins;
    document.getElementById('mute-btn').textContent = this.sound.muted ? 'Sound: OFF' : 'Sound: ON';
    document.querySelectorAll('#menu [data-action]').forEach((el) => {
      if (!el._bound) { el._bound = true; el.addEventListener('click', () => this.handleAction(el.dataset.action, el.dataset)); }
    });
    // Best times table
    const bestEl = document.getElementById('best-times');
    bestEl.innerHTML = TRACKS.map((t) => {
      const b = this.save.best[t.id];
      return `<div class="best-row"><span>${t.name}</span><b>${b ? fmtTime(b) : '--:--.---'}</b></div>`;
    }).join('');
    const achEl = document.getElementById('ach-list');
    achEl.innerHTML = ACHIEVEMENTS.map((a) => {
      const got = this.save.achievements.includes(a.id);
      return `<div class="ach ${got ? 'got' : ''}"><b>${got ? '★ ' : '☆ '}${a.name}</b><span>${a.desc}</span></div>`;
    }).join('');
  }

  showMenu() {
    this.state = 'menu';
    this.sound.stopEngine();
    this.showScreen('menu');
    this.buildMenus();
    // Menu backdrop: idle camera drifting over the selected track.
    this.track = new Track(TRACKS[this.trackIdx]);
    this.cars = [];
    const s = this.track.samples[Math.floor(this.track.count * 0.3)];
    this.renderer.snapTo(s.x, s.y);
    this.zoom = 0.55;
  }

  showScreen(name) {
    for (const id of ['menu', 'race', 'pause', 'finish']) {
      const el = document.getElementById('screen-' + id);
      if (el) el.classList.toggle('hidden', id !== name);
    }
    document.getElementById('hud').classList.toggle('hidden', name !== 'race' && name !== 'finish');
  }

  // ---------- race loop ----------
  playerInput() {
    const k = this.keys;
    const steer = (k.ArrowLeft || k.KeyA ? -1 : 0) + (k.ArrowRight || k.KeyD ? 1 : 0);
    const throttle = (k.ArrowUp || k.KeyW) ? 1 : 0;
    const brake = (k.ArrowDown || k.KeyS) ? 1 : 0;
    const nitro = !!(k.Space || k.ShiftLeft);
    return { throttle, brake, steer, nitro };
  }

  // Autopilot: same lookahead steering as the AI. Used only for the
  // deterministic race screenshot scene, so the shot stays a live race
  // (player at speed, field racing) instead of a coasting car.
  autopilotInput() {
    const p = this.player, t = this.track;
    const look = (p.sampleIdx + Math.floor(10 + p.speed * 0.05)) % t.count;
    const s = t.samples[look];
    const steer = clamp(angleDiff(Math.atan2(s.y - p.y, s.x - p.x), p.heading) * 2.2, -1, 1);
    let mt = 0;
    for (let k = 4; k <= 40; k += 4) mt = Math.max(mt, t.samples[(p.sampleIdx + k) % t.count].turn);
    const target = mt > 0.05 ? Math.max(170, 430 - mt * 900) : 9999;
    return {
      throttle: p.speed < target ? 1 : 0.2,
      brake: p.speed > target + 40 ? 1 : 0,
      steer,
      nitro: mt < 0.03 && p.speed > 200,
    };
  }

  updateRace(dt) {
    if (this.countdown > 0) {
      this.countdown -= dt;
      const n = Math.ceil(this.countdown - 0.6);
      const label = this.countdown > 0.6 ? String(Math.max(1, n)) : 'GO!';
      if (label !== this.countdownShown) {
        this.countdownShown = label;
        document.getElementById('banner').textContent = label;
        document.getElementById('banner').classList.remove('hidden');
        this.sound.countdownBeep(label === 'GO!');
        if (label === 'GO!') setTimeout(() => document.getElementById('banner').classList.add('hidden'), 700);
      }
      if (this.countdown <= 0) this.countdown = 0;
      // Hold the field during countdown.
      this.renderer.follow(this.player.x, this.player.y, this.zoom, dt);
      return;
    }
    this.raceClock += dt;
    const playerProgress = this.player.totalProgress;
    // AI inputs
    const inputs = new Map();
    for (const d of this.drivers) inputs.set(d.car, d.drive(playerProgress, dt));
    const manual = this.playerInput();
    const shotAuto = this.shot && this.shot.shot === 'race' && !manual.throttle && !manual.brake && manual.steer === 0 && !manual.nitro;
    inputs.set(this.player, shotAuto ? this.autopilotInput() : manual);
    for (const car of this.cars) {
      if (car.finished) continue;
      car.raceTime += dt * 1000;
      const surf = surfaceAt(this.track, car);
      const input = inputs.get(car);
      // Test hook: scripted input drives the player via window.__drive
      const finalInput = car.isPlayer && window.__drive ? window.__drive : input;
      car.step(finalInput, surf, dt);
      if (!this.hazardState.has(car)) this.hazardState.set(car, { lastBoost: -1, lastOil: -1, lastBarrier: -1 });
      const hs = this.hazardState.get(car);
      hs.events = this.events;
      hazardsAt(this.track, car, hs);
      if (car.skid > 0.5) {
        this.renderer.addSkid(car.x - Math.cos(car.heading) * 18, car.y - Math.sin(car.heading) * 18, car.heading);
      }
      if (car.nitroActive) {
        this.renderer.addParticle({ x: car.x - Math.cos(car.heading) * 24, y: car.y - Math.sin(car.heading) * 24, vx: -Math.cos(car.heading) * 60, vy: -Math.sin(car.heading) * 60, life: 0.5, color: '#22d3ee', size: 5 });
      }
      const res = updateLap(this.track, car, this.track.laps);
      if (res === 'lap' && car.isPlayer) {
        this.sound.lapBeep();
        if (!car.offroadThisLap) this.unlock('clean-lap');
      }
      if (res === 'finish') this.onCarFinish(car);
    }
    updatePositions(this.track, this.cars);
    collideCars(this.cars);
    // Drift / speed achievements
    if (this.player.kmh() >= 300) this.unlock('speedster');
    this.save.driftMs += this.player.skid > 0.5 ? dt * 1000 : 0;
    if (this.save.driftMs > 5000) this.unlock('drifter');
    // Overtaker: places gained within the current lap
    const gained = this.player.lapStartPosition - this.player.position;
    if (gained >= 3) this.unlock('overtaker');
    // Sound
    this.sound.setEngine(this.player.speed / this.player.topSpeed, this.player.nitroActive);
    // Camera
    this.renderer.follow(this.player.x, this.player.y, this.zoom, dt);
    // Events (crash sounds)
    for (const ev of this.events) {
      if (ev.type === 'boost') this.sound.boostWhoosh();
      if (ev.type === 'oil' || ev.type === 'barrier') this.sound.crashThud();
    }
    this.events = [];
    // Finish: player done -> show results after the field or a timeout.
    if (this.player.finished && this.state === 'racing') {
      this.finishTimer += dt;
      const allDone = this.cars.every((c) => c.finished);
      if (allDone || this.finishTimer > 9) this.showFinish();
    }
    this.updateHud();
  }

  onCarFinish(car) {
    if (car.isPlayer) {
      this.sound.fanfare();
      this.save.races++;
      const t = this.track.id;
      if (!this.save.best[t] || car.finishMs < this.save.best[t]) this.save.best[t] = car.finishMs;
      if (car.bestLapMs && (!this.save.best[t + '-lap'] || car.bestLapMs < this.save.best[t + '-lap'])) this.save.best[t + '-lap'] = car.bestLapMs;
    }
  }

  showFinish() {
    this.state = 'finished';
    this.sound.stopEngine();
    const sorted = [...this.cars].sort((a, b) => (a.finishMs || 1e12) - (b.finishMs || 1e12));
    this.finishResults = sorted.map((c) => ({ car: c, ms: c.finishMs }));
    const playerPos = sorted.indexOf(this.player) + 1;
    // Coins + achievements
    const coinsEarned = playerPos === 1 ? 150 : playerPos === 2 ? 100 : playerPos === 3 ? 70 : 40;
    this.save.coins += coinsEarned;
    this.save.totalCoins += coinsEarned;
    if (playerPos === 1) {
      this.save.wins++;
      this.winStreak++;
      this.unlock('first-win');
      if (this.winStreak >= 3) this.unlock('hat-trick');
    } else this.winStreak = 0;
    if (this.save.totalCoins >= 500) this.unlock('collector');
    if (this.mode === 'champ') {
      sorted.forEach((c, i) => { this.champ.points[c.name] += CHAMP_POINTS[i]; });
      this.champ.results.push({ track: this.track.name, order: sorted.map((c) => c.name) });
    }
    storeSave(this.save);
    // Results panel
    document.getElementById('finish-title').textContent =
      this.mode === 'trial' ? 'Time Trial Complete' : playerPos === 1 ? 'YOU WIN!' : `Finished P${playerPos}`;
    document.getElementById('finish-sub').textContent =
      `${this.track.name} · ${this.mode === 'trial' ? 'Best lap ' + fmtTime(this.player.bestLapMs) : 'Total ' + fmtTime(this.player.finishMs)} · +${coinsEarned} coins`;
    const rows = sorted.map((c, i) => `
      <div class="result-row ${c.isPlayer ? 'me' : ''}">
        <span class="pos">P${i + 1}</span><span class="dot" style="background:${c.color}"></span>
        <b>${c.name}</b><span>${c.isPlayer ? CAR_CLASSES[this.carIdx].name : ''}</span>
        <b>${c.finishMs ? fmtTime(c.finishMs) : 'DNF'}</b>
      </div>`).join('');
    document.getElementById('finish-results').innerHTML = rows;
    if (this.mode === 'champ') {
      const standings = Object.entries(this.champ.points).sort((a, b) => b[1] - a[1]);
      document.getElementById('champ-table').innerHTML =
        '<h3>Championship — after ' + this.champ.results.length + ' of 6 races</h3>' +
        standings.map(([n, p], i) => `<div class="result-row ${n === 'YOU' ? 'me' : ''}"><span class="pos">${i + 1}</span><b>${n}</b><b>${p} pts</b></div>`).join('');
      document.getElementById('champ-table').classList.remove('hidden');
      document.getElementById('btn-next-champ').classList.toggle('hidden', this.champ.round >= 5);
      if (this.champ.round >= 5) {
        const champWinner = standings[0][0];
        document.getElementById('finish-title').textContent = champWinner === 'YOU' ? 'CHAMPION!' : 'Championship over — ' + champWinner + ' wins';
        if (champWinner === 'YOU') { this.save.champWins++; this.unlock('champion'); storeSave(this.save); }
      }
    } else {
      document.getElementById('champ-table').classList.add('hidden');
      document.getElementById('btn-next-champ').classList.add('hidden');
    }
    this.showScreen('finish');
    this.hudVisible = true;
    this.updateHud();
  }

  nextChampRace() {
    this.champ.round++;
    this.startRace('champ', this.champ.round, this.carIdx);
  }

  unlock(id) {
    if (!this.save.achievements.includes(id)) {
      this.save.achievements.push(id);
      storeSave(this.save);
      const el = document.getElementById('toast');
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      el.textContent = 'Achievement unlocked: ' + a.name;
      el.classList.remove('hidden');
      setTimeout(() => el.classList.add('hidden'), 3000);
    }
  }

  updateHud() {
    if (!this.player) return;
    const p = this.player;
    document.getElementById('hud-pos').textContent = 'P' + p.position + '/' + this.cars.length;
    document.getElementById('hud-lap').textContent = 'LAP ' + Math.min(p.lap, this.track.laps) + '/' + this.track.laps;
    document.getElementById('hud-time').textContent = fmtTime(p.raceTime);
    document.getElementById('hud-best').textContent = 'BEST ' + fmtTime(this.save.best[this.track.id + '-lap'] || p.bestLapMs);
    document.getElementById('hud-speed').textContent = p.kmh();
    document.getElementById('hud-track').textContent = this.track.name + ' · ' + MODES.find((m) => m.id === this.mode).name;
    document.getElementById('hud-nitro-fill').style.width = Math.round((p.nitro / p.nitroMax) * 100) + '%';
    document.getElementById('hud-nitro-fill').classList.toggle('active', p.nitroActive);
    document.getElementById('hud-counts').textContent = '6 tracks · 4 cars · 3 modes · 7 AI rivals · ' + this.save.achievements.length + '/8 achievements';
  }

  // ---------- frame loop ----------
  loop(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    this.frames++;
    if (this.state === 'racing') {
      this.updateRace(dt);
      this.renderer.drawWorld(this.track, this.cars, this);
      this.renderer.drawMinimap(this.track, this.cars);
    } else if (this.state === 'menu') {
      // Idle backdrop: slow camera pan over the track.
      const s = this.track.samples[Math.floor((this.frames * 0.4) % this.track.count)];
      this.renderer.camX = s.x; this.renderer.camY = s.y; this.renderer.zoom = 0.55;
      this.renderer.drawWorld(this.track, [], this);
    } else if (this.state === 'finished') {
      this.renderer.drawWorld(this.track, this.cars, this);
      this.renderer.drawMinimap(this.track, this.cars);
    } else if (this.state === 'paused') {
      this.renderer.drawWorld(this.track, this.cars, this);
    }
    // Deterministic shots
    if (this.shot && !this._shotDone) {
      if (this.shot.shot === 'race' && this.frames >= 3) { this._shotDone = true; markShotReady(); }
      if (this.shot.shot === 'finish' && this.frames >= 3) { this._shotDone = true; markShotReady(); }
      if (this.shot.shot === 'menu' && this.frames >= 3) { this._shotDone = true; markShotReady(); }
    }
    requestAnimationFrame((tt) => this.loop(tt));
  }
}

// Boot: apply the shot scene (if any) after construction.
const game = new Game();
if (game.shot) {
  const seed = game.shot.seed;
  if (game.shot.shot === 'race') {
    const ti = game.shot.track ? TRACKS.findIndex((t) => t.id === game.shot.track) : 0;
    game.startRace('quick', ti >= 0 ? ti : 1, 0);
    setupRaceShot(game, seed);
  } else if (game.shot.shot === 'finish') {
    game.startRace('quick', 0, 0);
    setupFinishShot(game, seed);
  } else if (game.shot.shot === 'menu') {
    game.showMenu();
  }
  // Menu shot also needs the counts line visible in the HUD area.
  game.updateHud && game.player && game.updateHud();
}
