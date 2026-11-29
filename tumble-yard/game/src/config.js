// Tumble Yard — shared constants for the physics sandbox.
// Canvas is 1280x720. All positions are in world pixels, y grows downwards.
export const W = 1280;
export const H = 720;
export const GROUND_TOP = 690;
export const GAP = { x0: 430, x1: 560 }; // open pit in the ground
export const TOWER = { x: 160, platformY: 552, blocks: 6, size: 36 };
export const PERCH = { x: 1100, topY: 454 };
export const RAMP = { x0: 740, y0: 690, x1: 900, y1: 592 };
export const BASKET = { cx: 620, bottomY: 690, halfW: 48, wallH: 72 };
export const CRATE_SPAWN = { x: 400, y: 620 };

export const COLORS = {
  sky: '#20293d',
  ground: '#3d5a3a',
  groundDark: '#2c4430',
  platform: '#8a6d4b',
  tower: '#e07840',
  towerAlt: '#e8a33d',
  ball: '#4fc3f7',
  box: '#ffb74d',
  plank: '#a1887f',
  wheel: '#78909c',
  bomb: '#37474f',
  pin: '#ef5350',
  crate: '#bcaaa4',
  basket: '#66bb6a',
  carBody: '#e53935',
  carTop: '#ef5350',
};

export const TOOLS = [
  { id: 'hand', label: '✋ Grab', hint: 'Drag bodies to throw them' },
  { id: 'ball', label: '● Ball', hint: 'Click to drop a ball' },
  { id: 'box', label: '■ Box', hint: 'Click to drop a box' },
  { id: 'plank', label: '▬ Plank', hint: 'Drag to set length and angle' },
  { id: 'wheel', label: '◉ Wheel', hint: 'Click to drop a wheel' },
  { id: 'bomb', label: '💣 Bomb', hint: 'Click to plant — it pops!' },
  { id: 'pin', label: '📌 Pin', hint: 'Click to place a static anchor' },
  { id: 'eraser', label: '⌫ Eraser', hint: 'Click a body to delete it' },
];

export const CHALLENGE_DEFS = [
  { id: 'tower', name: 'Topple the Tower', desc: 'Knock every tower block off its platform', stars: 1 },
  { id: 'basket', name: 'Basket Shot', desc: 'Get a ball into the green basket', stars: 1 },
  { id: 'bridge', name: 'Bridge the Gap', desc: 'Bridge the pit so 3 crates roll across', stars: 1 },
];

// mulberry32 — tiny seeded RNG so scripted scenes are reproducible.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
