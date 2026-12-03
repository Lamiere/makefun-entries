// Emberfall Vale — gather.js
// Gathering hits, node regrowth, particles and floating texts.

const NODE_YIELD = {
  tree: { res: 'wood', n: 3, label: 'Kayu' },
  branch: { res: 'wood', n: 2, label: 'Kayu' },
  rock: { res: 'stone', n: 2, label: 'Batu' },
  bush: { res: 'berry', n: 2, label: 'Berry' },
  fiber: { res: 'fiber', n: 2, label: 'Serat' },
};

const RES_COLOR = { wood: '#d9a05b', stone: '#b8c0cc', berry: '#ff8fb0', fiber: '#b5e48c', meat: '#ffb347', cooked: '#ff9e4d' };

function hitNode(node) {
  const p = G.player;
  if (!p || node.hp <= 0) return;
  if (node.kind === 'tree' && !p.axe) {
    addFloat(node.x, node.y - 30, 'Butuh Kapak! (Q)', '#ff9e9e');
    sfx('denied');
    return;
  }
  node.hp -= 1;
  G.swingT = 0.25;
  G.swingTarget = node;
  p.facing = node.x >= p.x ? 1 : -1;
  addParticles(node.x, node.y - 10, node.kind === 'tree' ? 8 : 5,
    node.kind === 'rock' ? '#b8c0cc' : node.kind === 'bush' ? '#ff8fb0' : '#7ec850', 70);
  sfx(node.kind === 'rock' ? 'mine' : node.kind === 'tree' || node.kind === 'branch' ? 'chop' : 'pickup');
  if (node.hp > 0) return;

  const y = NODE_YIELD[node.kind];
  G.inv[y.res] += y.n;
  G.gathered += y.n;
  addScore(2 * y.n);
  addFloat(node.x, node.y - 30, '+' + y.n + ' ' + y.label, RES_COLOR[y.res]);
  if (node.kind === 'bush' || node.kind === 'fiber') {
    node.has = false;
    node.regrow = node.kind === 'bush' ? 45 : 30;
    node.hp = 1; node.maxHp = 1;
  } else {
    node.hp = 0;
  }
  if (G.gathered >= 15) unlockAchievement('lumber');
  if (G.inv.wood >= 5 && !p.axe) {
    G.objective = 'Kayu cukup! Buka menu craft (Q) dan buat Kapak.';
  }
}

function updateNodes(dt) {
  for (const n of G.nodes) {
    if ((n.kind === 'bush' || n.kind === 'fiber') && !n.has) {
      n.regrow -= dt;
      if (n.regrow <= 0) { n.has = true; n.hp = 1; }
    }
  }
  for (const pt of G.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
  }
  G.particles = G.particles.filter((pt) => pt.t < pt.life);
  for (const f of G.floats) { f.t += dt; f.y -= 26 * dt; }
  G.floats = G.floats.filter((f) => f.t < f.life);
  for (const t of G.toasts) t.t += dt;
  G.toasts = G.toasts.filter((t) => t.t < t.life);
}
