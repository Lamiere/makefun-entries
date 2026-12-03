'use strict';
/* Ember Clash — tuning constants. Units are canvas pixels and frames at 60fps. */

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CFG = {
  W: 1280,
  H: 720,
  FLOOR_Y: 640,
  GRAVITY: 0.75,
  WALK_SPEED: 4.4,
  JUMP_V: -14.5,
  ROUND_TIME: 60,          // seconds per round
  MAX_HP: 100,
  MAX_METER: 100,
  FIGHTER_W: 64,           // hurtbox width
  FIGHTER_H: 168,          // standing hurtbox height
  CROUCH_H: 112,           // crouching hurtbox height
  MIN_X: 56,
  MAX_X: 1224,
  ROUNDS_TO_WIN: 2,
  INTRO_FRAMES: 100,
  ROUND_END_FRAMES: 150,
  CHIP_DAMAGE: 1,          // damage through a block
  SHOT_DEFAULT_SEED: 7,   // deterministic screenshot scenes
};

/* Move table: startup/active/recover in frames, range in px, damage in HP. */
const MOVES = {
  jab:      { startup: 4,  active: 4, recover: 9,  range: 82,  dmg: 6,  stun: 13, kb: 3.5, meter: 5, cost: 0 },
  kick:     { startup: 9,  active: 5, recover: 15, range: 112, dmg: 10, stun: 17, kb: 6.5, meter: 7, cost: 0 },
  air:      { startup: 3,  active: 8, recover: 6,  range: 88,  dmg: 8,  stun: 14, kb: 5.0, meter: 5, cost: 0 },
  fireball: { startup: 13, active: 1, recover: 20, range: 0,   dmg: 12, stun: 18, kb: 7.0, meter: 0, cost: 25 },
};

const FIGHTER_DEFS = {
  ember: {
    name: 'EMBER', title: 'Flame of the Dojo',
    body: '#e8491d', bodyDark: '#8f1d05', skin: '#f2a65a', accent: '#ffb347',
    hair: '#ff7b00', glow: '#ff9d00', bolt: '#ff6a00', boltCore: '#ffe08a',
  },
  frost: {
    name: 'FROST', title: 'Silence of the Glacier',
    body: '#2f7fd0', bodyDark: '#123a6b', skin: '#cfe8ff', accent: '#7fd4ff',
    hair: '#9fdcff', glow: '#5ec8ff', bolt: '#3fa9f5', boltCore: '#dff6ff',
  },
};
