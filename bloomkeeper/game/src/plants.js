// Bloomkeeper — plant catalogue. Eight crops, each with its own schedule,
// season, price and unlock level: the real choice is what to plant now
// versus what the season rewards.
export const PLANTS = [
  {
    id: 'lettuce', name: 'Lettuce', growDays: 2, seedPrice: 6, sellPrice: 14,
    seasons: ['Spring', 'Autumn'], unlockLevel: 1, regrowDays: 0,
    leaf: '#7fb069', fruit: '#a8d08d', xp: 4,
    blurb: 'Fast and forgiving. Ready in 2 days.',
  },
  {
    id: 'carrot', name: 'Carrot', growDays: 3, seedPrice: 10, sellPrice: 24,
    seasons: ['Spring', 'Summer', 'Autumn'], unlockLevel: 1, regrowDays: 0,
    leaf: '#4c8a3f', fruit: '#e07a3f', xp: 5,
    blurb: 'Steady earner, grows most of the year.',
  },
  {
    id: 'sunflower', name: 'Sunflower', growDays: 3, seedPrice: 12, sellPrice: 30,
    seasons: ['Summer'], unlockLevel: 1, regrowDays: 0,
    leaf: '#4c8a3f', fruit: '#f2c230', xp: 6,
    blurb: 'Summer only. Bright, quick, profitable.',
  },
  {
    id: 'tomato', name: 'Tomato', growDays: 4, seedPrice: 16, sellPrice: 38,
    seasons: ['Summer'], unlockLevel: 1, regrowDays: 0,
    leaf: '#3a6e31', fruit: '#d64541', xp: 6,
    blurb: 'Summer staple. Four days to a red harvest.',
  },
  {
    id: 'corn', name: 'Corn', growDays: 5, seedPrice: 20, sellPrice: 48,
    seasons: ['Summer', 'Autumn'], unlockLevel: 2, regrowDays: 0,
    leaf: '#5a9e4b', fruit: '#f2d230', xp: 8,
    blurb: 'Tall and slow. Worth the wait.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', growDays: 6, seedPrice: 28, sellPrice: 70,
    seasons: ['Autumn'], unlockLevel: 2, regrowDays: 0,
    leaf: '#3a6e31', fruit: '#e07a3f', xp: 10,
    blurb: 'Autumn king. Six days, biggest payout.',
  },
  {
    id: 'strawberry', name: 'Strawberry', growDays: 5, seedPrice: 24, sellPrice: 58,
    seasons: ['Spring', 'Summer'], unlockLevel: 3, regrowDays: 3,
    leaf: '#4c8a3f', fruit: '#e63956', xp: 9,
    blurb: 'Keeps fruiting: regrows 3 days after harvest.',
  },
  {
    id: 'blueberry', name: 'Blueberry', growDays: 6, seedPrice: 32, sellPrice: 78,
    seasons: ['Summer', 'Autumn'], unlockLevel: 4, regrowDays: 3,
    leaf: '#2f5d3a', fruit: '#4a5fa5', xp: 11,
    blurb: 'Slowest to start, then fruit every 3 days.',
  },
];

export function plantById(id) {
  return PLANTS.find((p) => p.id === id) || null;
}

// Growth stage 0..4 from progress 0..1 (seed, sprout, leaves, bush, ripe).
export function growthStage(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.75) return 3;
  if (progress >= 0.45) return 2;
  if (progress >= 0.15) return 1;
  return 0;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leaves', 'Bush', 'Ripe'];
