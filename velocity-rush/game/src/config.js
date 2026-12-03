// config.js — Velocity Rush: all tunable data. One job: hold the game's
// constants, car classes, track definitions, modes, upgrades and achievements.
export const GAME_TITLE = 'Velocity Rush';
export const VERSION = '1.0.0';

// World units are pixels on a 3200x2400 world. Canvas is 1280x800.
export const WORLD = { w: 3200, h: 2400 };
export const LAPS_DEFAULT = 3;
export const FIELD_SIZE = 6; // player + 5 AI rivals

// Car classes: 4 handling personalities. topSpeed px/s, accel px/s^2,
// grip 0..1 (lateral damping), steer rad/s at full speed, nitro seconds.
export const CAR_CLASSES = [
  { id: 'dart',   name: 'Dart GT',    color: '#e33f2e', dark: '#8f1d12', topSpeed: 430, accel: 300, grip: 0.86, steer: 2.9, nitro: 3.0, desc: 'Balanced all-rounder' },
  { id: 'comet',  name: 'Comet S',    color: '#2e7fe3', dark: '#123f8f', topSpeed: 470, accel: 260, grip: 0.78, steer: 2.5, nitro: 3.5, desc: 'Top speed, loose tail' },
  { id: 'grip',   name: 'Grip Fox',   color: '#2ea85c', dark: '#145c30', topSpeed: 400, accel: 330, grip: 0.94, steer: 3.4, nitro: 2.5, desc: 'Corners on rails' },
  { id: 'bolt',   name: 'Bolt Truck', color: '#e8a51c', dark: '#8a5c05', topSpeed: 410, accel: 360, grip: 0.82, steer: 2.7, nitro: 4.0, desc: 'Heavy launch, big nitro' },
];

// Tracks: closed Catmull-Rom loops. pts are control points in world space.
// surface: 'asphalt' grip multiplier on road; offroad drag; theme colours.
export const TRACKS = [
  {
    id: 'asphalt', name: 'Sunset Asphalt', surface: 'Asphalt GP', laps: 3,
    ground: '#3f7a3a', ground2: '#356b32', road: '#3a3d44', edge: '#f2f2f2',
    sky: 'day', width: 150,
    pts: [[600,600],[1500,420],[2400,560],[2750,1200],[2500,1850],[1700,2050],[900,1900],[450,1350]],
    boosts: [0.08, 0.45], oils: [0.30, 0.72], barriers: [0.58], narrow: [0.85],
    desc: 'Fast sweepers, one hairpin',
  },
  {
    id: 'night', name: 'Neon City Nights', surface: 'City streets', laps: 3,
    ground: '#2a2e4a', ground2: '#31365a', road: '#3d4266', edge: '#ffd23e',
    sky: 'night', width: 140,
    pts: [[700,700],[1600,500],[2600,700],[2700,1500],[2100,1900],[1200,2000],[500,1600],[480,1000]],
    boosts: [0.15, 0.62], oils: [0.40, 0.85], barriers: [0.33, 0.70], narrow: [0.50],
    desc: '90-degree city blocks, neon curbs',
  },
  {
    id: 'desert', name: 'Dune Rush', surface: 'Desert sand', laps: 3,
    ground: '#d9a75f', ground2: '#c9924a', road: '#8a6a45', edge: '#fff3d6',
    sky: 'day', width: 170,
    pts: [[800,800],[1800,600],[2600,900],[2800,1600],[2000,2000],[1000,1950],[450,1400]],
    boosts: [0.22, 0.78], oils: [0.55], barriers: [0.42], narrow: [0.65],
    desc: 'Wide dusty sweepers, sand traps',
  },
  {
    id: 'snow', name: 'Frostbite Pass', surface: 'Snow & ice', laps: 3,
    ground: '#dfe9f2', ground2: '#c9d8e8', road: '#5a6270', edge: '#ff5a5a',
    sky: 'snow', width: 140,
    pts: [[700,900],[1500,500],[2400,650],[2750,1300],[2300,1950],[1400,2050],[600,1700],[420,1200]],
    boosts: [0.10, 0.55], oils: [0.35, 0.80], barriers: [0.25], narrow: [0.90],
    desc: 'Icy hairpins, low grip',
  },
  {
    id: 'forest', name: 'Timber Hollow', surface: 'Forest trail', laps: 3,
    ground: '#2c5a2e', ground2: '#244d27', road: '#4a3b2c', edge: '#ffe9a8',
    sky: 'day', width: 130,
    pts: [[650,650],[1700,480],[2650,800],[2750,1500],[1900,1900],[1100,2050],[500,1500]],
    boosts: [0.18, 0.68], oils: [0.48], barriers: [0.38, 0.82], narrow: [0.30, 0.60],
    desc: 'Narrow tree-lined chicanes',
  },
  {
    id: 'beach', name: 'Coral Coast', surface: 'Coastal road', laps: 3,
    ground: '#f0d9a0', ground2: '#e3c98a', road: '#3d4a5c', edge: '#ffffff',
    sky: 'day', width: 150,
    pts: [[700,750],[1600,520],[2550,700],[2700,1400],[2200,1950],[1300,2000],[550,1550],[450,1050]],
    boosts: [0.05, 0.50, 0.88], oils: [0.28, 0.75], barriers: [0.62], narrow: [0.40],
    desc: 'Seaside sweepers, three boosts',
  },
];

