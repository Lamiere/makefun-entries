/* Dua Dermaga — HUD: header counts, big remaining counter, sun timer,
   kind chips, buttons, scene picker, win/lose overlay. */
(function (global) {
  'use strict';
  var DD = global.DD = global.DD || {};
  var L = DD.Layout;
  var hsl = DD.Panels.hsl;

  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 'bold') + ' ' + size + 'px system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
  }

  function drawHeader(ctx, run) {
    var state = run.hunt;
    var meta = DD.sceneMeta(run.sceneIndex);
    text(ctx, 'DUA DERMAGA', 36, 34, 34, hsl(44, 92, 76));
    text(ctx, '144 scenes · 1,728 differences · 12 kinds · 192 objects',
      36, 70, 16, hsl(40, 60, 82));
    text(ctx, meta.name + '  ·  scene ' + (run.sceneIndex + 1) + '/144 · tier ' + meta.tier,
      36, 94, 16, hsl(200, 40, 80), 'left', 'normal');

    // big remaining counter, centre
    var left = DD.Hunt.remaining(state);
    ctx.fillStyle = 'hsl(26,48%,18%)';
    ctx.fillRect(520, 14, 240, 78);
    ctx.strokeStyle = hsl(40, 70, 55); ctx.lineWidth = 2.5;
    ctx.strokeRect(520, 14, 240, 78);
    text(ctx, String(left), 640, 45, 46, hsl(46, 100, 70), 'center');
    text(ctx, 'DIFFERENCES LEFT', 640, 78, 15, hsl(44, 80, 82), 'center');

    // sun timer + score block, right
    var sunX = 806, sunY = 40;
    ctx.fillStyle = hsl(46, 100, 70);
    ctx.beginPath(); ctx.arc(sunX, sunY, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'hsla(44,95%,66%,0.8)'; ctx.lineWidth = 3;
    for (var r = 0; r < 8; r++) {
      var a = r * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 20, sunY + Math.sin(a) * 20);
      ctx.lineTo(sunX + Math.cos(a) * 27, sunY + Math.sin(a) * 27);
      ctx.stroke();
    }
    var urgent = state.timeLeft < 30 && state.status === 'playing';
    text(ctx, fmtTime(state.timeLeft), 842, 40, 34,
      urgent ? hsl(6, 90, 68) : hsl(44, 92, 80));
    // sunrise progress bar
    ctx.fillStyle = 'hsl(28,40%,22%)';
    ctx.fillRect(806, 66, 190, 12);
    ctx.fillStyle = hsl(40, 95, 60);
    ctx.fillRect(806, 66, 190 * Math.min(1, state.sun), 12);
    text(ctx, 'sunrise', 806, 92, 13, hsl(40, 50, 76), 'left', 'normal');

    text(ctx, 'found ' + state.foundCount + '/12', 1030, 30, 19, hsl(44, 80, 84));
    text(ctx, 'score ' + state.score, 1030, 56, 19, hsl(44, 80, 84));
    text(ctx, 'mistakes ' + state.mistakes + ' · hints ' + state.hintsLeft,
      1030, 82, 16, hsl(200, 35, 78), 'left', 'normal');
  }

  function drawFooter(ctx, run) {
    var state = run.hunt;
    // message + tide bar
    text(ctx, state.message || '', 36, 786, 19, hsl(46, 90, 80));
    ctx.fillStyle = 'hsl(28,40%,22%)';
    ctx.fillRect(36, 806, 430, 16);
    ctx.fillStyle = hsl(196, 80, 55);
    ctx.fillRect(36, 806, 430 * state.tide, 16);
    text(ctx, 'tide ' + Math.round(state.tide * 100) + '% — every find raises the water',
      36, 840, 15, hsl(196, 60, 82), 'left', 'normal');
    text(ctx, 'Click a difference · Arrows aim · Enter mark',
      36, 864, 15, hsl(40, 45, 80), 'left', 'normal');
    text(ctx, 'Tab switch panel · H hint · S scenes · R restart',
      36, 886, 15, hsl(40, 45, 80), 'left', 'normal');

    // 12 kind chips (gold when that kind is found)
    var chipX = 492, chipY = 772, chipW = 118, chipH = 26;
    for (var i = 0; i < 12; i++) {
      var col = i % 3, row = Math.floor(i / 3);
      var x = chipX + col * (chipW + 6), y = chipY + row * (chipH + 5);
      var found = false;
      for (var d = 0; d < state.diffs.length; d++) {
        if (state.diffs[d].kind === DD.DIFF_KINDS[i].id && state.found[d]) found = true;
      }
      ctx.fillStyle = found ? hsl(42, 85, 46) : 'hsl(28,35%,24%)';
      ctx.fillRect(x, y, chipW, chipH);
      text(ctx, (found ? '✓ ' : '') + DD.DIFF_KINDS[i].label, x + chipW / 2, y + chipH / 2,
        15, found ? hsl(40, 90, 16) : hsl(40, 45, 78), 'center');
    }

    // buttons
    for (var b = 0; b < L.BUTTONS.length; b++) {
      var btn = L.BUTTONS[b];
      var active = true;
      if (btn.id === 'next' && state.status !== 'win') active = false;
      if (btn.id === 'hint' && state.hintsLeft <= 0) active = false;
      ctx.fillStyle = active ? hsl(36, 65, 42) : 'hsl(28,30%,24%)';
      ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
      ctx.strokeStyle = hsl(40, 60, 58); ctx.lineWidth = 2;
      ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
      var label = btn.label + (btn.id === 'hint' ? ' (' + state.hintsLeft + ')' : '');
      text(ctx, label, btn.x + btn.w / 2, btn.y + btn.h / 2, 17,
        active ? hsl(44, 95, 86) : hsl(40, 30, 58), 'center');
    }
    text(ctx, 'total score ' + run.totalScore, 1244, 872, 16, hsl(44, 70, 80), 'right');
  }

  function drawScenes(ctx, run) {
    text(ctx, 'DUA DERMAGA — pick a harbour', 36, 44, 34, hsl(44, 92, 76));
    text(ctx, '144 scenes · 12 differences each · 1,728 in all · 12 kinds · 192 objects',
      36, 82, 20, hsl(40, 60, 84));
    text(ctx, 'Rows are the 12 settings, columns are tiers 1–12. Harder tiers hide smaller differences.',
      36, 112, 16, hsl(200, 40, 80), 'left', 'normal');
    for (var row = 0; row < 12; row++) {
      var y = L.GRID.y + row * (L.GRID.tileH + L.GRID.gapY) + L.GRID.tileH / 2;
      text(ctx, DD.SETTINGS[row].label, 186, y, 16, hsl(44, 70, 82), 'right');
      for (var col = 0; col < 12; col++) {
        var index = row * 12 + col;
        var r = L.sceneTileRect(index);
        var hue = DD.SETTINGS[row].sky[0] + col * 3;
        ctx.fillStyle = hsl(hue, 55, 30 + col * 1.6);
        ctx.fillRect(r.x, r.y, r.w, r.h);
        // mini tide line + sun dot: density map of the scene
        ctx.fillStyle = hsl(DD.SETTINGS[row].water, 65, 42, 0.85);
        ctx.fillRect(r.x, r.y + r.h - 12, r.w, 12);
        ctx.fillStyle = hsl(46, 100, 72);
        ctx.beginPath(); ctx.arc(r.x + 14, r.y + 13, 6, 0, Math.PI * 2); ctx.fill();
        if (run.hoverScene === index) {
          ctx.strokeStyle = hsl(46, 100, 70); ctx.lineWidth = 3;
          ctx.strokeRect(r.x, r.y, r.w, r.h);
        }
        text(ctx, String(index + 1), r.x + r.w - 6, r.y + 13, 15, hsl(44, 90, 86), 'right');
        text(ctx, 'T' + (col + 1), r.x + r.w / 2, r.y + r.h - 6, 12, hsl(200, 70, 88), 'center');
        var stars = run.stars[index] || 0;
        if (stars) {
          text(ctx, '★★★'.slice(0, stars), r.x + 6, r.y + r.h - 6, 13, hsl(46, 100, 70));
        }
      }
    }
    text(ctx, 'Click a tile to hunt · S returns to the current scene',
      36, 876, 16, hsl(40, 45, 80), 'left', 'normal');
  }

  function drawOverlay(ctx, run) {
    var state = run.hunt;
    if (state.status === 'playing') return;
    ctx.fillStyle = 'rgba(12,16,24,0.62)';
    ctx.fillRect(0, L.panelY, L.W, C.PANEL_H);
    var win = state.status === 'win';
    ctx.fillStyle = 'hsl(28,48%,18%)';
    ctx.fillRect(340, 330, 600, 220);
    ctx.strokeStyle = hsl(42, 80, 58); ctx.lineWidth = 3;
    ctx.strokeRect(340, 330, 600, 220);
    text(ctx, win ? 'THE TIDE IS IN — SUNRISE!' : 'THE SUN ROSE FIRST',
      640, 392, 36, hsl(46, 100, 72), 'center');
    text(ctx, win
      ? 'All 12 differences found. The two harbours match under a full tide.'
      : 'Time ran out with ' + DD.Hunt.remaining(state) + ' differences still hiding.',
      640, 440, 19, hsl(44, 70, 86), 'center', 'normal');
    text(ctx, 'score ' + state.score + ' · mistakes ' + state.mistakes +
      ' · tide ' + Math.round(state.tide * 100) + '%',
      640, 478, 19, hsl(200, 50, 84), 'center');
    text(ctx, win ? 'Press Next (or N) for the next harbour · R to replay'
                  : 'Press R to try this harbour again · S for scenes',
      640, 516, 17, hsl(44, 70, 82), 'center', 'normal');
  }

  var C = DD.CONFIG;
  DD.Hud = {
    drawHeader: drawHeader,
    drawFooter: drawFooter,
    drawScenes: drawScenes,
    drawOverlay: drawOverlay
  };
})(typeof window !== 'undefined' ? window : globalThis);
