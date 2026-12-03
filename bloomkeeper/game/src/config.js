// Bloomkeeper — configuration: canvas, layout, seasons, tools, economy.
// One job per file; this file only holds constants and the seeded RNG.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const HUD_H = 54;
export const SIDE_W = 200;
export const RIGHT_W = 276;

// Garden grid: 8 columns x 5 rows of plots.
export const COLS = 8;
export const ROWS = 5;
export const PLOT = 92;
export const GAP = 6;
export const GARDEN_X = 212;
export const GARDEN_Y = 66;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 7; // days per season, 28-day year
export const SEASON_COLORS = {
  Spring: '#7fb069',
  Summer: '#e9c46a',
  Autumn: '#e07a3f',
  Winter: '#8ecae6',
};

export const DAY_START_MIN = 6 * 60; // 06:00
export const DAY_END_MIN = 22 * 60; // 22:00
// 1 real second advances 6 game-minutes, so a full day is ~160 s of play.
export const MIN_PER_REAL_MS = 6 / 1000;

// Palette: one anchor hue (leaf green), warm soil, cream paper panels.
// No purple-blue gradient anywhere; display face is Georgia serif.
export const COLORS = {
  bg: '#1d3a24',
  soil: '#5a3d28',
  soilWet: '#4a2f1e',
  plotEdge: '#2e1f12',
  grass: '#4c8a3f',
  grassDark: '#3a6e31',
  panel: '#fdf6e3',
  panelEdge: '#c9b68a',
  ink: '#2b2118',
  muted: '#6b5d4f',
  accent: '#2f7d32',
  accentLight: '#7fb069',
  gold: '#d9a441',
  danger: '#c0392b',
  water: '#3d8bfd',
  night: 'rgba(10, 16, 48, 0.55)',
};

export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', verb: 'Till soil', color: '#8d6e63' },
  { id: 'water', key: '2', name: 'Watering Can', verb: 'Water a plot', color: '#3d8bfd' },
  { id: 'shovel', key: '3', name: 'Shovel', verb: 'Pull weeds / clear', color: '#a1887f' },
  { id: 'spray', key: '4', name: 'Bug Spray', verb: 'Chase pests away', color: '#7b1fa2' },
  { id: 'basket', key: '5', name: 'Basket', verb: 'Harvest ripe crops', color: '#d9a441' },
];

export const SHOP_ITEMS = {
  sprinkler: { name: 'Sprinkler', price: 200, desc: 'Waters every plot each morning' },
  scarecrow: { name: 'Scarecrow', price: 150, desc: 'Keeps crows off ripe crops' },
  compost: { name: 'Compost Bin', price: 80, desc: '+1 yield on every harvest' },
};

export const LEVEL_XP = [0, 20, 50, 90, 140, 200, 280, 380, 500, 650];

// Deterministic RNG (mulberry32). Same seed + same inputs = same garden.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function seasonOf(day) {
  return SEASONS[Math.floor(((day - 1) % 28) / SEASON_DAYS)];
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

export function fmtClock(min) {
  const h = Math.floor(min / 60);
  const m = Math.floor(min % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
