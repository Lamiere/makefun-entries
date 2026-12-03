'use strict';
/* Neon Drift Arcade — shared constants, palette, enemy/power-up tables, seeded RNG.
   One job: everything every module needs to agree on, in one place. */
window.ND = window.ND || {};
(function () {
  var ND = window.ND;

  ND.W = 1280;
  ND.H = 800;

  /* Anchor hue: neon cyan on deep space navy. Flat fills only — no gradients. */
  ND.COLORS = {
    bg: '#050914',
    panel: '#0a1230',
    panelEdge: '#1c3a6e',
    cyan: '#22e6ff',
    magenta: '#ff2e88',
    amber: '#ffc233',
    green: '#3dffa0',
    red: '#ff4d4d',
    white: '#eaf6ff',
    dim: '#8fa8c8',
    violet: '#b78cff'
  };

  ND.CONFIG = {
    playerSpeed: 440,
    playerRadius: 14,
    baseFireInterval: 0.17,
    rapidFireInterval: 0.075,
    bulletSpeed: 760,
    enemyBulletSpeed: 250,
    comboWindow: 2.5,
    maxLives: 3,
    powerupDropChance: 0.13,
    invulnTime: 2.0,
    bombRadius: 520
  };

  /* Enemy roster: distinct shape, speed, hit points, score and behaviour each. */
  ND.ENEMY_TYPES = {
    drifter:  { hp: 1, score: 100, speed: 70,  radius: 16, color: '#ff2e88', shoot: 0.25 },
    weaver:   { hp: 2, score: 150, speed: 120, radius: 15, color: '#ff8a3d', shoot: 0.55 },
    dasher:   { hp: 1, score: 200, speed: 190, radius: 13, color: '#ffe14d', shoot: 0.0 },
    tank:     { hp: 5, score: 300, speed: 45,  radius: 24, color: '#b78cff', shoot: 0.8 },
    asteroid: { hp: 2, score: 50,  speed: 90,  radius: 20, color: '#8fa8c8', shoot: 0.0 },
    shard:    { hp: 1, score: 75,  speed: 150, radius: 9,  color: '#8fa8c8', shoot: 0.0 }
  };

  ND.POWERUP_TYPES = {
    rapid:  { label: 'RAPID', color: '#22e6ff', weight: 30, secs: 10 },
    spread: { label: 'SPREAD', color: '#ffc233', weight: 25, secs: 10 },
    shield: { label: 'SHIELD', color: '#3dffa0', weight: 20, secs: 12 },
    bomb:   { label: 'BOMB', color: '#ff2e88', weight: 15, secs: 0 },
    life:   { label: '1UP', color: '#ff4d4d', weight: 10, secs: 0 }
  };

  ND.WAVE_NAMES = {
    1: 'DRIFT LINE',
    2: 'WEAVER CROSS',
    3: 'VOID MAW',
    4: 'ASTEROID STORM',
    5: 'DASHER SWARM',
    6: 'VOID MAW II',
    7: 'SPIRAL GAUNTLET',
    8: 'TANK WALL'
  };

  ND.ACHIEVEMENTS = [
    { id: 'firstblood', name: 'FIRST BLOOD', desc: 'Destroy your first enemy' },
    { id: 'combo5', name: 'COMBO x5', desc: 'Reach a x5 combo multiplier' },
    { id: 'sharpshooter', name: 'SHARPSHOOTER', desc: 'Destroy 25 enemies in one run' },
    { id: 'wave3', name: 'WAVE BREAKER', desc: 'Clear wave 3' },
    { id: 'bossslayer', name: 'BOSS SLAYER', desc: 'Destroy a Void Maw boss' },
    { id: 'survivor', name: 'SURVIVOR', desc: 'Reach wave 5' },
    { id: 'untouchable', name: 'UNTOUCHABLE', desc: 'Clear a wave without taking a hit' },
    { id: 'score10k', name: 'SCORE 10K', desc: 'Score 10,000 points in one run' }
  ];

  /* Deterministic RNG (mulberry32). Gameplay always draws from ND.rng. */
  ND.mulberry32 = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  ND.rng = ND.mulberry32(1);

  ND.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  ND.rand = function (lo, hi) { return lo + ND.rng() * (hi - lo); };
  ND.randInt = function (lo, hi) { return Math.floor(ND.rand(lo, hi + 1)); };
  ND.pick = function (arr) { return arr[Math.floor(ND.rng() * arr.length)]; };
  ND.dist2 = function (ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  };
})();
