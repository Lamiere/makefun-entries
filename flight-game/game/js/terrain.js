// Pos Udara Terakhir — terrain & langit: proyeksi chase-view, mesh kepulauan, landasan.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};

  function rgb(c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; }
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  PUT._rgb = rgb;
  PUT._mix = mix;

  // Satu gaya warna untuk langit, laut, darat — berubah menurut cuaca misi.
  var PALETTES = {
    clear: {
      skyTop: [110, 178, 196], skyMid: [168, 211, 216], horizon: [246, 227, 192],
      sea: [23, 100, 122], seaLight: [42, 157, 143], sand: [236, 217, 168],
      grass: [93, 138, 74], forest: [52, 99, 58], rock: [138, 122, 104],
      peak: [96, 78, 66], ash: [176, 164, 150], haze: [232, 222, 196], hazeDist: 5600,
      sun: [250, 214, 130], cloud: [255, 250, 238]
    },
    fog: {
      skyTop: [168, 182, 178], skyMid: [196, 206, 198], horizon: [222, 226, 210],
      sea: [62, 110, 116], seaLight: [96, 140, 132], sand: [214, 206, 178],
      grass: [104, 138, 96], forest: [70, 108, 76], rock: [140, 134, 120],
      peak: [110, 104, 96], ash: [180, 178, 168], haze: [214, 220, 208], hazeDist: 1700,
      sun: [238, 232, 205], cloud: [240, 242, 236]
    },
    night: {
      skyTop: [13, 24, 44], skyMid: [26, 44, 70], horizon: [52, 74, 96],
      sea: [13, 43, 61], seaLight: [22, 66, 84], sand: [96, 92, 74],
      grass: [38, 66, 46], forest: [24, 50, 36], rock: [66, 62, 58],
      peak: [48, 44, 44], ash: [96, 94, 90], haze: [40, 58, 80], hazeDist: 4200,
      sun: [232, 236, 220], cloud: [70, 88, 112]
    },
    storm: {
      skyTop: [74, 92, 92], skyMid: [110, 128, 122], horizon: [168, 176, 160],
      sea: [20, 66, 79], seaLight: [34, 96, 102], sand: [196, 184, 150],
      grass: [70, 110, 66], forest: [42, 80, 50], rock: [116, 108, 96],
      peak: [82, 72, 64], ash: [150, 144, 134], haze: [150, 160, 150], hazeDist: 2600,
      sun: [210, 210, 190], cloud: [96, 110, 108]
    }
  };

  PUT.Terrain = {
    palette: function (weather) { return PALETTES[weather] || PALETTES.clear; },

    // Kamera di belakang-atas pesawat, memandang searah heading.
    makeCamera: function (run, w, h) {
      var phys = run.phys;
      var hdg = phys.headingDeg * Math.PI / 180;
      var fx = Math.sin(hdg), fy = Math.cos(hdg);
      var rx = Math.cos(hdg), ry = -Math.sin(hdg);
      var back = phys.onGround ? 68 : 56;
      var cam = {
        w: w, h: h,
        cx: phys.x - fx * back,
        cy: phys.y - fy * back,
        alt: phys.altM + (phys.onGround ? 20 : 17),
        fx: fx, fy: fy, rx: rx, ry: ry,
        focal: h * 0.95,
        horizonY: h * 0.455 + phys.pitchDeg * h * 0.011,
        rollRad: -phys.rollDeg * Math.PI / 180 * 0.82,
        weather: run.weather || 'clear'
      };
      cam.plane = PUT.Terrain.project(cam, phys.x, phys.y, phys.altM);
      return cam;
    },

    project: function (cam, x, y, alt) {
      var dx = x - cam.cx, dy = y - cam.cy;
      var fwd = dx * cam.fx + dy * cam.fy;
      if (fwd < 6) return null;
      var right = dx * cam.rx + dy * cam.ry;
      var sx = cam.w / 2 + (right / fwd) * cam.focal;
      var sy = cam.horizonY - ((alt - cam.alt) / fwd) * cam.focal;
      if (cam.rollRad) {
        var px = cam.w / 2, py = cam.h * 0.52;
        var ox = sx - px, oy = sy - py;
        var c = Math.cos(cam.rollRad), s = Math.sin(cam.rollRad);
        sx = px + ox * c - oy * s;
        sy = py + ox * s + oy * c;
      }
      return { x: sx, y: sy, fwd: fwd, scale: cam.focal / fwd };
    },

    heightColor: function (pal, hgt, slope, wx, wy) {
      var c;
      if (hgt < 1.4) {
        var checker = (Math.floor(wx / 420) + Math.floor(wy / 420)) % 2 === 0;
        c = checker ? pal.sea : mix(pal.sea, pal.seaLight, 0.35);
        // Buih tipis di dekat pantai.
        if (hgt > 0.55) c = mix(c, [225, 240, 232], 0.45);
      } else if (hgt < 8) c = pal.sand;
      else if (hgt < 90) c = mix(pal.sand, pal.grass, (hgt - 8) / 82);
      else if (hgt < 330) c = mix(pal.grass, pal.forest, (hgt - 90) / 240);
      else if (hgt < 620) c = mix(pal.forest, pal.rock, (hgt - 330) / 290);
      else if (hgt < 820) c = mix(pal.rock, pal.peak, (hgt - 620) / 200);
      else c = mix(pal.peak, pal.ash, Math.min(1, (hgt - 820) / 160));
      var shade = Math.max(0.72, Math.min(1.12, 1 - slope * 0.55));
      return [c[0] * shade, c[1] * shade, c[2] * shade];
    },

    drawSky: function (ctx, cam, pal, time) {
      var w = cam.w, h = cam.h;
      var g = ctx.createLinearGradient(0, 0, 0, Math.max(1, cam.horizonY + h * 0.06));
      g.addColorStop(0, rgb(pal.skyTop));
      g.addColorStop(0.62, rgb(pal.skyMid));
      g.addColorStop(1, rgb(pal.horizon));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Laut dasar di bawah horizon (mesh menutup sisanya).
      ctx.fillStyle = rgb(mix(pal.sea, pal.haze, 0.25));
      ctx.fillRect(0, cam.horizonY, w, h - cam.horizonY);

      if (cam.weather === 'night') {
        // Bintang deterministik + bulan.
        var rng = PUT.makeRng(777);
        ctx.fillStyle = 'rgba(240,244,230,0.85)';
        for (var i = 0; i < 130; i++) {
          var sx = rng() * w, sy = rng() * cam.horizonY * 0.92;
          var r = rng() * 1.5 + 0.4;
          ctx.globalAlpha = 0.35 + rng() * 0.65;
          ctx.fillRect(sx, sy, r, r);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = rgb(pal.sun);
        ctx.beginPath(); ctx.arc(w * 0.82, h * 0.14, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(pal.skyTop);
        ctx.beginPath(); ctx.arc(w * 0.82 + 12, h * 0.14 - 6, 22, 0, Math.PI * 2); ctx.fill();
      } else if (cam.weather !== 'storm') {
        // Matahari sore rendah + halo.
        var sunX = w * 0.78, sunY = cam.horizonY - h * 0.24;
        var halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.34);
        halo.addColorStop(0, 'rgba(250,220,150,0.55)');
        halo.addColorStop(1, 'rgba(250,220,150,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(sunX - h * 0.34, sunY - h * 0.34, h * 0.68, h * 0.68);
        ctx.fillStyle = rgb(pal.sun);
        ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
      }
    },

    // Mesh terrain: baris kedalaman eksponensial, kolom menyamping.
    drawMesh: function (ctx, cam, pal) {
      var rows = [];
      var d = 34;
      while (d < 9500) { rows.push(d); d *= 1.17; }
      var cols = 27;
      var tanMax = 1.35;
      var grid = [];
      for (var ri = 0; ri < rows.length; ri++) {
        var depth = rows[ri];
        var rowPts = [];
        for (var ci = 0; ci < cols; ci++) {
          var lat = (ci / (cols - 1) * 2 - 1) * tanMax * depth;
          var wx = cam.cx + cam.fx * depth + cam.rx * lat;
          var wy = cam.cy + cam.fy * depth + cam.ry * lat;
          var hgt = PUT.terrainHeightAt(wx, wy);
          var sx = cam.w / 2 + (lat / depth) * cam.focal;
          var sy = cam.horizonY - ((hgt - cam.alt) / depth) * cam.focal;
          if (cam.rollRad) {
            var px = cam.w / 2, py = cam.h * 0.52;
            var ox = sx - px, oy = sy - py;
            var c = Math.cos(cam.rollRad), s = Math.sin(cam.rollRad);
            sx = px + ox * c - oy * s;
            sy = py + ox * s + oy * c;
          }
          rowPts.push({ x: sx, y: Math.min(sy, cam.h + 260), hgt: hgt, wx: wx, wy: wy });
        }
        grid.push(rowPts);
      }
      // Gambar jauh ke dekat.
      for (var r2 = grid.length - 2; r2 >= 0; r2--) {
        var near = grid[r2], far = grid[r2 + 1];
        var depthMid = (rows[r2] + rows[r2 + 1]) / 2;
        var hazeT = 1 - Math.exp(-depthMid / pal.hazeDist);
        for (var c2 = 0; c2 < cols - 1; c2++) {
          var a = near[c2], b = near[c2 + 1], cc = far[c2 + 1], dd = far[c2];
          if (a.y < -80 && b.y < -80 && cc.y < -80 && dd.y < -80) continue;
          var hAvg = (a.hgt + b.hgt + cc.hgt + dd.hgt) / 4;
          var slope = Math.abs(cc.hgt - a.hgt) / Math.max(1, rows[r2 + 1] - rows[r2]) +
                      Math.abs(b.hgt - a.hgt) / Math.max(1, depthMid * 0.1);
          var col = PUT.Terrain.heightColor(pal, hAvg, slope, (a.wx + cc.wx) / 2, (a.wy + cc.wy) / 2);
          col = mix(col, pal.haze, hazeT * 0.85);
          ctx.fillStyle = rgb(col);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(cc.x, cc.y); ctx.lineTo(dd.x, dd.y);
          ctx.closePath(); ctx.fill();
        }
      }
    },

    drawRunway: function (ctx, cam, pal, island, isTarget, time) {
      var ends = PUT.runwayEnds(island);
      var hw = 21; // setengah lebar landasan (m)
      var px = ends.hy, py = -ends.hx; // tegak lurus arah landasan
      var corners = [
        [ends.ax + px * hw, ends.ay + py * hw], [ends.ax - px * hw, ends.ay - py * hw],
        [ends.bx - px * hw, ends.by - py * hw], [ends.bx + px * hw, ends.by + py * hw]
      ];
      var pts = [];
      for (var i = 0; i < 4; i++) {
        var p = PUT.Terrain.project(cam, corners[i][0], corners[i][1], island.runwayAltM);
        if (!p) return;
        pts.push(p);
      }
      var night = cam.weather === 'night' || cam.weather === 'fog' || cam.weather === 'storm';
      ctx.fillStyle = night ? '#2c3436' : '#4a4a48';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var j = 1; j < 4; j++) ctx.lineTo(pts[j].x, pts[j].y);
      ctx.closePath(); ctx.fill();
      if (isTarget) {
        ctx.strokeStyle = 'rgba(242,193,78,0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Garis tengah putus-putus.
      ctx.strokeStyle = 'rgba(244,236,216,0.85)';
      ctx.lineWidth = Math.max(1, pts[0].scale * 1.6);
      ctx.setLineDash([Math.max(3, pts[0].scale * 14), Math.max(3, pts[0].scale * 11)]);
      var pa = PUT.Terrain.project(cam, ends.ax, ends.ay, island.runwayAltM);
      var pb = PUT.Terrain.project(cam, ends.bx, ends.by, island.runwayAltM);
      if (pa && pb) {
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      }
      ctx.setLineDash([]);
      // Lampu tepi landasan — menyala saat gelap/kabut, berkedip di tujuan.
      if (night || isTarget) {
        var n = 9;
        for (var k = 0; k <= n; k++) {
          var t = k / n;
          var lx = ends.ax + (ends.bx - ends.ax) * t;
          var ly = ends.ay + (ends.by - ends.ay) * t;
          [-1, 1].forEach(function (side) {
            var lp = PUT.Terrain.project(cam, lx + px * hw * side, ly + py * hw * side, island.runwayAltM + 1);
            if (!lp) return;
            var blink = isTarget ? (0.55 + 0.45 * Math.sin(time * 4 + k)) : 1;
            ctx.fillStyle = 'rgba(255,196,86,' + (0.95 * blink) + ')';
            var r = Math.max(1.6, lp.scale * 2.2);
            ctx.beginPath(); ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2); ctx.fill();
          });
        }
      }
    },

    // Kampung kecil + menara di dekat landasan, supaya pulau terasa dihuni.
    drawVillage: function (ctx, cam, pal, island) {
      var rng = PUT.makeRng(island.seed * 31 + 7);
      var night = cam.weather === 'night';
      for (var i = 0; i < 16; i++) {
        var ang = rng() * Math.PI * 2;
        var dist = 130 + rng() * 300;
        var hx = island.runwayX + Math.cos(ang) * dist;
        var hy = island.runwayY + Math.sin(ang) * dist;
        var ground = PUT.terrainHeightAt(hx, hy);
        if (ground < 2 || ground > 90) continue;
        var base = PUT.Terrain.project(cam, hx, hy, ground);
        if (!base || base.fwd > 4200) continue;
        var s = Math.max(1.5, base.scale * (7 + rng() * 5));
        ctx.fillStyle = night ? '#3a3f45' : (i % 3 === 0 ? '#e8dcc0' : '#d9c9a3');
        ctx.fillRect(base.x - s / 2, base.y - s * 0.62, s, s * 0.62);
        ctx.fillStyle = night ? '#2c2f33' : '#a5502e';
        ctx.beginPath();
        ctx.moveTo(base.x - s * 0.62, base.y - s * 0.62);
        ctx.lineTo(base.x, base.y - s * 1.05);
        ctx.lineTo(base.x + s * 0.62, base.y - s * 0.62);
        ctx.closePath(); ctx.fill();
        if (night && rng() > 0.35) {
          ctx.fillStyle = 'rgba(255,205,110,0.95)';
          ctx.fillRect(base.x - s * 0.14, base.y - s * 0.45, Math.max(1.4, s * 0.28), Math.max(1.4, s * 0.28));
        }
      }
      if (island.hasTower) {
        var tx = island.runwayX + 90, ty = island.runwayY + 60;
        var tg = PUT.terrainHeightAt(tx, ty);
        var tb = PUT.Terrain.project(cam, tx, ty, tg);
        var tt = PUT.Terrain.project(cam, tx, ty, tg + 30);
        if (tb && tt && tb.fwd < 5200) {
          var tw = Math.max(2, tb.scale * 5);
          for (var band = 0; band < 4; band++) {
            var y0 = tb.y + (tt.y - tb.y) * band / 4;
            var y1 = tb.y + (tt.y - tb.y) * (band + 1) / 4;
            ctx.fillStyle = band % 2 ? '#e8dcc0' : '#b5432e';
            ctx.fillRect(tb.x - tw / 2, y1, tw, y0 - y1);
          }
          if (night) {
            ctx.fillStyle = 'rgba(255,220,140,0.95)';
            ctx.beginPath(); ctx.arc(tt.x, tt.y, Math.max(2, tt.scale * 3), 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    },

    // Adegan dunia lengkap: langit, mesh, landasan, kampung.
    drawScene: function (ctx, cam, run) {
      var pal = PUT.Terrain.palette(cam.weather);
      PUT.Terrain.drawSky(ctx, cam, pal, run.time);
      PUT.Terrain.drawMesh(ctx, cam, pal);
      var targetId = run.mission ? run.mission.toIsland : null;
      var sorted = PUT.ISLANDS.slice().sort(function (a, b) {
        var da = Math.hypot(a.x - cam.cx, a.y - cam.cy);
        var db = Math.hypot(b.x - cam.cx, b.y - cam.cy);
        return db - da;
      });
      sorted.forEach(function (island) {
        var d = Math.hypot(island.runwayX - cam.cx, island.runwayY - cam.cy);
        if (d > 8200) return;
        PUT.Terrain.drawRunway(ctx, cam, pal, island, island.id === targetId, run.time);
        if (d < 4600) PUT.Terrain.drawVillage(ctx, cam, pal, island);
      });
      return pal;
    }
  };
})();
