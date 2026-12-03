// Bloomkeeper — garden grid: plots, tilling, planting, watering, growth,
// weeds and the overnight simulation. Water and soil carry between days:
// a crop only grows on a day it was watered, and two dry days wilt it.
import { COLS, ROWS, clamp, seasonOf } from './config.js';
import { plantById } from './plants.js';

export function emptyPlot() {
  return {
    tilled: false, crop: null, progress: 0, watered: false,
    dryDays: 0, health: 100, weed: false, regrowing: false,
  };
}

export function newGarden() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push(emptyPlot());
  return plots;
}

export function plotAt(plots, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return plots[row * COLS + col];
}

export function colRowOf(index) {
  return { col: index % COLS, row: Math.floor(index / COLS) };
}

export function neighbors(index) {
  const { col, row } = colRowOf(index);
  const out = [];
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = col + dc;
    const r = row + dr;
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) out.push(r * COLS + c);
  }
  return out;
}

// --- Player actions. Each returns { ok, msg } for the log. ---
export function tillPlot(plots, index) {
  const p = plots[index];
  if (!p) return { ok: false, msg: 'No plot there.' };
  if (p.tilled) return { ok: false, msg: 'Already tilled.' };
  if (p.weed) return { ok: false, msg: 'Pull the weed first.' };
  p.tilled = true;
  return { ok: true, msg: 'Soil tilled.' };
}

export function plantSeed(plots, index, plant, state) {
  const p = plots[index];
  if (!p) return { ok: false, msg: 'No plot there.' };
  if (!p.tilled) return { ok: false, msg: 'Till the soil first (Hoe).' };
  if (p.crop) return { ok: false, msg: 'Something already grows here.' };
  if (p.weed) return { ok: false, msg: 'Pull the weed first.' };
  if ((state.seeds[plant.id] || 0) <= 0) {
    return { ok: false, msg: `No ${plant.name} seeds — buy some in the Shop.` };
  }
  if (!plant.seasons.includes(seasonOf(state.day))) {
    return { ok: false, msg: `${plant.name} is out of season now.` };
  }
  state.seeds[plant.id] -= 1;
  p.crop = plant.id;
  p.progress = 0;
  p.health = 100;
  p.dryDays = 0;
  p.regrowing = false;
  return { ok: true, msg: `${plant.name} planted.` };
}

export function waterPlot(plots, index) {
  const p = plots[index];
  if (!p) return { ok: false, msg: 'No plot there.' };
  if (!p.tilled) return { ok: false, msg: 'Nothing to water here.' };
  if (p.watered) return { ok: false, msg: 'Already watered today.' };
  p.watered = true;
  p.dryDays = 0;
  return { ok: true, msg: 'Watered.' };
}

export function clearPlot(plots, index) {
  const p = plots[index];
  if (!p) return { ok: false, msg: 'No plot there.' };
  if (p.weed) {
    p.weed = false;
    return { ok: true, msg: 'Weed pulled.' };
  }
  if (p.crop && p.health <= 0) {
    p.crop = null;
    p.progress = 0;
    p.health = 100;
    return { ok: true, msg: 'Dead plant cleared.' };
  }
  if (p.crop) return { ok: false, msg: 'That crop is alive — leave it be.' };
  if (p.tilled) {
    p.tilled = false;
    return { ok: true, msg: 'Plot cleared back to grass.' };
  }
  return { ok: false, msg: 'Nothing to clear.' };
}

export function harvestPlot(plots, index, state) {
  const p = plots[index];
  if (!p || !p.crop) return { ok: false, msg: 'Nothing to harvest here.' };
  const plant = plantById(p.crop);
  if (p.progress < 1) {
    return { ok: false, msg: `${plant.name} is not ripe yet.` };
  }
  const yieldCount = 1 + (state.upgrades.compost ? 1 : 0);
  state.harvest[plant.id] = (state.harvest[plant.id] || 0) + yieldCount;
  state.stats.harvested += yieldCount;
  if (plant.regrowDays > 0) {
    p.progress = 0.45; // regrowing bush, fruits again in regrowDays
    p.regrowing = true;
    p.watered = false;
  } else {
    p.crop = null;
    p.progress = 0;
    p.health = 100;
    p.regrowing = false;
  }
  return { ok: true, msg: `Harvested ${yieldCount} ${plant.name}.` };
}

// --- Overnight simulation: growth, drought, weeds, season change. ---
export function advanceDay(plots, state, rng) {
  const season = seasonOf(state.day);
  let grown = 0;
  let wilted = 0;
  let died = 0;

  for (let i = 0; i < plots.length; i++) {
    const p = plots[i];
    if (p.crop) {
      const plant = plantById(p.crop);
      const inSeason = plant.seasons.includes(season);
      if (!inSeason) {
        // Out-of-season crops wither overnight.
        p.health -= 50;
        wilted++;
      } else if (p.watered) {
        const step = p.regrowing ? 1 / plant.regrowDays : 1 / plant.growDays;
        p.progress = clamp(p.progress + step, 0, 1);
        p.dryDays = 0;
        grown++;
      } else {
        p.dryDays += 1;
        if (p.dryDays >= 2) {
          p.health -= 25;
          wilted++;
        }
      }
      if (p.health <= 0) {
        p.health = 0;
        died++;
      }
    }
    p.watered = false;
  }

  // Weeds spread to neighbouring tilled plots.
  const weedy = plots.map((p, i) => (p.weed ? i : -1)).filter((i) => i >= 0);
  for (const i of weedy) {
    for (const n of neighbors(i)) {
      const np = plots[n];
      if (np.tilled && !np.weed && rng() < 0.35) np.weed = true;
    }
  }
  // Fresh weeds appear on empty tilled plots.
  for (let i = 0; i < plots.length; i++) {
    const p = plots[i];
    if (p.tilled && !p.crop && !p.weed && rng() < 0.06) p.weed = true;
  }

  return { grown, wilted, died };
}

export function countPlanted(plots) {
  return plots.filter((p) => p.crop).length;
}

export function countRipe(plots) {
  return plots.filter((p) => p.crop && p.progress >= 1).length;
}

export function countWeeds(plots) {
  return plots.filter((p) => p.weed).length;
}
