// Tumble Yard — deterministic screenshot scenes (?shot=...&seed=N).
// Each scene scripts the world, then main.js raises window.__shotReady
// once the scene has settled into a photogenic moment.
import { Bodies, Body, Composite } from './matter-shim.js';
import { GAP, TOWER, BASKET, rng } from './config.js';
import { spawnBody, spawnCrate, explode } from './tools.js';
import { award } from './challenges.js';

// Returns how long (ms) to wait before the scene is ready to capture.
export function applyShot(shot, seed, world, engine, challenges) {
  const rand = rng(seed || 7);
  switch (shot) {
    case 'play': {
      // Tower mid-collapse: a bomb pops beside the tower and balls fly in.
      const bomb = spawnBody(world, 'bomb', TOWER.x + 60, TOWER.platformY - 10);
      explode(world, bomb, null);
      for (let i = 0; i < 3; i++) {
        const b = spawnBody(world, 'ball', 330 + rand() * 60, 380 + i * 45);
        Body.setVelocity(b, { x: -8 - rand() * 3, y: -2 - rand() * 2 });
        Body.setAngularVelocity(b, 0.2);
      }
      const box = spawnBody(world, 'box', 420, 320);
      Body.setVelocity(box, { x: -7, y: -3 });
      return 850;
    }
    case 'vehicle': {
      // The car launches off the top of the ramp, wheels in the air.
      for (const b of Composite.allBodies(world)) {
        if (b.label === 'car' || b.label === 'wheel') {
          Body.setVelocity(b, { x: -6.5, y: -8.5 });
          Body.setAngularVelocity(b, b.label === 'wheel' ? -0.6 : 0.12);
        }
      }
      return 700;
    }
    case 'built': {
      // A finished plank bridge holds three crates over the pit; a ball
      // sits in the basket and two challenges already show as complete.
      const midX = (GAP.x0 + GAP.x1) / 2;
      spawnBody(world, 'plank', midX - 45, 682, { length: 130, angle: 0.04 });
      spawnBody(world, 'plank', midX + 45, 682, { length: 130, angle: -0.04 });
      spawnBody(world, 'plank', midX, 668, { length: 150, angle: 0 });
      spawnCrate(world, midX - 40, 630, 0.4);
      spawnCrate(world, midX + 5, 630, 0.2);
      spawnCrate(world, midX + 48, 630, 0);
      const ball = spawnBody(world, 'ball', BASKET.cx, BASKET.bottomY - 30);
      Body.setVelocity(ball, { x: 0, y: 0 });
      award(challenges, 'bridge', 100, 'Bridge the Gap — 3 crates across!');
      award(challenges, 'basket', 100, 'Basket Shot — nothing but net!');
      return 1300;
    }
    case 'basket': {
      // A ball drops into the basket as the camera catches it.
      const ball = spawnBody(world, 'ball', BASKET.cx + 30, 380);
      Body.setVelocity(ball, { x: -1.2, y: 1 });
      return 1100;
    }
    case 'start':
    default:
      return 1200;
  }
}
