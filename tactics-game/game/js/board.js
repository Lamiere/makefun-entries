// Barisan Bambu — board.js
// Geometri papan + menggambar grid terasering, overlay gerak/serang,
// unit dengan siluet kelas yang beda, dan garis barisan antar tetangga.
'use strict';

BT.view = {
  W: 1280, H: 900,
  boardX: 16, boardY: 104, boardW: 864, boardH: 648,
  panelX: 896, panelW: 368,
  missionRects: [], buttonRects: []
};

// Geometri sel untuk grid aktif (ukuran misi bisa beda-beda).
BT.geom = function () {
  var g = BT.state.grid || { w: 12, h: 9 };
  var cell = Math.floor(Math.min(BT.view.boardW / g.w, BT.view.boardH / g.h));
  return {
    ox: BT.view.boardX + Math.floor((BT.view.boardW - cell * g.w) / 2),
    oy: BT.view.boardY + Math.floor((BT.view.boardH - cell * g.h) / 2),
    cell: cell, w: g.w, h: g.h
  };
};

// Pemetaan klik mouse -> petak (dipakai main.js).
BT.cellFromEvent = function (ev) {
  var canvas = document.getElementById('game');
  if (!canvas) return null;
  var r = canvas.getBoundingClientRect();
  var x = (ev.clientX - r.left) * (BT.view.W / r.width);
  var y = (ev.clientY - r.top) * (BT.view.H / r.height);
  var geom = BT.geom();
  var cx = Math.floor((x - geom.ox) / geom.cell);
  var cy = Math.floor((y - geom.oy) / geom.cell);
  if (cx < 0 || cy < 0 || cx >= geom.w || cy >= geom.h) return null;
  return { x: cx, y: cy };
};

