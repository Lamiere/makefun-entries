/* Dua Dermaga — effects: find bursts, miss shake, tide sparkle. */
(function (global) {
  'use strict';
  var DD = global.DD = global.DD || {};
  var particles = [];
  var rings = [];
  var shakeUntil = 0;
  var shakePanel = null;

  function now() { return (global.performance && performance.now) ? performance.now() : Date.now(); }

  DD.Effects = {
    onFind: function (x, y, panel) {
      var t = now();
      rings.push({ x: x, y: y, panel: panel, at: t });
      for (var i = 0; i < 26; i++) {
        var a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
        var sp = 40 + Math.random() * 90;
        particles.push({
          x: x, y: y, panel: panel, at: t,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
          life: 620 + Math.random() * 380, r: 2 + Math.random() * 3,
          hue: 42 + Math.random() * 16
        });
      }
    },
    onMiss: function (panel) {
      shakeUntil = now() + 420;
      shakePanel = panel;
    },
    shakeOffset: function (panel, t) {
      if (panel !== shakePanel || t >= shakeUntil) return 0;
      var k = (shakeUntil - t) / 420;
      return Math.sin(t / 18) * 6 * k;
    },
    draw: function (ctx, layout, t) {
      var i, p, age, k;
      for (i = rings.length - 1; i >= 0; i--) {
        age = t - rings[i].at;
        if (age > 560) { rings.splice(i, 1); continue; }
        k = age / 560;
        var c = layout.toCanvas(rings[i].panel, rings[i].x, rings[i].y);
        ctx.save();
        ctx.globalAlpha = 0.85 * (1 - k);
        ctx.strokeStyle = 'hsl(46,95%,68%)';
        ctx.lineWidth = 4 - 2.4 * k;
        ctx.beginPath(); ctx.arc(c.x, c.y, 14 + 52 * k, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      for (i = particles.length - 1; i >= 0; i--) {
        p = particles[i];
        age = (t - p.at) / 1000;
        if (t - p.at > p.life) { particles.splice(i, 1); continue; }
        var px = p.x + p.vx * age;
        var py = p.y + p.vy * age + 130 * age * age;
        var cc = layout.toCanvas(p.panel, px, py);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - (t - p.at) / p.life);
        ctx.fillStyle = 'hsl(' + p.hue + ',95%,66%)';
        ctx.beginPath(); ctx.arc(cc.x, cc.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
