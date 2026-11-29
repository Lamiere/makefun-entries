// The body in the world: a capsule's worth of axis-aligned boxes that walks, falls, jumps and
// refuses to pass through blocks. It knows nothing about the camera or the keyboard; main.js asks
// it for a position and points the camera at the eyes.

import { PLAYER } from './config.js';
import { isSolid, WATER } from './blocks.js';

const EPS = 1e-4;

export class Player {
  constructor(world, spawn) {
    this.world = world;
    this.pos = { x: spawn.x, y: spawn.y, z: spawn.z };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = false;
    this.inWater = false;
    this.walkPhase = 0;
    this.fellInVoid = false;
  }

  get eyeY() {
    return this.pos.y + PLAYER.eye;
  }

  respawn(spawn) {
    this.pos = { x: spawn.x, y: spawn.y, z: spawn.z };
    this.vel = { x: 0, y: 0, z: 0 };
    this.fellInVoid = false;
    this.onGround = false;
    this.inWater = false;
    this.walkPhase = 0;
  }

  collidesAt(x, y, z) {
    const r = PLAYER.radius;
    const minX = Math.floor(x - r + EPS);
    const maxX = Math.floor(x + r - EPS);
    const minY = Math.floor(y + EPS);
    const maxY = Math.floor(y + PLAYER.height - EPS);
    const minZ = Math.floor(z - r + EPS);
    const maxZ = Math.floor(z + r - EPS);
    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (isSolid(this.world.get(bx, by, bz))) return true;
        }
      }
    }
    return false;
  }

  moveAxis(axis, amount) {
    if (amount === 0) return false;
    const next = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
    next[axis] += amount;
    if (!this.collidesAt(next.x, next.y, next.z)) {
      this.pos[axis] = next[axis];
      return false;
    }
    // Step to the face of the block we met, never into it: binary search the furthest free
    // offset from the current position along this axis.
    const sign = Math.sign(amount);
    let lo = 0;
    let hi = Math.abs(amount);
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      const test = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
      test[axis] = this.pos[axis] + sign * mid;
      if (this.collidesAt(test.x, test.y, test.z)) hi = mid;
      else lo = mid;
    }
    this.pos[axis] = this.pos[axis] + sign * lo;
    return true;
  }

  update(dt, intent) {
    // Water is slower and bobs the player up a little, so a pond is a place, not a trap.
    const feet = this.world.get(Math.floor(this.pos.x), Math.floor(this.pos.y + 0.4), Math.floor(this.pos.z));
    this.inWater = feet === WATER;

    const speed = (intent.run ? PLAYER.runSpeed : PLAYER.walkSpeed) * (this.inWater ? 0.62 : 1);
    const wishX = intent.x;
    const wishZ = intent.z;
    const len = Math.hypot(wishX, wishZ);
    const targetX = len > 0 ? (wishX / len) * speed : 0;
    const targetZ = len > 0 ? (wishZ / len) * speed : 0;
    const accel = PLAYER.accel * (this.onGround ? 1 : 0.55) * (this.inWater ? 0.6 : 1);

    this.vel.x = approach(this.vel.x, targetX, accel * dt);
    this.vel.z = approach(this.vel.z, targetZ, accel * dt);

    if (intent.jump) {
      if (this.onGround) {
        this.vel.y = PLAYER.jumpSpeed;
        this.onGround = false;
      } else if (this.inWater) {
        this.vel.y = 4.4;
      }
    }

    // Gravity, with a slower sink in water.
    const gravity = this.inWater ? 6.5 : PLAYER.gravity;
    this.vel.y -= gravity * dt;
    this.vel.y = Math.max(this.vel.y, -46);

    // Horizontal first so stepping over a lip feels natural, then vertical.
    const hitX = this.moveAxis('x', this.vel.x * dt);
    if (hitX) this.vel.x = 0;
    const hitZ = this.moveAxis('z', this.vel.z * dt);
    if (hitZ) this.vel.z = 0;
    const hitY = this.moveAxis('y', this.vel.y * dt);
    if (hitY) {
      if (this.vel.y < 0) this.onGround = true;
      this.vel.y = 0;
    } else if (this.vel.y < -0.1) {
      this.onGround = false;
    }

    // Ground probe: standing on a block with no downward motion still counts as grounded.
    if (!this.onGround && this.vel.y <= 0) {
      this.onGround = this.collidesAt(this.pos.x, this.pos.y - 0.06, this.pos.z);
    }

    const planar = Math.hypot(this.vel.x, this.vel.z);
    // Wrap the stride phase: a long session would otherwise grow it without bound.
    this.walkPhase = (this.walkPhase + planar * dt * 2.1) % (Math.PI * 2);
    this.moving = planar > 0.4 && this.onGround;

    this.fellInVoid = this.pos.y < PLAYER.voidY;
    return this;
  }

  /** Where the eye is and which way it looks, as three.js wants them. */
  cameraState() {
    return {
      x: this.pos.x,
      y: this.pos.y + PLAYER.eye,
      z: this.pos.z,
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }
}

function approach(value, target, delta) {
  if (value < target) return Math.min(value + delta, target);
  if (value > target) return Math.max(value - delta, target);
  return target;
}