// Every tunable number of Tidebound Isle lives here: the island's size, the tide's clock, the
// player's body and the sky's palette. Nothing in this file touches the DOM or three.js.

export const WORLD = {
  // The block grid: a tall box so the player can build upward without hitting a ceiling.
  sizeX: 48,
  sizeY: 56,
  sizeZ: 48,
  seaLevel: 0, // blocks below this y are void
};

export const ISLAND = {
  centerX: 24,
  centerZ: 24,
  radius: 21,
  // Top surface height, before hills and the taper at the rim.
  baseHeight: 17,
  hillHeight: 5,
  // How deep the floating island hangs below its top, at the middle.
  keelDepth: 13,
  rimTaper: 0.62,
};

export const TIDE = {
  cycle: 75,        // seconds for one full low -> rise -> high -> low loop
  lowSeconds: 30,    // calm: rim intact, sunstones wash up
  riseSeconds: 5,    // the warning: ring climbs, HUD flares
  highSeconds: 40,   // the void tide: rim crumbles
  // Heights the glowing ring travels between, in world units.
  lowY: -2.5,
  highY: 21.5,
  crumbleEvery: 1.15,   // seconds between crumbling bursts while the tide is high
  crumbleBurst: 3,      // blocks taken per burst
  sproutEveryHigh: 1.6, // seconds between tideglass sprouts as the tide ebbs
};

export const PLAYER = {
  radius: 0.32,
  height: 1.78,
  eye: 1.62,
  walkSpeed: 5.6,
  runSpeed: 8.4,
  accel: 46,
  friction: 14,
  gravity: 27,
  jumpSpeed: 8.7,
  reach: 7.5,
  spawn: { x: 24, y: 26, z: 27 },
  voidY: -14,
  maxLives: 3,
  sunstonesToWin: 8,
};

export const LOOK = {
  fov: 72,
  near: 0.05,
  far: 220,
  sensitivity: 0.0022,
};

export const SKY = {
  top: 0x0a1430,
  horizon: 0x31527f,
  fog: 0x16224a,
  fogDensity: 0.011,
  sun: 0xfff2cf,
  ambient: 0x6b7fa8,
  // The void tide's colours.
  tide: 0x5fe8ff,
  tideDeep: 0x1d6fa8,
};

export const COLORS = {
  sunstone: 0xffd166,
  tideglass: 0x8ffbe8,
  danger: 0xff6f7d,
};