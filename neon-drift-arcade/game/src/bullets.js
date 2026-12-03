'use strict';
/* Neon Drift Arcade — projectiles and particles.
   One job: player bullets, enemy bullets, explosions and floating score text. */
(function () {
  var ND = window.ND;
  var C = ND.CONFIG;

  var bullets = {
    player: [],
    enemy: [],
    particles: [],
    popups: []
  };
  ND.bullets = bullets;

  bullets.reset = function () {
    bullets.player.length = 0;
    bullets.enemy.length = 0;
    bullets.particles.length = 0;
    bullets.popups.length = 0;
  };

  bullets.firePlayer = function (x, y, angle) {
    bullets.player.push({ x: x, y: y, vx: Math.sin(angle) * C.bulletSpeed, vy: -Math.cos(angle) * C.bulletSpeed, r: 4 });
  };

  bullets.fireEnemy = function (x, y, vx, vy) {
    bullets.enemy.push({ x: x, y: y, vx: vx, vy: vy, r: 6 });
  };

  /* Aimed shot from (x,y) at the player, with an optional spread angle. */
  bullets.fireAimed = function (x, y, speed, spread) {
    var p = ND.player;
    var dx = p.x - x, dy = p.y - y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var base = Math.atan2(dy, dx);
    var a = base + (spread || 0);
    bullets.fireEnemy(x, y, Math.cos(a) * speed, Math.sin(a) * speed);
  };

  bullets.explosion = function (x, y, color, n, power) {
    for (var i = 0; i < (n || 14); i++) {
      var a = ND.rand(0, Math.PI * 2);
      var sp = ND.rand(40, 40 + (power || 160));
      bullets.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: ND.rand(0.3, 0.7), maxLife: 0.7,
        size: ND.rand(2, 5), color: color || '#ffc233'
      });
    }
  };

  bullets.popup = function (x, y, text, color) {
    bullets.popups.push({ x: x, y: y, text: text, color: color || '#eaf6ff', life: 0.9, maxLife: 0.9 });
  };

  bullets.update = function (dt) {
    var i, b;
    for (i = bullets.player.length - 1; i >= 0; i--) {
      b = bullets.player[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > ND.W + 20) bullets.player.splice(i, 1);
    }
    for (i = bullets.enemy.length - 1; i >= 0; i--) {
      b = bullets.enemy[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > ND.H + 20 || b.y < -20 || b.x < -20 || b.x > ND.W + 20) bullets.enemy.splice(i, 1);
    }
    for (i = bullets.particles.length - 1; i >= 0; i--) {
      var p = bullets.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.98; p.vy *= 0.98;
      p.life -= dt;
      if (p.life <= 0) bullets.particles.splice(i, 1);
    }
    for (i = bullets.popups.length - 1; i >= 0; i--) {
      var t = bullets.popups[i];
      t.y -= 42 * dt;
      t.life -= dt;
      if (t.life <= 0) bullets.popups.splice(i, 1);
    }
  };

  bullets.draw = function (ctx) {
    var i, b;
    ctx.fillStyle = ND.COLORS.cyan;
    for (i = 0; i < bullets.player.length; i++) {
      b = bullets.player[i];
      ctx.fillRect(b.x - 2, b.y - 9, 4, 18);
      ctx.fillStyle = ND.COLORS.white;
      ctx.fillRect(b.x - 1, b.y - 9, 2, 18);
      ctx.fillStyle = ND.COLORS.cyan;
    }
    for (i = 0; i < bullets.enemy.length; i++) {
      b = bullets.enemy[i];
      ctx.fillStyle = ND.COLORS.magenta;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ND.COLORS.white;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (i = 0; i < bullets.particles.length; i++) {
      var p = bullets.particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Consolas, "Courier New", monospace';
    for (i = 0; i < bullets.popups.length; i++) {
      var t = bullets.popups[i];
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  };
})();
