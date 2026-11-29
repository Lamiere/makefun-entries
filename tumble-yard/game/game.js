// Tumble Yard — built bundle (classic script, file:// safe).
// Built from game/src/*.js — edit the sources, then re-run bundle.sh.

// ---- src/config.js ----
// Tumble Yard — shared constants for the physics sandbox.
// Canvas is 1280x720. All positions are in world pixels, y grows downwards.
const W = 1280;
const H = 720;
const GROUND_TOP = 690;
const GAP = { x0: 430, x1: 560 }; // open pit in the ground
const TOWER = { x: 160, platformY: 552, blocks: 6, size: 36 };
const PERCH = { x: 1100, topY: 454 };
const RAMP = { x0: 740, y0: 690, x1: 900, y1: 592 };
const BASKET = { cx: 620, bottomY: 690, halfW: 48, wallH: 72 };
const CRATE_SPAWN = { x: 400, y: 620 };

const COLORS = {
  sky: '#20293d',
  ground: '#3d5a3a',
  groundDark: '#2c4430',
  platform: '#8a6d4b',
  tower: '#e07840',
  towerAlt: '#e8a33d',
  ball: '#4fc3f7',
  box: '#ffb74d',
  plank: '#a1887f',
  wheel: '#78909c',
  bomb: '#37474f',
  pin: '#ef5350',
  crate: '#bcaaa4',
  basket: '#66bb6a',
  carBody: '#e53935',
  carTop: '#ef5350',
};

const TOOLS = [
  { id: 'hand', label: '✋ Grab', hint: 'Drag bodies to throw them' },
  { id: 'ball', label: '● Ball', hint: 'Click to drop a ball' },
  { id: 'box', label: '■ Box', hint: 'Click to drop a box' },
  { id: 'plank', label: '▬ Plank', hint: 'Drag to set length and angle' },
  { id: 'wheel', label: '◉ Wheel', hint: 'Click to drop a wheel' },
  { id: 'bomb', label: '💣 Bomb', hint: 'Click to plant — it pops!' },
  { id: 'pin', label: '📌 Pin', hint: 'Click to place a static anchor' },
  { id: 'eraser', label: '⌫ Eraser', hint: 'Click a body to delete it' },
];

const CHALLENGE_DEFS = [
  { id: 'tower', name: 'Topple the Tower', desc: 'Knock every tower block off its platform', stars: 1 },
  { id: 'basket', name: 'Basket Shot', desc: 'Get a ball into the green basket', stars: 1 },
  { id: 'bridge', name: 'Bridge the Gap', desc: 'Bridge the pit so 3 crates roll across', stars: 1 },
];

// mulberry32 — tiny seeded RNG so scripted scenes are reproducible.
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- src/matter-shim.js ----
// Re-export the vendored Matter.js globals as ES module bindings.
// matter.min.js is loaded as a classic script before main.js, so window.Matter exists.
const M = window.Matter;
const Engine = M.Engine;
const Bodies = M.Bodies;
const Body = M.Body;
const Composite = M.Composite;
const Constraint = M.Constraint;
const Events = M.Events;
const Mouse = M.Mouse;
const MouseConstraint = M.MouseConstraint;
const Render = M.Render;
const Vector = M.Vector;

// ---- src/physics.js ----
// Tumble Yard — physics world: engine, arena, tower, ramp + car, basket, gap.

function createWorld() {
  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.y = 1;
  const world = engine.world;
  const tower = buildArena(world);
  return { engine, world, tower };
}

function staticRect(x, y, w, h, opts = {}) {
  return Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.6, ...opts });
}

