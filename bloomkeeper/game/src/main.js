// Bloomkeeper — entry point: game loop, input, day cycle and test hooks.
// Owns the mutable state; garden.js / pests.js / economy.js own the rules.
import {
  CANVAS_W, CANVAS_H, DAY_START_MIN, DAY_END_MIN, MIN_PER_REAL_MS,
  mulberry32, seasonOf, SEASONS,
} from './config.js';
import { PLANTS, plantById } from './plants.js';
import {
  newGarden, tillPlot, plantSeed, waterPlot, clearPlot, harvestPlot,
  advanceDay, countRipe,
} from './garden.js';
import { newPests, spawnPests, pestsAct, pestsSpread, shooPest } from './pests.js';
import {
  newEconomy, buySeed, buyUpgrade, sellAll, addXp, checkAchievements,
  achievementName,
} from './economy.js';
import { drawGame, hitTest } from './render.js';
import { sfx, setMuted } from './audio.js';
import { applyShot, newShotState } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7') >>> 0;
const shot = params.get('shot');
const rng = mulberry32(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const state = newShotState(seed);
state.rng = rng;

function log(msg) {
  state.log.push(msg);
  if (state.log.length > 40) state.log.shift();
}

function rollWeather() {
  const r = rng();
  state.weather = r < 0.6 ? 'Sunny' : r < 0.85 ? 'Cloudy' : 'Rainy';
  if (state.weather === 'Rainy') {
    for (const p of state.plots) if (p.tilled) p.watered = true;
    log('Rain overnight — every bed is watered for free.');
  }
}

function endDay() {
  const before = state.day;
  const res = advanceDay(state.plots, state, rng);
  const pestRes = pestsAct(state.pests, state.plots, state);
  pestsSpread(state.pests, state.plots, rng);
  state.day += 1;
  state.clockMin = DAY_START_MIN;
  if (state.upgrades.sprinkler) {
    for (const p of state.plots) if (p.tilled) p.watered = true;
    log('Sprinkler watered every bed this morning.');
  }
  rollWeather();
  const spawned = spawnPests(state.pests, state.plots, state, rng);
  if (res.grown > 0) log(`${res.grown} crops grew overnight.`);
  if (res.wilted > 0) log(`${res.wilted} crops wilted — water daily!`);
  if (res.died > 0) log(`${res.died} crops died. Clear them with the Shovel.`);
  if (pestRes.eaten > 0) log(`Pests ate ${pestRes.eaten} ripe crop(s).`);
  if (spawned > 0) log(`${spawned} pest(s) appeared in the beds.`);
  const season = seasonOf(state.day);
  const prevSeason = seasonOf(before);
  if (season !== prevSeason) {
    log(`A new season begins: ${season}! Out-of-season crops will wither.`);
    addXp(state, 10);
  }
  const earned = checkAchievements(state, state.plots);
  for (const id of earned) {
    log(`Achievement unlocked: ${achievementName(id)}!`);
    addXp(state, 15);
    sfx.levelup();
  }
  sfx.day();
}

function doPlotAction(index) {
  const p = state.plots[index];
  const tool = state.selectedTool;
  let res;
  if (tool === 'hoe') {
    res = tillPlot(state.plots, index);
    if (res.ok) { addXp(state, 1); sfx.plant(); }
  } else if (tool === 'water') {
    res = waterPlot(state.plots, index);
    if (res.ok) { addXp(state, 1); sfx.water(); }
  } else if (tool === 'shovel') {
    const hadWeed = p.weed;
    res = clearPlot(state.plots, index);
    if (res.ok) {
      if (hadWeed) state.stats.weedsPulled += 1;
      addXp(state, 1);
      sfx.shoo();
    }
  } else if (tool === 'spray') {
    const name = shooPest(state.pests, index);
    if (name) {
      state.stats.pestsShooed += 1;
      addXp(state, 3);
      sfx.shoo();
      res = { ok: true, msg: `${name} chased off!` };
    } else {
      res = { ok: false, msg: 'No pest on that bed.' };
    }
  } else if (tool === 'basket') {
    res = harvestPlot(state.plots, index, state);
    if (res.ok) {
      addXp(state, 5);
      sfx.harvest();
      checkAchievements(state, state.plots);
    }
  }
  if (res && res.ok) log(res.msg);
  else if (res) { log(res.msg); sfx.error(); }
  return res;
}

function plantWithSeed(index) {
  const plant = plantById(state.selectedSeed);
  if (!plant) return;
  const res = plantSeed(state.plots, index, plant, state);
  if (res.ok) {
    state.stats.planted += 1;
    addXp(state, 2);
    sfx.plant();
    checkAchievements(state, state.plots);
  } else {
    sfx.error();
  }
  log(res.msg);
}

function handleAction(action) {
  if (!action) return;
  if (state.title && action.kind !== 'start') return;
  switch (action.kind) {
    case 'start':
      state.title = false;
      log('Welcome to Bloomkeeper! Till a bed with the Hoe, then plant a seed.');
      sfx.day();
      break;
    case 'toggleShop':
      state.shopOpen = !state.shopOpen;
      break;
    case 'toggleSound':
      state.muted = !state.muted;
      setMuted(state.muted);
      break;
    case 'endDay':
      if (!state.shopOpen) endDay();
      break;
    case 'tool':
      state.selectedTool = action.tool;
      state.selectedSeed = null;
      break;
    case 'seed': {
      const plant = plantById(action.plant);
      if (state.level < plant.unlockLevel) {
        log(`${plant.name} unlocks at garden level ${plant.unlockLevel}.`);
        sfx.error();
        break;
      }
      state.selectedSeed = action.plant;
      state.selectedTool = 'hoe';
      break;
    }
    case 'plot':
      if (state.selectedSeed) plantWithSeed(action.index);
      else doPlotAction(action.index);
      break;
    case 'buySeed': {
      const res = buySeed(state, action.plant, 1);
      log(res.msg);
      if (res.ok) sfx.coin(); else sfx.error();
      break;
    }
    case 'buyUpgrade': {
      const res = buyUpgrade(state, action.item);
      log(res.msg);
      if (res.ok) sfx.coin(); else sfx.error();
      break;
    }
    case 'sellAll': {
      const res = sellAll(state);
      log(res.msg);
      if (res.ok) sfx.coin(); else sfx.error();
      break;
    }
    case 'shopBackground':
      break;
    default:
      break;
  }
}

canvas.addEventListener('click', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (CANVAS_W / rect.width);
  const y = (ev.clientY - rect.top) * (CANVAS_H / rect.height);
  handleAction(hitTest(state, x, y));
});

