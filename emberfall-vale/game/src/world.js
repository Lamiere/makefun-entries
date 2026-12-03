// Emberfall Vale — world.js
// Deterministic world generation (seeded) and world queries: nearest node,
// nearest structure, wolf / rabbit spawning.

function inWater(x, y) {
  // A winding river band across the lower valley.
  const band = 1300 + Math.sin(x * 0.004) * 70;
  return y > band - 42 && y < band + 42;
}

function farFromSpawn(x, y) {
  return dist(x, y, CFG.WORLD_W / 2, CFG.WORLD_H / 2 - 150) > 160;
}

function scatter(count, minGap, kinds) {
  const pts = [];
  let guard = 0;
  while (pts.length < count && guard++ < 4000) {
    const x = 90 + G.rng() * (CFG.WORLD_W - 180);
    const y = 90 + G.rng() * (CFG.WORLD_H - 180);
    if (inWater(x, y) || !farFromSpawn(x, y)) continue;
    let ok = true;
    for (const p of pts) if (dist(x, y, p.x, p.y) < minGap) { ok = false; break; }
    if (ok) pts.push({ x, y, kind: kinds[Math.floor(G.rng() * kinds.length)] });
  }
  return pts;
}

function generateWorld(seed) {
  G.seed = seed;
  G.rng = mulberry32(seed);
  G.nodes = [];
  G.structures = [];
  G.traps = [];
  G.wolves = [];
  G.rabbits = [];
  G.particles = [];
  G.floats = [];
  G.toasts = [];
  G.clouds = [];
  G.fireflies = [];
  G.speckles = [];

  const mk = (kind, x, y) => ({
    kind, x, y,
    hp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : kind === 'branch' ? 2 : 1,
    maxHp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : kind === 'branch' ? 2 : 1,
    has: kind === 'bush' || kind === 'fiber',
    regrow: 0,
    sway: G.rng() * Math.PI * 2,
  });

  for (const p of scatter(26, 70, ['tree'])) G.nodes.push(mk('tree', p.x, p.y));
  for (const p of scatter(14, 60, ['branch'])) G.nodes.push(mk('branch', p.x, p.y));
  for (const p of scatter(18, 80, ['rock'])) G.nodes.push(mk('rock', p.x, p.y));
  for (const p of scatter(16, 70, ['bush'])) G.nodes.push(mk('bush', p.x, p.y));
  for (const p of scatter(22, 55, ['fiber'])) G.nodes.push(mk('fiber', p.x, p.y));

  // A few starter branches and a berry bush near spawn so the first minute teaches gathering.
  const cx = CFG.WORLD_W / 2, cy = CFG.WORLD_H / 2 - 150;
  G.nodes.push(mk('branch', cx - 90, cy + 60));
  G.nodes.push(mk('branch', cx + 110, cy - 40));
  G.nodes.push(mk('bush', cx + 70, cy + 110));
  G.nodes.push(mk('fiber', cx - 130, cy - 90));
  G.nodes.push(mk('rock', cx + 150, cy + 40));

  for (let i = 0; i < 7; i++) {
    G.clouds.push({ x: G.rng() * CFG.WORLD_W, y: 60 + G.rng() * 500, s: 0.6 + G.rng() * 0.9, v: 6 + G.rng() * 10 });
  }
  for (let i = 0; i < 40; i++) {
    G.fireflies.push({ x: G.rng() * CFG.WORLD_W, y: G.rng() * CFG.WORLD_H, ph: G.rng() * Math.PI * 2 });
  }
  for (let i = 0; i < 500; i++) {
    G.speckles.push({ x: G.rng() * CFG.WORLD_W, y: G.rng() * CFG.WORLD_H, c: G.rng() });
  }
  for (let i = 0; i < 4; i++) spawnRabbit();
}

function nearestNode(x, y, maxD) {
  let best = null, bd = maxD;
  for (const n of G.nodes) {
    if (n.hp <= 0) continue;
    if ((n.kind === 'bush' || n.kind === 'fiber') && !n.has) continue;
    const d = dist(x, y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

// Nearest node the player can actually harvest right now: a tree without an
// axe is skipped, so E never dead-ends on "Butuh Kapak!" while a berry bush
// stands right next to it.
function nearestHarvestable(x, y, maxD) {
  let best = null, bd = maxD;
  for (const n of G.nodes) {
    if (n.hp <= 0) continue;
    if ((n.kind === 'bush' || n.kind === 'fiber') && !n.has) continue;
    if (n.kind === 'tree' && G.player && !G.player.axe) continue;
    const d = dist(x, y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function nearestStructure(x, y, kind, maxD) {
  let best = null, bd = maxD;
  for (const s of G.structures) {
    if (kind && s.kind !== kind) continue;
    const d = dist(x, y, s.x, s.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function spawnWolf(x, y) {
  const w = {
    x, y, r: 15, hp: 30, maxHp: 30,
    state: 'patrol',           // patrol | chase | search | corner | flee
    stateT: 0, tx: x, ty: y,   // wander target
    lastSeenX: x, lastSeenY: y,
    speed: 55, attackCd: 0, flash: 0, howlT: 0,
  };
  G.wolves.push(w);
  return w;
}

function spawnWolvesAtNight() {
  const n = 2 + G.day;
  for (let i = 0; i < n; i++) {
    const edge = Math.floor(G.rng() * 4);
    let x, y;
    if (edge === 0) { x = 80 + G.rng() * (CFG.WORLD_W - 160); y = 80; }
    else if (edge === 1) { x = 80 + G.rng() * (CFG.WORLD_W - 160); y = CFG.WORLD_H - 80; }
    else if (edge === 2) { x = 80; y = 80 + G.rng() * (CFG.WORLD_H - 160); }
    else { x = CFG.WORLD_W - 80; y = 80 + G.rng() * (CFG.WORLD_H - 160); }
    if (dist(x, y, G.player.x, G.player.y) < 420) { x = CFG.WORLD_W - x; y = CFG.WORLD_H - y; }
    spawnWolf(x, y);
  }
  addToast('Serigala keluar di malam hari!', 'Tetap dekat campfire atau shelter.');
  sfx('howl');
}

function spawnRabbit() {
  let x, y, guard = 0;
  do {
    x = 120 + G.rng() * (CFG.WORLD_W - 240);
    y = 120 + G.rng() * (CFG.WORLD_H - 240);
    guard++;
  } while (inWater(x, y) && guard < 50);
  G.rabbits.push({ x, y, r: 9, tx: x, ty: y, stateT: 0, dir: 1 });
}