BT.board = (function () {
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = BT.clamp((n >> 16) + amt, 0, 255);
    var g = BT.clamp(((n >> 8) & 255) + amt, 0, 255);
    var b = BT.clamp((n & 255) + amt, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // Tekstur kecil per terrain supaya petak terbaca tanpa menutupi unit.
  function terrainDetail(ctx, key, x, y, cell) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, cell, cell); ctx.clip();
    var i, px, py;
    if (key === 'sawah' || key === 'sungai') {
      ctx.strokeStyle = 'rgba(220,245,255,0.35)'; ctx.lineWidth = 2;
      for (i = 0; i < 3; i++) {
        py = y + cell * (0.28 + i * 0.24);
        ctx.beginPath();
        ctx.moveTo(x + 6, py);
        ctx.quadraticCurveTo(x + cell * 0.5, py - 5, x + cell - 6, py);
        ctx.stroke();
      }
    } else if (key === 'teras') {
      ctx.strokeStyle = 'rgba(30,50,20,0.45)'; ctx.lineWidth = 3;
      for (i = 1; i <= 3; i++) {
        py = y + cell * i / 4;
        ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + cell, py); ctx.stroke();
      }
    } else if (key === 'bambu') {
      for (i = 0; i < 5; i++) {
        px = x + cell * (0.16 + i * 0.17);
        ctx.strokeStyle = i % 2 ? '#3f8a52' : '#57a86b'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(px, y + cell); ctx.lineTo(px + 3, y + 4); ctx.stroke();
        ctx.strokeStyle = 'rgba(20,60,30,0.6)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px - 3, y + cell * 0.55); ctx.lineTo(px + 5, y + cell * 0.55); ctx.stroke();
      }
    } else if (key === 'jembatan') {
      ctx.fillStyle = 'rgba(70,45,20,0.55)';
      for (i = 0; i < 4; i++) ctx.fillRect(x + 4, y + cell * (0.14 + i * 0.22), cell - 8, 4);
    } else if (key === 'gubuk') {
      ctx.fillStyle = '#7a5a36';
      ctx.beginPath();
      ctx.moveTo(x + cell * 0.14, y + cell * 0.48);
      ctx.lineTo(x + cell * 0.5, y + cell * 0.16);
      ctx.lineTo(x + cell * 0.86, y + cell * 0.48);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5d4326';
      ctx.fillRect(x + cell * 0.26, y + cell * 0.48, cell * 0.48, cell * 0.38);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x + cell * 0.44, y + cell * 0.6, cell * 0.12, cell * 0.14);
    } else if (key === 'lumpur') {
      ctx.fillStyle = 'rgba(40,28,16,0.5)';
      [[0.3, 0.35], [0.62, 0.55], [0.42, 0.72]].forEach(function (p) {
        ctx.beginPath();
        ctx.ellipse(x + cell * p[0], y + cell * p[1], cell * 0.16, cell * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (key === 'pematang') {
      ctx.strokeStyle = 'rgba(60,48,20,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y + cell * 0.5); ctx.lineTo(x + cell, y + cell * 0.5); ctx.stroke();
    }
    ctx.restore();
  }

  function drawTerrain(ctx, geom) {
    var st = BT.state;
    for (var y = 0; y < geom.h; y++) {
      for (var x = 0; x < geom.w; x++) {
        var key = BT.tileAt(x, y);
        var t = BT.TERRAIN[key];
        var px = geom.ox + x * geom.cell, py = geom.oy + y * geom.cell;
        // Papan catur halus: baris teras bergantian terang/gelap.
        ctx.fillStyle = shade(t.color, ((x + y) % 2 === 0) ? 7 : -7);
        ctx.fillRect(px, py, geom.cell, geom.cell);
        terrainDetail(ctx, key, px, py, geom.cell);
        ctx.strokeStyle = 'rgba(10,26,18,0.35)'; ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, geom.cell - 1, geom.cell - 1);
      }
    }
    ctx.strokeStyle = '#c9a959'; ctx.lineWidth = 3;
    ctx.strokeRect(geom.ox - 1.5, geom.oy - 1.5, geom.cell * geom.w + 3, geom.cell * geom.h + 3);
  }

  // Overlay transparan: gerak biru, serang merah — papan tetap terlihat.
  function drawOverlays(ctx, geom) {
    var st = BT.state;
    st.moveTiles.forEach(function (m) {
      var px = geom.ox + m.x * geom.cell, py = geom.oy + m.y * geom.cell;
      ctx.fillStyle = 'rgba(66,135,245,0.34)';
      ctx.fillRect(px + 2, py + 2, geom.cell - 4, geom.cell - 4);
      ctx.strokeStyle = 'rgba(140,190,255,0.9)'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, geom.cell - 4, geom.cell - 4);
      ctx.fillStyle = 'rgba(230,242,255,0.95)';
      ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText(String(m.cost), px + 6, py + 17);
    });
    st.attackTiles.forEach(function (a) {
      var px = geom.ox + a.x * geom.cell, py = geom.oy + a.y * geom.cell;
      ctx.fillStyle = 'rgba(230,57,70,0.30)';
      ctx.fillRect(px + 2, py + 2, geom.cell - 4, geom.cell - 4);
      ctx.strokeStyle = 'rgba(255,120,130,0.9)'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, geom.cell - 4, geom.cell - 4);
    });
  }

  // Garis emas penghubung tetangga sebaris: barisan terlihat sekilas.
  function drawFormationLinks(ctx, geom) {
    var st = BT.state;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    st.units.forEach(function (u) {
      if (!u.alive) return;
      var right = BT.unitAt(u.x + 1, u.y);
      if (right && right.side === u.side) {
        var y = geom.oy + (u.y + 0.5) * geom.cell;
        ctx.beginPath();
        ctx.moveTo(geom.ox + (u.x + 0.5) * geom.cell, y);
        ctx.lineTo(geom.ox + (right.x + 0.5) * geom.cell, y);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  // Siluet kelas: badan + senjata khas, warna dari hue unit.
  function drawSilhouette(ctx, u, cx, cy, s) {
    var body = 'hsl(' + u.hue + ',55%,' + (u.side === 'player' ? 52 : 38) + '%)';
    var dark = 'hsl(' + u.hue + ',60%,26%)';
    ctx.lineCap = 'round';
    // Badan
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.30, cy + s * 0.42);
    ctx.quadraticCurveTo(cx - s * 0.34, cy - s * 0.05, cx - s * 0.16, cy - s * 0.22);
    ctx.lineTo(cx + s * 0.16, cy - s * 0.22);
    ctx.quadraticCurveTo(cx + s * 0.34, cy - s * 0.05, cx + s * 0.30, cy + s * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
    // Kepala
    ctx.fillStyle = '#e8c39e';
    ctx.beginPath(); ctx.arc(cx, cy - s * 0.34, s * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.stroke();
    // Senjata / penanda kelas
    ctx.strokeStyle = dark; ctx.fillStyle = dark; ctx.lineWidth = Math.max(2.5, s * 0.06);
    var sil = u.silhouette;
    function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(cx + x1 * s, cy + y1 * s); ctx.lineTo(cx + x2 * s, cy + y2 * s); ctx.stroke(); }
    if (sil === 'spear' || sil === 'lancer' || sil === 'guard') {
      line(0.34, 0.45, 0.42, -0.72);
      ctx.beginPath();
      ctx.moveTo(cx + 0.42 * s, cy - 0.92 * s);
      ctx.lineTo(cx + 0.34 * s, cy - 0.68 * s);
      ctx.lineTo(cx + 0.50 * s, cy - 0.68 * s);
      ctx.closePath(); ctx.fillStyle = '#d9d9d9'; ctx.fill();
    } else if (sil === 'shield') {
      ctx.fillStyle = 'hsl(' + u.hue + ',45%,34%)';
      ctx.beginPath();
      ctx.moveTo(cx + 0.08 * s, cy - 0.30 * s);
      ctx.lineTo(cx + 0.52 * s, cy - 0.22 * s);
      ctx.lineTo(cx + 0.48 * s, cy + 0.28 * s);
      ctx.quadraticCurveTo(cx + 0.30 * s, cy + 0.48 * s, cx + 0.12 * s, cy + 0.30 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (sil === 'bow' || sil === 'hunter' || sil === 'fogbow') {
      ctx.beginPath(); ctx.arc(cx + 0.30 * s, cy - 0.05 * s, s * 0.42, -1.25, 1.25); ctx.stroke();
      line(0.30 + 0.42 * Math.cos(-1.25), -0.05 + 0.42 * Math.sin(-1.25),
           0.30 + 0.42 * Math.cos(1.25), -0.05 + 0.42 * Math.sin(1.25));
    } else if (sil === 'sword' || sil === 'raider' || sil === 'thief') {
      line(0.26, 0.18, 0.62, -0.52);
      ctx.strokeStyle = '#d9d9d9'; ctx.lineWidth = Math.max(2, s * 0.045);
      line(0.34, 0.02, 0.66, -0.60);
    } else if (sil === 'healer' || sil === 'shaman' || sil === 'fogshaman') {
      line(0.38, 0.45, 0.38, -0.55);
      ctx.fillStyle = sil === 'healer' ? '#8ce99a' : '#c77dff';
      ctx.beginPath(); ctx.arc(cx + 0.38 * s, cy - 0.64 * s, s * 0.13, 0, Math.PI * 2); ctx.fill();
      if (sil === 'healer') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - s * 0.05, cy - s * 0.12, s * 0.10, s * 0.34);
        ctx.fillRect(cx - s * 0.17, cy, s * 0.34, s * 0.10);
      }
    } else if (sil === 'drummer') {
      ctx.fillStyle = '#a9805a';
      ctx.beginPath(); ctx.ellipse(cx + 0.1 * s, cy + 0.22 * s, s * 0.34, s * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      line(-0.3, -0.3, -0.05, 0.05); line(0.45, -0.35, 0.25, 0.02);
    } else if (sil === 'chief') {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(cx - 0.2 * s, cy - 0.48 * s);
      ctx.lineTo(cx - 0.2 * s, cy - 0.68 * s); ctx.lineTo(cx - 0.07 * s, cy - 0.55 * s);
      ctx.lineTo(cx, cy - 0.74 * s); ctx.lineTo(cx + 0.07 * s, cy - 0.55 * s);
      ctx.lineTo(cx + 0.2 * s, cy - 0.68 * s); ctx.lineTo(cx + 0.2 * s, cy - 0.48 * s);
      ctx.closePath(); ctx.fill();
      line(0.34, 0.45, 0.42, -0.6);
    } else if (sil === 'blowgun') {
      ctx.lineWidth = Math.max(3, s * 0.07);
      line(0.05, -0.3, 0.72, -0.42);
    } else if (sil === 'torch') {
      line(0.36, 0.4, 0.42, -0.35);
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(cx + 0.42 * s, cy - 0.72 * s);
      ctx.quadraticCurveTo(cx + 0.60 * s, cy - 0.45 * s, cx + 0.42 * s, cy - 0.32 * s);
      ctx.quadraticCurveTo(cx + 0.26 * s, cy - 0.45 * s, cx + 0.42 * s, cy - 0.72 * s);
      ctx.fill();
    } else if (sil === 'rider' || sil === 'hound') {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(cx, cy + 0.42 * s, s * 0.46, s * 0.20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 0.48 * s, cy + 0.24 * s, s * 0.16, 0, Math.PI * 2); ctx.fill();
      line(0.3, 0.1, 0.55, -0.5);
    } else if (sil === 'giant') {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(cx, cy + 0.05 * s, s * 0.44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      line(-0.45, 0.3, -0.62, -0.35); line(0.45, 0.3, 0.62, -0.35);
    } else if (sil === 'wraith' || sil === 'shadow' || sil === 'scout' || sil === 'farmer') {
      // Tudung / caping petani
      ctx.fillStyle = sil === 'farmer' ? '#d9b36c' : dark;
      ctx.beginPath();
      ctx.moveTo(cx - 0.42 * s, cy - 0.30 * s);
      ctx.lineTo(cx, cy - 0.62 * s);
      ctx.lineTo(cx + 0.42 * s, cy - 0.30 * s);
      ctx.closePath(); ctx.fill();
      if (sil === 'farmer') line(0.3, 0.42, 0.55, -0.2);
      if (sil === 'scout') line(0.3, 0.3, 0.6, -0.35);
    }
  }

  function drawUnits(ctx, geom) {
    var st = BT.state;
    st.units.forEach(function (u) {
      if (!u.alive) return;
      var cx = geom.ox + (u.x + 0.5) * geom.cell;
      var cy = geom.oy + (u.y + 0.5) * geom.cell;
      var s = geom.cell * 0.92;
      ctx.save();
      if (u.side === 'player' && u.acted) ctx.globalAlpha = 0.55;
      // Alas pihak: hijau desa, merah perampok.
      ctx.fillStyle = u.side === 'player' ? 'rgba(46,160,90,0.85)' : 'rgba(190,40,55,0.88)';
      ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.44, s * 0.40, s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(8,20,14,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      drawSilhouette(ctx, u, cx, cy, s);
      ctx.restore();
      // Bar HP
      var w = geom.cell * 0.78, h = 7;
      var bx = cx - w / 2, by = cy + s * 0.52;
      ctx.fillStyle = 'rgba(8,20,14,0.8)'; ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
      var frac = BT.clamp(u.hp / u.maxHp, 0, 1);
      ctx.fillStyle = frac > 0.5 ? '#51cf66' : (frac > 0.25 ? '#ffd166' : '#ff6b6b');
      ctx.fillRect(bx, by, w * frac, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(u.hp + '/' + u.maxHp, cx, by + h + 11);
      // Bintang pangkat unit desa (form pangkat 1-3).
      if (u.side === 'player' && u.formId !== null && BT.FORMS[u.formId]) {
        var rank = BT.FORMS[u.formId].rank || 1;
        ctx.fillStyle = '#ffd166';
        ctx.font = '11px Georgia, serif';
        ctx.fillText('★'.repeat(rank), cx, by - 4);
      }
      // Terpilih: cincin emas berdenyut.
      if (st.selectedId === u.id) {
        var pulse = 2 + Math.sin(performance.now() / 180) * 1.2;
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = pulse + 1.5;
        ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.44, s * 0.48, s * 0.17, 0, 0, Math.PI * 2); ctx.stroke();
      }
    });
  }

  // Garis bidik penyerang -> pembela saat preview tampil.
  function drawPreviewLine(ctx, geom) {
    var p = BT.state.preview;
    if (!p) return;
    var a = BT.unitById(p.attackerId), d = BT.unitById(p.defenderId);
    if (!a || !d) return;
    var ax = geom.ox + (a.x + 0.5) * geom.cell, ay = geom.oy + (a.y + 0.5) * geom.cell;
    var dx = geom.ox + (d.x + 0.5) * geom.cell, dy = geom.oy + (d.y + 0.5) * geom.cell;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(dx, dy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ff5964'; ctx.lineWidth = 3;
    ctx.strokeRect(geom.ox + d.x * geom.cell + 3, geom.oy + d.y * geom.cell + 3,
                   geom.cell - 6, geom.cell - 6);
    ctx.restore();
  }

  function drawCursor(ctx, geom) {
    var c = BT.state.cursor;
    var px = geom.ox + c.x * geom.cell, py = geom.oy + c.y * geom.cell;
    var L = geom.cell * 0.30;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    [[px, py, 1, 1], [px + geom.cell, py, -1, 1],
     [px, py + geom.cell, 1, -1], [px + geom.cell, py + geom.cell, -1, -1]
    ].forEach(function (k) {
      ctx.beginPath();
      ctx.moveTo(k[0] + k[2] * L, k[1]); ctx.lineTo(k[0], k[1]); ctx.lineTo(k[0], k[1] + k[3] * L);
      ctx.stroke();
    });
  }

  function draw(ctx) {
    var geom = BT.geom();
    drawTerrain(ctx, geom);
    drawOverlays(ctx, geom);
    drawFormationLinks(ctx, geom);
    drawUnits(ctx, geom);
    drawPreviewLine(ctx, geom);
    drawCursor(ctx, geom);
    return geom;
  }

  return { draw: draw };
})();
