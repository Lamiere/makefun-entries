'use strict';
/* Neon Drift Arcade — enemies and the boss.
   One job: every hostile ship, rock and the Void Maw boss: spawn, AI, damage. */
(function () {
  var ND = window.ND;
  var C = ND.CONFIG;

  var enemies = {
    list: [],
    powerups: [],
    boss: null
  };
  ND.enemies = enemies;

  enemies.reset = function () {
    enemies.list.length = 0;
    enemies.powerups.length = 0;
    enemies.boss = null;
  };

  function baseEnemy(type, x, y) {
    var def = ND.ENEMY_TYPES[type];
    var waveScale = 1 + (ND.state.wave - 1) * 0.06;
    return {
      type: type, x: x, y: y,
      hp: def.hp, maxHp: def.hp,
      radius: def.radius, color: def.color,
      score: def.score,
      speed: def.speed * waveScale,
      shootTimer: ND.rand(1.2, 2.6),
      shootRate: def.shoot,
      t: ND.rand(0, 6.28),
      rot: ND.rand(0, 6.28),
      rotSpeed: ND.rand(-1.5, 1.5),
      dashState: 0, dashTimer: ND.rand(0.8, 1.6),
      vx: 0, vy: 0,
      flash: 0
    };
  }

  enemies.spawn = function (type, x, y) {
    var e = baseEnemy(type, x, y);
    enemies.list.push(e);
    return e;
  };

  enemies.spawnBoss = function (wave) {
    var tier = Math.floor(wave / 3);
    var boss = {
      type: 'boss', isBoss: true,
      x: ND.W / 2, y: 150,
      hp: 60 + tier * 40, maxHp: 60 + tier * 40,
      radius: 72, color: ND.COLORS.magenta,
      score: 5000,
      speed: 60,
      t: 0, pattern: 0, patternTimer: 2.5,
      shootTimer: 1.0, flash: 0,
      dir: 1
    };
    enemies.boss = boss;
    enemies.list.push(boss);
    ND.audio.bossWarn();
    return boss;
  };

  enemies.damage = function (e, dmg) {
    e.hp -= dmg;
    e.flash = 0.08;
    if (e.hp <= 0) enemies.kill(e);
  };

  enemies.kill = function (e) {
    var idx = enemies.list.indexOf(e);
    if (idx >= 0) enemies.list.splice(idx, 1);
    ND.bullets.explosion(e.x, e.y, e.color, e.isBoss ? 60 : 16, e.isBoss ? 420 : 180);
    ND.audio.explode(e.isBoss);
    ND.main.onKill(e);
    if (e.type === 'asteroid') {
      /* Big rocks split into two fast shards. */
      enemies.spawn('shard', e.x - 14, e.y);
      enemies.spawn('shard', e.x + 14, e.y);
    }
    if (e.isBoss) {
      enemies.boss = null;
      ND.main.onBossKilled(e);
    } else if (ND.rng() < C.powerupDropChance) {
      enemies.dropPowerup(e.x, e.y);
    }
  };

  enemies.dropPowerup = function (x, y) {
    var total = 0, k;
    for (k in ND.POWERUP_TYPES) total += ND.POWERUP_TYPES[k].weight;
    var roll = ND.rng() * total, type = 'rapid';
    for (k in ND.POWERUP_TYPES) {
      roll -= ND.POWERUP_TYPES[k].weight;
      if (roll <= 0) { type = k; break; }
    }
    if (type === 'life' && ND.state.lives >= C.maxLives) type = 'bomb';
    enemies.powerups.push({ type: type, x: x, y: y, vy: 70, t: 0 });
  };

  enemies.update = function (dt) {
    var p = ND.player;
    var i, e;
    for (i = enemies.list.length - 1; i >= 0; i--) {
      e = enemies.list[i];
      e.t += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.isBoss) { updateBoss(e, dt); continue; }
      if (e.type === 'drifter') {
        e.y += e.speed * dt;
        e.x += Math.sin(e.t * 1.6) * 42 * dt;
      } else if (e.type === 'weaver') {
        e.y += e.speed * 0.55 * dt;
        e.x += Math.sin(e.t * 3.2) * 190 * dt;
      } else if (e.type === 'dasher') {
        e.dashTimer -= dt;
        if (e.dashState === 0 && e.dashTimer <= 0) {
          e.dashState = 1;
          e.vx = ND.clamp((p.x - e.x) * 1.6, -320, 320);
          e.vy = 380;
          e.dashTimer = 0.55;
        } else if (e.dashState === 1) {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.dashTimer <= 0) { e.dashState = 0; e.dashTimer = ND.rand(0.9, 1.7); }
        } else {
          e.y += e.speed * 0.5 * dt;
        }
      } else if (e.type === 'tank') {
        e.y += e.speed * dt;
        e.x += Math.sin(e.t * 0.9) * 30 * dt;
      } else { /* asteroid / shard: drift and spin */
        e.y += e.speed * dt;
        e.x += Math.sin(e.t * 0.7 + e.rot) * 26 * dt;
        e.rot += e.rotSpeed * dt;
      }
      /* Enemy fire: aimed shots, more often as waves rise. */
      if (e.shootRate > 0 && e.y > 20 && e.y < ND.H * 0.6) {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = ND.rand(1.6, 2.8) / (e.shootRate * (1 + ND.state.wave * 0.05));
          if (e.type === 'tank') {
            ND.bullets.fireAimed(e.x, e.y + 10, C.enemyBulletSpeed, -0.28);
            ND.bullets.fireAimed(e.x, e.y + 10, C.enemyBulletSpeed, 0);
            ND.bullets.fireAimed(e.x, e.y + 10, C.enemyBulletSpeed, 0.28);
          } else {
            ND.bullets.fireAimed(e.x, e.y + 8, C.enemyBulletSpeed, 0);
          }
          ND.audio.enemyShoot();
        }
      }
      if (e.y > ND.H + 40 || e.x < -60 || e.x > ND.W + 60) enemies.list.splice(i, 1);
    }
    /* Power-up pickups drift down and expire off-screen. */
    for (i = enemies.powerups.length - 1; i >= 0; i--) {
      var pu = enemies.powerups[i];
      pu.y += pu.vy * dt;
      pu.t += dt;
      if (pu.y > ND.H + 20) enemies.powerups.splice(i, 1);
    }
  };

  function updateBoss(b, dt) {
    var p = ND.player;
    b.patternTimer -= dt;
    b.shootTimer -= dt;
    /* Slow horizontal sweep across the top third. */
    b.x += b.dir * b.speed * dt;
    if (b.x < 140) { b.x = 140; b.dir = 1; }
    if (b.x > ND.W - 140) { b.x = ND.W - 140; b.dir = -1; }
    b.y = 150 + Math.sin(b.t * 0.8) * 26;
    if (b.patternTimer <= 0) {
      b.pattern = (b.pattern + 1) % 3;
      b.patternTimer = 3.2;
    }
    if (b.shootTimer <= 0) {
      b.shootTimer = b.pattern === 0 ? 1.4 : 0.9;
      if (b.pattern === 0) {
        /* Radial ring of 12 bullets. */
        for (var i = 0; i < 12; i++) {
          var a = (i / 12) * Math.PI * 2 + b.t;
          ND.bullets.fireEnemy(b.x, b.y + 30, Math.cos(a) * 170, Math.sin(a) * 170);
        }
      } else if (b.pattern === 1) {
        /* Aimed 5-way spread at the player. */
        for (var s = -2; s <= 2; s++) ND.bullets.fireAimed(b.x, b.y + 30, 300, s * 0.16);
      } else {
        /* Summon two weaver minions. */
        enemies.spawn('weaver', ND.clamp(b.x - 120, 60, ND.W - 60), b.y + 60);
        enemies.spawn('weaver', ND.clamp(b.x + 120, 60, ND.W - 60), b.y + 60);
      }
      ND.audio.enemyShoot();
    }
    /* Contact with the boss hurts; the boss never leaves the screen. */
    if (p.alive && ND.dist2(b.x, b.y, p.x, p.y) < (b.radius + p.radius) * (b.radius + p.radius)) {
      ND.main.onPlayerHit();
    }
  }

  enemies.draw = function (ctx) {
    var i, e;
    for (i = 0; i < enemies.list.length; i++) {
      e = enemies.list[i];
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.isBoss) { drawBoss(ctx, e); ctx.restore(); continue; }
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 2;
      if (e.type === 'drifter') {
        ctx.beginPath();
        ctx.moveTo(0, -16); ctx.lineTo(14, 0); ctx.lineTo(0, 16); ctx.lineTo(-14, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = ND.COLORS.bg;
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      } else if (e.type === 'weaver') {
        ctx.beginPath();
        ctx.moveTo(0, 15); ctx.lineTo(13, -10); ctx.lineTo(0, -4); ctx.lineTo(-13, -10);
        ctx.closePath(); ctx.fill();
      } else if (e.type === 'dasher') {
        ctx.beginPath();
        ctx.moveTo(0, 16); ctx.lineTo(11, -12); ctx.lineTo(0, -6); ctx.lineTo(-11, -12);
        ctx.closePath(); ctx.fill();
      } else if (e.type === 'tank') {
        ctx.beginPath();
        for (var h = 0; h < 6; h++) {
          var a = (h / 6) * Math.PI * 2 + e.rot * 0.2;
          var px = Math.cos(a) * 24, py = Math.sin(a) * 24;
          if (h === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = ND.COLORS.bg;
        ctx.fillRect(-8, -3, 16, 6);
        /* tank hit-point pips */
        ctx.fillStyle = ND.COLORS.white;
        for (var pip = 0; pip < e.hp; pip++) ctx.fillRect(-14 + pip * 6, -30, 4, 4);
      } else { /* asteroid / shard: jagged rock */
        ctx.rotate(e.rot);
        ctx.beginPath();
        var n = 8;
        for (var s = 0; s < n; s++) {
          var aa = (s / n) * Math.PI * 2;
          var rr = e.radius * (0.75 + ((s * 37) % 10) / 28);
          var qx = Math.cos(aa) * rr, qy = Math.sin(aa) * rr;
          if (s === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
        }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ND.COLORS.dim;
        ctx.stroke();
      }
      ctx.restore();
    }
    /* Power-ups: lettered capsules. */
    ctx.textAlign = 'center';
    for (i = 0; i < enemies.powerups.length; i++) {
      var pu = enemies.powerups[i];
      var def = ND.POWERUP_TYPES[pu.type];
      var bob = Math.sin(pu.t * 5) * 3;
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ND.COLORS.bg;
      ctx.font = 'bold 11px Consolas, "Courier New", monospace';
      ctx.fillText(def.label[0], pu.x, pu.y + bob + 4);
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y + bob, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  function drawBoss(ctx, b) {
    ctx.fillStyle = b.flash > 0 ? '#ffffff' : b.color;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(58, -18);
    ctx.lineTo(72, 34);
    ctx.lineTo(30, 52);
    ctx.lineTo(0, 40);
    ctx.lineTo(-30, 52);
    ctx.lineTo(-72, 34);
    ctx.lineTo(-58, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ND.COLORS.bg;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ND.COLORS.amber;
    ctx.beginPath(); ctx.arc(0, 0, 12 + Math.sin(b.t * 5) * 3, 0, Math.PI * 2); ctx.fill();
    /* Turrets */
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-52, 8, 10, 18);
    ctx.fillRect(42, 8, 10, 18);
  }
})();