canvas.addEventListener('mousemove', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (CANVAS_W / rect.width);
  const y = (ev.clientY - rect.top) * (CANVAS_H / rect.height);
  const hit = hitTest(state, x, y);
  state.hover = hit && hit.kind === 'plot' ? hit.index : -1;
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  const tools = ['hoe', 'water', 'shovel', 'spray', 'basket'];
  if (k >= '1' && k <= '5') {
    state.selectedTool = tools[Number(k) - 1];
    state.selectedSeed = null;
  } else if (k === 'q') {
    state.shopOpen = !state.shopOpen;
  } else if (k === 'n' || k === ' ') {
    if (!state.title && !state.shopOpen) endDay();
    ev.preventDefault();
  } else if (k === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
  } else if (k === 'escape') {
    state.shopOpen = false;
  }
});

// --- Game loop: clock advances in real time; days end with N or the button.
let last = performance.now();
let frames = 0;
function loop(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!state.title && !state.shopOpen) {
    state.clockMin += dt * MIN_PER_REAL_MS;
    if (state.clockMin >= DAY_END_MIN) endDay();
  }
  drawGame(ctx, state);
  frames += 1;
  if (shot && frames === 3) window.__shotReady = true;
  requestAnimationFrame(loop);
}

// --- Deterministic shot scenes.
if (shot) {
  applyShot(state, shot, seed);
  if (shot === 'title') state.title = true;
}

// --- Test hooks (also used by the CDP playtest).
window.__game = {
  state,
  endDay,
  doPlotAction,
  plantWithSeed,
  handleAction,
  hitTest: (x, y) => hitTest(state, x, y),
};
window.render_game_to_text = function renderGameToText() {
  return JSON.stringify({
    day: state.day,
    season: seasonOf(state.day),
    clock: state.clockMin,
    coins: state.coins,
    level: state.level,
    xp: state.xp,
    planted: state.plots.filter((p) => p.crop).length,
    ripe: countRipe(state.plots),
    weeds: state.plots.filter((p) => p.weed).length,
    pests: state.pests.length,
    seeds: state.seeds,
    harvest: state.harvest,
    title: state.title,
  });
};
window.advanceTime = function advanceTime(ms) {
  // Deterministic step: advance the in-game clock by ms of real time.
  state.clockMin += ms * MIN_PER_REAL_MS;
  if (state.clockMin >= DAY_END_MIN) endDay();
};

requestAnimationFrame(loop);
