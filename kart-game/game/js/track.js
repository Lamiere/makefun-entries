/* Roda Copot — gambar trek pasar malam: tanah hijau gelap, aspal arang,
   kerb merah-putih, lampion amber berjajar, tenda pasar, pohon,
   shortcut tanah, boost pad, kotak item, genangan oli, zona pit. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util;
  /* effects.js dimuat setelah track.js: ambil roundRect saat dipakai. */
  function rr(ctx, x, y, w, h, r) { return RC.Effects.roundRect(ctx, x, y, w, h, r); }

  var TENT_COLORS = ['#c0392b', '#e4572e', '#2a9d8f', '#f2c14e', '#ef476f', '#457b9d', '#bc4749'];
  var decorCache = {};

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* Dekorasi deterministik per trek: posisi yang cukup jauh dari aspal. */
  function decorFor(track) {
    if (decorCache[track.id]) return decorCache[track.id];
    var rand = U.rng(hash(track.id));
    var items = [];
    var tries = 0;
    while (items.length < 34 && tries < 420) {
      tries++;
      var x = 46 + rand() * (RC.Config.W - 92);
      var y = 92 + rand() * (RC.Config.H - 150);
      var near = RC.Physics.nearestOnTrack(track, x, y);
      if (near.dist < track.width / 2 + 52) continue;
      var sc = RC.Physics.distToPolyline(track.shortcut.points, x, y);
      if (sc < 62) continue;
      var pit = track.pit;
      if (x > pit.x - 46 && x < pit.x + pit.w + 46 && y > pit.y - 46 && y < pit.y + pit.h + 46) continue;
      var ok = true;
      for (var i = 0; i < items.length; i++) {
        if (U.dist(x, y, items[i].x, items[i].y) < 74) { ok = false; break; }
      }
      if (!ok) continue;
      var kind = rand();
      items.push({
        x: x, y: y,
        kind: kind < 0.46 ? 'tent' : (kind < 0.78 ? 'tree' : 'stall'),
        color: TENT_COLORS[Math.floor(rand() * TENT_COLORS.length) % TENT_COLORS.length],
        s: 0.8 + rand() * 0.55,
        rot: (rand() - 0.5) * 0.7
      });
    }
    /* Petak tanah mottled untuk tekstur. */
    var patches = [];
    for (var j = 0; j < 46; j++) {
      patches.push({
        x: rand() * RC.Config.W, y: 70 + rand() * (RC.Config.H - 70),
        r: 24 + rand() * 58, light: rand() < 0.5
      });
    }
    decorCache[track.id] = { items: items, patches: patches };
    return decorCache[track.id];
  }

  function pathPoints(ctx, points, close) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    if (close) ctx.closePath();
  }

  function strokeTrack(ctx, track, width, style, dash, dashOffset) {
    ctx.save();
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    /* Cap bulat pada stroke sangat lebar menutup celah dash kerb. */
    ctx.lineCap = (dash && width > 20) ? 'butt' : 'round';
    if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = dashOffset || 0; }
    pathPoints(ctx, track.points, true);
    ctx.stroke();
    ctx.restore();
  }

  function drawGround(ctx, track) {
    var pal = track.palette || {};
    ctx.fillStyle = pal.ground || '#173d2c';
    ctx.fillRect(0, 0, RC.Config.W, RC.Config.H);
    var decor = decorFor(track);
    decor.patches.forEach(function (p) {
      ctx.globalAlpha = p.light ? 0.06 : 0.09;
      ctx.fillStyle = p.light ? '#f2c14e' : '#000000';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0.4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    /* Rumput/kerikil titik-titik halus. */
    ctx.fillStyle = 'rgba(247,236,210,0.10)';
    for (var i = 0; i < 130; i++) {
      var x = (i * 197) % RC.Config.W;
      var y = 76 + ((i * 149) % (RC.Config.H - 90));
      ctx.fillRect(x, y, 3, 3);
    }
  }

  function drawTent(ctx, d, time) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.scale(d.s, d.s);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(4, 16, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
    /* Badan tenda + atap segitiga bergaris. */
    ctx.fillStyle = '#f0e2c4';
    ctx.fillRect(-28, -2, 56, 20);
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(-34, -2); ctx.lineTo(0, -30); ctx.lineTo(34, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(247,236,210,0.92)';
    ctx.beginPath();
    ctx.moveTo(-17, -16); ctx.lineTo(0, -30); ctx.lineTo(17, -16);
    ctx.lineTo(8, -2); ctx.lineTo(-8, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(-3, -38, 6, 10);
    /* Lampu gantung di tepi atap. */
    for (var i = -3; i <= 3; i++) {
      var lx = i * 9, ly = -2 + Math.abs(i) * 1.6;
      ctx.fillStyle = (Math.floor(time * 2 + i + d.x) % 2 === 0) ? '#ffd166' : '#ffb703';
      ctx.beginPath(); ctx.arc(lx, ly + 4, 3.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawStall(ctx, d, time) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.scale(d.s, d.s);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(3, 15, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-26, 2, 52, 15);           /* gerobak */
    ctx.fillStyle = '#191919';
    ctx.beginPath(); ctx.arc(-16, 19, 6, 0, Math.PI * 2); ctx.arc(16, 19, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.color;                 /* payung gerobak */
    ctx.beginPath(); ctx.arc(0, 2, 30, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(247,236,210,0.9)';
    ctx.beginPath(); ctx.arc(0, 2, 17, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -30, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTree(ctx, d) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(d.s, d.s);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(5, 12, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(-3, 0, 6, 15);
    var blobs = [[0, -16, 24], [-17, -6, 17], [17, -7, 18], [0, -2, 19]];
    blobs.forEach(function (b, i) {
      ctx.fillStyle = i % 2 ? '#1f5138' : '#276647';
      ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,209,102,0.85)';
    [[-12, -18], [9, -24], [14, -4], [-6, -6]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 2.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawDecor(ctx, track, time) {
    decorFor(track).items.forEach(function (d) {
      if (d.kind === 'tent') drawTent(ctx, d, time);
      else if (d.kind === 'stall') drawStall(ctx, d, time);
      else drawTree(ctx, d);
    });
  }

  /* Lampion berjajar mengikuti trek, bergantian sisi. */
  function drawLanterns(ctx, track, time) {
    var n = 44;
    for (var i = 0; i < n; i++) {
      var f = i / n;
      var p = RC.pointAt(track, f);
      var side = i % 2 === 0 ? 1 : -1;
      var off = track.width / 2 + 27;
      var x = p.x - Math.sin(p.angle) * off * side;
      var y = p.y + Math.cos(p.angle) * off * side;
      if (x < 18 || x > RC.Config.W - 18 || y < 76 || y > RC.Config.H - 18) continue;
      var flick = 0.82 + 0.18 * Math.sin(time * 5 + i * 1.7);
      ctx.save();
      ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y - 8); ctx.stroke();
      ctx.globalAlpha = 0.20 * flick;
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.arc(x, y - 12, 17, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = i % 4 === 0 ? '#e4572e' : '#ffb703';
      ctx.beginPath(); ctx.ellipse(x, y - 12, 7.5, 9.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,40,10,0.75)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(x, y - 12, 4, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(x, y - 14, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawShortcut(ctx, track, time) {
    var sc = track.shortcut;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* Jalur tanah: cokelat terang, lebih sempit dari aspal. */
    ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 58;
    pathPoints(ctx, sc.points, false); ctx.stroke();
    ctx.strokeStyle = '#a37c50'; ctx.lineWidth = 44;
    pathPoints(ctx, sc.points, false); ctx.stroke();
    ctx.strokeStyle = 'rgba(247,236,210,0.55)'; ctx.lineWidth = 3;
    ctx.setLineDash([10, 12]); ctx.lineDashOffset = -time * 30;
    pathPoints(ctx, sc.points, false); ctx.stroke();
    ctx.setLineDash([]);
    /* Kerikil. */
    ctx.fillStyle = 'rgba(60,40,20,0.5)';
    for (var i = 0; i < 26; i++) {
      var t = i / 25;
      var seg = Math.min(2, Math.floor(t * 3));
      var lt = t * 3 - seg;
      var a = sc.points[seg], b = sc.points[seg + 1];
      var x = U.lerp(a[0], b[0], lt) + Math.sin(i * 7.3) * 15;
      var y = U.lerp(a[1], b[1], lt) + Math.cos(i * 5.1) * 13;
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    /* Papan nama shortcut di pintu masuk. */
    var entry = sc.points[0];
    ctx.font = "bold 16px 'Trebuchet MS', Verdana, sans-serif";
    var label = 'SHORTCUT';
    var w = ctx.measureText(label).width + 20;
    ctx.fillStyle = '#2a1a08';
    rr(ctx, entry[0] - w / 2, entry[1] - 52, w, 28, 7); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2;
    rr(ctx, entry[0] - w / 2, entry[1] - 52, w, 28, 7); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, entry[0], entry[1] - 37);
    ctx.restore();
  }

  function drawPitZone(ctx, track, time, active) {
    var pit = track.pit;
    ctx.save();
    ctx.fillStyle = active ? '#4a3a16' : '#2e3a30';
    rr(ctx, pit.x, pit.y, pit.w, pit.h, 10); ctx.fill();
    /* Garis miring kuning-hitam di tepi. */
    ctx.save();
    rr(ctx, pit.x, pit.y, pit.w, pit.h, 10); ctx.clip();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 9;
    for (var x = pit.x - pit.h; x < pit.x + pit.w + pit.h; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, pit.y + pit.h + 6);
      ctx.lineTo(x + pit.h, pit.y - 6);
      ctx.stroke();
    }
    ctx.fillStyle = active ? 'rgba(42,26,8,0.82)' : 'rgba(16,26,20,0.86)';
    rr(ctx, pit.x + 13, pit.y + 13, pit.w - 26, pit.h - 26, 8); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3;
    rr(ctx, pit.x, pit.y, pit.w, pit.h, 10); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = "bold 34px Georgia, 'Times New Roman', serif";
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PIT', pit.x + pit.w / 2, pit.y + pit.h / 2 - 4);
    ctx.font = "bold 14px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillStyle = '#f7ecd2';
    ctx.fillText('pasang roda di sini', pit.x + pit.w / 2, pit.y + pit.h / 2 + 20);
    ctx.restore();
  }

  function drawStartLine(ctx, track) {
    var p = RC.pointAt(track, 0);
    var half = track.width / 2 - 4;
    var rx = -Math.sin(p.angle), ry = Math.cos(p.angle);
    var fx = Math.cos(p.angle), fy = Math.sin(p.angle);
    var cols = 8, rows = 3, cellW = (half * 2) / cols, cellH = 11;
    ctx.save();
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var lat = -half + c * cellW;
        var lon = (r - 1) * cellH;
        var cx = p.x + rx * (lat + cellW / 2) + fx * lon;
        var cy = p.y + ry * (lat + cellW / 2) + fy * lon;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(p.angle);
        ctx.fillStyle = (r + c) % 2 ? '#16181c' : '#f7ecd2';
        ctx.fillRect(-cellH / 2, -cellW / 2, cellH, cellW);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawBoostPads(ctx, track, time) {
    track.boostPads.forEach(function (pad, i) {
      var x = pad[0], y = pad[1], angle = pad[2];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      var pulse = 0.75 + 0.25 * Math.sin(time * 6 + i * 2);
      ctx.globalAlpha = 0.30 * pulse;
      ctx.fillStyle = '#ffb703';
      rr(ctx, -30, -27, 60, 54, 10); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#8a4b12';
      rr(ctx, -26, -23, 52, 46, 8); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      rr(ctx, -26, -23, 52, 46, 8); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      [-13, 4].forEach(function (ox) {
        ctx.beginPath();
        ctx.moveTo(ox + 12, 0); ctx.lineTo(ox - 6, -15); ctx.lineTo(ox - 6, -5);
        ctx.lineTo(ox - 12, -5); ctx.lineTo(ox - 12, 5); ctx.lineTo(ox - 6, 5);
        ctx.lineTo(ox - 6, 15); ctx.closePath(); ctx.fill();
      });
      ctx.restore();
    });
  }

  /* Kotak item: terbaca sebelum kena — kotak amber berputar + tanda tanya. */
  function drawItemBoxes(ctx, race, time) {
    if (!race || !race.itemBoxes) return;
    race.itemBoxes.forEach(function (box, i) {
      if (box.taken) {
        ctx.save();
        ctx.globalAlpha = 0.30;
        ctx.strokeStyle = '#f7ecd2'; ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        rr(ctx, box.x - 15, box.y - 15, 30, 30, 6); ctx.stroke();
        ctx.restore();
        return;
      }
      var bob = Math.sin(time * 3.4 + i * 1.3) * 3;
      ctx.save();
      ctx.translate(box.x, box.y + bob);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(2, 18 - bob, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(Math.sin(time * 2.2 + i) * 0.22);
      ctx.globalAlpha = 0.28 + 0.12 * Math.sin(time * 5 + i);
      ctx.fillStyle = '#ffb703';
      rr(ctx, -24, -24, 48, 48, 10); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#b96a12';
      rr(ctx, -18, -18, 36, 36, 7); ctx.fill();
      ctx.fillStyle = '#f2c14e';
      rr(ctx, -18, -18, 36, 15, 7); ctx.fill();
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2.5;
      rr(ctx, -18, -18, 36, 36, 7); ctx.stroke();
      ctx.fillStyle = '#2a1a08';
      ctx.font = "bold 27px Georgia, 'Times New Roman', serif";
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 2);
      ctx.restore();
    });
  }

  function drawHazards(ctx, race, time) {
    if (!race || !race.hazards) return;
    race.hazards.forEach(function (h) {
      if (h.kind !== 'oil') return;
      var fade = h.ttl ? U.clamp((h.ttl - (h.t || 0)) / 2, 0.25, 1) : 1;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.globalAlpha = 0.88 * fade;
      ctx.fillStyle = '#101216';
      ctx.beginPath();
      ctx.ellipse(0, 0, h.r, h.r * 0.72, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(h.r * 0.55, h.r * 0.3, h.r * 0.5, h.r * 0.34, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.55 * fade;
      ctx.strokeStyle = '#7fb3c8'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-h.r * 0.25, -h.r * 0.22, h.r * 0.45, h.r * 0.2, -0.5, Math.PI * 1.05, Math.PI * 1.75);
      ctx.stroke();
      ctx.fillStyle = '#cfe8ef';
      ctx.beginPath(); ctx.arc(-h.r * 0.4, -h.r * 0.3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  /* Gambar trek lengkap (tanpa kart). race boleh null untuk menu. */
  function draw(ctx, track, race, time, opts) {
    opts = opts || {};
    var pal = track.palette || {};
    drawGround(ctx, track);
    if (!opts.bare) drawDecor(ctx, track, time);
    drawShortcut(ctx, track, time);
    /* Kerb merah-putih: dua stroke lebar, aspal menutup tengahnya. */
    strokeTrack(ctx, track, track.width + 27, '#c0392b');
    strokeTrack(ctx, track, track.width + 27, '#f7ecd2', [42, 42], 0);
    strokeTrack(ctx, track, track.width, pal.asphalt || '#3b3f46');
    strokeTrack(ctx, track, track.width - 26, 'rgba(255,255,255,0.045)');
    strokeTrack(ctx, track, track.width - 62, 'rgba(0,0,0,0.10)');
    /* Garis tepi dalam warna aksen tempat. */
    strokeTrack(ctx, track, track.width - 4, 'rgba(0,0,0,0)');
    /* Garis tengah putus-putus. */
    strokeTrack(ctx, track, 5, 'rgba(247,236,210,0.72)', [26, 30], -time * 0);
    drawStartLine(ctx, track);
    drawBoostPads(ctx, track, time);
    drawPitZone(ctx, track, time, !!(race && race.screen === 'pit'));
    drawHazards(ctx, race, time);
    drawItemBoxes(ctx, race, time);
    if (!opts.bare) drawLanterns(ctx, track, time);
  }

  /* Mini-map trek untuk menu/piala. */
  function drawMini(ctx, track, x, y, w, h, opts) {
    opts = opts || {};
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    track.points.forEach(function (p) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    });
    var s = Math.min(w / (maxX - minX), h / (maxY - minY));
    var ox = x + (w - (maxX - minX) * s) / 2;
    var oy = y + (h - (maxY - minY) * s) / 2;
    function map(p) { return [ox + (p[0] - minX) * s, oy + (p[1] - minY) * s]; }
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = Math.max(7, track.width * s + 3);
    ctx.beginPath();
    track.points.forEach(function (p, i) {
      var m = map(p);
      if (i === 0) ctx.moveTo(m[0], m[1]); else ctx.lineTo(m[0], m[1]);
    });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = (track.palette && track.palette.asphalt) || '#3b3f46';
    ctx.lineWidth = Math.max(5, track.width * s);
    ctx.beginPath();
    track.points.forEach(function (p, i) {
      var m = map(p);
      if (i === 0) ctx.moveTo(m[0], m[1]); else ctx.lineTo(m[0], m[1]);
    });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(247,236,210,0.8)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    track.points.forEach(function (p, i) {
      var m = map(p);
      if (i === 0) ctx.moveTo(m[0], m[1]); else ctx.lineTo(m[0], m[1]);
    });
    ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);
    var start = map(track.points[0]);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(start[0], start[1], 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a1a08'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(start[0], start[1], 4.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  RC.TrackDraw = {
    draw: draw,
    drawMini: drawMini,
    drawLanterns: drawLanterns,
    drawItemBoxes: drawItemBoxes,
    drawHazards: drawHazards
  };
})();
