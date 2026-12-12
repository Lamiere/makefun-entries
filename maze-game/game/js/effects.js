/* Pasar Malam — lightweight particles + floating texts, in cell coordinates. */
(function () {
  'use strict';
  var PM = (window.PM = window.PM || {});

  var particles = [];
  var texts = [];
  var MAX_PARTICLES = 240;

  function rand(a, b) { return a + Math.random() * (b - a); }

  PM.Effects = {
    /* Spark burst centred on cell (x, y). */
    burst: function (x, y, color, count) {
      var n = count || 16;
      for (var i = 0; i < n; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        var ang = Math.random() * Math.PI * 2;
        var spd = rand(0.6, 2.6); /* cells per second */
        particles.push({
          x: x + 0.5, y: y + 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.7,
          life: 0, ttl: rand(420, 900),
          size: rand(0.05, 0.13),
          color: color || '#ffb347',
          gravity: 2.2
        });
      }
    },

    /* Slow rising ember motes around the lantern (ambient). */
    embers: function (x, y, count) {
      var n = count || 3;
      for (var i = 0; i < n; i++) {
        if (particles.length >= MAX_PARTICLES) return;
        particles.push({
          x: x + 0.5 + rand(-0.9, 0.9), y: y + 0.5 + rand(-0.4, 0.7),
          vx: rand(-0.16, 0.16), vy: rand(-0.55, -0.25),
          life: 0, ttl: rand(900, 1800),
          size: rand(0.03, 0.07),
          color: Math.random() < 0.5 ? '#ffb347' : '#ffd98a',
          gravity: -0.12
        });
      }
    },

    /* Ring shockwave on a cell (tool use, gate unlock). */
    ring: function (x, y, color) {
      texts.push({ ring: true, x: x + 0.5, y: y + 0.5, life: 0, ttl: 520, color: color || '#ffb347' });
    },

    floatText: function (x, y, text, color) {
      texts.push({
        ring: false, x: x + 0.5, y: y + 0.15,
        text: String(text), color: color || '#ffe9bd',
        life: 0, ttl: 1300
      });
      if (texts.length > 24) texts.shift();
    },

    /* Confetti rain over the gate when the player escapes. */
    celebrate: function (x, y) {
      var colors = ['#ffb347', '#d94f30', '#4d9a5f', '#ffd98a', '#f3e5cf'];
      for (var i = 0; i < 70; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        particles.push({
          x: x + 0.5 + rand(-2.4, 2.4), y: y - rand(0.2, 2.6),
          vx: rand(-0.5, 0.5), vy: rand(0.4, 1.3),
          life: -rand(0, 500), ttl: rand(1200, 2200),
          size: rand(0.06, 0.14),
          color: colors[i % colors.length],
          gravity: 0.55
        });
      }
      PM.Effects.ring(x, y, '#ffd98a');
    },

    clear: function () { particles.length = 0; texts.length = 0; },

    update: function (dtMs) {
      var dt = Math.min(dtMs, 100) / 1000;
      var i, p;
      for (i = particles.length - 1; i >= 0; i--) {
        p = particles[i];
        p.life += dtMs;
        if (p.life >= p.ttl) { particles.splice(i, 1); continue; }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
      }
      for (i = texts.length - 1; i >= 0; i--) {
        texts[i].life += dtMs;
        if (texts[i].life >= texts[i].ttl) texts.splice(i, 1);
      }
    },

    /* Drawn after Render.draw; uses PM.Render cell metrics. */
    draw: function (ctx, state) {
      var R = PM.Render;
      if (!R || !R.cellSize) return;
      var cs = R.cellSize, ox = R.offsetX, oy = R.offsetY;
      var i, p, t, a;
      ctx.save();
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        t = p.life / p.ttl;
        a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        ctx.globalAlpha = Math.max(0, a) * 0.95;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(ox + p.x * cs, oy + p.y * cs, Math.max(1, p.size * cs * (1 - t * 0.5)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (i = 0; i < texts.length; i++) {
        t = texts[i];
        var k = t.life / t.ttl;
        if (t.ring) {
          ctx.globalAlpha = (1 - k) * 0.85;
          ctx.strokeStyle = t.color;
          ctx.lineWidth = Math.max(1.5, cs * 0.07 * (1 - k));
          ctx.beginPath();
          ctx.arc(ox + t.x * cs, oy + t.y * cs, cs * (0.25 + k * 1.15), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          var rise = k * cs * 0.95;
          ctx.globalAlpha = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
          ctx.font = '800 ' + Math.max(12, Math.round(cs * 0.52)) + 'px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(23,16,11,0.85)';
          var px = ox + t.x * cs, py = oy + t.y * cs - rise;
          ctx.strokeText(t.text, px, py);
          ctx.fillStyle = t.color;
          ctx.fillText(t.text, px, py);
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  };
})();
