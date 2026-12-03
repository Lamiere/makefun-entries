// Emberfall Vale — shots.js
// Deterministic scenes for screenshots and tests:
//   ?shot=day|night|gather|build|wolves|title&seed=N
// Each shot starts a real game, arranges a readable scene and sets
// window.__shotReady once the first frames have rendered.

function applyShot() {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return false;
  const seed = parseInt(q.get('seed') || '1', 10) || 1;
  G.seed = seed;
  startGame(shot === 'wolves' ? 'endless' : 'normal');
  const p = G.player;
  const cx = CFG.WORLD_W / 2, cy = CFG.WORLD_H / 2 - 150;

  if (shot === 'day') {
    G.time = 0.15; G.day = 1;
    p.x = cx; p.y = cy;
    G.inv = { wood: 6, stone: 4, berry: 5, fiber: 3, meat: 0, cooked: 1 };
    p.axe = true;
    moveNodeNear('tree', p.x + 40, p.y - 10);
    moveNodeNear('bush', p.x - 90, p.y + 60);
    moveNodeNear('rock', p.x + 120, p.y + 50);
    G.score = 120;
    G.objective = 'Siang hari — tebang pohon, kumpulkan berry, siapkan campfire.';
  } else if (shot === 'night') {
    G.time = 0.78; G.day = 2;
    p.x = cx; p.y = cy;
    p.hp = 82; p.hunger = 64;
    p.axe = true; p.torch = true; p.torchOn = true;
    G.inv = { wood: 9, stone: 6, berry: 4, fiber: 5, meat: 1, cooked: 2 };
    G.structures.push({ kind: 'campfire', x: cx - 70, y: cy + 30, lit: true, flame: 0 });
    G.structures.push({ kind: 'shelter', x: cx + 110, y: cy - 60, lit: false, flame: 0 });
    spawnWolf(cx - 260, cy + 120);
    spawnWolf(cx + 300, cy - 40);
    const w = G.wolves[0]; if (w) { w.state = 'chase'; w.lastSeenX = p.x; w.lastSeenY = p.y; }
    G.score = 480;
    G.achievements = { fire: true, day1: true, lumber: true };
    G.objective = 'Malam Hari ke-2 — tetap di dekat api, serigala mengintai!';
  } else if (shot === 'gather') {
    G.time = 0.2; G.day = 1;
    p.x = cx; p.y = cy;
    p.axe = true;
    G.inv = { wood: 6, stone: 2, berry: 3, fiber: 4, meat: 0, cooked: 0 };
    const tree = moveNodeNear('tree', p.x + 44, p.y - 6);
    if (tree) { tree.hp = 2; G.swingT = 0.2; G.swingTarget = tree; }
    moveNodeNear('bush', p.x - 100, p.y + 70);
    addFloat(p.x + 44, p.y - 40, '+3 Kayu', '#d9a05b');
    G.score = 96;
    G.objective = 'Tebang pohon dengan kapak — E atau klik untuk memukul.';
  } else if (shot === 'build') {
    G.time = 0.32; G.day = 1;
    p.x = cx; p.y = cy;
    p.axe = true; p.torch = true;
    G.inv = { wood: 4, stone: 2, berry: 6, fiber: 2, meat: 1, cooked: 1 };
    G.structures.push({ kind: 'campfire', x: cx - 330, y: cy + 170, lit: true, flame: 0 });
    G.structures.push({ kind: 'shelter', x: cx + 320, y: cy - 140, lit: false, flame: 0 });
    G.traps.push({ x: cx + 290, y: cy + 180, t: 0, catchIn: 20, caught: false });
    G.craftOpen = true;
    G.score = 260;
    G.achievements = { fire: true };
    G.objective = 'Campfire dan shelter berdiri — masak daging, pasang jebakan.';
  } else if (shot === 'wolves') {
    G.time = 0.78; G.day = 2;
    p.x = cx; p.y = cy;
    p.hp = 64; p.hunger = 41;
    p.axe = true; p.torch = true; p.torchOn = true;
    G.inv = { wood: 5, stone: 3, berry: 2, fiber: 2, meat: 0, cooked: 1 };
    G.structures.push({ kind: 'campfire', x: cx - 60, y: cy + 20, lit: true, flame: 0 });
    spawnWolf(cx - 200, cy - 80);
    spawnWolf(cx + 230, cy + 90);
    spawnWolf(cx + 120, cy - 220);
    for (const w of G.wolves) { w.state = 'chase'; w.lastSeenX = p.x; w.lastSeenY = p.y; }
    G.score = 540;
    G.achievements = { fire: true, day1: true };
    G.objective = 'Tiga serigala mengepung! Lari ke campfire atau dodge (Space)!';
  } else if (shot === 'title') {
    G.mode = 'title';
    G.time = 0.15;
    G.objective = '';
  }
  // Freeze the scene's clock so screenshots are stable, but keep flames moving.
  if (shot !== 'title') G.timeScale = 0;
  return true;
}

function moveNodeNear(kind, x, y) {
  let best = null, bd = 1e9;
  for (const n of G.nodes) {
    if (n.kind !== kind) continue;
    const d = dist(x, y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  if (best) { best.x = x; best.y = y; best.hp = best.maxHp; if (best.kind === 'bush' || best.kind === 'fiber') best.has = true; }
  return best;
}
