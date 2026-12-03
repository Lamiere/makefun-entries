// Bloomkeeper — economy: coins, seed shop, selling harvests, upgrades,
// garden level and achievements. Selling is where planting pays off.
import { LEVEL_XP, SHOP_ITEMS } from './config.js';
import { PLANTS, plantById } from './plants.js';

export function newEconomy() {
  return {
    coins: 120,
    seeds: { lettuce: 6, carrot: 4, tomato: 2, sunflower: 2 },
    harvest: {},
    upgrades: { sprinkler: false, scarecrow: false, compost: false },
    xp: 0,
    level: 1,
    stats: { earned: 0, harvested: 0, planted: 0, sold: 0, pestsShooed: 0, weedsPulled: 0 },
    achievements: {},
  };
}

export function buySeed(state, plantId, qty = 1) {
  const plant = plantById(plantId);
  if (!plant) return { ok: false, msg: 'Unknown seed.' };
  if (state.level < plant.unlockLevel) {
    return { ok: false, msg: `${plant.name} unlocks at garden level ${plant.unlockLevel}.` };
  }
  const cost = plant.seedPrice * qty;
  if (state.coins < cost) return { ok: false, msg: `Need ${cost} coins for ${qty} ${plant.name} seed(s).` };
  state.coins -= cost;
  state.seeds[plantId] = (state.seeds[plantId] || 0) + qty;
  return { ok: true, msg: `Bought ${qty} ${plant.name} seed(s) for ${cost} coins.` };
}

export function buyUpgrade(state, key) {
  const item = SHOP_ITEMS[key];
  if (!item) return { ok: false, msg: 'Unknown item.' };
  if (state.upgrades[key]) return { ok: false, msg: `Already own ${item.name}.` };
  if (state.coins < item.price) return { ok: false, msg: `Need ${item.price} coins for ${item.name}.` };
  state.coins -= item.price;
  state.upgrades[key] = true;
  return { ok: true, msg: `${item.name} bought!` };
}

export function sellHarvest(state, plantId, qty = 0) {
  const plant = plantById(plantId);
  if (!plant) return { ok: false, msg: 'Unknown crop.' };
  const have = state.harvest[plantId] || 0;
  if (have <= 0) return { ok: false, msg: `No ${plant.name} to sell.` };
  const n = qty <= 0 ? have : Math.min(qty, have);
  const gain = n * plant.sellPrice;
  state.harvest[plantId] -= n;
  state.coins += gain;
  state.stats.earned += gain;
  state.stats.sold += n;
  addXp(state, n * 2);
  return { ok: true, msg: `Sold ${n} ${plant.name} for ${gain} coins.` };
}

export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const plant of PLANTS) {
    const have = state.harvest[plant.id] || 0;
    if (have > 0) {
      total += have * plant.sellPrice;
      count += have;
      state.harvest[plant.id] = 0;
    }
  }
  if (count === 0) return { ok: false, msg: 'Basket is empty — harvest something first.' };
  state.coins += total;
  state.stats.earned += total;
  state.stats.sold += count;
  addXp(state, count * 2);
  return { ok: true, msg: `Sold ${count} crops for ${total} coins.` };
}

export function addXp(state, amount) {
  state.xp += amount;
  let leveled = false;
  while (state.level < LEVEL_XP.length && state.xp >= LEVEL_XP[state.level]) {
    state.level += 1;
    state.coins += 25 * state.level;
    leveled = true;
  }
  return leveled;
}

export function levelProgress(state) {
  const cur = LEVEL_XP[state.level - 1] || 0;
  const next = LEVEL_XP[state.level] ?? state.xp;
  if (next <= cur) return 1;
  return Math.min(1, (state.xp - cur) / (next - cur));
}

export const ACHIEVEMENTS = [
  { id: 'first_sprout', name: 'First Sprout', desc: 'Plant your first seed' },
  { id: 'first_harvest', name: 'First Harvest', desc: 'Harvest your first crop' },
  { id: 'ten_harvests', name: 'Market Gardener', desc: 'Harvest 10 crops' },
  { id: 'fifty_harvests', name: 'Green Thumb', desc: 'Harvest 50 crops' },
  { id: 'rich', name: 'Coin Keeper', desc: 'Earn 1,000 coins in total' },
  { id: 'level3', name: 'Seasoned Keeper', desc: 'Reach garden level 3' },
  { id: 'full_garden', name: 'Full Beds', desc: 'Have 40 crops growing at once' },
  { id: 'winter', name: 'Winter Survivor', desc: 'Reach day 22 (Winter)' },
];

export function checkAchievements(state, plots) {
  const earned = [];
  const has = (id) => {
    if (!state.achievements[id]) {
      state.achievements[id] = true;
      earned.push(id);
    }
  };
  if (state.stats.planted >= 1) has('first_sprout');
  if (state.stats.harvested >= 1) has('first_harvest');
  if (state.stats.harvested >= 10) has('ten_harvests');
  if (state.stats.harvested >= 50) has('fifty_harvests');
  if (state.stats.earned >= 1000) has('rich');
  if (state.level >= 3) has('level3');
  if (plots && plots.filter((p) => p.crop).length >= 40) has('full_garden');
  if (state.day >= 22) has('winter');
  return earned;
}

export function achievementName(id) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  return a ? a.name : id;
}
