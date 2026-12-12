// Mercusuar Terakhir II — particles, floating text, screen shake.
(function () {
  'use strict';
  var MT2 = window.MT2 = window.MT2 || {};
  var particles = [];
  var texts = [];
  var shakeAmount = 0;
  var shakeX = 0;
  var shakeY = 0;
  var MAX_PARTICLES = 420;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  MT2.FX = {
    burst: function (x, y, color, n) {
      var count = clamp(n == null ? 18 : n, 1, 90);
      for (var i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        var angle = Math.random() * Math.PI * 2;
        var speed = 40 + Math.random() * 260;
        particles.push({
          x: x, y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 70,
          life: 0,
          ttl: 0.45 + Math.random() * 0.75,
          size: 2 + Math.random() * 5,
          color: color || '#ffd94d',
          gravity: 320
        });
      }
    },

    // A rising column of sparks — used for light gains and heals.
    rise: function (x, y, color, n) {
      var count = clamp(n == null ? 16 : n, 1, 70);
      for (var i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        particles.push({
          x: x + (Math.random() - 0.5) * 90,
          y: y + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 36,
          vy: -(70 + Math.random() * 130),
          life: 0,
          ttl: 0.7 + Math.random() * 0.9,
          size: 2 + Math.random() * 4,
          color: color || '#ffd94d',
          gravity: -30
        });
      }
    },

    floatText: function (x, y, text, color) {
      texts.push({
        x: x, y: y,
        text: String(text == null ? '' : text),
        color: color || '#fff6dd',
        life: 0,
        ttl: 1.25,
        drift: (Math.random() - 0.5) * 26
      });
      if (texts.length > 24) texts.shift();
    },

    shake: function (amount) {
      shakeAmount = Math.max(shakeAmount, clamp(amount == null ? 6 : amount, 0, 22));
    },

    // Current shake offset; the renderer applies it to the whole scene.
    offset: function () { return { x: shakeX, y: shakeY }; },

    clear: function () {
      particles.length = 0;
      texts.length = 0;
      shakeAmount = 0;
      shakeX = 0;
      shakeY = 0;
    },

    update: function (dt) {
      var step = clamp(dt == null ? 0.016 : dt, 0, 0.05);
      var i, p;
      for (i = particles.length - 1; i >= 0; i--) {
        p = particles[i];
        p.life += step;
        if (p.life >= p.ttl) { particles.splice(i, 1); continue; }
        p.vy += p.gravity * step;
        p.vx *= (1 - 1.6 * step);
        p.x += p.vx * step;
        p.y += p.vy * step;
      }
      for (i = texts.length - 1; i >= 0; i--) {
        texts[i].life += step;
        texts[i].y -= 46 * step;
        texts[i].x += texts[i].drift * step;
        if (texts[i].life >= texts[i].ttl) texts.splice(i, 1);
      }
      if (shakeAmount > 0.15) {
        shakeX = (Math.random() - 0.5) * 2 * shakeAmount;
        shakeY = (Math.random() - 0.5) * 2 * shakeAmount;
        shakeAmount *= Math.pow(0.0018, step); // fast decay, frame-rate independent
      } else {
        shakeAmount = 0;
        shakeX = 0;
        shakeY = 0;
      }
    },

    draw: function (ctx) {
      if (!ctx) return;
      var i, p, alpha;
      ctx.save();
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        alpha = 1 - p.life / p.ttl;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (i = 0; i < texts.length; i++) {
        var t = texts[i];
        var fade = t.life < 0.12 ? t.life / 0.12 : 1 - Math.max(0, t.life - 0.75) / 0.5;
        ctx.globalAlpha = clamp(fade, 0, 1);
        // Short damage numbers read bigger than wordy status text.
        var fontSize = t.text.length <= 4 ? 38 : (t.text.length <= 9 ? 30 : 24);
        ctx.font = '800 ' + fontSize + 'px system-ui, sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(4,18,24,0.9)';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.restore();
    }
  };
})();
