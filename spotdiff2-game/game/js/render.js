/* Dua Dermaga — render: room, twin panels, centre tide gauge, HUD. */
(function (global) {
  'use strict';
  var DD = global.DD = global.DD || {};
  var L = DD.Layout;
  var hsl = DD.Panels.hsl;

  function drawRoom(ctx, run) {
    var sun = run.hunt ? run.hunt.sun : 0;
    var g = ctx.createLinearGradient(0, 0, 0, L.H);
    g.addColorStop(0, hsl(222, 42, 12 + sun * 8));
    g.addColorStop(1, hsl(28, 45, 16 + sun * 7));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L.W, L.H);
  }

  // Centre column between the panels: tide gauge that fills per find.
  function drawGauge(ctx, run, now) {
    var state = run.hunt;
    var x = 612, y = L.panelY, w = 56, h = DD.CONFIG.PANEL_H;
    ctx.fillStyle = 'hsl(28,45%,18%)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = hsl(36, 55, 52); ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);
    var fillH = h * state.tide;
    ctx.fillStyle = hsl(196, 78, 46, 0.92);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h - fillH);
    for (var wx = 0; wx <= w; wx += 8) {
      ctx.lineTo(x + wx, y + h - fillH + Math.sin(wx / 9 + now / 380) * 3);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath(); ctx.fill();
    // 12 notches, one per difference
    ctx.strokeStyle = 'rgba(255,244,214,0.55)';
    ctx.lineWidth = 2;
    for (var i = 1; i < 12; i++) {
      var ny = y + h - (h * i / 12);
      ctx.beginPath(); ctx.moveTo(x + 6, ny); ctx.lineTo(x + w - 6, ny); ctx.stroke();
    }
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = hsl(44, 90, 84);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PASANG NAIK · TIDE ' + state.foundCount + '/12', 0, 0);
    ctx.restore();
  }

  DD.Render = {
    draw: function (ctx, app) {
      var run = app.run;
      drawRoom(ctx, run);
      if (run.screen === 'scenes') {
        DD.Hud.drawScenes(ctx, run);
        return;
      }
      DD.Hud.drawHeader(ctx, run);
      DD.Panels.drawPanel(ctx, run, 'left', app);
      DD.Panels.drawPanel(ctx, run, 'right', app);
      drawGauge(ctx, run, app.now);
      DD.Hud.drawFooter(ctx, run);
      DD.Hud.drawOverlay(ctx, run);
      if (DD.Effects) DD.Effects.draw(ctx, L, app.now);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
