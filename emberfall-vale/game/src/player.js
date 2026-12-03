// Emberfall Vale — player.js
// Player movement, dodge, damage, eating, interacting and attacking.

function startGame(mode) {
  G.endlessNight = mode === 'endless';
  G.mode = 'play';
  G.day = 1;
  G.time = G.endlessNight ? 0.72 : 0.12;
  G.elapsed = 0;
  G.score = 0;
  G.kills = 0;
  G.gathered = 0;
  G.crafted = 0;
  G.wolvesRepelled = 0;
  G.inv = { wood: 0, stone: 0, berry: 2, fiber: 0, meat: 0, cooked: 0 };
  G.achievements = {};
  G.craftOpen = false;
  G.dead = false;
  G.won = false;
  G.wonShown = false;
  G.nightSpawned = false;
  G.objective = 'Kumpulkan ranting & batu (E), lalu buat Kapak (Q) sebelum malam.';
  G.player = newPlayer(CFG.WORLD_W / 2, CFG.WORLD_H / 2 - 150);
  generateWorld(G.seed);
  G.startAt = performance.now();
  AudioSys.unlock();
  sfx('start');
}

function damagePlayer(n, src) {
  const p = G.player;
  if (!p || G.invulnT > 0 || G.mode !== 'play') return;
  p.hp -= n;
  G.hurtFlash = 0.35;
  G.invulnT = 0.5;
  G.lastHurtAt = G.elapsed;
  addFloat(p.x, p.y - 26, '-' + n + ' HP', '#ff6b5e');
  addParticles(p.x, p.y, 8, '#ff6b5e', 90);
  sfx('hurt');
  if (p.hp <= 0) {
    p.hp = 0;
    G.mode = 'dead';
    G.dead = true;
    sfx('die');
  }
}

function healPlayer(n) {
  const p = G.player;
  if (!p) return;
  p.hp = clamp(p.hp + n, 0, p.maxHp);
}

function useSelectedSlot() {
  const p = G.player;
  if (!p || G.mode !== 'play' || G.craftOpen) return;
  if (G.selected === 2 && G.inv.berry > 0) {
    G.inv.berry--;
    p.hunger = clamp(p.hunger + 12, 0, 100);
    healPlayer(2);
    addFloat(p.x, p.y - 26, '+12 lapar  +2 HP', '#ff8fb0');
    sfx('eat');
  } else if (G.selected === 4 && G.inv.cooked > 0) {
    G.inv.cooked--;
    p.hunger = clamp(p.hunger + 35, 0, 100);
    healPlayer(10);
    addFloat(p.x, p.y - 26, '+35 lapar  +10 HP', '#ffb347');
    sfx('eat');
  } else if (G.selected === 4 && G.inv.meat > 0) {
    G.inv.meat--;
    p.hunger = clamp(p.hunger + 5, 0, 100);
    p.hp = clamp(p.hp - 5, 1, p.maxHp);
    addFloat(p.x, p.y - 26, 'Daging mentah! -5 HP', '#c96');
    sfx('eat');
  }
}

function toggleTorch() {
  const p = G.player;
  if (!p || !p.torch) return;
  p.torchOn = !p.torchOn;
  sfx('click');
}

function tryInteract() {
  const p = G.player;
  if (!p || G.mode !== 'play' || G.craftOpen) return;
  // Cooking at a campfire takes priority over gathering.
  const fire = nearestStructure(p.x, p.y, 'campfire', 95);
  if (fire && G.inv.meat > 0) { cookMeat(fire); return; }
  const node = nearestHarvestable(p.x, p.y, CFG.INTERACT_RANGE);
  if (node) { hitNode(node); return; }
  // Only an unchoppable tree is near: explain why E does nothing.
  const tree = nearestNode(p.x, p.y, CFG.INTERACT_RANGE);
  if (tree && tree.kind === 'tree') { hitNode(tree); return; }
  // Collect a caught rabbit from a trap.
  for (const t of G.traps) {
    if (t.caught && dist(p.x, p.y, t.x, t.y) < 60) {
      t.caught = false;
      G.inv.meat++;
      addFloat(p.x, p.y - 26, '+1 Daging Mentah', '#ffb347');
      addScore(20);
      sfx('pickup');
      return;
    }
  }
}