function buildArena(world) {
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

function buildCar(x, y) {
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

function removeOffscreen(world) {
  const all = Composite.allBodies(world);
  for (const b of all) {
    if (!b.isStatic && b.position.y > H + 400) Composite.remove(world, b);
  }
}

// ---- src/tools.js ----
// Tumble Yard — spawn tools: what each toolbar tool drops into the world.

function spawnBody(world, tool, x, y, opts = {}) {
  let body = null;
  switch (tool) {
    case 'ball':
      body = Bodies.circle(x, y, 20 + (opts.size || 0), {
        label: 'ball', restitution: 0.6, friction: 0.1, density: 0.002,
        render: { fillStyle: COLORS.ball },
      });
      break;
    case 'box':
      body = Bodies.rectangle(x, y, 44, 44, {
        label: 'box', friction: 0.5, render: { fillStyle: COLORS.box },
      });
      break;
    case 'plank': {
      const len = opts.length || 120;
      const angle = opts.angle || 0;
      body = Bodies.rectangle(x, y, len, 14, {
        label: 'plank', angle, friction: 0.4, density: 0.0015,
        render: { fillStyle: COLORS.plank },
      });
      break;
    }
    case 'wheel':
      body = Bodies.circle(x, y, 26, {
        label: 'wheel', friction: 0.05, restitution: 0.4, density: 0.001,
        render: { fillStyle: COLORS.wheel },
      });
      break;
    case 'bomb':
      body = Bodies.circle(x, y, 16, {
        label: 'bomb', friction: 0.4, restitution: 0.2, density: 0.001,
        render: { fillStyle: COLORS.bomb },
      });
      body.plugin = body.plugin || {};
      body.plugin.bornAt = Date.now();
      body.plugin.fuseMs = 1400;
      break;
    case 'pin':
      body = Bodies.circle(x, y, 9, {
        isStatic: true, label: 'pin', render: { fillStyle: COLORS.pin },
      });
      break;
    default:
      return null;
  }
  Composite.add(world, body);
  body.plugin = body.plugin || {};
  body.plugin.spawned = true;
  return body;
}

function spawnCrate(world, x, y, vx = 0, crossing = false) {
  const crate = Bodies.rectangle(x, y, 40, 40, {
    label: 'crate', friction: 0.2, render: { fillStyle: COLORS.crate },
  });
  if (vx) Body.setVelocity(crate, { x: vx, y: 0 });
  crate.plugin = crate.plugin || {};
  crate.plugin.crossing = crossing; // only released crates can win the bridge challenge
  Composite.add(world, crate);
  return crate;
}

// A bomb goes off: radial impulse to everything nearby, then it is gone.
function explode(world, bomb, audio) {
  const R = 260;
  const bodies = Composite.allBodies(world);
  for (const b of bodies) {
    if (b === bomb || b.isStatic) continue;
    const d = Vector.magnitude(Vector.sub(b.position, bomb.position));
    if (d < R && d > 1) {
      const dir = Vector.normalise(Vector.sub(b.position, bomb.position));
      const power = (1 - d / R) * 0.16;
      Body.applyForce(b, b.position, { x: dir.x * power * b.mass, y: dir.y * power * b.mass - 0.05 * b.mass });
    }
  }
  Composite.remove(world, bomb);
  if (audio) audio.pop();
}

// Bombs whose fuse ran out detonate on their own.
function tickBombs(world, audio) {
  const now = Date.now();
  for (const b of Composite.allBodies(world)) {
    if (b.label === 'bomb' && b.plugin && now - b.plugin.bornAt > b.plugin.fuseMs) {
      explode(world, b, audio);
    }
  }
}

function eraseAt(world, x, y) {
  const bodies = Composite.allBodies(world);
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.isStatic && (b.label === 'ground' || b.label === 'wall' || b.label === 'platform' || b.label === 'ramp' || b.label === 'basket' || b.label === 'pit')) continue;
    if (b.label === 'tower') continue; // the tower is the challenge; only Reset rebuilds it
    if (MatterContains(b, x, y)) {
      Composite.remove(world, b);
      return b;
    }
  }
  return null;
}

