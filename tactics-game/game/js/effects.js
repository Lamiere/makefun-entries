// Barisan Bambu — effects.js
// Efek tampilan dari BT.state.lastEvent: angka melayang, label meleset
// beserta alasannya, percikan, dan guncangan kecil saat kritis/kematian.
'use strict';

BT.fx = (function () {
  var floaters = [];   // {x, y, text, color, born, life, big}
  var sparks = [];     // {x, y, vx, vy, born, life, color}
  var shakeUntil = 0;
  var lastSeen = null;

  function now() { return performance.now(); }

  function addFloater(cellX, cellY, text, color, big) {
    if (floaters.length > 24) floaters.shift();
    floaters.push({ cx: cellX, cy: cellY, text: text, color: color,
                    born: now(), life: big ? 1500 : 1100, big: !!big });
  }

  function burst(cellX, cellY, color, n) {
    if (sparks.length > 220) sparks.splice(0, sparks.length - 220);
    for (var i = 0; i < (n || 14); i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 0.4 + Math.random() * 1.4;
      sparks.push({ cx: cellX, cy: cellY, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
                    born: now(), life: 450 + Math.random() * 350, color: color });
    }
  }

  // Dipanggil render tiap frame; bereaksi sekali per lastEvent baru.
  function poll() {
    var ev = BT.state.lastEvent;
    if (!ev || ev === lastSeen) return;
    lastSeen = ev;
    var u;
    switch (ev.type) {
      case 'hit':
        u = BT.unitById(ev.defenderId);
        if (u) { addFloater(u.x, u.y, '-' + ev.damage, '#ffd166', false); burst(u.x, u.y, '#ffd166', 10); }
        break;
      case 'crit':
        u = BT.unitById(ev.defenderId);
        if (u) { addFloater(u.x, u.y, 'KRITIS -' + ev.damage, '#ff7b54', true); burst(u.x, u.y, '#ff7b54', 22); }
        shakeUntil = now() + 220;
        break;
      case 'death':
        u = BT.unitById(ev.defenderId);
        if (u) { addFloater(u.x, u.y, 'GUGUR', '#f4f1de', true); burst(u.x, u.y, '#e63946', 26); }
        shakeUntil = now() + 300;
        break;
      case 'miss':
        u = BT.unitById(ev.defenderId);
        if (u) {
          addFloater(u.x, u.y, 'MELESET', '#a8dadc', false);
          if (ev.reason) addFloater(u.x, u.y + 0.55, ev.reason, '#a8dadc', false);
        }
        break;
      case 'heal':
        u = BT.unitById(ev.unitId);
        if (u) { addFloater(u.x, u.y, '+' + ev.amount, '#8ce99a', false); burst(u.x, u.y, '#8ce99a', 12); }
        break;
      case 'buff':
        u = BT.unitById(ev.unitId);
        if (u) addFloater(u.x, u.y, 'BARISAN KUAT', '#ffe8a3', false);
        break;
      case 'move':
        burst(ev.x, ev.y, '#c9a959', 6);
        break;
    }
  }

  // geom: {ox, oy, cell} dari board.js — pusat petak ke piksel.
  function center(geom, cx, cy) {
    return { x: geom.ox + (cx + 0.5) * geom.cell, y: geom.oy + (cy + 0.5) * geom.cell };
  }

  function draw(ctx, geom) {
    var t = now();
    floaters = floaters.filter(function (f) { return t - f.born < f.life; });
    sparks = sparks.filter(function (s) { return t - s.born < s.life; });

    sparks.forEach(function (s) {
      var age = (t - s.born) / 1000;
      var p = center(geom, s.cx + s.vx * age, s.cy + s.vy * age + 1.6 * age * age);
      ctx.globalAlpha = 1 - (t - s.born) / s.life;
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    floaters.forEach(function (f) {
      var k = (t - f.born) / f.life;
      var p = center(geom, f.cx, f.cy);
      ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      ctx.font = 'bold ' + (f.big ? 30 : 21) + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,20,14,0.85)';
      var y = p.y - geom.cell * 0.45 - k * 42;
      ctx.strokeText(f.text, p.x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, p.x, y);
    });
    ctx.globalAlpha = 1;
  }

  function shakeOffset() {
    if (now() > shakeUntil) return { x: 0, y: 0 };
    return { x: (Math.random() - 0.5) * 7, y: (Math.random() - 0.5) * 7 };
  }

  function active() { return floaters.length > 0 || sparks.length > 0 || now() < shakeUntil; }

  return { poll: poll, draw: draw, shakeOffset: shakeOffset, active: active };
})();
