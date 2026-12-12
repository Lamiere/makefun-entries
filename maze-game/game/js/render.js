/* Pasar Malam — canvas renderer: night-market stalls, lantern light pool,
   gate beacon, landmarks, chalk, rope, compass, lantern bearer. */
(function () {
  'use strict';
  var PM = (window.PM = window.PM || {});

  var W = 860, H = 548;

  /* Deterministic per-cell hash in [0,1). */
  function hash(x, y, salt) {
    var n = (x * 374761393 + y * 668265263 + (salt || 0) * 974634211) | 0;
    n = (n ^ (n >> 13)) | 0;
    n = Math.imul(n, 1274126177);
    n = (n ^ (n >> 16)) >>> 0;
    return n / 4294967296;
  }

  var STALL_BODIES = ['#1f5f56', '#275e4c', '#5a3d22', '#6b4423', '#7a3b2e', '#2e5a63'];
  var STALL_ROOFS = ['#a63a2a', '#96402c', '#b04a30', '#8c3527'];
  var AWNINGS = ['#f3e5cf', '#e8cfa3', '#d94f30', '#4d9a5f'];

  function key(x, y) { return x + ',' + y; }

  function drawFloor(ctx, x, y, px, py, cs, explored) {
    var h1 = hash(x, y, 1), h2 = hash(x, y, 2);
    /* warm cobblestone alley floor, checker of two browns */
    ctx.fillStyle = ((x + y) % 2 === 0) ? '#3d2a18' : '#352412';
    if (h1 > 0.82) ctx.fillStyle = '#46311c';
    ctx.fillRect(px, py, cs, cs);
    /* stone slabs */
    ctx.strokeStyle = 'rgba(20,12,6,0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, cs - 1, cs - 1);
    if (cs >= 18) {
      ctx.fillStyle = 'rgba(255,217,138,' + (0.04 + h2 * 0.05).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(px + cs * (0.25 + h1 * 0.5), py + cs * (0.3 + h2 * 0.45),
        cs * 0.20, cs * 0.11, h1 * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (explored && h2 > 0.9 && cs >= 22) {
      /* fallen leaf / ticket scrap */
      ctx.fillStyle = h1 > 0.5 ? 'rgba(77,154,95,0.7)' : 'rgba(217,79,48,0.65)';
      ctx.save();
      ctx.translate(px + cs * 0.72, py + cs * 0.7);
      ctx.rotate(h1 * 6.28);
      ctx.fillRect(-cs * 0.09, -cs * 0.045, cs * 0.18, cs * 0.09);
      ctx.restore();
    }
  }

  function drawStall(ctx, x, y, px, py, cs, detailed) {
    var h1 = hash(x, y, 3), h2 = hash(x, y, 4), h3 = hash(x, y, 5);
    var body = STALL_BODIES[Math.floor(h1 * STALL_BODIES.length)];
    var roof = STALL_ROOFS[Math.floor(h2 * STALL_ROOFS.length)];
    var awn = AWNINGS[Math.floor(h3 * AWNINGS.length)];
    /* body */
    ctx.fillStyle = body;
    ctx.fillRect(px, py, cs, cs);
    if (!detailed) {
      ctx.fillStyle = 'rgba(10,6,3,0.35)';
      ctx.fillRect(px, py + cs * 0.55, cs, cs * 0.45);
      return;
    }
    /* wooden planks */
    ctx.strokeStyle = 'rgba(15,9,4,0.45)';
    ctx.lineWidth = 1;
    var planks = 3;
    for (var i = 1; i < planks; i++) {
      var lx = px + (cs * i) / planks;
      ctx.beginPath(); ctx.moveTo(lx, py + cs * 0.30); ctx.lineTo(lx, py + cs); ctx.stroke();
    }
    /* counter shadow at the base */
    ctx.fillStyle = 'rgba(12,7,3,0.45)';
    ctx.fillRect(px, py + cs * 0.82, cs, cs * 0.18);
    ctx.fillStyle = 'rgba(255,217,138,0.10)';
    ctx.fillRect(px, py + cs * 0.80, cs, Math.max(1, cs * 0.03));
    /* goods hinted on the counter */
    if (cs >= 20 && h3 > 0.35) {
      var goods = ['#d94f30', '#ffb347', '#4d9a5f', '#ffd98a'];
      for (var g = 0; g < 3; g++) {
        ctx.fillStyle = goods[Math.floor(hash(x + g, y, 6) * goods.length)];
        ctx.beginPath();
        ctx.arc(px + cs * (0.22 + g * 0.28), py + cs * 0.74, cs * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    /* striped awning */
    var ah = cs * 0.30;
    var stripes = 4;
    for (var s = 0; s < stripes; s++) {
      ctx.fillStyle = (s % 2 === 0) ? awn : '#f3e5cf';
      ctx.fillRect(px + (cs * s) / stripes, py + cs * 0.16, cs / stripes + 1, ah * 0.62);
    }
    /* scalloped awning edge */
    ctx.fillStyle = awn;
    for (var c = 0; c < stripes; c++) {
      ctx.beginPath();
      ctx.arc(px + (cs * (c + 0.5)) / stripes, py + cs * 0.16 + ah * 0.62, cs / (stripes * 2), 0, Math.PI);
      ctx.fill();
    }
    /* corrugated roof band on top */
    ctx.fillStyle = roof;
    ctx.fillRect(px, py, cs, cs * 0.16);
    ctx.strokeStyle = 'rgba(40,14,8,0.6)';
    for (var r = 1; r < 5; r++) {
      var rx = px + (cs * r) / 5;
      ctx.beginPath(); ctx.moveTo(rx, py); ctx.lineTo(rx, py + cs * 0.16); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,217,138,0.16)';
    ctx.fillRect(px, py, cs, Math.max(1, cs * 0.035));
    /* hanging bulb on some stalls */
    if (h2 > 0.62 && cs >= 18) {
      var bx = px + cs * (0.3 + h1 * 0.4), by = py + cs * 0.40;
      ctx.strokeStyle = 'rgba(15,9,4,0.8)';
      ctx.beginPath(); ctx.moveTo(bx, py + cs * 0.30); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(bx, by + cs * 0.05, cs * 0.055, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,179,71,0.22)';
      ctx.beginPath(); ctx.arc(bx, by + cs * 0.05, cs * 0.15, 0, Math.PI * 2); ctx.fill();
    }
    /* cell outline */
    ctx.strokeStyle = 'rgba(12,7,3,0.65)';
    ctx.strokeRect(px + 0.5, py + 0.5, cs - 1, cs - 1);
  }

  /* ---- landmark icons (drawn shapes, centred cx,cy, radius r) ---- */
  function iconOil(ctx, cx, cy, r) {
    ctx.fillStyle = '#c96a1e';
    ctx.strokeStyle = '#5a2d10'; ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath();
    ctx.roundRect(cx - r * 0.52, cy - r * 0.25, r * 1.04, r * 1.05, r * 0.18);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8a4a14';
    ctx.fillRect(cx - r * 0.2, cy - r * 0.62, r * 0.4, r * 0.4);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 1.0);
    ctx.quadraticCurveTo(cx + r * 0.34, cy - r * 0.55, cx, cy - r * 0.38);
    ctx.quadraticCurveTo(cx - r * 0.34, cy - r * 0.55, cx, cy - r * 1.0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,243,217,0.85)';
    ctx.fillRect(cx - r * 0.36, cy + r * 0.05, r * 0.16, r * 0.55);
  }

  function iconCoin(ctx, cx, cy, r, now) {
    var shine = 0.5 + 0.5 * Math.sin(now / 260 + cx * 0.05);
    ctx.fillStyle = '#e9a820';
    ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b57d0a';
    ctx.font = '800 ' + Math.round(r * 0.85) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Rp', cx, cy + r * 0.04);
    if (shine > 0.82) {
      ctx.strokeStyle = 'rgba(255,255,230,0.95)';
      ctx.lineWidth = Math.max(1, r * 0.1);
      var sx = cx + r * 0.55, sy = cy - r * 0.55, sr = r * 0.3;
      ctx.beginPath();
      ctx.moveTo(sx - sr, sy); ctx.lineTo(sx + sr, sy);
      ctx.moveTo(sx, sy - sr); ctx.lineTo(sx, sy + sr);
      ctx.stroke();
    }
  }

  function iconKey(ctx, cx, cy, r) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = Math.max(2, r * 0.3);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx - r * 0.42, cy - r * 0.35, r * 0.38, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.16, cy - r * 0.1);
    ctx.lineTo(cx + r * 0.62, cy + r * 0.68);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, r * 0.24);
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.34, cy + r * 0.42); ctx.lineTo(cx + r * 0.62, cy + r * 0.3);
    ctx.moveTo(cx + r * 0.55, cy + r * 0.62); ctx.lineTo(cx + r * 0.82, cy + r * 0.5);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function iconGate(ctx, cx, cy, r, locked, now) {
    var pulse = 0.5 + 0.5 * Math.sin(now / 420);
    ctx.fillStyle = 'rgba(255,179,71,' + (0.14 + pulse * 0.12).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = locked ? '#6b4423' : '#1f5f56';
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = Math.max(1.5, r * 0.16);
    /* arch: two posts + curved top */
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.78, cy + r * 0.9);
    ctx.lineTo(cx - r * 0.78, cy - r * 0.15);
    ctx.quadraticCurveTo(cx, cy - r * 1.15, cx + r * 0.78, cy - r * 0.15);
    ctx.lineTo(cx + r * 0.78, cy + r * 0.9);
    ctx.lineTo(cx + r * 0.42, cy + r * 0.9);
    ctx.lineTo(cx + r * 0.42, cy - r * 0.05);
    ctx.quadraticCurveTo(cx, cy - r * 0.62, cx - r * 0.42, cy - r * 0.05);
    ctx.lineTo(cx - r * 0.42, cy + r * 0.9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    /* hanging lanterns on the arch */
    [-0.62, 0, 0.62].forEach(function (f) {
      var lx = cx + r * f, ly = cy - r * (f === 0 ? 0.78 : 0.42);
      ctx.fillStyle = '#d94f30';
      ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.16, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(lx, ly, r * 0.07, 0, Math.PI * 2); ctx.fill();
    });
    if (locked) {
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = Math.max(1, r * 0.1);
      ctx.beginPath(); ctx.roundRect(cx - r * 0.26, cy + r * 0.18, r * 0.52, r * 0.46, r * 0.08);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.18, r * 0.2, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#5a2d10';
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.4, r * 0.08, 0, Math.PI * 2); ctx.fill();
    }
  }

  function iconCoffee(ctx, cx, cy, r, now) {
    /* steam */
    ctx.strokeStyle = 'rgba(243,229,207,0.75)';
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.lineCap = 'round';
    [-0.3, 0.05, 0.4].forEach(function (f, i) {
      var wob = Math.sin(now / 380 + i * 2.1) * r * 0.09;
      ctx.beginPath();
      ctx.moveTo(cx + r * f, cy - r * 0.42);
      ctx.quadraticCurveTo(cx + r * f + wob, cy - r * 0.68, cx + r * f - wob, cy - r * 0.92);
      ctx.stroke();
    });
    ctx.lineCap = 'butt';
    /* cup */
    ctx.fillStyle = '#f3e5cf';
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.62, cy - r * 0.3);
    ctx.lineTo(cx + r * 0.62, cy - r * 0.3);
    ctx.quadraticCurveTo(cx + r * 0.55, cy + r * 0.55, cx, cy + r * 0.6);
    ctx.quadraticCurveTo(cx - r * 0.55, cy + r * 0.55, cx - r * 0.62, cy - r * 0.3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a2110';
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.3, r * 0.62, r * 0.15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath(); ctx.arc(cx + r * 0.72, cy + r * 0.05, r * 0.26, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#d94f30';
    ctx.fillRect(cx - r * 0.62, cy + r * 0.08, r * 1.24, r * 0.14);
  }

  function iconClock(ctx, cx, cy, r, now) {
    ctx.fillStyle = '#f3e5cf';
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = Math.max(2, r * 0.22);
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3a2110'; ctx.lineWidth = Math.max(1, r * 0.09);
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62);
      ctx.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
      ctx.stroke();
    }
    var t = now / 1000;
    var ma = (t % 60) / 60 * Math.PI * 2 - Math.PI / 2;
    var ha = ((t / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#3a2110'; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * r * 0.4, cy + Math.sin(ha) * r * 0.4); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * r * 0.6, cy + Math.sin(ma) * r * 0.6); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#d94f30';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.1, 0, Math.PI * 2); ctx.fill();
  }

  var LABELS = { oil: 'Minyak', coin: 'Koin', key: 'Kunci', gate: 'Gerbang', coffee: 'Warung Kopi', clock: 'Tukang Jam' };

  function drawLandmark(ctx, lm, px, py, cs, state, now, inLight) {
    var cx = px + cs / 2, cy = py + cs / 2, r = cs * 0.34;
    /* soft ground glow so pickups read at thumbnail size */
    var glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cs * 0.55);
    glow.addColorStop(0, 'rgba(255,179,71,0.30)');
    glow.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px, py, cs, cs);
    if (lm.type === 'oil') iconOil(ctx, cx, cy, r);
    else if (lm.type === 'coin') iconCoin(ctx, cx, cy, r, now);
    else if (lm.type === 'key') iconKey(ctx, cx, cy, r);
    else if (lm.type === 'gate') iconGate(ctx, cx, cy, r * 1.15, state.locked && !state.hasKey, now);
    else if (lm.type === 'coffee') iconCoffee(ctx, cx, cy, r, now);
    else if (lm.type === 'clock') iconClock(ctx, cx, cy, r, now);
    if (inLight && cs >= 26) {
      ctx.font = '700 ' + Math.max(9, Math.round(cs * 0.3)) + 'px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(23,16,11,0.85)';
      var label = LABELS[lm.type] || lm.type;
      ctx.strokeText(label, cx, py + cs - 1);
      ctx.fillStyle = '#ffe9bd';
      ctx.fillText(label, cx, py + cs - 1);
    }
  }

  function drawPlayer(ctx, state, px, py, cs, now) {
    var cx = px + cs / 2, cy = py + cs / 2;
    var bob = state.status === 'playing' ? Math.sin(now / 180) * cs * 0.02 : 0;
    var dir = state.player.dir || 'down';
    var dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    var dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    /* shadow */
    ctx.fillStyle = 'rgba(8,5,2,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, py + cs * 0.88, cs * 0.3, cs * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    /* sarong body */
    ctx.fillStyle = '#a63a2a';
    ctx.strokeStyle = 'rgba(40,14,8,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - cs * 0.24, py + cs * 0.86 + bob);
    ctx.quadraticCurveTo(cx - cs * 0.3, cy + cs * 0.05, cx - cs * 0.17, cy - cs * 0.08 + bob);
    ctx.lineTo(cx + cs * 0.17, cy - cs * 0.08 + bob);
    ctx.quadraticCurveTo(cx + cs * 0.3, cy + cs * 0.05, cx + cs * 0.24, py + cs * 0.86 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    /* sarong stripes */
    ctx.strokeStyle = 'rgba(255,217,138,0.55)';
    ctx.lineWidth = Math.max(1, cs * 0.045);
    [-0.12, 0, 0.12].forEach(function (f) {
      ctx.beginPath();
      ctx.moveTo(cx + cs * f, cy + cs * 0.02 + bob);
      ctx.lineTo(cx + cs * f * 1.35, py + cs * 0.84 + bob);
      ctx.stroke();
    });
    /* sash */
    ctx.fillStyle = '#1f5f56';
    ctx.fillRect(cx - cs * 0.2, cy - cs * 0.02 + bob, cs * 0.4, cs * 0.09);
    /* head + peci cap */
    ctx.fillStyle = '#d9a066';
    ctx.beginPath(); ctx.arc(cx, cy - cs * 0.24 + bob, cs * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241609';
    ctx.beginPath();
    ctx.ellipse(cx, cy - cs * 0.36 + bob, cs * 0.18, cs * 0.1, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - cs * 0.18, cy - cs * 0.37 + bob, cs * 0.36, cs * 0.05);
    if (dir !== 'up') {
      ctx.fillStyle = '#241609';
      var ex = dx * cs * 0.05;
      ctx.beginPath(); ctx.arc(cx - cs * 0.06 + ex, cy - cs * 0.23 + bob, Math.max(1, cs * 0.025), 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + cs * 0.06 + ex, cy - cs * 0.23 + bob, Math.max(1, cs * 0.025), 0, Math.PI * 2); ctx.fill();
    }
    /* arm + lantern held toward facing direction */
    var lx = cx + (dx !== 0 ? dx * cs * 0.42 : cs * 0.34);
    var ly = cy + (dy !== 0 ? dy * cs * 0.34 : cs * 0.16) + bob;
    ctx.strokeStyle = '#d9a066';
    ctx.lineWidth = Math.max(2, cs * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + cs * 0.14, cy + cs * 0.02 + bob);
    ctx.lineTo(lx, ly - cs * 0.16);
    ctx.stroke();
    ctx.lineCap = 'butt';
    /* lantern glow */
    var flick = 0.9 + 0.1 * Math.sin(now / 90) * Math.sin(now / 37);
    var lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, cs * 0.85 * flick);
    lg.addColorStop(0, 'rgba(255,201,102,0.85)');
    lg.addColorStop(0.35, 'rgba(255,179,71,0.35)');
    lg.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(lx, ly, cs * 0.85 * flick, 0, Math.PI * 2); ctx.fill();
    /* lantern body */
    ctx.fillStyle = '#5a2d10';
    ctx.fillRect(lx - cs * 0.11, ly - cs * 0.2, cs * 0.22, cs * 0.05);
    ctx.fillRect(lx - cs * 0.11, ly + cs * 0.13, cs * 0.22, cs * 0.05);
    ctx.fillStyle = '#ffcf7a';
    ctx.beginPath(); ctx.roundRect(lx - cs * 0.1, ly - cs * 0.15, cs * 0.2, cs * 0.28, cs * 0.04); ctx.fill();
    ctx.fillStyle = '#fff3d9';
    ctx.beginPath();
    ctx.moveTo(lx, ly - cs * 0.1);
    ctx.quadraticCurveTo(lx + cs * 0.06, ly + cs * 0.02, lx, ly + cs * 0.09);
    ctx.quadraticCurveTo(lx - cs * 0.06, ly + cs * 0.02, lx, ly - cs * 0.1);
    ctx.fill();
    if (state.hasKey) {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = Math.max(1.5, cs * 0.05);
      ctx.beginPath(); ctx.arc(cx - cs * 0.26, cy + cs * 0.1 + bob, cs * 0.07, 0, Math.PI * 2); ctx.stroke();
    }
  }

  PM.Render = {
    cellSize: 0, offsetX: 0, offsetY: 0,

    draw: function (ctx, state) {
      if (!state || !state.grid) return;
      var now = Date.now();
      var w = state.w, h = state.h;
      var cs = Math.max(8, Math.floor(Math.min(W / w, H / h)));
      var ox = Math.round((W - cs * w) / 2);
      var oy = Math.round((H - cs * h) / 2);
      PM.Render.cellSize = cs;
      PM.Render.offsetX = ox;
      PM.Render.offsetY = oy;

      var px = state.player.x, py = state.player.y;
      var oilFrac = state.oilMaxMs > 0 ? state.oilMs / state.oilMaxMs : 1;
      var lowOil = oilFrac < 0.25 && state.status === 'playing';
      var radius = state.radius || 4;
      if (lowOil) radius *= 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(now / 240));
      if (state.status === 'dark') radius = Math.min(radius, 0.9);
      var pcx = ox + (px + 0.5) * cs, pcy = oy + (py + 0.5) * cs;
      var lightR = radius * cs;

      function distTo(x, y) {
        var ddx = x - px, ddy = y - py;
        return Math.sqrt(ddx * ddx + ddy * ddy);
      }

      /* backdrop */
      ctx.fillStyle = '#17100b';
      ctx.fillRect(0, 0, W, H);
      /* string lights around the maze frame */
      ctx.strokeStyle = 'rgba(90,45,16,0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(ox - 5, oy - 5, cs * w + 10, cs * h + 10);
      var bulbColors = ['#ffb347', '#d94f30', '#4d9a5f', '#ffd98a'];
      var step = Math.max(26, cs);
      var bi = 0, bx2, by2;
      for (bx2 = ox; bx2 <= ox + cs * w; bx2 += step, bi++) {
        ctx.fillStyle = bulbColors[bi % 4];
        ctx.beginPath(); ctx.arc(bx2, oy - 5, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(bx2, oy + cs * h + 5, 3, 0, Math.PI * 2); ctx.fill();
      }
      for (by2 = oy; by2 <= oy + cs * h; by2 += step, bi++) {
        ctx.fillStyle = bulbColors[bi % 4];
        ctx.beginPath(); ctx.arc(ox - 5, by2, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ox + cs * w + 5, by2, 3, 0, Math.PI * 2); ctx.fill();
      }

      /* floor + stalls */
      var x, y;
      for (y = 0; y < h; y++) {
        for (x = 0; x < w; x++) {
          var cxp = ox + x * cs, cyp = oy + y * cs;
          var explored = state.explored && state.explored.has(key(x, y));
          var inLight = distTo(x, y) <= radius + 0.6;
          if (state.grid[y][x] === 1) {
            drawStall(ctx, x, y, cxp, cyp, cs, true);
          } else {
            drawFloor(ctx, x, y, cxp, cyp, cs, explored);
            if (explored && !inLight) {
              ctx.fillStyle = 'rgba(23,16,11,0.12)';
              ctx.fillRect(cxp, cyp, cs, cs);
            }
          }
        }
      }

      /* paper lanterns strung over explored alleys */
      for (y = 0; y < h; y++) {
        for (x = 0; x < w; x++) {
          if (state.grid[y][x] !== 0 || cs < 20) continue;
          if (!(state.explored && state.explored.has(key(x, y)))) continue;
          if (hash(x, y, 11) < 0.86) continue;
          var lxp = ox + (x + 0.5) * cs, lyp = oy + y * cs + cs * 0.2;
          ctx.strokeStyle = 'rgba(15,9,4,0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ox + x * cs, oy + y * cs + cs * 0.06);
          ctx.quadraticCurveTo(lxp, oy + y * cs + cs * 0.3, ox + (x + 1) * cs, oy + y * cs + cs * 0.06);
          ctx.stroke();
          var sway = Math.sin(now / 700 + x * 1.7 + y) * cs * 0.03;
          var lcol = ['#d94f30', '#ffb347', '#4d9a5f'][Math.floor(hash(x, y, 12) * 3)];
          ctx.fillStyle = lcol;
          ctx.beginPath();
          ctx.ellipse(lxp + sway, lyp + cs * 0.1, cs * 0.13, cs * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,217,138,0.9)';
          ctx.beginPath(); ctx.arc(lxp + sway, lyp + cs * 0.1, cs * 0.05, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,179,71,0.14)';
          ctx.beginPath(); ctx.arc(lxp + sway, lyp + cs * 0.1, cs * 0.34, 0, Math.PI * 2); ctx.fill();
        }
      }

      /* rope-opened cells: brown rope strung across */
      if (state.ropeOpened) {
        state.ropeOpened.forEach(function (k) {
          var parts = k.split(','), rx = +parts[0], ry = +parts[1];
          var cxp = ox + rx * cs, cyp = oy + ry * cs;
          ctx.strokeStyle = '#8a5a2b';
          ctx.lineWidth = Math.max(2, cs * 0.12);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cxp + cs * 0.05, cyp + cs * 0.3);
          ctx.quadraticCurveTo(cxp + cs * 0.5, cyp + cs * 0.55, cxp + cs * 0.95, cyp + cs * 0.3);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(58,33,16,0.8)';
          ctx.lineWidth = Math.max(1, cs * 0.05);
          for (var i = 1; i < 5; i++) {
            var t = i / 5;
            var qx = cxp + cs * (0.05 + 0.9 * t);
            var qy = cyp + cs * (0.3 + 0.25 * Math.sin(t * Math.PI));
            ctx.beginPath(); ctx.moveTo(qx - cs * 0.05, qy - cs * 0.06); ctx.lineTo(qx + cs * 0.05, qy + cs * 0.06); ctx.stroke();
          }
          ctx.lineCap = 'butt';
        });
      }

      /* chalk X marks */
      if (state.chalk) {
        state.chalk.forEach(function (k) {
          var parts = k.split(','), rx = +parts[0], ry = +parts[1];
          var cxp = ox + rx * cs, cyp = oy + ry * cs;
          ctx.strokeStyle = 'rgba(243,229,207,0.92)';
          ctx.lineWidth = Math.max(2, cs * 0.1);
          ctx.lineCap = 'round';
          var m = cs * 0.26;
          ctx.beginPath();
          ctx.moveTo(cxp + m, cyp + m); ctx.lineTo(cxp + cs - m, cyp + cs - m);
          ctx.moveTo(cxp + cs - m, cyp + m); ctx.lineTo(cxp + m, cyp + cs - m);
          ctx.stroke();
          ctx.lineCap = 'butt';
        });
      }

      /* queued click-path dots */
      var queue = state.pathQueue || state.path || null;
      if (queue && queue.length) {
        ctx.fillStyle = 'rgba(243,229,207,0.85)';
        for (var qi = 0; qi < queue.length; qi++) {
          var q = queue[qi];
          var qx = (typeof q.x === 'number') ? q.x : q[0];
          var qy = (typeof q.y === 'number') ? q.y : q[1];
          ctx.beginPath();
          ctx.arc(ox + (qx + 0.5) * cs, oy + (qy + 0.5) * cs, Math.max(2, cs * 0.09), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* landmarks (gate drawn again after darkness as beacon) */
      var gate = null;
      if (state.landmarks) {
        state.landmarks.forEach(function (lm) {
          if (lm.type === 'gate') { gate = lm; return; }
          if (lm.taken) return;
          var inLight = distTo(lm.x, lm.y) <= radius + 0.6;
          var explored = state.explored && state.explored.has(key(lm.x, lm.y));
          /* glints of stalls tempt through the dark; darkness dims them */
          drawLandmark(ctx, lm, ox + lm.x * cs, oy + lm.y * cs, cs, state, now, inLight);
        });
      }

      /* player under the light pool edge but above floor */
      drawPlayer(ctx, state, ox + px * cs, oy + py * cs, cs, now);

      /* ---- darkness with a soft lantern pool (even-odd hole) ---- */
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(pcx, pcy, Math.max(6, lightR), 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(12,7,3,0.52)';
      ctx.fill('evenodd');
      ctx.restore();
      /* feathered rings at the pool edge */
      var rings = [1.0, 0.92, 0.84];
      var alphas = [0.20, 0.12, 0.06];
      for (var ri = 0; ri < rings.length; ri++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(pcx, pcy, Math.max(6, lightR * rings[ri]), 0, Math.PI * 2, true);
        ctx.fillStyle = 'rgba(12,7,3,' + alphas[ri] + ')';
        ctx.fill('evenodd');
        ctx.restore();
      }
      /* warm amber tint inside the pool */
      var warm = ctx.createRadialGradient(pcx, pcy, 1, pcx, pcy, Math.max(8, lightR));
      warm.addColorStop(0, 'rgba(255,179,71,0.20)');
      warm.addColorStop(0.6, 'rgba(255,157,46,0.10)');
      warm.addColorStop(1, 'rgba(255,157,46,0)');
      ctx.fillStyle = warm;
      ctx.beginPath(); ctx.arc(pcx, pcy, Math.max(8, lightR), 0, Math.PI * 2); ctx.fill();

      /* frozen time tint + clock badge */
      if (state.frozenUntil && now < state.frozenUntil) {
        ctx.fillStyle = 'rgba(174,216,230,0.13)';
        ctx.fillRect(0, 0, W, H);
        iconClock(ctx, pcx + cs * 0.85, pcy - cs * 0.85, cs * 0.3, now);
        ctx.font = '800 ' + Math.max(11, Math.round(cs * 0.34)) + 'px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#dff3fa';
        ctx.fillText(Math.ceil((state.frozenUntil - now) / 1000) + ' dtk', pcx + cs * 1.2, pcy - cs * 0.85);
      }

      /* ---- gate beacon shining through the dark ---- */
      if (gate && !gate.taken) {
        var gx = ox + (gate.x + 0.5) * cs, gy = oy + (gate.y + 0.5) * cs;
        var pulse = 0.5 + 0.5 * Math.sin(now / 420);
        var beam = ctx.createLinearGradient(gx, 0, gx, gy);
        beam.addColorStop(0, 'rgba(255,179,71,0)');
        beam.addColorStop(1, 'rgba(255,179,71,' + (0.34 + pulse * 0.18).toFixed(3) + ')');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(gx - cs * 0.16, 0);
        ctx.lineTo(gx + cs * 0.16, 0);
        ctx.lineTo(gx + cs * 0.62, gy);
        ctx.lineTo(gx - cs * 0.62, gy);
        ctx.closePath(); ctx.fill();
        /* pulsing rings */
        for (var pr = 0; pr < 2; pr++) {
          var ph = ((now / 1400) + pr * 0.5) % 1;
          ctx.strokeStyle = 'rgba(255,179,71,' + ((1 - ph) * 0.75).toFixed(3) + ')';
          ctx.lineWidth = Math.max(1.5, cs * 0.06);
          ctx.beginPath();
          ctx.arc(gx, gy, cs * (0.45 + ph * 1.1), 0, Math.PI * 2);
          ctx.stroke();
        }
        drawLandmark(ctx, gate, ox + gate.x * cs, oy + gate.y * cs, cs, state, now,
          distTo(gate.x, gate.y) <= radius + 0.6);
        /* beacon label always visible */
        ctx.font = '800 ' + Math.max(10, Math.round(cs * 0.34)) + 'px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(23,16,11,0.9)';
        var glab = (state.locked && !state.hasKey) ? 'GERBANG 🔒' : 'GERBANG';
        ctx.strokeText(glab, gx, gy - cs * 0.62);
        ctx.fillStyle = '#ffd98a';
        ctx.fillText(glab, gx, gy - cs * 0.62);
      }

      /* compass arrow toward the gate */
      if (gate && state.compassUntil && now < state.compassUntil) {
        var ang = Math.atan2(gate.y - py, gate.x - px);
        var ax = pcx + Math.cos(ang) * cs * 1.15;
        var ay = pcy + Math.sin(ang) * cs * 1.15;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = '#ffb347';
        ctx.strokeStyle = 'rgba(90,45,16,0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cs * 0.42, 0);
        ctx.lineTo(-cs * 0.26, -cs * 0.24);
        ctx.lineTo(-cs * 0.1, 0);
        ctx.lineTo(-cs * 0.26, cs * 0.24);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        /* dotted guide line */
        ctx.strokeStyle = 'rgba(255,179,71,0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(pcx, pcy);
        ctx.lineTo(ox + (gate.x + 0.5) * cs, oy + (gate.y + 0.5) * cs);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      /* low-oil vignette pulse */
      if (lowOil) {
        var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
        vg.addColorStop(0, 'rgba(120,20,8,0)');
        vg.addColorStop(1, 'rgba(120,20,8,' + (0.16 + 0.14 * Math.sin(now / 240)).toFixed(3) + ')');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      }

      /* sprint speed streaks */
      if (state.sprint && state.status === 'playing') {
        ctx.strokeStyle = 'rgba(255,217,138,0.5)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (var si = 0; si < 5; si++) {
          var sa = hash(si, Math.floor(now / 120), 9) * Math.PI * 2;
          var sr = cs * (0.75 + hash(si, 3, 9) * 0.5);
          ctx.beginPath();
          ctx.moveTo(pcx + Math.cos(sa) * sr, pcy + Math.sin(sa) * sr);
          ctx.lineTo(pcx + Math.cos(sa) * (sr + cs * 0.3), pcy + Math.sin(sa) * (sr + cs * 0.3));
          ctx.stroke();
        }
        ctx.lineCap = 'butt';
      }
    }
  };
})();
