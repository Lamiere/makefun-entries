// Emberfall Vale — config.js
// Constants, shared game state and small utilities. Every other module reads
// and writes the single state object G defined here.

const CFG = {
  VIEW_W: 1280,
  VIEW_H: 800,
  WORLD_W: 2600,
  WORLD_H: 1900,
  DAY_LENGTH: 150,          // seconds per full day/night cycle
  PLAYER_SPEED: 175,
  DODGE_SPEED: 540,
  DODGE_TIME: 0.18,
  DODGE_CD: 1.2,
  HUNGER_DRAIN: 0.5,        // hunger points per second (100 = ~200s)
  STARVE_DPS: 3,
  WOLF_DAMAGE: 8,
  WOLF_ATTACK_CD: 1.1,
  CAMPFIRE_LIGHT: 210,
  CAMPFIRE_REPEL: 150,
  SHELTER_SAFE: 95,
  INTERACT_RANGE: 62,
};

// ---- deterministic RNG (mulberry32) --------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
function fmtClock(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}

// ---- shared state ----------------------------------------------------------
const G = {
  mode: 'title',            // 'title' | 'play' | 'dead' | 'won'
  endlessNight: false,
  seed: 1,
  rng: mulberry32(1),
  time: 0.12,               // 0..1 across one day (0 = 06:00, 0.5 = 18:00)
  day: 1,
  elapsed: 0,
  timeScale: 1,
  player: null,
  inv: { wood: 0, stone: 0, berry: 2, fiber: 0, meat: 0, cooked: 0 },
  selected: 2,              // hotbar slot 0..4
  keys: {},
  mouse: { x: 640, y: 400, wx: 0, wy: 0, down: false },
  camera: { x: 0, y: 0 },
  nodes: [],                // gatherables: tree/branch/rock/bush/fiber
  structures: [],           // campfire / shelter
  traps: [],
  wolves: [],
  rabbits: [],
  particles: [],
  floats: [],               // floating +N texts
  toasts: [],
  achievements: {},
  score: 0,
  kills: 0,
  gathered: 0,
  crafted: 0,
  wolvesRepelled: 0,
  craftOpen: false,
  dead: false,
  won: false,
  wonShown: false,
  swingT: 0,
  swingTarget: null,
  dodgeT: 0,
  dodgeCd: 0,
  invulnT: 0,
  attackCd: 0,
  lastHurtAt: -99,
  hurtFlash: 0,
  nightSpawned: false,
  trapTimer: 0,
  clouds: [],
  fireflies: [],
  speckles: [],
  objective: 'Kumpulkan ranting & batu (E), lalu buat Kapak (Q) sebelum malam.',
  startAt: 0,
};

const ACHIEVEMENTS = [
  { id: 'fire', name: 'Api Pertama', desc: 'Nyalakan campfire pertama' },
  { id: 'day1', name: 'Hari 1', desc: 'Bertahan melewati malam pertama' },
  { id: 'lumber', name: 'Penebang', desc: 'Kumpulkan 15 kayu' },
  { id: 'hunter', name: 'Pemburu', desc: 'Tangkap kelinci pertama dengan jebakan' },
  { id: 'day3', name: 'Penyintas 3 Hari', desc: 'Bertahan sampai Hari ke-3' },
  { id: 'repel', name: 'Penjaga Api', desc: 'Usir 3 serigala dengan campfire' },
];

function hourOfDay() { return (6 + G.time * 24) % 24; }
function daylight() { // 1 at noon, 0 at midnight
  const d = Math.sin(Math.PI * G.time);
  return clamp(d, 0, 1);
}
function isNight() { const h = hourOfDay(); return h >= 18.5 || h < 5.5; }
function darkness() { return clamp(0.62 * (1 - daylight()), 0, 0.62); }

function newPlayer(x, y) {
  return {
    x, y, r: 16, facing: 1, moving: false,
    hp: 100, maxHp: 100, hunger: 100,
    axe: false, torch: false, torchOn: false,
    vx: 0, vy: 0, walkPhase: 0,
  };
}

function addScore(n) { G.score += n; }
function addToast(text, sub) {
  G.toasts.push({ text, sub: sub || '', t: 0, life: 4 });
  if (G.toasts.length > 4) G.toasts.shift();
}
function unlockAchievement(id) {
  if (G.achievements[id]) return;
  G.achievements[id] = true;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (a) {
    addToast('Pencapaian: ' + a.name, a.desc);
    addScore(50);
    sfx('achieve');
  }
}
function addFloat(x, y, text, color) {
  G.floats.push({ x, y, text, color: color || '#ffe9a8', t: 0, life: 1.4 });
}
function addParticles(x, y, n, color, speed) {
  for (let i = 0; i < n; i++) {
    const a = G.rng() * Math.PI * 2;
    const s = (speed || 60) * (0.4 + G.rng() * 0.8);
    G.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20,
      t: 0, life: 0.5 + G.rng() * 0.5, color, size: 2 + G.rng() * 3,
    });
  }
}
