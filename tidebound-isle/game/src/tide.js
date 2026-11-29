// The void tide: a 75-second loop of calm, warning, collapse and retreat. It owns its own clock and
// its three glowing meshes (a ring, a halo and the wall of void-water), and it reaches into the
// world only to take rim blocks or leave tideglass and sunstones behind. The rest of the game just
// hears about it through the HUD, the effects and the sounds.

import { TIDE, ISLAND, SKY, COLORS } from './config.js';
import { AIR, SAND, SUNSTONE, TIDEGLASS, isSolid } from './blocks.js';
import { Rng } from './random.js';

export const LOW = 'low';
export const RISE = 'rise';
export const HIGH = 'high';
export const EBB = 'ebb';

const WALL_HEIGHT = 30;

export class Tide {
  /**
   * @param {{world:object, scene:object, effects:object, sound:object, hud:object,
   *          onWashUp?:Function, onCrumble?:Function}} deps
   */
  constructor({ world, scene, effects, sound, hud, onWashUp, onCrumble }) {
    this.world = world;
    this.scene = scene;
    this.effects = effects;
    this.sound = sound;
    this.hud = hud;
    this.onWashUp = onWashUp ?? null;
    this.onCrumble = onCrumble ?? null;
    this.rng = new Rng(world.seed * 31 + 7);
    this.clock = 0;
    this.phase = LOW;
    this.level = 0;
    this.lastCycle = 0;
    this.crumbleTimer = 0;
    this.sprayTimer = 0;
    this.glitterTimer = 0;
    this.rewarded = false;
    this.spawned = 0;
    this.bursts = 0;
    this.crumbleFlash = 0;
    this.rimRadius = ISLAND.radius + 2.4;
    this.baseY = TIDE.lowY;
    this.tideY = TIDE.lowY;
    this.secondsLeft = TIDE.lowSeconds;
    this.ring = null;
    this.halo = null;
    this.wall = null;
    this.ringMat = null;
    this.haloMat = null;
    this.wallMat = null;
  }

