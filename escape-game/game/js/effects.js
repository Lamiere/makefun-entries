// Efek Losmen Melati: hujan di kaca, debu cahaya, hantu samar,
// gelombang suara radio, kereta tengah malam yang mengguncang dinding.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  function hash(n) {
    var x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  PUT.Effects = {
    rainOnGlass: function (ctx, w, t) {
      ctx.save();
      ctx.beginPath(); ctx.rect(w.x, w.y, w.w, w.h); ctx.clip();
      ctx.strokeStyle = 'rgba(190,214,232,0.55)';
      ctx.lineWidth = 2;
      for (var i = 0; i < 46; i++) {
        var speed = 130 + hash(i) * 160;
        var x = w.x + hash(i + 50) * w.w;
        var y = w.y + ((hash(i + 90) * w.h + t * speed) % (w.h + 30)) - 15;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 16); ctx.stroke();
      }
      // Tetes yang merayap pelan di kaca.
      ctx.fillStyle = 'rgba(210,230,244,0.7)';
      for (var j = 0; j < 26; j++) {
        var dx = w.x + hash(j + 200) * w.w;
        var dy = w.y + ((hash(j + 300) * w.h + t * (6 + hash(j) * 14)) % w.h);
        ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, 7); ctx.fill();
      }
      ctx.restore();
    },

    dust: function (ctx, t, brightness) {
      ctx.fillStyle = 'rgba(255,238,200,' + (0.10 + brightness * 0.16) + ')';
      for (var i = 0; i < 60; i++) {
        var x = (hash(i + 400) * 1280 + Math.sin(t * 0.24 + i) * 26) % 1280;
        var y = 90 + ((hash(i + 500) * 640 + t * (4 + hash(i) * 7)) % 640);
        ctx.beginPath(); ctx.arc(x, y, 1 + hash(i + 600) * 1.8, 0, 7); ctx.fill();
      }
    },

    // Tamu yang sudah pergi: siluet tembus pandang, berayun sangat pelan.
    ghost: function (ctx, x, y, t, scale) {
      var sway = Math.sin(t * 0.8) * 4;
      var a = 0.34 + Math.sin(t * 1.7) * 0.07;
      ctx.save();
      ctx.translate(x + sway, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'rgba(206,226,238,' + a + ')';
      ctx.beginPath(); ctx.arc(0, -52, 17, 0, 7); ctx.fill();          // kepala
      ctx.beginPath();                                                  // badan jubah
      ctx.moveTo(-24, 44);
      ctx.quadraticCurveTo(-26, -34, 0, -38);
      ctx.quadraticCurveTo(26, -34, 24, 44);
      for (var i = 0; i < 4; i++) {
        ctx.quadraticCurveTo(18 - i * 12, 34 + Math.sin(t * 2.4 + i * 1.6) * 5, 12 - i * 12, 44);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(16,24,34,' + (a + 0.25) + ')';             // mata kosong
      ctx.beginPath(); ctx.arc(-6, -54, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -54, 3, 0, 7); ctx.fill();
      ctx.restore();
    },

    soundWaves: function (ctx, x, y, t) {
      for (var i = 0; i < 3; i++) {
        var r = 26 + ((t * 42 + i * 26) % 78);
        ctx.strokeStyle = 'rgba(242,193,78,' + (0.5 * (1 - r / 110)) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r, -0.9, 0.9); ctx.stroke();
      }
    },

    trainShake: function (ctx, t) {
      // Kereta lewat tengah malam: bayangan jendela berlari di dinding.
      var p = (t * 0.22) % 1.4;
      if (p > 1) return;
      ctx.fillStyle = 'rgba(255,232,180,0.10)';
      for (var i = 0; i < 5; i++) {
        var x = -180 + p * 1600 - i * 150;
        ctx.fillRect(x, 220, 96, 150);
      }
      ctx.fillStyle = 'rgba(230,220,194,0.8)';
      ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('kereta tengah malam lewat…', 640, 160);
    }
  };
})();
