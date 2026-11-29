// Gobble Escape — the game state and simulation. No drawing here: world.js
// only moves things, detects collisions and decides win/lose. render.js
// draws whatever state this holds.

import { CONFIG as C } from "./config.js";
import { mulberry32, pick } from "./random.js";

export function stageFor(distance) {
  for (const s of C.stages) {
    if (distance >= s.from && distance < s.to) return s;
  }
  return C.stages[C.stages.length - 1];
}

export function speedFor(distance) {
  return Math.min(C.maxSpeed, C.baseSpeed + distance * C.speedPerMetre);
}

// One obstacle. kind: fence | hay | beam | knife | oven.
// x is the world position in px (the turkey sits at turkeyX; the world
// scrolls left). y is the top of the obstacle for knives (they fall).
export function makeObstacle(kind, x, rng) {
  const base = { kind, x, passed: false, hit: false };
  switch (kind) {
    case "fence":
      return { ...base, w: 26, h: 96, y: C.groundY - 96 };
    case "hay":
      return { ...base, w: 74, h: 64, y: C.groundY - 64 };
    case "beam":
      // A low beam: hang it so the turkey must duck under it.
      return { ...base, w: 90, h: 44, y: C.groundY - 128 };
    case "knife": {
      // A falling carving knife: it warns with a shadow, then drops.
      const w = 22;
      return {
        ...base,
        w,
        h: 92,
        y: -120,
        state: "warn",
        timer: C.knifeWarnTime,
        warnX: x + (rng ? rng() * 40 - 20 : 0),
      };
    }
    case "oven":
      return { ...base, w: 150, h: 190, y: C.groundY - 190 };
    default:
      return { ...base, w: 26, h: 96, y: C.groundY - 96 };
  }
}

export class World {
  constructor(seed = 12345) {
    this.rng = mulberry32(seed);
    this.reset();
  }

  reset() {
    this.state = "title"; // title | playing | caught | escaped
    this.distance = 0;
    this.score = 0;
    this.lives = C.lives;
    this.speed = C.baseSpeed;
    this.turkey = {
      x: C.turkeyX,
      y: C.groundY - C.turkeyHeight, // top of the turkey
      vy: 0,
      onGround: true,
      ducking: false,
      duckTimer: 0,
      height: C.turkeyHeight,
    };
    this.farmerGap = C.farmerStartGap;
    this.obstacles = [];
    this.corn = [];
    this.nextSpawnX = C.width + 200;
    this.time = 0;
    this.hitFlash = 0;
    this.best = 0;
    this.events = []; // transient event names for sound: "corn", "hit", ...
    this.stage = stageFor(0);
  }

  start() {
    this.reset();
    this.state = "playing";
  }

  get farmerX() {
    return this.turkey.x - this.farmerGap - 70;
  }

  // --- spawning -----------------------------------------------------------

  _spawnObstacle() {
    const stage = stageFor(this.distance);
    const kind = pick(this.rng, stage.kinds);
    const x = this.nextSpawnX;
    this.obstacles.push(makeObstacle(kind, x, this.rng));
    // Corn arcs sit just before some obstacles to reward jumping.
    if (kind === "fence" || kind === "hay") {
      for (let i = 0; i < C.cornArcGap; i++) {
        this.corn.push({
          x: x - 150 + i * 46,
          y: C.groundY - 150 - Math.sin((i / (C.cornArcGap - 1)) * Math.PI) * 60,
          taken: false,
        });
      }
    }
    const gap = C.obstacleGapMin + this.rng() * (C.obstacleGapMax - C.obstacleGapMin);
    this.nextSpawnX = x + gap;
  }

  // --- per-frame update ---------------------------------------------------

