// Tumble Yard — physics world: engine, arena, tower, ramp + car, basket, gap.
import { Bodies, Composite, Constraint, Engine } from './matter-shim.js';
import { W, H, GROUND_TOP, GAP, TOWER, PERCH, RAMP, BASKET, COLORS } from './config.js';

export function createWorld() {
  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.y = 1;
  const world = engine.world;
  const tower = buildArena(world);
  return { engine, world, tower };
}

function staticRect(x, y, w, h, opts = {}) {
  return Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.6, ...opts });
}

export function buildArena(world) {
  // Ground in two slabs with an open pit between them.
  const groundL = staticRect(GAP.x0 / 2, GROUND_TOP + 15, GAP.x0, 30, {
    label: 'ground', render: { fillStyle: COLORS.ground },
  });
  const groundR = staticRect((GAP.x1 + W) / 2, GROUND_TOP + 15, W - GAP.x1, 30, {
    label: 'ground', render: { fillStyle: COLORS.ground },
  });
  // Pit floor far below, so dropped things rest instead of falling forever.
  const pitFloor = staticRect((GAP.x0 + GAP.x1) / 2, H + 120, GAP.x1 - GAP.x0 + 80, 30, {
    label: 'pit', render: { fillStyle: '#1a2233' },
  });
  // Walls keep everything on screen.
  const wallL = staticRect(-15, H / 2, 30, H * 2, { label: 'wall' });
  const wallR = staticRect(W + 15, H / 2, 30, H * 2, { label: 'wall' });
  const ceiling = staticRect(W / 2, -15, W * 2, 30, { label: 'wall' });
  Composite.add(world, [groundL, groundR, pitFloor, wallL, wallR, ceiling]);

  // Tower platform (left) on two legs, and the high perch platform (right).
  const plat = staticRect(TOWER.x, TOWER.platformY + 8, 200, 16, {
    label: 'platform', render: { fillStyle: COLORS.platform },
  });
  const legL = staticRect(TOWER.x - 80, TOWER.platformY + 60, 16, 90, {
    label: 'platform', render: { fillStyle: COLORS.platform },
  });
  const legR = staticRect(TOWER.x + 80, TOWER.platformY + 60, 16, 90, {
    label: 'platform', render: { fillStyle: COLORS.platform },
  });
  const perch = staticRect(PERCH.x, PERCH.topY + 8, 200, 16, {
    label: 'platform', render: { fillStyle: COLORS.platform },
  });
  const perchLeg = staticRect(PERCH.x + 80, PERCH.topY + 130, 16, 230, {
    label: 'platform', render: { fillStyle: COLORS.platform },
  });
  Composite.add(world, [plat, legL, legR, perch, perchLeg]);

  // The ready-to-topple tower: a stack of blocks on the left platform,
  // staggered a hair so one good shove brings the whole thing down.
  const tower = [];
  for (let i = 0; i < TOWER.blocks; i++) {
    tower.push(Bodies.rectangle(TOWER.x + (i % 2 ? 3 : -3), TOWER.platformY - TOWER.size / 2 - i * TOWER.size, TOWER.size, TOWER.size, {
      label: 'tower',
      friction: 0.4,
      density: 0.0008,
      restitution: 0.05,
      render: { fillStyle: i % 2 ? COLORS.towerAlt : COLORS.tower },
    }));
  }
  Composite.add(world, tower);

  // Three crates stacked on the perch.
  const perchCrates = [];
  for (let i = 0; i < 3; i++) {
    perchCrates.push(Bodies.rectangle(PERCH.x - 30 + (i % 2) * 40, PERCH.topY - 20 - Math.floor(i / 2) * 42, 40, 40, {
      label: 'crate',
      friction: 0.5,
      render: { fillStyle: COLORS.crate },
    }));
  }
  Composite.add(world, perchCrates);

  // Ramp: a sloped static plank, high end on the right.
  const dx = RAMP.x1 - RAMP.x0, dy = RAMP.y1 - RAMP.y0;
  const len = Math.hypot(dx, dy);
  const ramp = Bodies.rectangle((RAMP.x0 + RAMP.x1) / 2, (RAMP.y0 + RAMP.y1) / 2, len + 30, 16, {
    isStatic: true,
    angle: Math.atan2(dy, dx),
    label: 'ramp',
    friction: 0.05,
    render: { fillStyle: COLORS.plank },
  });
  Composite.add(world, ramp);

  // The car: chassis + cabin + two wheels pinned by stiff axles.
  Composite.add(world, buildCar(RAMP.x1 - 30, RAMP.y1 - 55));

  // Basket: an open-top U on the ground (two walls + floor), green.
  const bw = BASKET.halfW;
  const bWallL = staticRect(BASKET.cx - bw, BASKET.bottomY - BASKET.wallH / 2, 10, BASKET.wallH, {
    label: 'basket', render: { fillStyle: COLORS.basket },
  });
  const bWallR = staticRect(BASKET.cx + bw, BASKET.bottomY - BASKET.wallH / 2, 10, BASKET.wallH, {
    label: 'basket', render: { fillStyle: COLORS.basket },
  });
  const bFloor = staticRect(BASKET.cx, BASKET.bottomY - 5, bw * 2 + 10, 10, {
    label: 'basket', render: { fillStyle: COLORS.basket },
  });
  Composite.add(world, [bWallL, bWallR, bFloor]);

  // A couple of starter props so the yard is alive from the first second.
  const starterBall = Bodies.circle(320, 600, 22, {
    label: 'ball', restitution: 0.6, friction: 0.1,
    render: { fillStyle: COLORS.ball },
  });
  const starterBox = Bodies.rectangle(1000, 640, 44, 44, {
    label: 'box', render: { fillStyle: COLORS.box },
  });
  Composite.add(world, [starterBall, starterBox]);
  return tower;
}

