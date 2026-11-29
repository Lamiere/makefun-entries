// Gobble Escape — deterministic screenshot scenes for ?shot=.
// Each scene builds a fixed world state (seeded RNG) so a screenshot is
// exactly reproducible. Used only when the page is opened with ?shot=.

import { CONFIG as C } from "./config.js";
import { makeObstacle, stageFor } from "./world.js";

// Put the turkey mid-jump over a fence at the given distance.
function jumpOverFence(world, fenceX) {
  world.turkey.y = C.groundY - C.turkeyHeight - 120;
  world.turkey.vy = -320;
  world.turkey.onGround = false;
  world.obstacles.push({ ...makeObstacle("fence", fenceX), passed: false });
}

export function buildShot(world, name) {
  switch (name) {
    case "start":
      world.reset();
      world.state = "title";
      world.best = 1240;
      return true;

    case "play": {
      // A dense action frame: ~300 m into the farmyard, turkey mid-jump
      // over a fence, farmer close behind, corn ahead, a knife falling.
      world.reset();
      world.state = "playing";
      world.distance = 300;
      world.score = 240;
      world.lives = 3;
      world.speed = 390;
      world.time = 6.2;
      world.farmerGap = 78;
      jumpOverFence(world, 470);
      world.obstacles.push({ ...makeObstacle("hay", 700), passed: false });
      const knife = makeObstacle("knife", 880, world.rng);
      knife.state = "fall";
      knife.y = 120;
      world.obstacles.push(knife);
      world.obstacles.push({ ...makeObstacle("fence", 1060), passed: false });
      for (let i = 0; i < 3; i++) {
        world.corn.push({ x: 560 + i * 46, y: C.groundY - 190, taken: false });
      }
      world.corn.push({ x: 990, y: C.groundY - 150, taken: false });
      return true;
    }

    case "kitchen": {
      // ~700 m in, kitchen stage, the oven looming ahead.
      world.reset();
      world.state = "playing";
      world.distance = 720;
      world.score = 610;
      world.lives = 2;
      world.speed = 520;
      world.time = 14.6;
      world.farmerGap = 150;
      world.turkey.y = C.groundY - C.turkeyHeight;
      world.obstacles.push({ ...makeObstacle("oven", 760), passed: false });
      world.obstacles.push({ ...makeObstacle("beam", 1040), passed: false });
      const knife = makeObstacle("knife", 560, world.rng);
      knife.state = "stuck";
      knife.y = C.groundY - knife.h;
      world.obstacles.push(knife);
      for (let i = 0; i < 3; i++) {
        world.corn.push({ x: 640 + i * 46, y: C.groundY - 180, taken: false });
      }
      return true;
    }

    case "end": {
      world.reset();
      world.state = "escaped";
      world.distance = C.winDistance;
      world.score = 1280;
      world.lives = 2;
      world.best = 1280;
      return true;
    }

    default:
      return false;
  }
}

export function stageNameFor(distance) {
  return stageFor(distance).name;
}
