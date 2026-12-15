// Dua Pasar — render orchestration. main.js calls DP.Render.draw(ctx, app)
// every frame; this layer paints the room, the twin panels, the crack,
// the HUD and the effects, in that order.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});
  var GEO = DP.Layout.GEO;

  function drawRoom(ctx) {
    // The room around the twin markets: deep warm brown, a soft pool of
    // lamplight behind the panels, plank lines on the floor strip.
    ctx.fillStyle = 'hsl(27,42%,11%)';
    ctx.fillRect(0, 0, GEO.W, GEO.H);
    var glow = ctx.createRadialGradient(
      GEO.W / 2, 400, 60, GEO.W / 2, 400, 760);
    glow.addColorStop(0, 'hsla(38,80%,46%,0.20)');
    glow.addColorStop(1, 'hsla(38,80%,46%,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, GEO.W, GEO.H);
    ctx.strokeStyle = 'hsla(32,44%,26%,0.55)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 7; i++) {
      var y = GEO.panelY + GEO.panel + 22 + i * 30;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(GEO.W, y); ctx.stroke();
    }
    // corner vignette keeps the eye on the twin panels
    var vig = ctx.createRadialGradient(
      GEO.W / 2, GEO.H / 2, GEO.H * 0.42, GEO.W / 2, GEO.H / 2, GEO.W * 0.72);
    vig.addColorStop(0, 'hsla(24,50%,4%,0)');
    vig.addColorStop(1, 'hsla(24,50%,4%,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, GEO.W, GEO.H);
  }

  DP.Render = {
    draw: function (ctx, app) {
      var state = app && app.state;
      var now = (typeof performance !== 'undefined' && performance.now)
        ? performance.now() : Date.now();
      drawRoom(ctx);
      if (!state) return;

      if (state.screen === 'scenes') {
        DP.Hud.drawScenes(ctx, state, now);
        if (DP.Effects) DP.Effects.draw(ctx);
        return;
      }

      var offset = DP.Effects ? DP.Effects.shakeOffset() : { x: 0, y: 0 };
      ctx.save();
      ctx.translate(offset.x, offset.y);

      var leftItems = state.scene.items;
      var rightItems = DP.rightItems(state.scene, state.diffs);
      DP.Panels.drawPanel(ctx, state, 0, leftItems);
      DP.Panels.drawPanel(ctx, state, 1, rightItems);
      DP.Panels.drawCrack(ctx, state, now);

      // hover ring so the mouse always knows where a click would land
      if (app.hover && state.status === 'hunt') {
        var rect = DP.Layout.panelRect(app.hover.panel);
        ctx.save();
        ctx.strokeStyle = 'hsla(46,92%,74%,0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rect.x + app.hover.x, rect.y + app.hover.y, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      DP.Hud.drawHeader(ctx, state, now);
      DP.Hud.drawMessageAndChips(ctx, state);
      DP.Hud.drawButtons(ctx, state);
      DP.Hud.drawEndOverlay(ctx, state);
      if (DP.Effects) DP.Effects.draw(ctx);
    }
  };
})();
