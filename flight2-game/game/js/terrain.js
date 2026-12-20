// Terrain Punggung Angin: kamera chase + proyeksi perspektif, mesh
// pegunungan (lembah hijau, hutan, batu, puncak salju), desa berlandasan,
// awan cap di puncak hadap angin dan pita kabut di sisi lee — garis
// lift terlihat dari jauh. Satu gaya hangat alpin, tanpa gradien ungu.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util;

  var cam = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1, rx: 1, ry: 0, rz: 0,
              ux: 0, uy: 1, uz: 0, focal: 800, W: 1280, H: 900,
              headRad: 0, shakeX: 0, shakeY: 0 };

  var PALETTES = {
    clear: { skyTop: '#7fb2d9', skyMid: '#cfe3ee', horizon: '#f6dfae',
             sun: '#fff3c4', light: 1.0, haze: 0.000055, fog: 0 },
    fog:   { skyTop: '#9db3ba', skyMid: '#c3cfd2', horizon: '#e8e2d2',
             sun: '#f2ead2', light: 0.82, haze: 0.00016, fog: 0.55 },
    night: { skyTop: '#16283e', skyMid: '#27435e', horizon: '#5d6d7d',
             sun: '#e8ecf2', light: 0.42, haze: 0.00009, fog: 0.15 },
    storm: { skyTop: '#5d6b74', skyMid: '#8b979c', horizon: '#c9c4ae',
             sun: '#e6dfc8', light: 0.66, haze: 0.00013, fog: 0.35 }
  };

  function palette(weather) { return PALETTES[weather] || PALETTES.clear; }

  function mixHex(a, b, t) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
    var g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
    var bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function shade(hex, f) {
    var p = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.round(((p >> 16) & 255) * f));
    var g = Math.min(255, Math.round(((p >> 8) & 255) * f));
    var b = Math.min(255, Math.round((p & 255) * f));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // Kamera di belakang-atas pesawat, sebagian mengikuti bank.
  function setCamera(state, W, H) {
    var s = state.plane;
    cam.W = W; cam.H = H; cam.focal = H * 0.98;
    if (!s) { // menu: kamera melayang di atas wilayah pertama
      var reg = PUT.World.regions[0];
      s = { x: reg.cx, z: reg.cz + 5200, y: reg.baseAltM + 1500,
            headingDeg: reg.axisDeg, pitchDeg: -6, bankDeg: 0 };
    }
    var h = U.deg2rad(s.headingDeg);
    cam.headRad = h;
    var fx = Math.sin(h), fz = -Math.cos(h);
    var rx = Math.cos(h), rz = Math.sin(h);
    cam.x = s.x - fx * 36;
    cam.z = s.z - fz * 36;
    cam.y = s.y + 12.5;
    var pitch = U.deg2rad((s.pitchDeg || 0) * 0.55 - 4);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    cam.fx = fx * cp; cam.fy = sp; cam.fz = fz * cp;
    // right/up diputar roll kamera (bank pesawat * 0.5, berlawanan tanda
    // agar dunia miring saat pesawat bank).
    var roll = U.deg2rad(-(s.bankDeg || 0) * 0.5);
    var cr = Math.cos(roll), sr = Math.sin(roll);
    // basis tanpa roll: right=(rx,0,rz), up=cross(right,fwd)
    var ux = rz * cam.fy - 0 * cam.fz; // cross((rx,0,rz), f) komponen:
    ux = 0 * cam.fz - rz * cam.fy;
    var uy = rz * cam.fx - rx * cam.fz;
    var uz = rx * cam.fy - 0 * cam.fx;
    var ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    cam.rx = rx * cr + ux * sr; cam.ry = 0 * cr + uy * sr; cam.rz = rz * cr + uz * sr;
    cam.ux = ux * cr - rx * sr; cam.uy = uy * cr; cam.uz = uz * cr - rz * sr;
    return cam;
  }

  function project(x, y, z) {
    var dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    var cz = dx * cam.fx + dy * cam.fy + dz * cam.fz;
    if (cz < 3) return null;
    var cx = dx * cam.rx + dy * cam.ry + dz * cam.rz;
    var cy = dx * cam.ux + dy * cam.uy + dz * cam.uz;
    return {
      x: cam.W / 2 + (cx / cz) * cam.focal + cam.shakeX,
      y: cam.H / 2 - (cy / cz) * cam.focal + cam.shakeY,
      depth: cz, scale: cam.focal / cz
    };
  }

  function drawSky(ctx, state, W, H) {
    var pal = palette(state.weather);
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    g.addColorStop(0, pal.skyTop);
    g.addColorStop(0.55, pal.skyMid);
    g.addColorStop(1, pal.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Matahari/bulan rendah di timur laut.
    var s = state.plane;
    var bx = s ? s.x : 0, bz = s ? s.z : 0, by = s ? s.y : 1500;
    var sun = project(bx + 9000, by + 2600, bz - 11000);
    if (sun) {
      ctx.fillStyle = pal.sun;
      ctx.globalAlpha = state.weather === 'night' ? 0.95 : 0.9;
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, state.weather === 'night' ? 26 : 40, 0, 6.284);
      ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(sun.x, sun.y, 78, 0, 6.284); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (state.weather === 'night') {
      var rand = U.rng(4242);
      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < 130; i++) {
        ctx.globalAlpha = 0.35 + rand() * 0.6;
        ctx.fillRect(rand() * W, rand() * H * 0.45, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  function heightColor(h, slope, pal) {
    var base;
    if (h > 2150) base = '#f4f6f8';        // salju
    else if (h > 1850) base = '#cfd4d6';   // batu bersalju tipis
    else if (h > 1500) base = '#8a8378';   // batu
    else if (h > 1180) base = '#7d8f57';   // padang alpin
    else if (h > 820) base = '#3f6b3e';    // hutan pinus
    else base = '#5d8a4a';                 // lembah
    if (slope > 0.55 && h <= 2150) base = '#7c766a'; // tebing curam
    var f = pal.light * (1 - Math.min(0.34, slope * 0.4));
    return shade(base, f);
  }

  // Mesh terrain: baris kedalaman eksponensial di depan pesawat.
  function drawTerrain(ctx, state, W, H) {
    var pal = palette(state.weather);
    var s = state.plane;
    var px = s ? s.x : PUT.World.regions[0].cx;
    var pz = s ? s.z : PUT.World.regions[0].cz;
    var h = cam.headRad;
    var fx = Math.sin(h), fz = -Math.cos(h);
    var rx = Math.cos(h), rz = Math.sin(h);
    var ROWS = 30, COLS = 34;
    var grid = [];
    for (var r = 0; r <= ROWS; r++) {
      var depth = 55 * Math.pow(1.235, r); // 55 m .. ~15 km
      var rowPts = [];
      for (var c = 0; c <= COLS; c++) {
        var lat = (c / COLS - 0.5) * 2 * depth * 1.25;
        var wx = px + fx * depth + rx * lat;
        var wz = pz + fz * depth + rz * lat;
        var wy = PUT.World.terrainHeight(wx, wz);
        rowPts.push({ wx: wx, wz: wz, wy: wy, p: project(wx, wy, wz), depth: depth });
      }
      grid.push(rowPts);
    }
    for (var rr = ROWS - 1; rr >= 0; rr--) {
      for (var cc = 0; cc < COLS; cc++) {
        var a = grid[rr][cc], b = grid[rr][cc + 1];
        var d = grid[rr + 1][cc + 1], e = grid[rr + 1][cc];
        if (!a.p || !b.p || !d.p || !e.p) continue;
        var hAvg = (a.wy + b.wy + d.wy + e.wy) / 4;
        var slope = Math.abs(e.wy - a.wy) / Math.max(40, e.depth - a.depth);
        var col = heightColor(hAvg, slope, pal);
        var hazeT = 1 - Math.exp(-a.depth * pal.haze * 2.2);
        ctx.fillStyle = mixHex(rgbToHex(col), pal.horizon, Math.min(0.88, hazeT));
        ctx.beginPath();
        ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
        ctx.lineTo(d.p.x, d.p.y); ctx.lineTo(e.p.x, e.p.y);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  function rgbToHex(rgb) {
    var m = rgb.match(/\d+/g);
    if (!m) return '#888888';
    return '#' + m.slice(0, 3).map(function (v) {
      return ('0' + parseInt(v, 10).toString(16)).slice(-2);
    }).join('');
  }

  // Desa: landasan + rumah-rumah kecil; desa tujuan berlampu tepi.
  function drawVillages(ctx, state) {
    var s = state.plane;
    if (!s) return;
    var pal = palette(state.weather);
    var targetId = state.sortie && state.sortie.target.village
      ? state.sortie.target.village.id : -1;
    var list = PUT.World.villages.map(function (v) {
      return { v: v, d: U.dist2d(s.x, s.z, v.x, v.z) };
    }).filter(function (o) { return o.d < 11000; })
      .sort(function (a, b) { return b.d - a.d; });
    list.forEach(function (o) {
      var v = o.v;
      var sh = U.deg2rad(v.stripHeadingDeg);
      var dx = Math.sin(sh), dz = -Math.cos(sh);
      var pxn = Math.cos(sh), pzn = Math.sin(sh);
      var hl = v.stripLenM / 2, hw = 15;
      var corners = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(function (c) {
        var wx = v.x + dx * c[0] + pxn * c[1];
        var wz = v.z + dz * c[0] + pzn * c[1];
        return project(wx, PUT.World.terrainHeight(wx, wz) + 2, wz);
      });
      if (corners.every(Boolean)) {
        ctx.fillStyle = shade('#4c4a44', pal.light);
        ctx.beginPath();
        corners.forEach(function (p, i) {
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath(); ctx.fill();
        // Garis tengah putus-putus.
        ctx.strokeStyle = 'rgba(245,240,220,0.85)';
        ctx.lineWidth = Math.max(1, corners[0].scale * 1.6);
        ctx.setLineDash([Math.max(3, corners[0].scale * 14),
                           Math.max(3, corners[0].scale * 10)]);
        var c0 = project(v.x - dx * hl, v.altM + 3, v.z - dz * hl);
        var c1 = project(v.x + dx * hl, v.altM + 3, v.z + dz * hl);
        if (c0 && c1) {
          ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        if (v.id === targetId) {
          ctx.fillStyle = '#ffb84d';
          for (var i = 0; i <= 6; i++) {
            var t = -hl + (i / 6) * v.stripLenM;
            [-hw - 4, hw + 4].forEach(function (off) {
              var lp = project(v.x + dx * t + pxn * off, v.altM + 4,
                               v.z + dz * t + pzn * off);
              if (lp) {
                ctx.beginPath();
                ctx.arc(lp.x, lp.y, Math.max(1.6, lp.scale * 2.2), 0, 6.284);
                ctx.fill();
              }
            });
          }
        }
      }
      // Rumah desa (deterministik per desa).
      if (o.d < 7500) {
        var rand = U.rng(9000 + v.id * 37);
        var n = 7 + Math.floor(rand() * 6);
        for (var j = 0; j < n; j++) {
          var hx = v.x + (rand() * 2 - 1) * 260 + pxn * (60 + rand() * 120);
          var hz = v.z + (rand() * 2 - 1) * 260 + pzn * (60 + rand() * 120);
          var hy = PUT.World.terrainHeight(hx, hz);
          var hp = project(hx, hy, hz);
          if (!hp) continue;
          var wpx = Math.max(2, hp.scale * 15), hpx = Math.max(2, hp.scale * 10);
          ctx.fillStyle = shade(j % 3 ? '#e8ddc8' : '#d9c39a', pal.light);
          ctx.fillRect(hp.x - wpx / 2, hp.y - hpx, wpx, hpx);
          ctx.fillStyle = shade('#9a4a32', pal.light);
          ctx.beginPath();
          ctx.moveTo(hp.x - wpx * 0.62, hp.y - hpx);
          ctx.lineTo(hp.x, hp.y - hpx * 1.7);
          ctx.lineTo(hp.x + wpx * 0.62, hp.y - hpx);
          ctx.closePath(); ctx.fill();
          if (state.weather === 'night' || state.weather === 'fog') {
            ctx.fillStyle = 'rgba(255,190,90,0.9)';
            ctx.fillRect(hp.x - 1.5, hp.y - hpx * 0.6, 3, 3);
          }
        }
      }
    });
  }

  // Normal windward suatu punggungan (melawan arah tiup angin wilayah).
  function windwardNormal(ridge) {
    var reg = PUT.World.regions[ridge.regionId];
    var wTo = U.deg2rad((reg.windFromDeg + 180) % 360);
    return { nx: -Math.sin(wTo), nz: Math.cos(wTo), region: reg };
  }

  // Awan cap di puncak (tanda garis lift) + pita kabut lee (tanda sink).
  function drawRidgeMarks(ctx, state) {
    var s = state.plane;
    if (!s) return;
    var pal = palette(state.weather);
    var marks = [];
    PUT.World.ridges.forEach(function (rg) {
      var mx = (rg.ax + rg.bx) / 2, mz = (rg.az + rg.bz) / 2;
      var d = U.dist2d(s.x, s.z, mx, mz);
      if (d > 13000) return;
      marks.push({ rg: rg, d: d });
    });
    marks.sort(function (a, b) { return b.d - a.d; });
    marks.forEach(function (o) {
      var rg = o.rg;
      var n = windwardNormal(rg);
      for (var i = 0; i <= 6; i++) {
        var t = 0.12 + (i / 6) * 0.76;
        var cx = rg.ax + (rg.bx - rg.ax) * t;
        var cz = rg.az + (rg.bz - rg.az) * t;
        var crestY = PUT.World.terrainHeight(cx, cz);
        // Cap cloud: gumpalan putih tepat di atas puncak, condong lee.
        var cap = project(cx - n.nx * 120, crestY + 110, cz - n.nz * 120);
        if (cap) {
          var w = Math.max(14, cap.scale * 430);
          ctx.fillStyle = state.weather === 'night'
            ? 'rgba(200,212,226,0.5)' : 'rgba(255,252,246,0.88)';
          for (var k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.ellipse(cap.x + (k - 1) * w * 0.42, cap.y - k * w * 0.05,
                        w * (0.55 - k * 0.09), w * 0.16, 0, 0, 6.284);
            ctx.fill();
          }
          // Bayangan tipis cap di lereng windward.
          ctx.fillStyle = 'rgba(40,60,50,0.16)';
          ctx.beginPath();
          ctx.ellipse(cap.x, cap.y + w * 0.34, w * 0.6, w * 0.1, 0, 0, 6.284);
          ctx.fill();
        }
        // Pita kabut lee: streak memanjang menuruni lereng belakang.
        var leeX = cx - n.nx * 780, leeZ = cz - n.nz * 780;
        var leeY = PUT.World.terrainHeight(leeX, leeZ) + 70;
        var lee = project(leeX, leeY, leeZ);
        if (lee) {
          var lw = Math.max(18, lee.scale * 620);
          ctx.fillStyle = 'rgba(235,238,240,' +
            (state.weather === 'fog' ? 0.5 : 0.34) + ')';
          ctx.beginPath();
          ctx.ellipse(lee.x, lee.y, lw * 0.62, lw * 0.11, 0.12, 0, 6.284);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(lee.x + lw * 0.2, lee.y + lw * 0.13,
                      lw * 0.45, lw * 0.09, 0.12, 0, 6.284);
          ctx.fill();
        }
      }
      void pal;
    });
  }

  PUT.Terrain = {
    setCamera: setCamera,
    project: project,
    palette: palette,
    mixHex: mixHex,
    shade: shade,
    windwardNormal: windwardNormal,
    drawSky: drawSky,
    drawTerrain: drawTerrain,
    drawVillages: drawVillages,
    drawRidgeMarks: drawRidgeMarks,
    cam: cam
  };
})();