// Point-in-body test without pulling in Matter.Query (kept explicit and tiny).
function MatterContains(body, x, y) {
  if (body.circleRadius) {
    const dx = body.position.x - x, dy = body.position.y - y;
    return dx * dx + dy * dy <= body.circleRadius * body.circleRadius;
  }
  const verts = body.vertices;
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const xi = verts[i].x, yi = verts[i].y, xj = verts[j].x, yj = verts[j].y;
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

// ---- src/challenges.js ----
// Tumble Yard — the three starred challenges, score, and stars.

function createChallenges() {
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

function award(state, id, points, label) {
  if (state.done[id]) return false;
  state.done[id] = true;
  state.stars += 1;
  state.score += points;
  state.message = `★ ${label} — +${points} pts`;
  return true;
}

// Called every engine tick: checks the world against each challenge.
function tickChallenges(world, state, towerBlocks) {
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

function releaseCrates(world, state) {
  for (let i = 0; i < 3; i++) {
    spawnCrate(world, CRATE_SPAWN.x - i * 48, CRATE_SPAWN.y - i * 6, 4.0, true);
  }
  state.cratesReleased += 3;
  state.message = 'Crates rolling — bridge the pit with planks!';
}

function addPoints(state, n) {
  state.score += n;
}

// ---- src/render.js ----
// Tumble Yard — renderer: Matter's canvas renderer plus yard dressing
// (gap warning stripes, labels) drawn after each frame.

function createRenderer(engine, canvas) {
  const render = Render.create({
    engine,
    canvas,
    options: {
      width: W,
      height: H,
      wireframes: false,
      background: COLORS.sky,
      showAngleIndicator: false,
      showCollisions: false,
    },
  });
  const ctx = render.context;
  // afterRender is an event on the renderer, not an options callback.
  Events.on(render, 'afterRender', () => drawDressing(ctx));
  return render;
}

function drawDressing(ctx) {
  // Hazard stripes over the pit so the gap reads at a glance.
  ctx.save();
  ctx.fillStyle = '#f9a825';
  const stripeW = 14;
  for (let x = GAP.x0; x < GAP.x1; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_TOP);
    ctx.lineTo(x + stripeW, GROUND_TOP);
    ctx.lineTo(x + stripeW - 8, GROUND_TOP + 16);
    ctx.lineTo(x - 8, GROUND_TOP + 16);
    ctx.closePath();
    ctx.fill();
  }
  // Labels for the three challenge spots.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('TOWER — knock it down!', 160, 300);
  ctx.fillText('BRIDGE THE GAP', (GAP.x0 + GAP.x1) / 2, GROUND_TOP - 92);
  ctx.fillText('BASKET', BASKET.cx, BASKET.bottomY - BASKET.wallH - 12);
  ctx.fillText('RAMP', 820, 560);
  ctx.restore();
}

// ---- src/input.js ----
// Tumble Yard — mouse input: tool placement, dragging, right-click erase.

function createInput(engine, canvas, getTool, audio) {
  const mouse = Mouse.create(canvas);
  const mc = MouseConstraint.create({
    engine,
    mouse,
    constraint: { stiffness: 0.2, render: { visible: false } },
  });
  Composite.add(engine.world, mc);

  const state = { dragStart: null };
  let draggingBody = false;

  Events.on(mc, 'startdrag', () => { draggingBody = true; });
  Events.on(mc, 'enddrag', () => { draggingBody = false; });

  // Gate the grab: the MouseConstraint updates itself on engine beforeUpdate,
  // so we throttle its force here instead of overriding anything.
  // When a spawn tool is active the constraint goes limp and holds nothing.
  Events.on(engine, 'beforeUpdate', () => {
    const active = getTool() === 'hand';
    mc.constraint.stiffness = active ? 0.2 : 0;
    if (!active && mc.body) {
      mc.body = null;
      mc.constraint.bodyB = null;
      mc.constraint.pointB = null;
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('mousedown', (e) => {
    const tool = getTool();
    const p = toWorld(canvas, e);
    if (e.button === 2) {
      const hit = eraseAt(engine.world, p.x, p.y);
      if (hit && audio) audio.pop();
      return;
    }
    if (e.button !== 0) return;
    if (tool === 'hand') return; // MouseConstraint handles the grab
    if (tool === 'eraser') {
      const hit = eraseAt(engine.world, p.x, p.y);
      if (hit && audio) audio.pop();
      return;
    }
    if (tool === 'plank') {
      state.dragStart = p; // finish on mouseup: length + angle from the drag
      return;
    }
    if (tool === 'bomb') {
      // Clicking an existing bomb detonates it early.
      const bodies = Composite.allBodies(engine.world);
      for (const b of bodies) {
        if (b.label === 'bomb' && dist(b.position, p) < 24) {
          explode(engine.world, b, audio);
          return;
        }
      }
    }
    const body = spawnBody(engine.world, tool, p.x, p.y);
    if (body && audio) audio.pop();
  });

  canvas.addEventListener('mouseup', (e) => {
    const tool = getTool();
    const p = toWorld(canvas, e);
    if (tool === 'plank' && state.dragStart) {
      const s = state.dragStart;
      const dx = p.x - s.x, dy = p.y - s.y;
      const len = Math.max(40, Math.min(260, Math.hypot(dx, dy)));
      const angle = Math.atan2(dy, dx);
      const body = spawnBody(engine.world, 'plank', (s.x + p.x) / 2, (s.y + p.y) / 2, { length: len, angle });
      if (body && audio) audio.pop();
      state.dragStart = null;
    }
  });

  return { mouse, mouseConstraint: mc, isDraggingBody: () => draggingBody };
}

function toWorld(canvas, e) {
  const r = canvas.getBoundingClientRect();
  const scaleX = canvas.width / r.width;
  const scaleY = canvas.height / r.height;
  return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// ---- src/audio.js ----
// Tumble Yard — tiny guarded WebAudio synth: thuds on impacts, pops on spawns.
// Everything is wrapped so a missing/blocked AudioContext can never break the game.
function createAudio() {
  let ctx = null;
  let enabled = true;
  const api = {
    unlock() {
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx && ctx.state === 'suspended') void ctx.resume();
      } catch (err) {
        enabled = false;
      }
    },
    thud(volume) {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, t);
        osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
        gain.gain.setValueAtTime(Math.min(0.5, volume), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      } catch (err) { /* audio is decoration, never fatal */ }
    },
    pop() {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.11);
      } catch (err) { /* audio is decoration, never fatal */ }
    },
  };
  // First gesture unlocks audio (browsers block it before then).
  window.addEventListener('pointerdown', () => api.unlock(), { once: false });
  return api;
}

// ---- src/shots.js ----
// Tumble Yard — deterministic screenshot scenes (?shot=...&seed=N).
// Each scene scripts the world, then main.js raises window.__shotReady
// once the scene has settled into a photogenic moment.

// Returns how long (ms) to wait before the scene is ready to capture.
function applyShot(shot, seed, world, engine, challenges) {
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

// ---- src/main.js ----
// Tumble Yard — entry point: wires engine, renderer, input, audio, HUD and shots.

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || 'start';
const seed = parseInt(params.get('seed') || '7', 10);

const canvas = document.getElementById('game');
const audio = createAudio();
const { engine, world } = createWorld();
let tower = worldTower();
function worldTower() {
  return Composite.allBodies(world).filter((b) => b.label === 'tower');
}

const render = createRenderer(engine, canvas);
const challenges = createChallenges();

// ---- HUD: toolbar, score, stars, challenge cards ----
let tool = 'hand';
const toolbar = document.getElementById('toolbar');
for (const t of TOOLS) {
  const btn = document.createElement('button');
  btn.className = 'tool' + (t.id === tool ? ' active' : '');
  btn.textContent = t.label;
  btn.title = t.hint;
  btn.dataset.tool = t.id;
  btn.addEventListener('click', () => {
    tool = t.id;
    toolbar.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    document.getElementById('hint').textContent = t.hint;
  });
  toolbar.appendChild(btn);
}

const scoreEl = document.getElementById('score');
const starsEl = document.getElementById('stars');
const msgEl = document.getElementById('msg');
const challengeEls = {};
const challengeList = document.getElementById('challenges');
for (const c of CHALLENGE_DEFS) {
  const li = document.createElement('li');
  li.id = 'ch-' + c.id;
  li.innerHTML = `<span class="mark">○</span><span><b>${c.name}</b><br><small>${c.desc}</small></span>`;
  challengeList.appendChild(li);
  challengeEls[c.id] = li;
}

function refreshHud() {
  scoreEl.textContent = `Score ${challenges.score}`;
  starsEl.textContent = '★'.repeat(challenges.stars) + '☆'.repeat(3 - challenges.stars);
  for (const c of CHALLENGE_DEFS) {
    const done = challenges.done[c.id];
    challengeEls[c.id].classList.toggle('done', done);
    challengeEls[c.id].querySelector('.mark').textContent = done ? '★' : '○';
  }
  if (challenges.message) {
    msgEl.textContent = challenges.message;
    msgEl.classList.add('show');
  }
}

document.getElementById('btn-reset').addEventListener('click', () => {
  Composite.clear(world, false, true);
  buildArena(world);
  Composite.add(world, input.mouseConstraint); // clear() also drops the grab constraint
  tower = worldTower();
  const fresh = createChallenges();
  Object.assign(challenges, fresh);
  challenges.message = 'Yard reset — fresh tower, fresh car.';
  refreshHud();
});
document.getElementById('btn-clear').addEventListener('click', () => {
  for (const b of Composite.allBodies(world)) {
    if (b.plugin && b.plugin.spawned) Composite.remove(world, b);
  }
  challenges.message = 'Cleared your pieces — the yard stays.';
  refreshHud();
});
document.getElementById('btn-crates').addEventListener('click', () => {
  releaseCrates(world, challenges);
  refreshHud();
});
document.getElementById('btn-sound').addEventListener('click', (e) => {
  audio.unlock();
  e.target.textContent = e.target.textContent.includes('🔊') ? '🔇 Sound off' : '🔊 Sound on';
});

// ---- Input (kept so Reset can re-attach the grab constraint) ----
const input = createInput(engine, canvas, () => tool, audio);

// ---- Collision sounds + per-tick game logic ----
let lastThud = 0;
Events.on(engine, 'collisionStart', (e) => {
  const now = performance.now();
  if (now - lastThud < 70) return;
  for (const pair of e.pairs) {
    const rel = Math.hypot(
      pair.bodyA.velocity.x - pair.bodyB.velocity.x,
      pair.bodyA.velocity.y - pair.bodyB.velocity.y,
    );
    if (rel > 2.5) {
      audio.thud(Math.min(0.4, rel * 0.05));
      lastThud = now;
      break;
    }
  }
});

Events.on(engine, 'afterUpdate', () => {
  tickBombs(world, audio);
  tickChallenges(world, challenges, tower);
  removeOffscreen(world);
  refreshHud();
});

// ---- Run: fixed-step engine on rAF, renderer alongside ----
Render.run(render);
let last = performance.now();
let acc = 0;
function frame(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    Engine.update(engine, 1000 / 60);
    acc -= 1000 / 60;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- Screenshot scene ----
const readyMs = applyShot(shot, seed, world, engine, challenges);
refreshHud();
window.__shotReady = false;
window.__game = { engine, world, challenges, get tool() { return tool; } };
setTimeout(() => { window.__shotReady = true; }, readyMs);
