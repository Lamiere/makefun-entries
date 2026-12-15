// Dua Pasar — HUD chrome: header counters, the lamp-oil timer, kind chips,
// buttons, the 96-scene picker and the win/lose overlays. All geometry
// comes from DP.Layout so drawing and hit-testing never disagree.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});
  var GEO = DP.Layout.GEO;
  var hsl = DP.hsl;
  var roundRect = DP.roundRect;

  var INK = 'hsl(42,72%,88%)';
  var DIM = 'hsl(38,34%,66%)';
  var GOLD = 'hsl(44,92%,62%)';
  var PANEL_BG = 'hsl(30,38%,17%)';
  var PANEL_EDGE = 'hsl(38,52%,38%)';

  function text(ctx, str, x, y, font, colour, align) {
    ctx.font = font;
    ctx.fillStyle = colour;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  // The oil lamp: flame height and glow follow state.oil; it sputters
  // when the oil runs low, so time pressure is visible in the frame.
  function drawLamp(ctx, x, y, oil, now) {
    var warn = oil < DP.CONFIG.OIL_WARN;
    var flicker = warn
      ? 0.72 + 0.28 * Math.abs(Math.sin(now * 0.02) * Math.sin(now * 0.0073))
      : 0.94 + 0.06 * Math.sin(now * 0.008);
    var flameH = (8 + oil * 30) * flicker;
    ctx.save();
    // glow
    var glowR = 26 + oil * 44;
    var grad = ctx.createRadialGradient(x, y - 18, 2, x, y - 18, glowR);
    grad.addColorStop(0, 'hsla(42,96%,66%,' + (0.32 * flicker + oil * 0.2) + ')');
    grad.addColorStop(1, 'hsla(42,96%,66%,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y - 18, glowR, 0, Math.PI * 2); ctx.fill();
    // flame: outer teardrop + bright core
    ctx.fillStyle = warn ? 'hsl(18,94%,58%)' : 'hsl(36,96%,60%)';
    ctx.beginPath();
    ctx.moveTo(x, y - 12 - flameH);
    ctx.quadraticCurveTo(x + 8, y - 16, x + 5, y - 8);
    ctx.quadraticCurveTo(x, y - 3, x - 5, y - 8);
    ctx.quadraticCurveTo(x - 8, y - 16, x, y - 12 - flameH);
    ctx.fill();
    ctx.fillStyle = 'hsl(50,98%,80%)';
    ctx.beginPath();
    ctx.ellipse(x, y - 11, 3.2, 4 + flameH * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    // lamp body: little clay dish on a stem, oil level inside
    ctx.fillStyle = 'hsl(24,52%,30%)';
    ctx.strokeStyle = 'hsl(36,60%,48%)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 19, y - 6);
    ctx.quadraticCurveTo(x, y + 8, x + 19, y - 6);
    ctx.quadraticCurveTo(x, y - 1, x - 19, y - 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'hsl(42,90%,56%)';
    var oilW = 30 * DP.clamp(oil, 0, 1);
    if (oilW > 1) ctx.fillRect(x - oilW / 2, y - 5.5, oilW, 2.6);
    ctx.fillStyle = 'hsl(24,52%,30%)';
    ctx.fillRect(x - 3, y + 5, 6, 9);
    ctx.fillRect(x - 13, y + 14, 26, 4);
    ctx.restore();
  }

  function drawHeader(ctx, state, now) {
    ctx.save();
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(0, 0, GEO.W, GEO.headerH);
    ctx.fillStyle = PANEL_EDGE;
    ctx.fillRect(0, GEO.headerH - 3, GEO.W, 3);

    text(ctx, 'DUA PASAR', 30, 36, '800 40px system-ui, sans-serif', GOLD);
    text(ctx, 'twin-market spot-the-difference', 32, 72, '600 16px system-ui, sans-serif', DIM);
    text(ctx, '96 scenes · 1,152 differences · 12 kinds · 144 objects',
      32, 93, '700 15px system-ui, sans-serif', INK);

    // scene identity, centre-left
    var scene = state.scene;
    text(ctx, scene.title, 452, 34, '800 27px system-ui, sans-serif', INK);
    text(ctx, 'Setting ' + (scene.setting + 1) + '/8 · Tier ' + (scene.tier + 1) + '/12 · Scene ' +
      (scene.index + 1) + '/96', 454, 64, '600 15px system-ui, sans-serif', DIM);
    var done = DP.Run ? DP.Run.completedCount() : 0;
    text(ctx, 'Healed ' + done + '/96 markets · ' + (DP.Run ? DP.Run.starCount() : 0) + ' stars',
      454, 88, '600 15px system-ui, sans-serif', DIM);

    // the big remaining counter, centre
    var remain = state.remaining;
    roundRect(ctx, 742, 12, 150, 80, 12);
    ctx.fillStyle = 'hsl(28,46%,23%)';
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    text(ctx, String(remain), 817, 44, '800 46px system-ui, sans-serif',
      remain === 0 ? 'hsl(140,70%,66%)' : GOLD, 'center');
    text(ctx, remain === 1 ? 'DIFFERENCE LEFT' : 'DIFFERENCES LEFT',
      817, 79, '700 12px system-ui, sans-serif', DIM, 'center');

    // found / score / mistakes
    text(ctx, 'Found ' + state.foundCount + '/12', 916, 30, '800 21px system-ui, sans-serif', INK);
    text(ctx, 'Score ' + state.score, 916, 58, '700 18px system-ui, sans-serif', DIM);
    text(ctx, 'Mistakes ' + state.mistakes + ' · Hints ' + state.hintsLeft,
      916, 84, '600 15px system-ui, sans-serif', DIM);

    // lamp + clock, far right
    drawLamp(ctx, 1152, 66, state.oil, now);
    var warn = state.oil < DP.CONFIG.OIL_WARN && state.status === 'hunt';
    text(ctx, DP.formatTime(state.timeLeft), 1206, 40,
      '800 30px system-ui, sans-serif', warn ? 'hsl(14,92%,66%)' : INK, 'center');
    text(ctx, 'LAMP OIL', 1206, 68, '700 12px system-ui, sans-serif', DIM, 'center');
    // oil bar
    roundRect(ctx, 1172, 80, 68, 9, 4);
    ctx.fillStyle = 'hsl(28,34%,26%)';
    ctx.fill();
    if (state.oil > 0.01) {
      roundRect(ctx, 1172, 80, Math.max(8, 68 * DP.clamp(state.oil, 0, 1)), 9, 4);
      ctx.fillStyle = warn ? 'hsl(16,92%,58%)' : 'hsl(42,92%,58%)';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMessageAndChips(ctx, state) {
    ctx.save();
    text(ctx, state.message || '', 30, GEO.messageY + 8,
      '700 20px system-ui, sans-serif', INK);
    var crackPct = Math.round(DP.clamp(1 - state.crack, 0, 1) * 100);
    text(ctx, 'Crack healed ' + crackPct + '%', GEO.W - 30, GEO.messageY + 8,
      '800 19px system-ui, sans-serif', GOLD, 'right');
    // healing bar under the message: the transformation, quantified
    var barW = 300;
    roundRect(ctx, GEO.W - 30 - barW, GEO.messageY + 22, barW, 8, 4);
    ctx.fillStyle = 'hsl(28,34%,26%)';
    ctx.fill();
    if (crackPct > 0) {
      roundRect(ctx, GEO.W - 30 - barW, GEO.messageY + 22,
        Math.max(8, barW * crackPct / 100), 8, 4);
      ctx.fillStyle = GOLD;
      ctx.fill();
    }

    // 12 kind chips: gold when that kind has been found in this scene
    var chipW = 96, gap = 6;
    var startX = Math.round((GEO.W - (chipW * 12 + gap * 11)) / 2);
    DP.CONFIG.KINDS.forEach(function (kind, i) {
      var x = startX + i * (chipW + gap);
      var found = state.found[i];
      roundRect(ctx, x, GEO.chipsY, chipW, GEO.chipH, 9);
      ctx.fillStyle = found ? 'hsl(42,78%,46%)' : 'hsl(30,30%,20%)';
      ctx.fill();
      ctx.strokeStyle = found ? GOLD : PANEL_EDGE;
      ctx.lineWidth = found ? 2.2 : 1.4;
      ctx.stroke();
      text(ctx, (found ? '✓ ' : '') + DP.CONFIG.KIND_LABELS[kind],
        x + chipW / 2, GEO.chipsY + GEO.chipH / 2,
        '700 14px system-ui, sans-serif',
        found ? 'hsl(36,80%,14%)' : DIM, 'center');
    });
    ctx.restore();
  }

  function drawButtons(ctx, state) {
    ctx.save();
    text(ctx, 'Click a difference · Arrows aim · Enter mark · Tab switch panel · H hint · S scenes · R restart',
      30, GEO.buttonsY + 14, '600 16px system-ui, sans-serif', DIM);
    text(ctx, 'Wrong click: the crack widens and one difference moves.',
      30, GEO.buttonsY + 38, '600 15px system-ui, sans-serif', 'hsl(24,62%,62%)');

    var labels = {
      hint: 'Hint (' + state.hintsLeft + ')',
      scenes: 'Scenes',
      restart: 'Restart',
      next: 'Next ▸'
    };
    DP.Layout.BUTTONS.forEach(function (b) {
      var enabled = true;
      if (b.name === 'hint') enabled = state.status === 'hunt' && state.hintsLeft > 0;
      if (b.name === 'next') enabled = state.status === 'win';
      roundRect(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = !enabled ? 'hsl(30,22%,18%)'
        : (b.name === 'next' ? 'hsl(140,52%,34%)' : 'hsl(32,48%,30%)');
      ctx.fill();
      ctx.strokeStyle = enabled ? GOLD : 'hsl(34,26%,32%)';
      ctx.lineWidth = enabled ? 2.2 : 1.4;
      ctx.stroke();
      text(ctx, labels[b.name], b.x + b.w / 2, b.y + b.h / 2,
        '800 19px system-ui, sans-serif',
        enabled ? INK : 'hsl(36,20%,48%)', 'center');
    });
    ctx.restore();
  }

  // ---- scene picker: 8 settings x 12 tiers, every tile counted ----
  function drawScenes(ctx, state, now) {
    ctx.save();
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(0, 0, GEO.W, GEO.headerH);
    ctx.fillStyle = PANEL_EDGE;
    ctx.fillRect(0, GEO.headerH - 3, GEO.W, 3);
    text(ctx, 'DUA PASAR', 30, 36, '800 40px system-ui, sans-serif', GOLD);
    text(ctx, 'Choose a market — 96 scenes, 12 differences each, 1,152 in all',
      32, 74, '700 18px system-ui, sans-serif', INK);
    var done = DP.Run ? DP.Run.completedCount() : 0;
    text(ctx, 'Healed ' + done + '/96 · ' + (DP.Run ? DP.Run.starCount() : 0) + ' stars · every scene open',
      GEO.W - 30, 40, '700 18px system-ui, sans-serif', DIM, 'right');
    text(ctx, 'Rows are places, columns are tiers — difficulty rises to the right.',
      GEO.W - 30, 70, '600 15px system-ui, sans-serif', DIM, 'right');

    var hoverIdx = -1;
    if (DP.App && DP.App.mouse) {
      hoverIdx = DP.Layout.sceneTileAt(DP.App.mouse.x, DP.App.mouse.y);
    }
    for (var i = 0; i < DP.CONFIG.SCENE_COUNT; i++) {
      var meta = DP.ALL_SCENES_META[i];
      var r = DP.Layout.sceneTileRect(i);
      var scene = DP.buildScene(i);
      var b = scene.backdrop;
      ctx.save();
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.clip();
      ctx.fillStyle = hsl(b.skyHue, 42, 20 - b.darkness * 6);
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = hsl(b.groundHue, 34, 22);
      ctx.fillRect(r.x, r.y + r.h * 0.62, r.w, r.h * 0.38);
      // a few object dots so tiles read as little scenes
      var rng = DP.rng(1357 ^ (i * 40503));
      for (var d = 0; d < 9; d++) {
        ctx.fillStyle = hsl(rng() * 360, 62, 60);
        ctx.beginPath();
        ctx.arc(r.x + 8 + rng() * (r.w - 16), r.y + 10 + rng() * (r.h - 30),
          2.6 + rng() * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      var isDone = DP.Run && DP.Run.isCompleted(i);
      var isCurrent = state && state.sceneIndex === i;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.strokeStyle = i === hoverIdx ? GOLD
        : (isCurrent ? 'hsl(150,70%,62%)' : 'hsla(40,50%,55%,0.45)');
      ctx.lineWidth = i === hoverIdx || isCurrent ? 3 : 1.4;
      ctx.stroke();
      text(ctx, String(i + 1), r.x + 8, r.y + 13, '800 15px system-ui, sans-serif', INK);
      text(ctx, 'T' + (meta.tier + 1), r.x + r.w - 8, r.y + 13,
        '700 12px system-ui, sans-serif', DIM, 'right');
      if (isDone) {
        var stars = DP.Run.stars[i] || 0;
        text(ctx, '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars),
          r.x + r.w / 2, r.y + r.h - 12, '700 14px system-ui, sans-serif', GOLD, 'center');
      }
    }
    // setting row labels on the left edge of each row
    DP.CONFIG.SETTINGS.forEach(function (name, sIdx) {
      var r0 = DP.Layout.sceneTileRect(sIdx * 12);
      text(ctx, name, r0.x + 6, r0.y + r0.h - 11,
        '700 12px system-ui, sans-serif', 'hsla(44,80%,88%,0.92)');
    });
    text(ctx, 'Click a scene to hunt. Esc or S returns here from a hunt.',
      GEO.W / 2, GEO.H - 34, '600 16px system-ui, sans-serif', DIM, 'center');
    ctx.restore();
  }

  // ---- win / lose banner over the healed (or darkened) panels ----
  function drawEndOverlay(ctx, state) {
    if (state.status !== 'win' && state.status !== 'lose') return;
    var win = state.status === 'win';
    ctx.save();
    if (!win) {
      ctx.fillStyle = 'hsla(24,40%,6%,0.45)';
      ctx.fillRect(0, GEO.headerH, GEO.W, GEO.H - GEO.headerH);
    }
    var bw = 620, bh = win ? 168 : 138;
    var bx = (GEO.W - bw) / 2, by = 300;
    roundRect(ctx, bx, by, bw, bh, 16);
    ctx.fillStyle = win ? 'hsla(34,52%,18%,0.94)' : 'hsla(26,40%,14%,0.94)';
    ctx.fill();
    ctx.strokeStyle = win ? GOLD : 'hsl(16,72%,56%)';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, win ? 'THE MARKETS ARE ONE AGAIN' : 'THE LAMP WENT OUT',
      GEO.W / 2, by + 42, '800 32px system-ui, sans-serif',
      win ? GOLD : 'hsl(18,86%,68%)', 'center');
    if (win) {
      var stars = DP.starsFor ? DP.starsFor(state) : 0;
      text(ctx, '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars),
        GEO.W / 2, by + 84, '700 34px system-ui, sans-serif', GOLD, 'center');
      text(ctx, state.scene.title + ' healed · Score ' + state.score +
        ' · Mistakes ' + state.mistakes + ' · Hints used ' + state.hintsUsed,
        GEO.W / 2, by + 122, '700 18px system-ui, sans-serif', INK, 'center');
      text(ctx, 'Next ▸ for the following market, or Scenes to roam.',
        GEO.W / 2, by + 148, '600 15px system-ui, sans-serif', DIM, 'center');
    } else {
      text(ctx, state.foundCount + ' of 12 found in ' + state.scene.title +
        ' · Score ' + state.score,
        GEO.W / 2, by + 84, '700 18px system-ui, sans-serif', INK, 'center');
      text(ctx, 'Restart to relight the lamp, or pick another scene.',
        GEO.W / 2, by + 112, '600 15px system-ui, sans-serif', DIM, 'center');
    }
    ctx.restore();
  }

  DP.Hud = {
    drawHeader: drawHeader,
    drawMessageAndChips: drawMessageAndChips,
    drawButtons: drawButtons,
    drawScenes: drawScenes,
    drawEndOverlay: drawEndOverlay,
    drawLamp: drawLamp
  };
})();
