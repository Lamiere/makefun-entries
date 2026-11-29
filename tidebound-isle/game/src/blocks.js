// The block registry: what each block is made of (which atlas tile on each face), whether it is
// solid, whether it glows, and which blocks ride in the hotbar.

import { ATLAS } from './textures.js';

export const AIR = 0;
export const GRASS = 1;
export const DIRT = 2;
export const STONE = 3;
export const SAND = 4;
export const WOOD = 5;
export const LEAVES = 6;
export const WATER = 7;
export const TIDEGLASS = 8;
export const SUNSTONE = 9;
export const BASALT = 10;
export const ORE = 11;

export const BLOCKS = {
  [AIR]: { name: 'air', solid: false, opaque: false },
  [GRASS]: { name: 'grass', solid: true, opaque: true, top: ATLAS.GRASS_TOP, side: ATLAS.GRASS_SIDE, bottom: ATLAS.DIRT },
  [DIRT]: { name: 'dirt', solid: true, opaque: true, top: ATLAS.DIRT, side: ATLAS.DIRT, bottom: ATLAS.DIRT },
  [STONE]: { name: 'stone', solid: true, opaque: true, top: ATLAS.STONE, side: ATLAS.STONE, bottom: ATLAS.STONE },
  [SAND]: { name: 'sand', solid: true, opaque: true, top: ATLAS.SAND, side: ATLAS.SAND, bottom: ATLAS.SAND },
  [WOOD]: { name: 'driftwood', solid: true, opaque: true, top: ATLAS.WOOD_TOP, side: ATLAS.WOOD_SIDE, bottom: ATLAS.WOOD_TOP },
  [LEAVES]: { name: 'leaves', solid: true, opaque: true, top: ATLAS.LEAVES, side: ATLAS.LEAVES, bottom: ATLAS.LEAVES },
  [WATER]: { name: 'pond water', solid: false, opaque: false, top: ATLAS.WATER, side: ATLAS.WATER, bottom: ATLAS.WATER },
  [TIDEGLASS]: { name: 'tideglass', solid: true, opaque: true, glow: true, top: ATLAS.TIDEGLASS, side: ATLAS.TIDEGLASS, bottom: ATLAS.TIDEGLASS },
  [SUNSTONE]: { name: 'sunstone', solid: true, opaque: true, glow: true, top: ATLAS.SUNSTONE, side: ATLAS.SUNSTONE, bottom: ATLAS.SUNSTONE },
  [BASALT]: { name: 'basalt', solid: true, opaque: true, top: ATLAS.BASALT, side: ATLAS.BASALT, bottom: ATLAS.BASALT },
  [ORE]: { name: 'tideglass ore', solid: true, opaque: true, top: ATLAS.ORE, side: ATLAS.ORE, bottom: ATLAS.ORE },
};

/** Blocks the player can place, in hotbar order. */
export const HOTBAR = [GRASS, DIRT, STONE, SAND, WOOD, TIDEGLASS, LEAVES];

/** The block's display name, for tooltips and the hand-in text. */
export function nameOf(id) {
  const block = BLOCKS[id];
  return block === undefined ? 'air' : block.name;
}

export function isSolid(id) {
  const b = BLOCKS[id];
  return b !== undefined && b.solid;
}

export function isOpaque(id) {
  const b = BLOCKS[id];
  return b !== undefined && b.opaque;
}

export function isGlow(id) {
  const b = BLOCKS[id];
  return b !== undefined && b.glow === true;
}

/** The atlas tile for one face. `face` is 0 top, 1 bottom, 2..5 sides. */
export function tileFor(id, face) {
  const b = BLOCKS[id];
  if (b === undefined) return 0;
  if (face === 0) return b.top;
  if (face === 1) return b.bottom;
  return b.side;
}

/** Blocks the pickaxe can break: everything solid and placeable, plus ore and sunstone. */
export function isBreakable(id) {
  // An id the registry has never heard of is not a block, so it is not breakable either: without
  // this, a raycast that returns undefined would read as "break it".
  return id !== AIR && id !== WATER && BLOCKS[id] !== undefined;
}

/** Blocks the eye's ray stops at. */
export function isTargetable(id) {
  return id !== AIR && id !== WATER;
}