// Dua Pasar — effects: gold burst on a find, a shake on a miss, and the
// drifting sparks along the crack. Purely visual; mechanics stay clean.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});

  var particles = [];
  var rings = [];
  var shakeT = 0;
  var time = 0;

  DP.Effects = {
    // Called by main.js with panel coords; convert via the live layout.
    burst: function (panel, x, y) {
      var rect = DP.Layout && DP.Layout.panelRect
        ? DP.Layout.panelRect(panel)
        : { x: 0, y: 0 };
      var cx = rect.x + x;
      var cy = rect.y + y;
      for (var i = 0; i < 26; i++) {
        var ang = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
        var speed = 40 + Math.random() * 130;
        particles.push({
          x: cx, y: cy,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 30,
          life: 0, maxLife: 0.55 + Math.random() * 0.45,
          r: 2 + Math.random() * 3.5,
          hue: 42 + Math.random() * 18
        });
      }
      if (particles.length > 260) particles.splice(0, particles.length - 260);
      rings.push({ x: cx, y: cy, life: 0, maxLife: 0.5 });
      if (rings.length > 8) rings.shift();
    },

    shake: function () { shakeT = 0.32; },

    tick: function (dt) {
      time += dt;
      if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 190 * dt; // sparks settle like ash
        p.vx *= (1 - 1.6 * dt);
      }
      for (var j = rings.length - 1; j >= 0; j--) {
        rings[j].life += dt;
        if (rings[j].life >= rings[j].maxLife) rings.splice(j, 1);
      }
    },

    shakeOffset: function () {
      if (shakeT <= 0) return { x: 0, y: 0 };
      var amp = 7 * (shakeT / 0.32);
      return {
        x: Math.sin(time * 91) * amp,
        y: Math.cos(time * 113) * amp * 0.7
      };
    },

    draw: function (ctx) {
      // expanding gold shockwave ring where the difference was found
      for (var k = 0; k < rings.length; k++) {
        var ring = rings[k];
        var t = ring.life / ring.maxLife;
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.strokeStyle = 'hsl(45,96%,64%)';
        ctx.lineWidth = 4 - t * 2.6;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, 12 + t * 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var fade = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'hsl(' + p.hue + ',95%,' + (58 + fade * 18) + '%)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.5 + fade * 0.7), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },

    // Ambient embers rising along the crack seam; density follows crack.
    drawCrackEmbers: function (ctx, cx, top, height, crack) {
      if (crack <= 0.02) return;
      var n = Math.round(6 + crack * 16);
      ctx.save();
      for (var i = 0; i < n; i++) {
        var seed = i * 137.5;
        var rise = ((time * (14 + (i % 5) * 6) + seed) % height);
        var wobble = Math.sin(time * 2.2 + seed) * (4 + crack * 14);
        var alpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 3 + seed * 0.7));
        ctx.globalAlpha = alpha * Math.min(1, crack + 0.25);
        ctx.fillStyle = 'hsl(' + (36 + (i % 4) * 7) + ',95%,64%)';
        ctx.beginPath();
        ctx.arc(cx + wobble, top + height - rise, 1.6 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };
})();