// Race modes
export const MODES = [
  { id: 'quick', name: 'Quick Race', desc: 'One race, 3 laps, 6 cars' },
  { id: 'champ', name: 'Championship', desc: 'All 6 tracks, points per race' },
  { id: 'trial', name: 'Time Trial', desc: 'Solo, chase your best lap' },
];

// Championship points for positions 1..6
export const CHAMP_POINTS = [10, 8, 6, 4, 2, 1];

// Upgrades: 3 parts x 3 levels. Cost in coins, effect applied in car.js.
export const UPGRADES = [
  { id: 'engine', name: 'Engine', levels: [
    { cost: 0,   topSpeed: 0,  accel: 0 },
    { cost: 120, topSpeed: 25, accel: 25 },
    { cost: 300, topSpeed: 50, accel: 55 },
  ]},
  { id: 'tires', name: 'Tires', levels: [
    { cost: 0,   grip: 0,    steer: 0 },
    { cost: 120, grip: 0.04, steer: 0.25 },
    { cost: 300, grip: 0.08, steer: 0.5 },
  ]},
  { id: 'nitro', name: 'Nitro Tank', levels: [
    { cost: 0,   nitro: 0 },
    { cost: 120, nitro: 1.0 },
    { cost: 300, nitro: 2.0 },
  ]},
];

// Achievements: id, name, test(state) described in main.js
export const ACHIEVEMENTS = [
  { id: 'first-win',  name: 'First Victory',   desc: 'Win any race' },
  { id: 'champion',   name: 'Champion',        desc: 'Win a Championship' },
  { id: 'hat-trick',   name: 'Hat Trick',       desc: 'Win 3 races in a row' },
  { id: 'clean-lap',   name: 'Clean Lap',       desc: 'A lap with no off-road' },
  { id: 'overtaker',   name: 'Overtaker',       desc: 'Gain 3 places in one lap' },
  { id: 'speedster',   name: 'Speedster',       desc: 'Hit 300 km/h' },
  { id: 'drifter',     name: 'Drift King',      desc: 'Drift 5 seconds total' },
  { id: 'collector',   name: 'Coin Collector',  desc: 'Earn 500 coins total' },
];

// AI rival names + colours (distinct silhouettes via colour + number)
export const RIVALS = [
  { name: 'Vex',   color: '#7c3aed' },
  { name: 'Mira',  color: '#f472b6' },
  { name: 'Koda',  color: '#22d3ee' },
  { name: 'Rin',   color: '#a3e635' },
  { name: 'Jax',   color: '#fb923c' },
];

// Seeded RNG (mulberry32) — deterministic shots & track decoration.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export function fmtTime(ms) {
  if (ms == null) return '--:--.---';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const mm = Math.floor(ms % 1000);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(mm).padStart(3, '0');
}
