// Barisan Bambu — render.js
// Orkestrasi gambar: latar terasering malam, dispatch per layar,
// loop animasi untuk efek, dan klik kartu misi.
'use strict';

BT.render = (function () {
  var canvas = null, ctx = null;
  var rafId = null;

  function background() {
    ctx.fillStyle = '#10231c';
    ctx.fillRect(0, 0, BT.view.W, BT.view.H);
    // Garis teras samar di latar.
    ctx.strokeStyle = 'rgba(90,140,90,0.10)';
    ctx.lineWidth = 10;
    for (var i = 0; i < 7; i++) {
      var y = 120 + i * 118;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(360, y - 26, 900, y + 26, BT.view.W, y - 12);
      ctx.stroke();
    }
    // Kabut tipis di atas.
    ctx.fillStyle = 'rgba(200,220,210,0.05)';
    for (var j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(200 + j * 320, 66 + (j % 2) * 14, 260, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    if (!ctx) return;
    BT.fx.poll();
    BT.audio.drain();
    background();
    var st = BT.state;
    BT.hud.topBar(ctx);

    if (st.screen === 'missions') {
      BT.hud.missionsScreen(ctx);
    } else if (st.screen === 'roster') {
      BT.hud.rosterScreen(ctx);
    } else {
      BT.hud.turnOrder(ctx);
      var sh = BT.fx.shakeOffset();
      ctx.save();
      ctx.translate(sh.x, sh.y);
      var geom = BT.board.draw(ctx);
      BT.fx.draw(ctx, geom);
      ctx.restore();
      BT.hud.sidePanel(ctx);
      if (st.screen === 'victory' || st.screen === 'defeat') {
        BT.hud.resultScreen(ctx);
      }
    }
    BT.hud.footer(ctx);
  }

  function loop() {
    // Tab tersembunyi: lewati gambar, onChange tetap menggambar saat perlu.
    if (!document.hidden) draw();
    rafId = requestAnimationFrame(loop);
  }

  // Klik kartu misi (main.js hanya menangani klik papan pertempuran).
  function onClick(ev) {
    if (BT.state.screen !== 'missions') return;
    var r = canvas.getBoundingClientRect();
    var x = (ev.clientX - r.left) * (BT.view.W / r.width);
    var y = (ev.clientY - r.top) * (BT.view.H / r.height);
    for (var i = 0; i < BT.view.missionRects.length; i++) {
      var m = BT.view.missionRects[i];
      if (x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h) {
        BT.startMission(m.index);
        return;
      }
    }
  }

  function init() {
    canvas = document.getElementById('game');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    canvas.addEventListener('click', onClick);
    BT.onChange = draw;
    if (rafId === null) loop();
    draw();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { draw: draw };
})();