function tryAttack(mx, my) {
  const p = G.player;
  if (!p || G.mode !== 'play' || G.craftOpen || G.attackCd > 0) return;
  G.attackCd = 0.35;
  G.swingT = 0.25;
  p.facing = mx >= p.x ? 1 : -1;
  sfx('swing');
  let hitSomething = false;
  for (const w of G.wolves) {
    if (dist(p.x, p.y, w.x, w.y) < 72) {
      const dmg = p.axe ? 14 : 6;
      w.hp -= dmg;
      w.flash = 0.2;
      w.state = 'chase';
      w.lastSeenX = p.x; w.lastSeenY = p.y;
      addFloat(w.x, w.y - 22, '-' + dmg, '#ffd34d');
      addParticles(w.x, w.y, 6, '#ffd34d', 80);
      hitSomething = true;
      if (w.hp <= 0) {
        G.wolves.splice(G.wolves.indexOf(w), 1);
        G.kills++;
        addScore(30);
        addFloat(w.x, w.y - 22, 'Serigala diusir! +30', '#ffd34d');
        sfx('wolfDown');
      }
    }
  }
  if (!hitSomething) {
    const node = nearestNode(p.x, p.y, CFG.INTERACT_RANGE + 14);
    if (node) hitNode(node);
  }
}

function updatePlayer(dt) {
  const p = G.player;
  if (!p) return;
  const k = G.keys;
  let mx = 0, my = 0;
  if (k['KeyW'] || k['ArrowUp']) my -= 1;
  if (k['KeyS'] || k['ArrowDown']) my += 1;
  if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
  if (k['KeyD'] || k['ArrowRight']) mx += 1;
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  p.moving = mx !== 0 || my !== 0;

  if (G.dodgeCd > 0) G.dodgeCd -= dt;
  if (G.dodgeT > 0) {
    G.dodgeT -= dt;
    p.x += p.dvx * CFG.DODGE_SPEED * dt;
    p.y += p.dvy * CFG.DODGE_SPEED * dt;
  } else if (p.moving) {
    let sp = CFG.PLAYER_SPEED;
    if (inWater(p.x, p.y)) sp *= 0.65;
    p.x += mx * sp * dt;
    p.y += my * sp * dt;
    p.walkPhase += dt * 10;
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
    p.dvx = mx; p.dvy = my;
  }
  p.x = clamp(p.x, 30, CFG.WORLD_W - 30);
  p.y = clamp(p.y, 30, CFG.WORLD_H - 30);

  if (G.invulnT > 0) G.invulnT -= dt;
  if (G.attackCd > 0) G.attackCd -= dt;
  if (G.swingT > 0) G.swingT -= dt;
  if (G.hurtFlash > 0) G.hurtFlash -= dt;

  // Hunger drains; starving drains health.
  p.hunger = clamp(p.hunger - CFG.HUNGER_DRAIN * dt, 0, 100);
  if (p.hunger <= 0) {
    p.hp -= CFG.STARVE_DPS * dt;
    if (Math.floor(G.elapsed * 2) !== Math.floor((G.elapsed - dt) * 2)) {
      addFloat(p.x, p.y - 26, 'Kelaparan!', '#ff6b5e');
    }
    if (p.hp <= 0) { p.hp = 0; G.mode = 'dead'; G.dead = true; sfx('die'); }
  }

  // Regeneration: fed + calm, near shelter, or near campfire at night.
  let regen = 0;
  if (p.hunger > 60 && G.elapsed - G.lastHurtAt > 5) regen += 1.5;
  if (nearestStructure(p.x, p.y, 'shelter', CFG.SHELTER_SAFE + 40)) regen += 2;
  const fire = nearestStructure(p.x, p.y, 'campfire', CFG.CAMPFIRE_LIGHT);
  if (fire && isNight()) regen += 1;
  if (regen > 0) healPlayer(regen * dt);

  // Torch burns a little fiber over time while lit.
  if (p.torchOn && Math.random() < dt * 0.02) { /* cosmetic flicker only */ }
}
