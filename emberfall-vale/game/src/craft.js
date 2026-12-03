// Emberfall Vale — craft.js
// Recipes, crafting, placing structures, traps and cooking at a campfire.

const RECIPES = [
  { id: 'axe', name: 'Kapak', desc: 'Tebang pohon, lawan serigala', cost: { wood: 3, stone: 2 }, kind: 'tool' },
  { id: 'torch', name: 'Obor', desc: 'Cahaya keliling (T untuk nyala)', cost: { wood: 1, fiber: 1 }, kind: 'tool' },
  { id: 'campfire', name: 'Campfire', desc: 'Cahaya + masak + usir serigala', cost: { wood: 5, stone: 3 }, kind: 'place' },
  { id: 'shelter', name: 'Shelter', desc: 'Checkpoint: regen HP, aman', cost: { wood: 8, fiber: 4 }, kind: 'place' },
  { id: 'trap', name: 'Jebakan', desc: 'Tangkap kelinci untuk daging', cost: { wood: 2, fiber: 2 }, kind: 'place' },
  { id: 'cook', name: 'Masak Daging', desc: '1 daging mentah jadi masakan (di campfire)', cost: { meat: 1 }, kind: 'cook', needsFire: true },
];

function canCraft(r) {
  for (const k in r.cost) if ((G.inv[k] || 0) < r.cost[k]) return false;
  if (r.needsFire && !nearestStructure(G.player.x, G.player.y, 'campfire', 95)) return false;
  if (r.id === 'axe' && G.player.axe) return false;
  if (r.id === 'torch' && G.player.torch) return false;
  return true;
}

function payCost(r) {
  for (const k in r.cost) G.inv[k] -= r.cost[k];
}

function doCraft(i) {
  const r = RECIPES[i];
  const p = G.player;
  if (!r || !p || !canCraft(r)) { sfx('denied'); return false; }
  payCost(r);
  G.crafted++;
  addScore(15);
  if (r.kind === 'tool') {
    if (r.id === 'axe') { p.axe = true; addToast('Kapak dibuat!', 'Sekarang kamu bisa menebang pohon.'); }
    if (r.id === 'torch') { p.torch = true; p.torchOn = true; addToast('Obor dibuat!', 'Tekan T untuk menyalakan/mematikan.'); }
  } else if (r.kind === 'place') {
    placeStructure(r.id);
  } else if (r.kind === 'cook') {
    G.inv.cooked++;
    addFloat(p.x, p.y - 26, '+1 Daging Masak', '#ff9e4d');
    sfx('cook');
    return true;
  }
  addFloat(p.x, p.y - 26, r.name + ' dibuat!', '#ffe9a8');
  addParticles(p.x, p.y - 10, 12, '#ffd34d', 80);
  sfx('craft');
  return true;
}

function placeStructure(kind) {
  const p = G.player;
  const a = G.rng() * Math.PI * 2;
  const x = clamp(p.x + Math.cos(a) * 55, 60, CFG.WORLD_W - 60);
  const y = clamp(p.y + Math.sin(a) * 55, 60, CFG.WORLD_H - 60);
  if (kind === 'campfire') {
    G.structures.push({ kind, x, y, lit: true, flame: 0 });
    unlockAchievement('fire');
    G.objective = 'Api menyala! Masak daging di campfire, bangun shelter sebelum malam.';
    addToast('Campfire menyala!', 'Serigala takut pada api.');
  } else if (kind === 'shelter') {
    G.structures.push({ kind, x, y, lit: false, flame: 0 });
    G.objective = 'Shelter berdiri. Bertahanlah sampai Hari ke-3!';
    addToast('Shelter dibangun!', 'Berdiri di dekatnya untuk regen HP.');
  } else if (kind === 'trap') {
    G.traps.push({ x, y, t: 0, catchIn: 18 + G.rng() * 14, caught: false });
    addToast('Jebakan dipasang!', 'Kelinci akan tertangkap sebentar lagi.');
  }
}

function cookMeat(fire) {
  const p = G.player;
  if (G.inv.meat <= 0) return;
  G.inv.meat--;
  G.inv.cooked++;
  addScore(10);
  addFloat(fire.x, fire.y - 40, '+1 Daging Masak', '#ff9e4d');
  addParticles(fire.x, fire.y - 10, 10, '#ff9e4d', 60);
  sfx('cook');
}

function updateTraps(dt) {
  for (const t of G.traps) {
    if (t.caught) continue;
    t.t += dt;
    if (t.t >= t.catchIn) {
      // A rabbit wandering close gets caught.
      let caught = false;
      for (const rb of G.rabbits) {
        if (dist(t.x, t.y, rb.x, rb.y) < 260) {
          G.rabbits.splice(G.rabbits.indexOf(rb), 1);
          caught = true;
          break;
        }
      }
      if (caught) {
        t.caught = true;
        unlockAchievement('hunter');
        addToast('Jebakan menangkap kelinci!', 'Ambil dagingnya dengan E.');
        sfx('trap');
        if (G.rabbits.length < 3) spawnRabbit();
      } else {
        t.t = 0;
        t.catchIn = 15 + G.rng() * 10;
      }
    }
  }
}
