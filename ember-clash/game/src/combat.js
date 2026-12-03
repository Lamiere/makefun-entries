'use strict';
/* Combat — melee hit resolution, projectiles, particles. */

const Combat = {
  /* One step of combat for a pair of fighters. world: { projectiles, particles, fx } */
  resolve(a, b, world) {
    this.melee(a, b, world);
    this.melee(b, a, world);
    this.spawnPending(a, world);
    this.spawnPending(b, world);
    this.updateProjectiles(a, b, world);
    // Keep fighters from walking through each other.
    const overlap = (CFG.FIGHTER_W - 8) - Math.abs(a.x - b.x);
    if (overlap > 0 && Math.abs(a.y - b.y) < 120) {
      const push = overlap / 2;
      if (a.x < b.x) { a.x -= push; b.x += push; } else { a.x += push; b.x -= push; }
      a.x = Math.max(CFG.MIN_X, Math.min(CFG.MAX_X, a.x));
      b.x = Math.max(CFG.MIN_X, Math.min(CFG.MAX_X, b.x));
    }
  },

  melee(att, def, world) {
    if (!att.atk || att.atk.hasHit || def.ko) return;
    const m = MOVES[att.atk.kind];
    if (att.atk.kind === 'fireball') return; // projectiles handle their own hits
    const f = att.atk.frame;
    if (f < m.startup || f >= m.startup + m.active) return;
    const front = att.x + att.facing * (CFG.FIGHTER_W / 2);
    const hb = {
      x: att.facing > 0 ? front : front - m.range,
      y: att.y - 150,
      w: m.range,
      h: 118,
    };
    const db = def.hurtbox();
    if (hb.x < db.x + db.w && hb.x + hb.w > db.x && hb.y < db.y + db.h && hb.y + hb.h > db.y) {
      att.atk.hasHit = true;
      const result = def.takeHit(m, att.x);
      att.meter = Math.min(CFG.MAX_METER, att.meter + m.meter);
      const hx = att.facing > 0 ? db.x : db.x + db.w;
      if (result === 'block') {
        world.fx.block(hx, def.y - 90);
        AudioSys.block();
      } else {
        world.fx.hit(hx, def.y - 90, att.def.glow);
        AudioSys.hit();
        if (def.ko) AudioSys.ko();
      }
    }
  },

  spawnPending(f, world) {
    if (!f.pendingProjectile) return;
    f.pendingProjectile = false;
    world.projectiles.push({
      x: f.x + f.facing * 56,
      y: f.y - 118,
      vx: f.facing * 7.5,
      owner: f,
      kind: f.kind,
      dmg: MOVES.fireball.dmg,
      stun: MOVES.fireball.stun,
      kb: MOVES.fireball.kb,
      r: 17,
      life: 240,
    });
    AudioSys.fire();
    world.fx.cast(f.x + f.facing * 56, f.y - 118, f.def.glow);
  },

  updateProjectiles(a, b, world) {
    for (const p of world.projectiles) {
      p.x += p.vx;
      p.life--;
      world.fx.trail(p);
      const target = p.owner === a ? b : a;
      if (!target.ko) {
        const db = target.hurtbox();
        const cx = Math.max(db.x, Math.min(p.x, db.x + db.w));
        const cy = Math.max(db.y, Math.min(p.y, db.y + db.h));
        const dx = p.x - cx, dy = p.y - cy;
        if (dx * dx + dy * dy < p.r * p.r) {
          const result = target.takeHit(MOVES.fireball, p.x - p.vx);
          p.owner.meter = Math.min(CFG.MAX_METER, p.owner.meter + 6);
          p.life = 0;
          if (result === 'block') { world.fx.block(p.x, p.y); AudioSys.block(); }
          else {
            world.fx.hit(p.x, p.y, p.owner.def.glow);
            AudioSys.hit();
            if (target.ko) AudioSys.ko();
          }
        }
      }
      if (p.x < -40 || p.x > CFG.W + 40) p.life = 0;
    }
    world.projectiles = world.projectiles.filter((p) => p.life > 0);
  },
};

/* Particle effects, kept in the world object. */
const FX = {
  make() { return { list: [] }; },
  burst(list, x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 18 + Math.random() * 14, max: 32, color, r: 2 + Math.random() * 4 });
    }
  },
  update(list) {
    for (const p of list) { p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--; }
    return list.filter((p) => p.life > 0);
  },
};
