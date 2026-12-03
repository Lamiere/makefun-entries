// Bloomkeeper — deterministic screenshot scenes. Each shot builds the same
// garden from the seed, then main.js sets window.__shotReady after render.
import { COLS, ROWS, mulberry32, seasonOf } from './config.js';
import { PLANTS } from './plants.js';
import { newGarden } from './garden.js';
import { newEconomy, checkAchievements } from './economy.js';

function fillGarden(state, rng, spec) {
  // spec: array of [plotIndex, plantId, progress, watered]
  for (const [idx, plantId, progress, watered] of spec) {
    const p = state.plots[idx];
    p.tilled = true;
    p.crop = plantId;
    p.progress = progress;
    p.watered = !!watered;
    p.health = 100;
  }
}

function mixedGarden(state, rng) {
  // A full, lived-in garden: crops at every stage, a few weeds and pests.
  const ids = ['lettuce', 'carrot', 'tomato', 'sunflower', 'corn', 'pumpkin', 'strawberry', 'blueberry'];
  const progresses = [0.05, 0.3, 0.55, 0.8, 1, 1, 0.4, 0.65, 0.9, 1];
  const spec = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const plant = ids[i % ids.length];
    spec.push([i, plant, progresses[i % progresses.length], rng() < 0.7]);
  }
  fillGarden(state, rng, spec);
  // A few weeds and pests for threat.
  state.plots[3].weed = true;
  state.plots[27].weed = true;
  state.pests.push({ plot: 10, kind: 'aphid', age: 0 });
  state.pests.push({ plot: 21, kind: 'snail', age: 0 });
  state.pests.push({ plot: 33, kind: 'crow', age: 0 });
}

export function applyShot(state, shot, seed) {
  const rng = mulberry32(seed);
  state.title = false;
  state.shopOpen = false;
  state.clockMin = 10 * 60 + 30; // 10:30, bright morning
  state.weather = 'Sunny';

  if (shot === 'title') {
    state.title = true;
    return;
  }

  if (shot === 'day') {
    state.day = 9; // Summer, day 2
    state.coins = 342;
    state.xp = 64;
    state.level = 3;
    state.seeds = { lettuce: 8, carrot: 6, tomato: 5, sunflower: 4, corn: 3, pumpkin: 2, strawberry: 4, blueberry: 2 };
    state.harvest = { lettuce: 6, carrot: 4, tomato: 3 };
    state.stats.harvested = 23;
    state.stats.earned = 486;
    state.stats.pestsShooed = 5;
    state.stats.weedsPulled = 9;
    state.upgrades.scarecrow = true;
    mixedGarden(state, rng);
    checkAchievements(state, state.plots);
    state.log.push('Morning, Day 9 of Summer. The beds are full — water, weed, harvest.');
    state.log.push('Aphids on the tomatoes! Spray them before they spread.');
    state.log.push('3 tomatoes ripe. Basket is ready for market.');
    return;
  }

  if (shot === 'night') {
    state.day = 12;
    state.coins = 418;
    state.xp = 96;
    state.level = 4;
    state.seeds = { lettuce: 5, carrot: 5, tomato: 3, sunflower: 3, corn: 2, pumpkin: 2, strawberry: 3, blueberry: 2 };
    state.harvest = { corn: 2, pumpkin: 1 };
    state.stats.harvested = 31;
    state.stats.earned = 640;
    state.upgrades.scarecrow = true;
    state.upgrades.sprinkler = true;
    state.clockMin = 21 * 60 + 15; // 21:15, night
    mixedGarden(state, rng);
    checkAchievements(state, state.plots);
    state.log.push('Night falls over the beds. Fireflies out; crops rest until morning.');
    return;
  }

  if (shot === 'plant') {
    state.day = 2; // Spring, day 2
    state.coins = 96;
    state.xp = 8;
    state.level = 1;
    state.selectedTool = 'water';
    state.selectedSeed = 'carrot';
    // Half the beds tilled, a few sprouts, one row freshly planted.
    const spec = [];
    for (let i = 0; i < 16; i++) {
      spec.push([i, i < 8 ? 'lettuce' : 'carrot', i < 8 ? 0.35 : 0.08, i % 2 === 0]);
    }
    for (let i = 16; i < 24; i++) {
      state.plots[i].tilled = true;
      state.plots[i].watered = i % 2 === 0;
    }
    fillGarden(state, rng, spec);
    state.log.push('Spring, Day 2. Carrot seeds in hand — click a tilled bed to plant.');
    state.log.push('Watering can selected: click a bed to water it.');
    return;
  }

  if (shot === 'harvest') {
    state.day = 11;
    state.coins = 275;
    state.xp = 58;
    state.level = 3;
    state.selectedTool = 'basket';
    state.shopOpen = true;
    state.seeds = { lettuce: 4, carrot: 3, tomato: 6, sunflower: 2, corn: 2, pumpkin: 1, strawberry: 3, blueberry: 1 };
    state.harvest = { tomato: 8, corn: 5, lettuce: 4, strawberry: 6 };
    state.stats.harvested = 27;
    state.stats.earned = 512;
    // A garden full of ripe crops behind the shop.
    const spec = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      const ids = ['tomato', 'corn', 'lettuce', 'strawberry'];
      spec.push([i, ids[i % 4], 1, true]);
    }
    fillGarden(state, rng, spec);
    checkAchievements(state, state.plots);
    state.log.push('Harvest day! Ripe tomatoes, corn and strawberries fill the basket.');
    state.log.push('Shop open: sell the harvest, buy seeds for the next beds.');
    return;
  }

  if (shot === 'pests') {
    state.day = 6;
    state.coins = 158;
    state.xp = 34;
    state.level = 2;
    state.selectedTool = 'spray';
    state.seeds = { lettuce: 6, carrot: 4, tomato: 3, sunflower: 2 };
    state.stats.harvested = 12;
    state.stats.earned = 210;
    mixedGarden(state, rng);
    state.pests.push({ plot: 5, kind: 'aphid', age: 0 });
    state.pests.push({ plot: 14, kind: 'aphid', age: 1 });
    state.pests.push({ plot: 18, kind: 'snail', age: 0 });
    state.pests.push({ plot: 29, kind: 'crow', age: 0 });
    state.plots[7].weed = true;
    state.plots[22].weed = true;
    state.plots[30].weed = true;
    state.plots[10].health = 55;
    state.log.push('Pests! Aphids on the lettuce, a snail on the carrots, a crow eyeing the ripe corn.');
    state.log.push('Bug spray selected — click a pest to chase it off before it spreads.');
    return;
  }

  // Default: plain day scene.
  applyShot(state, 'day', seed);
}

export function newShotState(seed) {
  const state = {
    plots: newGarden(),
    pests: [],
    day: 1,
    clockMin: 10 * 60 + 30,
    weather: 'Sunny',
    log: [],
    hover: -1,
    selectedTool: 'hoe',
    selectedSeed: null,
    shopOpen: false,
    title: true,
    muted: false,
    ...newEconomy(),
  };
  return state;
}
