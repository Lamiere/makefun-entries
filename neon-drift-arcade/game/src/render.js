'use strict';
/* Neon Drift Arcade — all drawing.
   One job: turn state into pixels: starfield, HUD, side panels, overlays.
   The HUD always shows score (top), lives (corner) and wave number. */
(function () {
  var ND = window.ND;
  var C = ND.COLORS;

  var stars = [];
  for (var i = 0; i < 130; i++) {
    stars.push({
      x: (i * 97.3) % ND.W,
      y: (i * 57.7) % ND.H,
      s: (i % 3) + 1,
      v: 12 + (i % 4) * 14
    });
  }

  var render = {};
  ND.render = render;

  function drawStars(ctx, dt) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, ND.W, ND.H);
    var i, s;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      s.y += s.v * dt;
      if (s.y > ND.H) { s.y = 0; s.x = (s.x + 173) % ND.W; }
      ctx.fillStyle = i % 5 === 0 ? C.cyan : '#5f7fb0';
      ctx.globalAlpha = 0.35 + (i % 3) * 0.25;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawPanel(ctx, x, y, w, h, title) {
    ctx.fillStyle = 'rgba(10, 18, 48, 0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = C.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = C.dim;
    ctx.font = 'bold 12px Consolas, "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 18);
  }

  function drawLives(ctx, x, y, lives) {
    for (var i = 0; i < lives; i++) {
      var sx = x + i * 26;
      ctx.fillStyle = C.cyan;
      ctx.beginPath();
      ctx.moveTo(sx, y - 8);
      ctx.lineTo(sx + 8, y + 8);
      ctx.lineTo(sx, y + 4);
      ctx.lineTo(sx - 8, y + 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  render.drawHUD = function (ctx) {
    var st = ND.state;
    /* Top bar */
    ctx.fillStyle = 'rgba(5, 9, 20, 0.8)';
    ctx.fillRect(0, 0, ND.W, 64);
    ctx.strokeStyle = C.panelEdge;
    ctx.beginPath(); ctx.moveTo(0, 64.5); ctx.lineTo(ND.W, 64.5); ctx.stroke();
    /* Wave, left */
    ctx.textAlign = 'left';
    ctx.fillStyle = C.dim;
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    ctx.fillText('WAVE', 20, 24);
    ctx.fillStyle = C.white;
    ctx.font = 'bold 26px Consolas, "Courier New", monospace';
    ctx.fillText(String(st.wave), 20, 52);
    /* Score, top centre */
    ctx.textAlign = 'center';
    ctx.fillStyle = C.dim;
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    ctx.fillText('SCORE', ND.W / 2, 24);
    ctx.fillStyle = C.amber;
    ctx.font = 'bold 30px Consolas, "Courier New", monospace';
    ctx.fillText(String(st.score), ND.W / 2, 54);
    /* Combo under the score */
    if (st.combo > 1) {
      ctx.fillStyle = st.mult >= 5 ? C.magenta : C.cyan;
      ctx.font = 'bold 16px Consolas, "Courier New", monospace';
      ctx.fillText('COMBO x' + st.mult + '  (' + st.combo + ' HITS)', ND.W / 2, 84);
    }
    /* Lives, top right corner */
    ctx.textAlign = 'right';
    ctx.fillStyle = C.dim;
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    ctx.fillText('LIVES', ND.W - 20, 24);
    drawLives(ctx, ND.W - 36 - (Math.max(0, st.lives - 1)) * 26, 44, st.lives);
    /* BOMBS 1 [X] — right-aligned under the lives icons */
    ctx.textAlign = 'right';
    ctx.fillStyle = C.magenta;
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    ctx.fillText('BOMBS ' + ND.player.bombs + '  [X]', ND.W - 20, 106);
    /* Boss health bar */
    var boss = ND.enemies.boss;
    if (boss) {
      var bw = 420;
      var bx = (ND.W - bw) / 2;
      ctx.fillStyle = 'rgba(5, 9, 20, 0.8)';
      ctx.fillRect(bx - 8, 96, bw + 16, 30);
      ctx.fillStyle = C.magenta;
      ctx.font = 'bold 13px Consolas, "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VOID MAW', ND.W / 2, 110);
      ctx.fillStyle = '#3a0a1e';
      ctx.fillRect(bx, 114, bw, 8);
      ctx.fillStyle = C.magenta;
      ctx.fillRect(bx, 114, bw * Math.max(0, boss.hp / boss.maxHp), 8);
    }
  };

  render.drawSidePanels = function (ctx) {
    var st = ND.state;
    /* Left: active power-ups */
    drawPanel(ctx, 12, 96, 168, 150, 'POWER-UPS');
    var y = 130;
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    var p = ND.player;
    var rows = [
      ['RAPID', p.rapidTimer, C.cyan],
      ['SPREAD', p.spreadTimer, C.amber],
      ['SHIELD', p.shieldTimer, C.green]
    ];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      ctx.fillStyle = r[1] > 0 ? r[2] : '#33456b';
      ctx.fillText(r[0], 24, y);
      ctx.fillStyle = r[1] > 0 ? r[2] : '#33456b';
      ctx.fillText(r[1] > 0 ? Math.ceil(r[1]) + 's' : '--', 120, y);
      y += 22;
    }
    ctx.fillStyle = C.dim;
    ctx.fillText('KILLS  ' + st.kills, 24, y + 6);
    ctx.fillText('ACCURACY  ' + (st.shotsFired ? Math.round(100 * st.shotsHit / st.shotsFired) : 100) + '%', 24, y + 28);
    /* Right: wave intel (starts below the BOMBS line at y=106) */
    drawPanel(ctx, ND.W - 180, 130, 168, 190, 'WAVE INTEL');
    var counts = ND.waves.remainingByType();
    var yy = 164;
    var keys = Object.keys(counts);
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    if (keys.length === 0) {
      ctx.fillStyle = C.green;
      ctx.fillText('SECTOR CLEAR', ND.W - 168, yy);
    }
    for (var k = 0; k < keys.length; k++) {
      var t = keys[k];
      var def = ND.ENEMY_TYPES[t];
      ctx.fillStyle = def ? def.color : C.magenta;
      ctx.fillText((def ? t.toUpperCase() : 'BOSS') + '  x' + counts[t], ND.W - 168, yy);
      yy += 22;
    }
    ctx.fillStyle = C.dim;
    ctx.fillText('NEXT: ' + ND.waves.waveName(st.wave + 1), ND.W - 168, yy + 16);
    /* Bottom-left: achievements progress */
    ctx.textAlign = 'left';
    ctx.fillStyle = C.dim;
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    ctx.fillText('ACHIEVEMENTS  ' + st.unlocked.length + '/' + ND.ACHIEVEMENTS.length, 20, ND.H - 16);
    ctx.textAlign = 'right';
    ctx.fillText('ARROWS/WASD MOVE  ·  SPACE FIRE  ·  X BOMB  ·  P PAUSE  ·  M MUTE', ND.W - 20, ND.H - 16);
  };

  render.drawBanner = function (ctx) {
    if (ND.waves.bannerTimer <= 0) return;
    var a = Math.min(1, ND.waves.bannerTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = C.cyan;
    ctx.font = 'bold 44px Consolas, "Courier New", monospace';
    ctx.fillText(ND.waves.banner, ND.W / 2, ND.H / 2 - 40);
    ctx.globalAlpha = 1;
  };

  render.drawToast = function (ctx) {
    var st = ND.state;
    if (!st.toast || st.toastTimer <= 0) return;
    ctx.globalAlpha = Math.min(1, st.toastTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.amber;
    ctx.font = 'bold 20px Consolas, "Courier New", monospace';
    ctx.fillText('ACHIEVEMENT UNLOCKED: ' + st.toast, ND.W / 2, 150);
    ctx.globalAlpha = 1;
  };

  render.drawMenu = function (ctx) {
    var st = ND.state;
    ctx.fillStyle = 'rgba(5, 9, 20, 0.72)';
    ctx.fillRect(0, 0, ND.W, ND.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.cyan;
    ctx.font = 'bold 76px Consolas, "Courier New", monospace';
    ctx.fillText('NEON DRIFT', ND.W / 2, 190);
    ctx.fillStyle = C.magenta;
    ctx.font = 'bold 76px Consolas, "Courier New", monospace';
    ctx.fillText('ARCADE', ND.W / 2, 268);
    ctx.fillStyle = C.white;
    ctx.font = '20px Consolas, "Courier New", monospace';
    ctx.fillText('Pilot your ship through the neon asteroid field. Blast the swarm,', ND.W / 2, 322);
    ctx.fillText('chain combos, grab power-ups and break the Void Maw bosses.', ND.W / 2, 350);
    ctx.fillStyle = C.amber;
    ctx.font = 'bold 22px Consolas, "Courier New", monospace';
    ctx.fillText('PRESS ENTER TO LAUNCH', ND.W / 2, 410);
    ctx.fillStyle = C.dim;
    ctx.font = '16px Consolas, "Courier New", monospace';
    ctx.fillText('ARROWS / WASD or MOUSE to fly  ·  SPACE or CLICK to fire  ·  X bomb  ·  P pause', ND.W / 2, 452);
    ctx.fillText('8 WAVES  ·  6 ENEMY TYPES  ·  BOSS EVERY 3 WAVES  ·  5 POWER-UPS  ·  8 ACHIEVEMENTS', ND.W / 2, 482);
    /* High scores */
    ctx.fillStyle = C.white;
    ctx.font = 'bold 18px Consolas, "Courier New", monospace';
    ctx.fillText('TOP PILOTS', ND.W / 2, 540);
    var hs = ND.main.highScores();
    ctx.font = '16px Consolas, "Courier New", monospace';
    for (var i = 0; i < 5; i++) {
      var s = hs[i] || 0;
      ctx.fillStyle = i === 0 ? C.amber : C.dim;
      ctx.fillText((i + 1) + '.  ' + (s > 0 ? String(s) : '---'), ND.W / 2, 568 + i * 24);
    }
    ctx.fillStyle = C.dim;
    ctx.font = '14px Consolas, "Courier New", monospace';
    ctx.fillText('v1.0  ·  runs offline  ·  no account needed', ND.W / 2, 730);
  };

  render.drawGameOver = function (ctx) {
    var st = ND.state;
    ctx.fillStyle = 'rgba(5, 9, 20, 0.78)';
    ctx.fillRect(0, 0, ND.W, ND.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.red;
    ctx.font = 'bold 64px Consolas, "Courier New", monospace';
    ctx.fillText('GAME OVER', ND.W / 2, 170);
    ctx.fillStyle = C.white;
    ctx.font = '20px Consolas, "Courier New", monospace';
    ctx.fillText('Your ship broke apart in the drift. The field remembers you.', ND.W / 2, 210);
    ctx.fillStyle = C.dim;
    ctx.font = 'bold 16px Consolas, "Courier New", monospace';
    ctx.fillText('FINAL SCORE', ND.W / 2, 268);
    ctx.fillStyle = C.amber;
    ctx.font = 'bold 56px Consolas, "Courier New", monospace';
    ctx.fillText(String(st.finalScore), ND.W / 2, 330);
    ctx.fillStyle = st.finalScore >= (ND.main.highScores()[0] || 0) && st.finalScore > 0 ? C.green : C.dim;
    ctx.font = 'bold 18px Consolas, "Courier New", monospace';
    ctx.fillText(st.finalScore > 0 && st.finalScore >= (ND.main.highScores()[0] || 0) ? 'NEW HIGH SCORE!' : 'BEST  ' + (ND.main.highScores()[0] || 0), ND.W / 2, 366);
    /* Run stats */
    ctx.fillStyle = C.white;
    ctx.font = '16px Consolas, "Courier New", monospace';
    ctx.fillText('WAVE REACHED  ' + st.wave + '    KILLS  ' + st.kills + '    MAX COMBO  x' + st.maxMult +
      '    ACCURACY  ' + (st.shotsFired ? Math.round(100 * st.shotsHit / st.shotsFired) : 100) + '%', ND.W / 2, 412);
    /* High score table */
    ctx.fillStyle = C.white;
    ctx.font = 'bold 18px Consolas, "Courier New", monospace';
    ctx.fillText('TOP PILOTS', ND.W / 2, 462);
    var hs = ND.main.highScores();
    ctx.font = '16px Consolas, "Courier New", monospace';
    for (var i = 0; i < 5; i++) {
      var s = hs[i] || 0;
      var mark = (s === st.finalScore && st.finalScore > 0) ? '  <== YOU' : '';
      ctx.fillStyle = mark ? C.amber : C.dim;
      ctx.fillText((i + 1) + '.  ' + (s > 0 ? String(s) : '---') + mark, ND.W / 2, 490 + i * 24);
    }
    /* Achievements unlocked this run */
    ctx.fillStyle = C.green;
    ctx.font = 'bold 16px Consolas, "Courier New", monospace';
    var ach = st.unlocked.length ? st.unlocked.map(function (id) {
      var a = ND.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
      return a ? a.name : id;
    }).join('  ·  ') : 'NO ACHIEVEMENTS THIS RUN';
    ctx.fillText('ACHIEVEMENTS: ' + ach, ND.W / 2, 648);
    ctx.fillStyle = C.amber;
    ctx.font = 'bold 22px Consolas, "Courier New", monospace';
    ctx.fillText('PRESS ENTER TO FLY AGAIN', ND.W / 2, 700);
  };

  render.drawPaused = function (ctx) {
    ctx.fillStyle = 'rgba(5, 9, 20, 0.6)';
    ctx.fillRect(0, 0, ND.W, ND.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.white;
    ctx.font = 'bold 48px Consolas, "Courier New", monospace';
    ctx.fillText('PAUSED', ND.W / 2, ND.H / 2);
    ctx.fillStyle = C.dim;
    ctx.font = '18px Consolas, "Courier New", monospace';
    ctx.fillText('Press P to resume', ND.W / 2, ND.H / 2 + 40);
  };

  render.draw = function (ctx, dt) {
    var st = ND.state;
    drawStars(ctx, dt);
    if (st.mode === 'menu') {
      render.drawMenu(ctx);
      return;
    }
    ND.player.draw(ctx);
    ND.enemies.draw(ctx);
    ND.bullets.draw(ctx);
    render.drawHUD(ctx);
    render.drawSidePanels(ctx);
    render.drawBanner(ctx);
    render.drawToast(ctx);
    if (st.mode === 'gameover') render.drawGameOver(ctx);
    if (st.mode === 'paused') render.drawPaused(ctx);
  };
})();
