/* Bagan Terakhir — effects.js
   Cipratan, glow lampu petromaks, gelembung, cincin riak. window.BT. */
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  /* glow radial hangat (lampu / ikan langka) */
  BT.glow = function (ctx, x, y, radius, rgb, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(' + rgb + ', ' + alpha + ')');
    g.addColorStop(0.35, 'rgba(' + rgb + ', ' + (alpha * 0.45) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ', 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  /* cipratan air di titik (x,y): t = waktu global, strength 0..1 */
  BT.splash = function (ctx, x, y, t, strength) {
    strength = (typeof strength === 'number') ? BT.clamp(strength, 0, 1) : 0.6;
    var n = Math.round(10 + strength * 26);
    ctx.save();
    /* tetesan beterbangan, fase berulang dari t */
    for (var i = 0; i < n; i++) {
      var seed = i * 41 + Math.round(x) % 97;
      var ph = (t * (0.9 + BT.rand(seed) * 0.7) + BT.rand(seed + 1)) % 1;
      var ang = -Math.PI / 2 + (BT.rand(seed + 2) - 0.5) * 1.9;
      var speed = (60 + BT.rand(seed + 3) * 190) * (0.35 + strength);
      var px = x + Math.cos(ang) * speed * ph;
      var py = y + Math.sin(ang) * speed * ph + 340 * ph * ph;
      var r = (1.4 + BT.rand(seed + 4) * 2.6) * (1 - ph * 0.5);
      ctx.fillStyle = 'rgba(215, 248, 250, ' + (0.85 * (1 - ph)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.6, r), 0, Math.PI * 2);
      ctx.fill();
    }
    /* busa di permukaan */
    for (var j = 0; j < 8; j++) {
      var fx = x + (BT.rand(j * 53 + 9) - 0.5) * (60 + strength * 130);
      var fr = 4 + BT.rand(j * 59 + 10) * (7 + strength * 12);
      ctx.strokeStyle = 'rgba(230, 252, 252, 0.5)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(fx, y + 2, fr, fr * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    BT.ripple(ctx, x, y, t, strength);
  };

  /* cincin riak melebar */
  BT.ripple = function (ctx, x, y, t, strength) {
    strength = (typeof strength === 'number') ? strength : 0.5;
    ctx.save();
    for (var i = 0; i < 3; i++) {
      var ph = (t * 0.55 + i / 3) % 1;
      var rx = 12 + ph * (70 + strength * 110);
      ctx.strokeStyle = 'rgba(190, 240, 242, ' + (0.5 * (1 - ph)).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, rx, rx * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  /* gelembung naik dari titik ikan/kail */
  BT.bubbles = function (ctx, x, y, t, count) {
    count = count || 12;
    ctx.save();
    for (var i = 0; i < count; i++) {
      var ph = (t * (0.25 + BT.rand(i * 61) * 0.3) + BT.rand(i * 67)) % 1;
      var px = x + (BT.rand(i * 71) - 0.5) * 46 + Math.sin(t * 3 + i * 2) * 4;
      var py = y - ph * 120;
      ctx.strokeStyle = 'rgba(205, 245, 248, ' + (0.55 * (1 - ph)).toFixed(3) + ')';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(px, py, 1.6 + BT.rand(i * 73) * 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  /* cincin denyut membesar (penanda gigitan / target) */
  BT.ringPulse = function (ctx, x, y, t, rgb) {
    rgb = rgb || '255, 190, 90';
    ctx.save();
    for (var i = 0; i < 2; i++) {
      var ph = (t * 0.9 + i * 0.5) % 1;
      ctx.strokeStyle = 'rgba(' + rgb + ', ' + (0.75 * (1 - ph)).toFixed(3) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 34 + ph * 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  /* kilau bintang/percik emas untuk momen langka & koin */
  BT.sparkles = function (ctx, x, y, t, count, rgb) {
    count = count || 14;
    rgb = rgb || '255, 205, 110';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < count; i++) {
      var ang = BT.rand(i * 83) * Math.PI * 2;
      var dist = 18 + BT.rand(i * 89) * 78;
      var px = x + Math.cos(ang) * dist;
      var py = y + Math.sin(ang) * dist * 0.7 - ((t * 22 + i * 13) % 26);
      var tw = Math.abs(Math.sin(t * 4 + i * 1.7));
      var s = 2 + tw * 5;
      ctx.strokeStyle = 'rgba(' + rgb + ', ' + (0.25 + 0.65 * tw).toFixed(3) + ')';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px - s, py); ctx.lineTo(px + s, py);
      ctx.moveTo(px, py - s); ctx.lineTo(px, py + s);
      ctx.stroke();
    }
    ctx.restore();
  };
})();
