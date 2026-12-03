'use strict';
/* Neon Drift Arcade — the player ship.
   One job: movement, firing, power-up timers, damage and respawn. */
(function () {
  var ND = window.ND;
  var C = ND.CONFIG;

  var player = {
    x: ND.W / 2,
    y: ND.H - 110,
    radius: C.playerRadius,
    fireTimer: 0,
    shieldTimer: 0,
    rapidTimer: 0,
    spreadTimer: 0,
    invuln: 0,
    bombs: 1,
    alive: true,
    tilt: 0,
    thrust: 0
  };
  ND.player = player;

  player.reset = function () {
    player.x = ND.W / 2;
    player.y = ND.H - 110;
    player.fireTimer = 0;
    player.shieldTimer = 0;
    player.rapidTimer = 0;
    player.spreadTimer = 0;
    player.invuln = C.invulnTime;
    player.bombs = 1;
    player.alive = true;
    player.tilt = 0;
    player.thrust = 0;
  };

  player.hasShield = function () { return player.shieldTimer > 0; };
  player.hasRapid = function () { return player.rapidTimer > 0; };
  player.hasSpread = function () { return player.spreadTimer > 0; };

  player.addPowerup = function (type) {
    var def = ND.POWERUP_TYPES[type];
    if (!def) return 'none';
    if (type === 'bomb') { player.bombs = Math.min(3, player.bombs + 1); return 'bomb'; }
    if (type === 'life') { return 'life'; }
    if (type === 'rapid') player.rapidTimer = def.secs;
    if (type === 'spread') player.spreadTimer = def.secs;
    if (type === 'shield') player.shieldTimer = def.secs;
    return type;
  };

  player.update = function (dt, input) {
    if (!player.alive) return;
    var speed = C.playerSpeed;
    var dx = 0, dy = 0;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;
    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    if (input.mouseActive) {
      var tx = input.mouseX - player.x;
      var ty = input.mouseY - player.y;
      var d = Math.sqrt(tx * tx + ty * ty);
      if (d > 6) {
        dx = tx / d;
        dy = ty / d;
        speed = Math.min(speed * 1.15, d * 6);
      } else { dx = 0; dy = 0; }
    }
    if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
    player.x = ND.clamp(player.x + dx * speed * dt, 24, ND.W - 24);
    player.y = ND.clamp(player.y + dy * speed * dt, ND.H * 0.35, ND.H - 28);
    player.tilt = ND.clamp(dx * 0.45, -0.45, 0.45);
    player.thrust = (dy < 0 || dx !== 0 || dy !== 0) ? 1 : 0.4;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.shieldTimer > 0) player.shieldTimer -= dt;
    if (player.rapidTimer > 0) player.rapidTimer -= dt;
    if (player.spreadTimer > 0) player.spreadTimer -= dt;
    player.fireTimer -= dt;
    if (input.fire && player.fireTimer <= 0) {
      player.fire();
      player.fireTimer = player.hasRapid() ? C.rapidFireInterval : C.baseFireInterval;
    }
  };

  player.fire = function () {
    var n = player.hasSpread() ? 3 : 1;
    for (var i = 0; i < n; i++) {
      var off = (i - (n - 1) / 2);
      ND.bullets.firePlayer(player.x + off * 14, player.y - 18, off * 0.22);
    }
    ND.state.shotsFired += n;
    ND.audio.shoot();
  };

  /* Returns true when the hit actually costs a life (no shield, not invulnerable). */
  player.takeHit = function () {
    if (!player.alive) return false;
    if (player.invuln > 0) return false;
    if (player.hasShield()) {
      player.shieldTimer = 0;
      ND.state.shieldBlocks = (ND.state.shieldBlocks || 0) + 1;
      ND.audio.hit();
      return false;
    }
    player.alive = false;
    ND.audio.explode(true);
    return true;
  };

  player.respawn = function () {
    player.reset();
    player.invuln = C.invulnTime + 1;
  };

  player.draw = function (ctx) {
    if (!player.alive) return;
    if (player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0) return; /* blink */
    var x = player.x, y = player.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(player.tilt);
    /* engine flame */
    var flame = 14 + ND.rand(0, 10) * player.thrust;
    ctx.fillStyle = '#ffc233';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flame);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
    /* hull: swept neon dart */
    ctx.fillStyle = ND.COLORS.cyan;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(13, 12);
    ctx.lineTo(5, 8);
    ctx.lineTo(0, 12);
    ctx.lineTo(-5, 8);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ND.COLORS.white;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(4, 6);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    /* shield ring */
    if (player.hasShield()) {
      ctx.strokeStyle = ND.COLORS.green;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 30 + Math.sin(ND.state.time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  };
})();
