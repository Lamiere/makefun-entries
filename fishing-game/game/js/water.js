/* Bagan Terakhir — water.js
   Helpers bersama + laut malam: permukaan, pita kedalaman, pantulan lampu,
   riak, plankton menyala. Semua menempel ke window.BT. */
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  /* ---------- helpers bersama (dipakai render/hud/log-ui) ---------- */
  BT.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  BT.lerp = function (a, b, t) { return a + (b - a) * t; };
  /* pseudo-random deterministik dari seed integer -> 0..1 */
  BT.rand = function (seed) {
    var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  /* angka gaya Indonesia: 1.240 dan 42,6 */
  BT.fmt = function (n, dec) {
    if (n === null || n === undefined || isNaN(n)) return '0';
    var s = Number(n).toFixed(dec || 0);
    var parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return dec ? parts.join(',') : parts[0];
  };
  /* path rounded-rect (tanpa fill/stroke) */
  BT.rr = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  BT.panel = function (ctx, x, y, w, h, r) {
    BT.rr(ctx, x, y, w, h, r || 14);
    ctx.fillStyle = 'rgba(4, 26, 33, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 190, 110, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  /* ---------- tata letak adegan (satu sumber kebenaran) ---------- */
  BT.LAYOUT = {
    W: 1280, H: 900,
    surface: 302,          /* garis air */
    floor: 872,            /* dasar yang terlihat */
    lampX: 306, lampY: 188,
    deckY: 288,            /* lantai bagan */
    deckX0: 96, deckX1: 452,
    rodBaseX: 404, rodBaseY: 232
  };

  BT.spotOf = function (state) {
    var spots = BT.SPOTS || [];
    return spots[BT.clamp(state.spotIdx | 0, 0, Math.max(0, spots.length - 1))] || { name: 'Teluk', depth: 40, current: 0, bonus: 1 };
  };
  BT.maxDepth = function (state) {
    var d = BT.spotOf(state).depth;
    return (d && d > 4) ? d : 40;
  };
  /* kedalaman meter -> y piksel */
  BT.depthY = function (state, meters) {
    var L = BT.LAYOUT;
    var f = BT.clamp(meters / BT.maxDepth(state), 0, 1);
    return L.surface + f * (L.floor - L.surface);
  };
  /* posisi mata kail dalam piksel; hookX boleh piksel atau fraksi 0..1 */
  BT.hookPos = function (state) {
    var L = BT.LAYOUT;
    var hx = (typeof state.hookX === 'number') ? state.hookX : 820;
    if (hx <= 1.5) hx = hx * L.W;
    return {
      x: BT.clamp(hx, 70, L.W - 60),
      y: BT.depthY(state, Math.max(0, state.hookDepth || 0))
    };
  };
  /* ujung joran, melengkung mengikuti tegangan */
  BT.rodTip = function (state) {
    var L = BT.LAYOUT;
    var bend = BT.clamp((state.tension || 0) / 100, 0, 1);
    var fighting = state.phase === 'fight' || state.phase === 'bite';
    return {
      x: L.rodBaseX + 168 - bend * 34,
      y: L.rodBaseY - 96 + (fighting ? bend * 74 : Math.sin((state.t || 0) * 0.9) * 3)
    };
  };

  function eventHas(state, word) {
    var e = state.event;
    if (!e) return false;
    var s = ((e.name || '') + ' ' + (e.desc || '')).toLowerCase();
    return s.indexOf(word) >= 0;
  }
  BT.eventHas = eventHas;

  /* ---------- air ---------- */
  BT.drawWater = function (ctx, state, t) {
    var L = BT.LAYOUT, W = L.W, H = L.H, sy = L.surface;
    t = (typeof t === 'number') ? t : (state.t || 0);

    /* badan air: teal gelap makin dalam makin hitam */
    var g = ctx.createLinearGradient(0, sy, 0, H);
    g.addColorStop(0, '#0d3d47');
    g.addColorStop(0.18, '#0a323e');
    g.addColorStop(0.55, '#06222d');
    g.addColorStop(1, '#03141c');
    ctx.fillStyle = g;
    ctx.fillRect(0, sy, W, H - sy);

    /* pita kedalaman samar + label meter di kanan */
    var maxD = BT.maxDepth(state);
    var step = maxD > 60 ? 20 : 10;
    ctx.save();
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    for (var d = step; d < maxD; d += step) {
      var y = BT.depthY(state, d);
      ctx.fillStyle = (d / step) % 2 === 0 ? 'rgba(140, 220, 220, 0.045)' : 'rgba(0,0,0,0.10)';
      ctx.fillRect(0, y, W, BT.depthY(state, Math.min(maxD, d + step)) - y);
      ctx.strokeStyle = 'rgba(160, 225, 225, 0.13)';
      ctx.setLineDash([5, 9]);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W - 64, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(190, 235, 235, 0.55)';
      ctx.fillText(d + ' m', W - 14, y + 4);
    }
    ctx.fillStyle = 'rgba(190, 235, 235, 0.4)';
    ctx.fillText(BT.fmt(maxD) + ' m', W - 14, L.floor + 16);
    ctx.restore();

    /* sinar lampu menembus air (kerucut hangat samar) */
    var lg = ctx.createRadialGradient(L.lampX, sy, 10, L.lampX, sy, 430);
    lg.addColorStop(0, 'rgba(255, 176, 84, 0.20)');
    lg.addColorStop(0.5, 'rgba(255, 150, 60, 0.07)');
    lg.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(L.lampX - 440, sy, 880, 470);

    /* pantulan lampu: kolom berkilau yang bergoyang */
    ctx.save();
    for (var i = 0; i < 46; i++) {
      var f = i / 46;
      var yy = sy + 6 + f * 330;
      var wob = Math.sin(t * 2.1 + i * 1.7) * (4 + f * 26);
      var len = (26 + BT.rand(i * 3 + 1) * 90) * (1 - f * 0.45);
      var cx = L.lampX + wob + (BT.rand(i * 7 + 2) - 0.5) * 60 * f;
      var alpha = 0.5 * (1 - f) * (0.55 + 0.45 * Math.sin(t * 3.4 + i * 2.3));
      ctx.strokeStyle = 'rgba(255, ' + (170 + Math.round(40 * (1 - f))) + ', 84, ' + Math.max(0, alpha).toFixed(3) + ')';
      ctx.lineWidth = 2.4 - f * 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - len / 2, yy);
      ctx.lineTo(cx + len / 2, yy);
      ctx.stroke();
    }
    ctx.restore();

    /* riak cahaya bulan + gelombang kecil di permukaan */
    ctx.save();
    for (var j = 0; j < 90; j++) {
      var rx = BT.rand(j * 13 + 5) * W;
      var ry = sy + 8 + Math.pow(BT.rand(j * 17 + 6), 1.6) * 300;
      var rl = 12 + BT.rand(j * 19 + 7) * 46;
      var ph = Math.sin(t * 1.6 + j * 2.1);
      if (ph < 0.1) continue;
      ctx.strokeStyle = 'rgba(170, 230, 235, ' + (0.10 * ph).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx - rl / 2, ry);
      ctx.quadraticCurveTo(rx, ry - 2.2, rx + rl / 2, ry);
      ctx.stroke();
    }
    /* garis permukaan berombak */
    ctx.strokeStyle = 'rgba(200, 245, 245, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var x = 0; x <= W; x += 16) {
      var wy = sy + Math.sin(x * 0.02 + t * 1.8) * 2.4 + Math.sin(x * 0.005 - t * 0.9) * 1.8;
      if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();
    ctx.restore();

    /* kilau bulan: kolom perak sempit di bawah bulan (x=1092) */
    ctx.save();
    for (var mi = 0; mi < 30; mi++) {
      var mf = mi / 30;
      var my = sy + 5 + mf * 210;
      var mwob = Math.sin(t * 1.7 + mi * 2.2) * (3 + mf * 18);
      var mlen = (16 + BT.rand(mi * 41 + 8) * 54) * (1 - mf * 0.4);
      var malpha = 0.34 * (1 - mf) * (0.5 + 0.5 * Math.sin(t * 2.6 + mi * 1.9));
      ctx.strokeStyle = 'rgba(220, 242, 240, ' + Math.max(0, malpha).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1092 + mwob - mlen / 2, my);
      ctx.lineTo(1092 + mwob + mlen / 2, my);
      ctx.stroke();
    }
    ctx.restore();

    /* plankton menyala saat event plankton / arus deras: partikel melayang */
    var plankton = eventHas(state, 'plankton') || eventHas(state, 'menyala') || eventHas(state, 'biolum');
    var current = BT.spotOf(state).current || 0;
    ctx.save();
    var n = plankton ? 150 : 42;
    for (var k = 0; k < n; k++) {
      var drift = (t * (4 + current * 14) * (0.4 + BT.rand(k + 40))) % (W + 40);
      var px = (BT.rand(k * 23 + 11) * W + drift) % (W + 20) - 10;
      var py = sy + 16 + BT.rand(k * 29 + 12) * (L.floor - sy - 30) + Math.sin(t * 0.8 + k) * 5;
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + k * 1.9));
      ctx.fillStyle = plankton
        ? 'rgba(110, 255, 220, ' + (0.75 * tw).toFixed(3) + ')'
        : 'rgba(170, 230, 230, ' + (0.16 * tw).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(px, py, plankton ? 2.1 : 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    /* dasar berpasir + rumput laut siluet */
    ctx.save();
    ctx.fillStyle = 'rgba(16, 42, 44, 0.9)';
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (var bx = 0; bx <= W; bx += 64) {
      ctx.lineTo(bx, L.floor + 14 + Math.sin(bx * 0.01) * 7 + BT.rand(bx) * 5);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 84, 74, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (var s2 = 0; s2 < 26; s2++) {
      var gx = 30 + BT.rand(s2 * 31 + 3) * (W - 60);
      var gh = 34 + BT.rand(s2 * 37 + 4) * 66;
      var sway = Math.sin(t * 1.1 + s2 * 1.3) * 9;
      ctx.beginPath();
      ctx.moveTo(gx, L.floor + 20);
      ctx.quadraticCurveTo(gx + sway * 0.4, L.floor + 20 - gh * 0.6, gx + sway, L.floor + 20 - gh);
      ctx.stroke();
    }
    ctx.restore();
  };
})();
