// Emberfall Vale — ai.js
// Stateful wolf AI (patrol -> chase -> search -> corner -> flee) and rabbits.

function nearestFire(x, y, maxD) {
  return nearestStructure(x, y, 'campfire', maxD);
}

function wolfRepelled(w) {
  G.wolvesRepelled++;
  addScore(10);
  if (G.wolvesRepelled >= 3) unlockAchievement('repel');
}

function updateWolves(dt) {
  const p = G.player;
  if (!p) return;
  for (let i = G.wolves.length - 1; i >= 0; i--) {
    const w = G.wolves[i];
    w.stateT += dt;
    if (w.attackCd > 0) w.attackCd -= dt;
    if (w.flash > 0) w.flash -= dt;
    const dPlayer = dist(w.x, w.y, p.x, p.y);
    const fire = nearestFire(w.x, w.y, CFG.CAMPFIRE_REPEL);
    const shelter = nearestStructure(w.x, w.y, 'shelter', CFG.SHELTER_SAFE);

    // Fire always wins: a wolf inside a campfire's light flees.
    if (fire && w.state !== 'flee') {
      w.state = 'flee'; w.stateT = 0;
      wolfRepelled(w);
      sfx('whine');
    }

    if (w.state === 'patrol') {
      w.speed = 55;
      if (w.stateT > 3 + G.rng() * 2 || dist(w.x, w.y, w.tx, w.ty) < 20) {
        w.stateT = 0;
        w.tx = clamp(w.x + (G.rng() - 0.5) * 360, 60, CFG.WORLD_W - 60);
        w.ty = clamp(w.y + (G.rng() - 0.5) * 360, 60, CFG.WORLD_H - 60);
      }
      moveToward(w, w.tx, w.ty, w.speed, dt);
      const sense = isNight() ? 380 : 250;
      if (dPlayer < sense && G.mode === 'play') {
        w.state = 'chase'; w.stateT = 0;
        w.lastSeenX = p.x; w.lastSeenY = p.y;
        sfx('growl');
      }
    } else if (w.state === 'chase') {
      w.speed = isNight() ? 172 : 158;
      if (dPlayer < 240) { w.lastSeenX = p.x; w.lastSeenY = p.y; w.stateT = 0; }
      // Corner: the player is backed against a shelter or the map edge.
      const backedUp = shelter || p.x < 120 || p.x > CFG.WORLD_W - 120 || p.y < 120 || p.y > CFG.WORLD_H - 120;
      if (backedUp && dPlayer < 130 && w.stateT > 1.2) {
        w.state = 'corner'; w.stateT = 0;
      }
      moveToward(w, w.lastSeenX, w.lastSeenY, w.speed, dt);
      if (w.stateT > 6) { w.state = 'search'; w.stateT = 0; }
      if (dPlayer < p.r + w.r + 4) attackPlayer(w, p);
    } else if (w.state === 'corner') {
      // Circle the player slowly, then lunge.
      w.speed = 90;
      const ang = Math.atan2(w.y - p.y, w.x - p.x) + dt * 1.6;
      const tx = p.x + Math.cos(ang) * 70;
      const ty = p.y + Math.sin(ang) * 70;
      moveToward(w, tx, ty, w.speed, dt);
      if (w.stateT > 2.2) {
        w.state = 'chase'; w.stateT = 0;
        moveToward(w, p.x, p.y, 260, dt);
      }
      if (dPlayer < p.r + w.r + 4) attackPlayer(w, p);
    } else if (w.state === 'search') {
      w.speed = 95;
      moveToward(w, w.lastSeenX, w.lastSeenY, w.speed, dt);
      if (dist(w.x, w.y, w.lastSeenX, w.lastSeenY) < 30) {
        w.state = 'patrol'; w.stateT = 0;
      }
      if (dPlayer < (isNight() ? 300 : 200)) { w.state = 'chase'; w.stateT = 0; }
    } else if (w.state === 'flee') {
      w.speed = 200;
      const fx = fire ? fire.x : p.x, fy = fire ? fire.y : p.y;
      const away = Math.atan2(w.y - fy, w.x - fx);
      w.x += Math.cos(away) * w.speed * dt;
      w.y += Math.sin(away) * w.speed * dt;
      if (w.stateT > 2.5) { w.state = 'patrol'; w.stateT = 0; }
    }

    w.x = clamp(w.x, 20, CFG.WORLD_W - 20);
    w.y = clamp(w.y, 20, CFG.WORLD_H - 20);
    // Dawn: wolves melt away into the forest.
    if (!isNight() && !G.endlessNight && w.state !== 'flee' && G.time > 0.02 && G.time < 0.1) {
      G.wolves.splice(i, 1);
    }
  }
}

function moveToward(w, tx, ty, speed, dt) {
  const d = dist(w.x, w.y, tx, ty);
  if (d < 1) return;
  w.x += ((tx - w.x) / d) * speed * dt;
  w.y += ((ty - w.y) / d) * speed * dt;
}

function attackPlayer(w, p) {
  if (w.attackCd > 0 || G.invulnT > 0) return;
  w.attackCd = CFG.WOLF_ATTACK_CD;
  // Dodge i-frames already handled by invulnT; a dodging player is not hit.
  damagePlayer(CFG.WOLF_DAMAGE, 'wolf');
}

function updateRabbits(dt) {
  const p = G.player;
  for (const rb of G.rabbits) {
    rb.stateT += dt;
    let fx = 0, fy = 0;
    if (p) {
      const d = dist(rb.x, rb.y, p.x, p.y);
      if (d < 120) { fx = (rb.x - p.x) / d; fy = (rb.y - p.y) / d; }
    }
    for (const w of G.wolves) {
      const d = dist(rb.x, rb.y, w.x, w.y);
      if (d < 160) { fx += (rb.x - w.x) / d; fy += (rb.y - w.y) / d; }
    }
    if (fx !== 0 || fy !== 0) {
      const l = Math.hypot(fx, fy) || 1;
      rb.x += (fx / l) * 150 * dt;
      rb.y += (fy / l) * 150 * dt;
      rb.dir = fx > 0 ? 1 : -1;
    } else {
      if (rb.stateT > 2.5 || dist(rb.x, rb.y, rb.tx, rb.ty) < 16) {
        rb.stateT = 0;
        rb.tx = clamp(rb.x + (G.rng() - 0.5) * 300, 60, CFG.WORLD_W - 60);
        rb.ty = clamp(rb.y + (G.rng() - 0.5) * 300, 60, CFG.WORLD_H - 60);
      }
      moveToward(rb, rb.tx, rb.ty, 42, dt);
    }
    rb.x = clamp(rb.x, 30, CFG.WORLD_W - 30);
    rb.y = clamp(rb.y, 30, CFG.WORLD_H - 30);
  }
}