  update(dt, input) {
    if (this.state !== "playing") return;
    this.time += dt;
    this.speed = speedFor(this.distance);
    const dx = this.speed * dt;
    this.distance += dx / C.pxPerMetre;

    // Farmer: he gives back a little gap while the turkey runs clean, and
    // closes in fast after a hit (see hitObstacle).
    this.farmerGap = Math.min(
      C.farmerStartGap,
      this.farmerGap + C.farmerRecoverPerSecond * dt,
    );

    // Turkey: jump from the input queue, duck while held.
    const t = this.turkey;
    if (input.consumeJump() && t.onGround) {
      t.vy = C.jumpVelocity;
      t.onGround = false;
      this.events.push("jump");
    }
    const wantDuck = input.isDucking() && t.onGround;
    if (wantDuck) {
      t.ducking = true;
      t.duckTimer = C.duckSlideTime;
      t.height = C.turkeyDuckHeight;
    } else if (t.duckTimer > 0) {
      t.duckTimer -= dt;
      if (t.duckTimer <= 0) {
        t.ducking = false;
        t.height = C.turkeyHeight;
      }
    }
    t.vy += C.gravity * dt;
    t.y += t.vy * dt;
    const floorY = C.groundY - t.height;
    if (t.y >= floorY) {
      t.y = floorY;
      t.vy = 0;
      t.onGround = true;
    }

    if (this.hitFlash > 0) this.hitFlash -= dt;

    // Spawn obstacles ahead of the screen.
    while (this.nextSpawnX < C.width + 700) this._spawnObstacle();

    // Move obstacles and corn left; drop knives that have finished warning.
    for (const o of this.obstacles) {
      o.x -= dx;
      if (o.kind === "knife") {
        if (o.state === "warn") {
          o.timer -= dt;
          if (o.timer <= 0) {
            o.state = "fall";
            o.y = -120;
          }
        } else {
          o.y += C.knifeFallSpeed * dt;
          if (o.y >= C.groundY - o.h) {
            o.y = C.groundY - o.h;
            o.state = "stuck";
          }
        }
      }
    }
    for (const c of this.corn) c.x -= dx;

    // Drop anything far behind the screen.
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -200);
    this.corn = this.corn.filter((c) => c.x > -60);

    // Collisions.
    this._collide();

    // Win: reach the woods.
    if (this.distance >= C.winDistance) {
      this.distance = C.winDistance;
      this.state = "escaped";
      this.events.push("escaped");
      return;
    }

    // Lose: the farmer touches the turkey.
    if (this.farmerGap <= C.farmerCatchGap) {
      this.state = "caught";
      this.events.push("caught");
    }
  }

  _turkeyBox() {
    const t = this.turkey;
    // A slightly forgiving box so near-misses feel fair.
    return {
      x: t.x + 10,
      y: t.y + 8,
      w: C.turkeyWidth - 22,
      h: t.height - 12,
    };
  }

  _collide() {
    const box = this._turkeyBox();

    // Corn: collect on overlap.
    for (const c of this.corn) {
      if (c.taken) continue;
      if (
        box.x < c.x + 26 &&
        box.x + box.w > c.x - 6 &&
        box.y < c.y + 26 &&
        box.y + box.h > c.y - 6
      ) {
        c.taken = true;
        this.score += C.cornScore;
        this.events.push("corn");
      }
    }

    if (this.hitFlash > 0) return; // brief invulnerability after a hit

    // Obstacles.
    for (const o of this.obstacles) {
      if (o.hit || o.passed) continue;
      const oBox = { x: o.x, y: o.y, w: o.w, h: o.h };
      if (o.kind === "knife" && o.state !== "fall" && o.state !== "stuck") {
        continue; // a knife still warning is not dangerous yet
      }
      if (
        box.x < oBox.x + oBox.w &&
        box.x + box.w > oBox.x &&
        box.y < oBox.y + oBox.h &&
        box.y + box.h > oBox.y
      ) {
        this._hitObstacle(o);
      } else if (o.x + o.w < box.x && !o.passed) {
        o.passed = true;
        this.score += 2; // small reward for clearing an obstacle
      }
    }
  }

  _hitObstacle(o) {
    o.hit = true;
    this.lives -= 1;
    this.hitFlash = C.hitFlashTime;
    this.farmerGap = Math.max(0, this.farmerGap - C.farmerCloseOnHit);
    this.events.push("hit");
    if (this.lives <= 0) {
      this.state = "caught";
      this.events.push("caught");
    }
  }

  // Drain the event queue (main.js turns them into sounds).
  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