  /** Three rings/cylinders of glow around the island, all driven by `level` every frame. */
  buildVisuals() {
    const radius = this.rimRadius;
    const cx = ISLAND.centerX;
    const cz = ISLAND.centerZ;
    this.baseY = TIDE.lowY;

    this.ringMat = new THREE.MeshBasicMaterial({
      color: SKY.tide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.38, 8, 96), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.set(cx, this.baseY, cz);
    this.ring.renderOrder = 2;
    this.scene.add(this.ring);

    this.haloMat = new THREE.MeshBasicMaterial({
      color: SKY.tideDeep,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.halo = new THREE.Mesh(new THREE.TorusGeometry(radius, 1.5, 6, 96), this.haloMat);
    this.halo.rotation.x = -Math.PI / 2;
    this.halo.position.set(cx, this.baseY, cz);
    this.halo.renderOrder = 2;
    this.scene.add(this.halo);

    this.wallMat = new THREE.MeshBasicMaterial({
      color: SKY.tideDeep,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, WALL_HEIGHT, 64, 1, true), this.wallMat);
    this.wall.position.set(cx, this.baseY - WALL_HEIGHT / 2, cz);
    this.wall.renderOrder = 1;
    this.scene.add(this.wall);

    this.poseVisuals(0);
    return this;
  }

  /** Where the ring sits for a tide level, in world units. */
  heightFor(level) {
    const clamped = Math.max(0, Math.min(1, level));
    return TIDE.lowY + (TIDE.highY - TIDE.lowY) * clamped;
  }

  /** Place the ring, halo and wall from the current level, with a slow shimmer. */
  poseVisuals(time) {
    if (this.ring === null) return;
    const y = this.heightFor(this.level);
    this.tideY = y;
    const cx = ISLAND.centerX;
    const cz = ISLAND.centerZ;
    const pulse = 1 + Math.sin(time * 2.1) * 0.012 + this.level * 0.025;

    this.ring.position.set(cx, y, cz);
    this.ring.scale.set(1, pulse, 1);
    this.ring.rotation.z = time * 0.16;
    this.ringMat.opacity = 0.6 + this.level * 0.38 + Math.sin(time * 4.4) * 0.05;

    this.halo.position.set(cx, y - 0.2, cz);
    this.halo.scale.set(1, 1 + this.level * 0.35, 1);
    this.haloMat.opacity = 0.1 + this.level * 0.22;

    const wallScale = 0.32 + this.level * 0.68;
    this.wall.scale.set(1, wallScale, 1);
    this.wall.position.set(cx, y - (WALL_HEIGHT * wallScale) / 2, cz);
    this.wallMat.opacity = 0.035 + this.level * 0.17;
  }

  /** Back to the start of a fresh cycle after a restart. */
  reset(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) this.rng = new Rng(seed);
    this.clock = 0;
    this.lastCycle = 0;
    this.phase = LOW;
    this.level = 0;
    this.secondsLeft = TIDE.lowSeconds;
    this.crumbleTimer = 0;
    this.sprayTimer = 0;
    this.glitterTimer = 0;
    this.rewarded = false;
    this.spawned = 0;
    this.bursts = 0;
    this.crumbleFlash = 0;
    this.poseVisuals(0);
    return this;
  }

  /** Freeze the clock at a point that shows one phase, for the screenshot scenes. */
  pose(phase) {
    const frozen = {
      [LOW]: 2,
      [RISE]: TIDE.lowSeconds + 2,
      [HIGH]: TIDE.lowSeconds + TIDE.riseSeconds + 6,
      [EBB]: TIDE.cycle - 2,
    };
    this.clock = frozen[phase] ?? 2;
    this.lastCycle = 0;
    this.readClock();
    this.poseVisuals(0);
    this.pushHud();
    return this;
  }

  /** Split the clock into phase, level and seconds remaining in this phase. */
  readClock() {
    const cycle = TIDE.cycle;
    const t = ((this.clock % cycle) + cycle) % cycle;
    const lowEnd = TIDE.lowSeconds;
    const riseEnd = lowEnd + TIDE.riseSeconds;
    const highEnd = riseEnd + TIDE.highSeconds;
    let phase;
    let level;
    let secondsLeft;
    if (t < lowEnd) {
      phase = LOW;
      level = 0;
      secondsLeft = lowEnd - t;
    } else if (t < riseEnd) {
      phase = RISE;
      level = smooth((t - lowEnd) / TIDE.riseSeconds);
      secondsLeft = riseEnd - t;
    } else if (t < highEnd) {
      phase = HIGH;
      level = 1;
      secondsLeft = highEnd - t;
    } else {
      phase = EBB;
      level = 1 - smooth((t - highEnd) / Math.max(1e-6, cycle - highEnd));
      secondsLeft = cycle - t;
    }
    this.phase = phase;
    this.level = level;
    this.secondsLeft = secondsLeft;
    this.lastCycle = Math.floor(this.clock / cycle);
    return phase;
  }

  /** One frame of the tide: advance, react to a phase change, take bites out of the rim, tell HUD. */
  update(dt, player, time) {
    if (this.crumbleFlash > 0) this.crumbleFlash = Math.max(0, this.crumbleFlash - dt);
    this.clock += dt;
    const was = this.phase;
    this.readClock();
    if (this.phase !== was) this.enterPhase(was);

    if (this.phase === HIGH) {
      this.crumbleTimer -= dt;
      if (this.crumbleTimer <= 0) {
        this.crumbleBurst(player);
        this.crumbleTimer = TIDE.crumbleEvery;
      }
      this.sprayTimer -= dt;
      if (this.sprayTimer <= 0) {
        this.sprayAlongRim();
        this.sprayTimer = 0.2;
      }
    }

    this.poseVisuals(time);
    this.pushHud();
    return this;
  }

  pushHud() {
    if (this.hud === null || this.hud === undefined) return;
    this.hud.setTide({
      level: this.level,
      phase: this.phase,
      secondsLeft: this.secondsLeft,
      danger: this.phase === HIGH,
    });
  }

  /** What each new phase says and does, once. */
  enterPhase(from) {
    const phase = this.phase;
    if (phase === RISE) {
      this.sound?.tideWarn?.();
      this.hud?.toast?.('THE TIDE IS RISING', true);
    } else if (phase === HIGH) {
      this.rewarded = false;
      this.crumbleTimer = 0.8;
      this.hud?.toast?.('BUILD UP OR THE RIM TAKES YOUR FOOTING', true);
    } else if (phase === EBB) {
      this.hud?.toast?.('THE TIDE IS FALLING');
    } else if (phase === LOW) {
      this.rewardThisLowTide();
    }
    this.pushHud();
    return phase;
  }

  /** Once a low tide: fresh tideglass on the rim and sunstones on the sand. */
  rewardThisLowTide() {
    if (this.rewarded) return 0;
    this.rewarded = true;
    const glass = this.sproutTideglass(5 + this.rng.int(0, 3));
    const stones = this.washUpSunstones(2);
    this.sound?.tideFall?.();
    if (stones > 0) this.hud?.toast?.('SUNSTONES WASH ASHORE · TIDEGLASS SPROUTS');
    else this.hud?.toast?.('THE TIDE FALLS · TIDEGLASS SPROUTS');
    return glass + stones;
  }

  /** Turn rim blocks into tideglass where the sky can reach them. */
  sproutTideglass(count) {
    const cells = this.world.rimCells;
    if (!Array.isArray(cells) || cells.length === 0) return 0;
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 30) {
      tries++;
      const cell = cells[this.rng.int(0, cells.length - 1)];
      if (cell === undefined) break;
      if (!isSolid(this.world.get(cell.x, cell.y, cell.z))) continue;
      if (this.world.get(cell.x, cell.y + 1, cell.z) !== AIR) continue;
      if (this.world.set(cell.x, cell.y, cell.z, TIDEGLASS)) {
        placed++;
        this.effects?.spawnGlitter?.(cell.x + 0.5, cell.y + 1.1, cell.z + 0.5, COLORS.tideglass, 4);
      }
    }
    return placed;
  }

  /** Drop sunstones on open shore sand and tell the game where they landed. */
  washUpSunstones(count) {
    const shore = this.world.shoreCells;
    if (!Array.isArray(shore) || shore.length === 0) return 0;
    const placed = [];
    let tries = 0;
    while (placed.length < count && tries < count * 40) {
      tries++;
      const cell = shore[this.rng.int(0, shore.length - 1)];
      if (cell === undefined) break;
      if (this.world.get(cell.x, cell.y, cell.z) !== SAND) continue;
      if (this.world.get(cell.x, cell.y + 1, cell.z) !== AIR) continue;
      if (this.world.set(cell.x, cell.y + 1, cell.z, SUNSTONE)) {
        placed.push({ x: cell.x, y: cell.y + 1, z: cell.z });
        this.effects?.spawnGlitter?.(cell.x + 0.5, cell.y + 1.5, cell.z + 0.5, COLORS.sunstone, 5);
      }
    }
    if (placed.length > 0) {
      this.spawned += placed.length;
      this.onWashUp?.(placed);
    }
    return placed.length;
  }

  /**
   * Take a few rim blocks away into the void. Never a sunstone: the tide is the hazard, not a
   * thief. Returns how many fell.
   */
  crumbleBurst(player) {
    this.world.collectRimIfNeeded();
    const cells = this.world.rimCells;
    if (!Array.isArray(cells) || cells.length === 0) return 0;
    const fallen = [];
    let tries = 0;
    const want = TIDE.crumbleBurst;
    while (fallen.length < want && tries < want * 40 && cells.length > 0) {
      tries++;
      const i = this.rng.int(0, cells.length - 1);
      const cell = cells[i];
      if (cell === undefined) break;
      if (cell.y < 8) {
        cells.splice(i, 1);
        continue;
      }
      const id = this.world.get(cell.x, cell.y, cell.z);
      if (!isSolid(id)) {
        cells.splice(i, 1);
        continue;
      }
      if (id === SUNSTONE) continue;
      if (!this.world.set(cell.x, cell.y, cell.z, AIR)) continue;
      cells.splice(i, 1);
      fallen.push(cell);
      this.bursts++;
      this.effects?.spawnBurst?.(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5, crumbColor(id), 9, 3.1, 1.2);
      this.onCrumble?.(cell);
    }
    if (fallen.length > 0) {
      this.crumbleFlash = 0.55;
      this.sound?.crumble?.();
    }
    return fallen.length;
  }

  /** A little spray thrown off the rim while the tide is high. */
  sprayAlongRim() {
    const cells = this.world.rimCells;
    if (!Array.isArray(cells) || cells.length === 0) return;
    const cell = cells[this.rng.int(0, cells.length - 1)];
    if (cell === undefined) return;
    const y = Math.max(this.tideY, cell.y + 1);
    this.effects?.spawnBurst?.(cell.x + 0.5, y, cell.z + 0.5, SKY.tide, 3, 1.7, 1.1);
  }

  /** Occasional sparkle on the sunstones still waiting to be picked up. */
  glitterSunstones(positions, dt) {
    this.glitterTimer -= dt;
    if (this.glitterTimer > 0) return;
    this.glitterTimer = 0.26;
    if (!Array.isArray(positions) || positions.length === 0) return;
    const p = positions[this.rng.int(0, positions.length - 1)];
    if (p === undefined) return;
    this.effects?.spawnGlitter?.(p.x + 0.5, p.y + 1.0, p.z + 0.5, COLORS.sunstone, 2);
  }
}

/** Smoothstep, so the ring's climb and fall ease instead of snapping. */
function smooth(t) {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
}

/** The dust a broken rim block leaves behind. */
function crumbColor(id) {
  switch (id) {
    case 1: return 0x4b9a3f;
    case 2: return 0x7a5334;
    case 4: return 0xe8d69b;
    case 5: return 0x6b4a2c;
    case 6: return 0x2f6b34;
    default: return 0x8b93a1;
  }
}

/**
 * One full cycle of the void tide, in the order the clock visits the phases. Named here so a HUD, a
 * test or a future scene can reason about the tide without re-typing the four phase names.
 */
export const PHASES = [LOW, RISE, HIGH, EBB];

/** The phase that follows one phase in the cycle; an unknown name restarts the cycle at LOW. */
export function phaseAfter(phase) {
  const at = PHASES.indexOf(phase);
  return at === -1 ? LOW : PHASES[(at + 1) % PHASES.length];
}
