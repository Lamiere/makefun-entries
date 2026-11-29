// The voxel grid and the island grown inside it. Every block of Tidebound Isle comes out of this
// one seeded generator: a floating disc of grass, dirt and stone with hills, a sand-rimmed pond,
// driftwood trees and buried tideglass ore. This file also owns the three.js meshes and the
// ray the player's pickaxe follows. It never touches the DOM.

import { WORLD, ISLAND } from './config.js';
import { makeFbm2, makeNoise2, Rng } from './random.js';
import {
  AIR, GRASS, DIRT, STONE, SAND, WOOD, LEAVES, WATER, ORE,
  isSolid as solidBlock, isOpaque, isGlow, tileFor,
} from './blocks.js';
import { ATLAS_COLS, ATLAS_ROWS, TILE } from './textures.js';

/** A cube's six faces: corner order is counter-clockwise seen from outside, so normals point out. */
const FACES = [
  { n: [0, 1, 0], corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], slot: 0 },
  { n: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], slot: 1 },
  { n: [0, 0, -1], corners: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], slot: 2 },
  { n: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], slot: 2 },
  { n: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], slot: 2 },
  { n: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], slot: 2 },
];

export class World {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = new Rng(this.seed);
    this.noise = makeNoise2(this.seed ^ 0x51ed3e2b);
    this.fbm = makeFbm2(this.seed ^ 0x0badf00d, 4);
    this.cells = new Uint8Array(WORLD.sizeX * WORLD.sizeY * WORLD.sizeZ);
    this.rimCells = [];
    this.shoreCells = [];
    this.changed = false;
    this.texture = null;
    this.group = null;
    this.pond = null;
    this.atlas = null;
    this.materials = null;
  }

  /** The flat offset of a block in the grid. Calls with fractional values are the caller's bug. */
  index(x, y, z) {
    return (y * WORLD.sizeZ + z) * WORLD.sizeX + x;
  }

  inBounds(x, y, z) {
    return x >= 0 && y >= 0 && z >= 0
      && x < WORLD.sizeX && y < WORLD.sizeY && z < WORLD.sizeZ;
  }

  get(x, y, z) {
    if (!this.inBounds(x, y, z)) return AIR;
    return this.cells[this.index(x, y, z)];
  }

  /** Write one block. Returns false when the cell is outside the grid. */
  set(x, y, z, id) {
    if (!this.inBounds(x, y, z)) return false;
    const i = this.index(x, y, z);
    if (this.cells[i] === id) return true;
    this.cells[i] = id;
    this.changed = true;
    return true;
  }

  /** Collision and the pickaxe's ray both ask the block registry, so sunstone counts too. */
  isSolid(x, y, z) {
    return solidBlock(this.get(x, y, z));
  }

  countBlocks() {
    let total = 0;
    for (let i = 0; i < this.cells.length; i++) if (this.cells[i] !== AIR) total++;
    return total;
  }

  /** Grow a whole island from the seed. Safe to call again: it clears the grid first. */
  generate() {
    this.cells.fill(AIR);
    this.rng = new Rng(this.seed);
    this.rimCells = [];
    this.shoreCells = [];
    this.pond = null;
    this.buildIsland();
    this.carvePond(ISLAND.centerX - 7, ISLAND.centerZ + 6, 4);
    this.growTrees(11);
    this.sprinkleCrystals(16);
    this.collectRim();
    this.collectShore();
    this.changed = true;
    return this;
  }

  /** The disc itself: a hill-shaded top, four layers of soil, and a keel that tapers to nothing. */
  buildIsland() {
    const { centerX, centerZ, radius, baseHeight, hillHeight, keelDepth } = ISLAND;
    for (let z = 0; z < WORLD.sizeZ; z++) {
      for (let x = 0; x < WORLD.sizeX; x++) {
        const dx = x - centerX;
        const dz = z - centerZ;
        const dist = Math.hypot(dx, dz);
        if (dist > radius) continue;
        const edge = dist / radius;
        // A soft shoulder: full height inland, dropping away over the last few blocks.
        const shoulder = Math.pow(Math.max(0, 1 - Math.pow(edge, 3.2)), 0.7);
        const swell = (this.fbm(x * 0.115, z * 0.115) - 0.46) * 2 * hillHeight * shoulder;
        const dip = (1 - shoulder) * -3;
        const top = Math.max(7, Math.round(baseHeight + swell + dip));
        const depth = Math.max(1, Math.round(1 + keelDepth * Math.pow(shoulder, 1.25)));
        const bottom = Math.max(1, top - depth);
        const beach = edge > 0.82;
        for (let y = bottom; y <= top; y++) {
          let id = STONE;
          if (y === top) id = beach ? SAND : GRASS;
          else if (y >= top - 3) id = beach ? SAND : DIRT;
          else if (y >= top - 6 && this.noise(x * 0.4, z * 0.4) > 0.72) id = DIRT;
          this.cells[this.index(x, y, z)] = id;
        }
      }
    }
  }

  /**
   * Sink a bowl and fill it: clear everything above the basin, line the floor with sand and drop a
   * layer of water just under the bank. The pond's centre and surface are kept for the shots.
   */
  carvePond(cx, cz, radius) {
    const r = Math.max(2, Math.floor(radius));
    let waterY = WORLD.sizeY;
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dz * dz > r * r) continue;
        const top = this.topSolid(cx + dx, cz + dz);
        if (top >= 0) waterY = Math.min(waterY, top + 1);
      }
    }
    if (waterY >= WORLD.sizeY) return;
    waterY = Math.max(3, waterY);
    this.pond = { x: cx, y: waterY + 1, z: cz, radius: r };

    const reach = r + 2;
    for (let dz = -reach; dz <= reach; dz++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = cx + dx;
        const z = cz + dz;
        if (!this.inBounds(x, 0, z)) continue;
        const d = Math.hypot(dx, dz);
        const top = this.topSolid(x, z);
        if (top < 0) continue;
        if (d <= r) {
          const floor = Math.max(1, waterY - 2 - Math.round((1 - d / r) * 2));
          for (let y = floor + 1; y <= Math.max(top, waterY); y++) this.cells[this.index(x, y, z)] = AIR;
          this.cells[this.index(x, floor, z)] = SAND;
          if (d <= r - 0.5) {
            for (let y = floor + 1; y <= waterY; y++) this.cells[this.index(x, y, z)] = WATER;
          }
        } else if (d <= r + 1.7) {
          this.cells[this.index(x, top, z)] = SAND;
        }
      }
    }
    this.changed = true;
  }

  /** Scatter driftwood trees over the grass, never in the pond and never at the crumbling rim. */
  growTrees(count) {
    const { centerX, centerZ, radius } = ISLAND;
    let grown = 0;
    let tries = 0;
    while (grown < count && tries < count * 60) {
      tries++;
      const angle = this.rng.float(0, Math.PI * 2);
      const dist = Math.sqrt(this.rng.float(0.02, 0.7)) * (radius - 3);
      const x = Math.round(centerX + Math.cos(angle) * dist);
      const z = Math.round(centerZ + Math.sin(angle) * dist);
      const ground = this.topSolid(x, z);
      if (ground < 4 || this.get(x, ground, z) !== GRASS) continue;
      if (this.pond && Math.hypot(x - this.pond.x, z - this.pond.z) < this.pond.radius + 3) continue;
      const trunk = 4 + this.rng.int(0, 2);
      for (let i = 1; i <= trunk; i++) this.set(x, ground + i, z, WOOD);
      const crownY = ground + trunk;
      for (let dy = -1; dy <= 2; dy++) {
        const spread = dy <= 0 ? 2 : 1;
        for (let ox = -spread; ox <= spread; ox++) {
          for (let oz = -spread; oz <= spread; oz++) {
            if (Math.hypot(ox, oz) > spread + 0.35) continue;
            if (ox === 0 && oz === 0 && dy <= 0) continue;
            if (this.rng.chance(0.12)) continue;
            const tx = x + ox;
            const ty = crownY + dy;
            const tz = z + oz;
            if (this.get(tx, ty, tz) === AIR) this.set(tx, ty, tz, LEAVES);
          }
        }
      }
      grown++;
    }
  }

  /** Bury small clusters of glowing ore in the stone, as far down as the keel allows. */
  sprinkleCrystals(count) {
    const { centerX, centerZ, radius } = ISLAND;
    for (let c = 0; c < count; c++) {
      const angle = this.rng.float(0, Math.PI * 2);
      const dist = Math.sqrt(this.rng.float(0.02, 0.82)) * (radius - 4);
      const x = Math.round(centerX + Math.cos(angle) * dist);
      const z = Math.round(centerZ + Math.sin(angle) * dist);
      const surface = this.topSolid(x, z);
      if (surface < 6) continue;
      for (let i = 0; i < 6; i++) {
        const ox = this.rng.int(-1, 1);
        const oy = this.rng.int(-4, -2);
        const oz = this.rng.int(-1, 1);
        if (this.get(x + ox, surface + oy, z + oz) === STONE) {
          this.set(x + ox, surface + oy, z + oz, ORE);
        }
      }
    }
  }

  /**
   * Every solid cell in the island's outer shell that shows a face to open air. These are the
   * blocks the void tide can take, so the list is rebuilt after a bout of crumbling.
   */
  collectRim() {
    const { centerX, centerZ, radius } = ISLAND;
    const cells = [];
    const inner = Math.max(2, radius - 2.9);
    for (let y = 1; y < WORLD.sizeY - 1; y++) {
      for (let z = 1; z < WORLD.sizeZ - 1; z++) {
        for (let x = 1; x < WORLD.sizeX - 1; x++) {
          if (this.cells[this.index(x, y, z)] === AIR) continue;
          if (!this.isSolid(x, y, z)) continue;
          const dist = Math.hypot(x - centerX, z - centerZ);
          if (dist < inner || dist > radius + 1.5) continue;
          const open = !this.isSolid(x + 1, y, z) || !this.isSolid(x - 1, y, z)
            || !this.isSolid(x, y, z + 1) || !this.isSolid(x, y, z - 1)
            || !this.isSolid(x, y + 1, z);
          if (open) cells.push({ x, y, z });
        }
      }
    }
    this.rimCells = cells;
    return cells;
  }

  /** Sand with sky above it: the pond's banks and the beach all around the isle. */
  collectShore() {
    const { centerX, centerZ, radius } = ISLAND;
    const cells = [];
    for (let y = 1; y < WORLD.sizeY - 1; y++) {
      for (let z = 0; z < WORLD.sizeZ; z++) {
        for (let x = 0; x < WORLD.sizeX; x++) {
          if (this.get(x, y, z) !== SAND) continue;
          if (this.get(x, y + 1, z) !== AIR) continue;
          const nearPond = this.pond !== null
            && Math.hypot(x - this.pond.x, z - this.pond.z) < this.pond.radius + 3;
          const nearEdge = Math.hypot(x - centerX, z - centerZ) > radius - 4;
          if (nearPond || nearEdge) cells.push({ x, y, z });
        }
      }
    }
    this.shoreCells = cells;
    return cells;
  }

  /** The first air block above the terrain in a column. */
  heightAt(x, z) {
    const top = this.topSolid(x, z);
    return top < 0 ? 0 : top + 1;
  }

  /** The highest solid (non-water) block in a column, or -1 for an empty column. */
  topSolid(x, z) {
    for (let y = WORLD.sizeY - 1; y >= 0; y--) {
      if (this.isSolid(x, y, z)) return y;
    }
    return -1;
  }

  /** Where a body dropped at fromY would come to rest: the y of the first free cell above ground. */
  landingHeight(x, z, fromY) {
    const start = Math.min(WORLD.sizeY - 1, Math.max(0, Math.floor(fromY)));
    for (let y = start; y >= 0; y--) {
      if (this.isSolid(x, y, z)) return y + 1;
    }
    return 0;
  }

  breakBlock(x, y, z) {
    if (!this.isSolid(x, y, z)) return false;
    return this.set(x, y, z, AIR);
  }

  placeBlock(x, y, z, id) {
    if (this.get(x, y, z) !== AIR) return false;
    if (!this.inBounds(x, y, z)) return false;
    return this.set(x, y, z, id);
  }

  /** After the tide has taken a bite, make sure there are still rim blocks to name. */
  collectRimIfNeeded() {
    if (this.rimCells.length < 40) this.collectRim();
    return this.rimCells;
  }

  /**
   * The voxel the eye's ray meets first, by an Amanatides–Woo grid walk. Returned with the face's
   * normal so the caller can place a block against it.
   */
  raycast(origin, dir, maxDist) {
    const len = Math.hypot(dir.x, dir.y, dir.z);
    if (len < 1e-6) return null;
    const dx = dir.x / len;
    const dy = dir.y / len;
    const dz = dir.z / len;
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);
    const stepX = dx > 0 ? 1 : -1;
    const stepY = dy > 0 ? 1 : -1;
    const stepZ = dz > 0 ? 1 : -1;
    const deltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
    const deltaY = dy === 0 ? Infinity : Math.abs(1 / dy);
    const deltaZ = dz === 0 ? Infinity : Math.abs(1 / dz);
    let maxX = dx === 0 ? Infinity : (dx > 0 ? x + 1 - origin.x : origin.x - x) / Math.abs(dx);
    let maxY = dy === 0 ? Infinity : (dy > 0 ? y + 1 - origin.y : origin.y - y) / Math.abs(dy);
    let maxZ = dz === 0 ? Infinity : (dz > 0 ? z + 1 - origin.z : origin.z - z) / Math.abs(dz);
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let travelled = 0;

    while (travelled <= maxDist) {
      if (this.isSolid(x, y, z)) {
        return { x, y, z, nx, ny, nz, id: this.get(x, y, z), distance: travelled };
      }
      if (maxX < maxY && maxX < maxZ) {
        x += stepX;
        travelled = maxX;
        maxX += deltaX;
        nx = -stepX; ny = 0; nz = 0;
      } else if (maxY < maxZ) {
        y += stepY;
        travelled = maxY;
        maxY += deltaY;
        nx = 0; ny = -stepY; nz = 0;
      } else {
        z += stepZ;
        travelled = maxZ;
        maxZ += deltaZ;
        nx = 0; ny = 0; nz = -stepZ;
      }
      if (y < 0 || y >= WORLD.sizeY) return null;
      if (x < 0 || x >= WORLD.sizeX || z < 0 || z >= WORLD.sizeZ) return null;
    }
    return null;
  }

  /** One atlas-tinted CanvasTexture, shared by every mesh the world builds. */
  atlasTexture() {
    if (this.atlas === null) {
      const tex = new THREE.CanvasTexture(this.texture);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
      this.atlas = tex;
    }
    return this.atlas;
  }

  materialsFor() {
    if (this.materials !== null) return this.materials;
    const map = this.atlasTexture();
    this.materials = {
      solid: new THREE.MeshLambertMaterial({ map }),
      glow: new THREE.MeshBasicMaterial({ map }),
      water: new THREE.MeshLambertMaterial({ map, transparent: true, opacity: 0.74, depthWrite: false }),
    };
    return this.materials;
  }

  /** Build a group of three merged meshes: lit blocks, glowing blocks and the pond's water. */
  buildMeshes() {
    const group = new THREE.Group();
    group.name = 'island';
    const buckets = {
      solid: { pos: [], norm: [], uv: [], idx: [] },
      glow: { pos: [], norm: [], uv: [], idx: [] },
      water: { pos: [], norm: [], uv: [], idx: [] },
    };

    for (let y = 0; y < WORLD.sizeY; y++) {
      for (let z = 0; z < WORLD.sizeZ; z++) {
        for (let x = 0; x < WORLD.sizeX; x++) {
          const id = this.cells[this.index(x, y, z)];
          if (id === AIR) continue;
          const bucket = id === WATER ? buckets.water : (isGlow(id) ? buckets.glow : buckets.solid);
          for (const face of FACES) {
            const neighbour = this.get(x + face.n[0], y + face.n[1], z + face.n[2]);
            if (neighbour === id) continue;
            if (isOpaque(neighbour)) continue;
            const tile = tileFor(id, face.slot);
            addFace(bucket, x, y, z, face, tile);
          }
        }
      }
    }

    const mats = this.materialsFor();
    for (const [name, bucket] of Object.entries(buckets)) {
      if (bucket.idx.length === 0) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(bucket.pos, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(bucket.norm, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uv, 2));
      geometry.setIndex(bucket.idx);
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, mats[name]);
      mesh.name = `island-${name}`;
      if (name === 'glow') mesh.renderOrder = 1;
      if (name === 'water') mesh.renderOrder = 2;
      group.add(mesh);
    }
    return group;
  }

  /** Swap the old meshes for fresh ones. main.js calls this whenever `changed` is set. */
  refreshMeshes(parent) {
    if (this.group !== null) {
      parent.remove(this.group);
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
      });
      this.group = null;
    }
    this.group = this.buildMeshes();
    parent.add(this.group);
    this.changed = false;
    return this.group;
  }
}

/** Push one textured quad (two triangles) into a bucket of raw attribute arrays. */
function addFace(bucket, x, y, z, face, tile) {
  const base = bucket.pos.length / 3;
  const col = tile % ATLAS_COLS;
  const row = Math.floor(tile / ATLAS_COLS);
  const inset = 0.5 / TILE;
  const u0 = (col + inset) / ATLAS_COLS;
  const u1 = (col + 1 - inset) / ATLAS_COLS;
  const v1 = 1 - (row + inset) / ATLAS_ROWS;
  const v0 = 1 - (row + 1 - inset) / ATLAS_ROWS;
  const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  for (let i = 0; i < 4; i++) {
    const c = face.corners[i];
    bucket.pos.push(x + c[0], y + c[1], z + c[2]);
    bucket.norm.push(face.n[0], face.n[1], face.n[2]);
    bucket.uv.push(corners[i][0], corners[i][1]);
  }
  bucket.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
