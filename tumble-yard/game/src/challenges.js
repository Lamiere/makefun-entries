// Tumble Yard — the three starred challenges, score, and stars.
import { Composite } from './matter-shim.js';
import { TOWER, BASKET, GAP, CRATE_SPAWN } from './config.js';
import { spawnCrate } from './tools.js';

export function createChallenges() {
  return {
    done: { tower: false, basket: false, bridge: false },
    stars: 0,
    score: 0,
    cratesCrossed: 0,
    cratesReleased: 0,
    towerBlocksDown: 0,
    message: '',
  };
}

export function award(state, id, points, label) {
  if (state.done[id]) return false;
  state.done[id] = true;
  state.stars += 1;
  state.score += points;
  state.message = `★ ${label} — +${points} pts`;
  return true;
}

// Called every engine tick: checks the world against each challenge.
export function tickChallenges(world, state, towerBlocks) {
  const bodies = Composite.allBodies(world);

  // (1) Topple the Tower — every tower block off its platform.
  if (!state.done.tower) {
    let down = 0;
    for (const b of towerBlocks) {
      // Platform spans x 60–260 (|x-160| <= 100); past its edge, or fallen
      // to the ground below, the block is down.
      const off = b.position.y > TOWER.platformY + 40 || Math.abs(b.position.x - TOWER.x) > 105;
      if (off) down++;
    }
    state.towerBlocksDown = down;
    if (down >= towerBlocks.length) {
      award(state, 'tower', 100, 'Topple the Tower complete!');
    }
  }

  // (2) Basket Shot — any ball resting inside the basket.
  if (!state.done.basket) {
    for (const b of bodies) {
      if (b.label !== 'ball') continue;
      const inside =
        b.position.x > BASKET.cx - BASKET.halfW + 6 &&
        b.position.x < BASKET.cx + BASKET.halfW - 6 &&
        b.position.y > BASKET.bottomY - BASKET.wallH + 8 &&
        b.position.y < BASKET.bottomY;
      if (inside && Math.abs(b.velocity.x) < 1.2 && Math.abs(b.velocity.y) < 1.2) {
        award(state, 'basket', 100, 'Basket Shot — nothing but net!');
        break;
      }
    }
  }

  // (3) Bridge the Gap — 3 released crates make it past the far edge of the
  // pit, OR 3 crates rest on planks spanning the pit (the bridge holds them).
  if (!state.done.bridge) {
    let crossed = 0;
    for (const b of bodies) {
      if (b.label !== 'crate') continue;
      const speed = Math.hypot(b.velocity.x, b.velocity.y);
      const rolledAcross = b.plugin && b.plugin.crossing && b.position.x > GAP.x1 + 12 && b.position.y < 700;
      const restingOnBridge =
        b.position.x > GAP.x0 - 10 && b.position.x < GAP.x1 + 10 &&
        b.position.y < 688 && speed < 1.0;
      if (rolledAcross || restingOnBridge) crossed++;
    }
    state.cratesCrossed = crossed;
    if (crossed >= 3) {
      award(state, 'bridge', 100, 'Bridge the Gap — 3 crates across!');
    }
  }
}

export function releaseCrates(world, state) {
  for (let i = 0; i < 3; i++) {
    spawnCrate(world, CRATE_SPAWN.x - i * 48, CRATE_SPAWN.y - i * 6, 4.0, true);
  }
  state.cratesReleased += 3;
  state.message = 'Crates rolling — bridge the pit with planks!';
}

export function addPoints(state, n) {
  state.score += n;
}