export function buildCar(x, y) {
  const chassis = Bodies.rectangle(x, y, 92, 22, {
    label: 'car', friction: 0.3, render: { fillStyle: COLORS.carBody },
  });
  const cabin = Bodies.rectangle(x - 6, y - 20, 48, 26, {
    label: 'car', friction: 0.3, render: { fillStyle: COLORS.carTop },
  });
  const wheelL = Bodies.circle(x - 30, y + 14, 15, {
    label: 'wheel', friction: 0.9, restitution: 0.2,
    render: { fillStyle: COLORS.wheel },
  });
  const wheelR = Bodies.circle(x + 30, y + 14, 15, {
    label: 'wheel', friction: 0.9, restitution: 0.2,
    render: { fillStyle: COLORS.wheel },
  });
  const axleL = Constraint.create({
    bodyA: chassis, bodyB: wheelL, pointA: { x: -30, y: 10 }, pointB: { x: 0, y: 0 },
    stiffness: 1, length: 0,
  });
  const axleR = Constraint.create({
    bodyA: chassis, bodyB: wheelR, pointA: { x: 30, y: 10 }, pointB: { x: 0, y: 0 },
    stiffness: 1, length: 0,
  });
  // Pin the cabin rigidly to the chassis so the car stays in one piece.
  const weldA = Constraint.create({
    bodyA: chassis, bodyB: cabin, pointA: { x: -20, y: -8 }, pointB: { x: -14, y: 8 },
    stiffness: 1, length: 0,
  });
  const weldB = Constraint.create({
    bodyA: chassis, bodyB: cabin, pointA: { x: 20, y: -8 }, pointB: { x: 26, y: 8 },
    stiffness: 1, length: 0,
  });
  return [chassis, cabin, wheelL, wheelR, axleL, axleR, weldA, weldB];
}

export function removeOffscreen(world) {
  const all = Composite.allBodies(world);
  for (const b of all) {
    if (!b.isStatic && b.position.y > H + 400) Composite.remove(world, b);
  }
}
