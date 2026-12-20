// Render Punggung Angin: adegan terbang chase view (pesawat pos dengan
// peti kargo terikat, ring target + tiang cahaya, bayangan tanah),
// menu, papan misi 144, hanggar 16 pesawat, grid 48 pencapaian, hasil.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util, C = PUT.Config;
  var canvas = null, ctx = null, W = 1280, H = 900;

  function ensureCanvas() {
    if (canvas) return true;
    if (typeof document === 'undefined') return false;
    canvas = document.getElementById('game');
    if (!canvas) return false;
    ctx = canvas.getContext('2d');
    resize();
    if (window.addEventListener) window.addEventListener('resize', resize);
    return true;
  }
  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // --- Pesawat dari belakang-atas --------------------------------------
  function drawPlane(state) {
    var s = state.plane;
    if (!s) return;
    var cx = W / 2, cy = H * 0.56;
    var bank = U.deg2rad(s.bankDeg || 0);
    var scale = Math.min(W, H) / 900;
    // Bayangan di tanah.
    var shadow = PUT.Terrain.project(s.x, s.groundAltM + 2, s.z);
    if (shadow && s.y - s.groundAltM < 420) {
      var sa = U.clamp(0.4 - (s.y - s.groundAltM) / 1100, 0.05, 0.4);
      ctx.fillStyle = 'rgba(20,34,24,' + sa + ')';
      ctx.beginPath();
      ctx.ellipse(shadow.x, shadow.y,
                  Math.max(10, shadow.scale * 9),
                  Math.max(4, shadow.scale * 2.6), 0, 0, 6.284);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bank * 0.82);
    ctx.scale(scale, scale);
    var wing = 300, bodyW = 54;
    // Sayap utama (dihedral ringan) + flap.
    ctx.fillStyle = '#c8552e';
    ctx.beginPath();
    ctx.moveTo(-wing / 2, 6); ctx.lineTo(-bodyW / 2, -16);
    ctx.lineTo(bodyW / 2, -16); ctx.lineTo(wing / 2, 6);
    ctx.lineTo(wing / 2 - 8, 26); ctx.lineTo(bodyW / 2, 8);
    ctx.lineTo(-bodyW / 2, 8); ctx.lineTo(-wing / 2 + 8, 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8431f';
    ctx.fillRect(-wing / 2 + 14, 14, 74, 9);
    ctx.fillRect(wing / 2 - 88, 14, 74, 9);
    // Lampu navigasi ujung sayap.
    var blink = Math.floor((state.timeSec || 0) * 1.6) % 2 === 0;
    ctx.fillStyle = '#ff5147';
    ctx.beginPath(); ctx.arc(-wing / 2 + 4, 14, 6, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#3ddc6e';
    ctx.beginPath(); ctx.arc(wing / 2 - 4, 14, 6, 0, 6.284); ctx.fill();
    if (blink) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(0, 44, 5, 0, 6.284); ctx.fill();
    }
    // Badan: ekor dekat kamera, hidung menjauh.
    ctx.fillStyle = '#f0e3c8';
    ctx.beginPath();
    ctx.ellipse(0, 6, bodyW / 2, 62, 0, 0, 6.284);
    ctx.fill();
    ctx.fillStyle = '#dcc9a2';
    ctx.beginPath();
    ctx.ellipse(0, 34, bodyW / 2.4, 34, 0, 0, 6.284);
    ctx.fill();
    // Kokpit kaca.
    ctx.fillStyle = '#33566b';
    ctx.beginPath();
    ctx.ellipse(0, -26, 19, 24, 0, 0, 6.284);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-6, -34, 7, 12, -0.4, 0, 6.284);
    ctx.fill();
    // Peti kargo terikat di punggung — makin banyak makin berat.
    var crates = Math.round(U.clamp(s.cargoKg / s.plane.maxCargoKg, 0, 1) * 4);
    for (var i = 0; i < crates; i++) {
      var cxx = (i % 2 ? 15 : -15), cyy = 6 + Math.floor(i / 2) * 26;
      ctx.fillStyle = i % 2 ? '#9a6b3a' : '#b07f45';
      ctx.fillRect(cxx - 14, cyy - 11, 28, 22);
      ctx.strokeStyle = 'rgba(70,44,20,0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cxx - 14, cyy - 11, 28, 22);
      ctx.beginPath();
      ctx.moveTo(cxx - 14, cyy); ctx.lineTo(cxx + 14, cyy);
      ctx.stroke();
    }
    if (crates > 0) {
      ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, 2); ctx.lineTo(30, 34);
      ctx.moveTo(30, 2); ctx.lineTo(-30, 34);
      ctx.stroke();
    }
    // Sirip tegak + ekor horizontal.
    ctx.fillStyle = '#c8552e';
    ctx.beginPath();
    ctx.moveTo(-5, 34); ctx.lineTo(0, 6); ctx.lineTo(6, 34);
    ctx.lineTo(6, 58); ctx.lineTo(-5, 58);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-74, 52); ctx.lineTo(74, 52); ctx.lineTo(66, 68);
    ctx.lineTo(-66, 68);
    ctx.closePath(); ctx.fill();
    // Roda saat rendah / di tanah.
    if (!s.airborne || s.y - s.groundAltM < 130) {
      ctx.fillStyle = '#2b2b2e';
      [-34, 34].forEach(function (wx) {
        ctx.beginPath(); ctx.ellipse(wx, 40, 9, 15, 0, 0, 6.284); ctx.fill();
      });
      ctx.strokeStyle = '#555'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, 22); ctx.lineTo(-34, 34);
      ctx.moveTo(18, 22); ctx.lineTo(34, 34);
      ctx.stroke();
    }
    // Blur baling-baling di hidung.
    if (!s.crashed && !s.engineOut && s.throttle > 0.03) {
      ctx.fillStyle = 'rgba(240,240,240,0.16)';
      ctx.beginPath();
      ctx.ellipse(0, -58, 62, 9, 0, 0, 6.284);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- Ring target + tiang cahaya ---------------------------------------
  function drawRing(state) {
    var s = state.plane;
    if (!s || !state.sortie) return;
    var t = state.sortie.target;
    var p = PUT.Terrain.project(t.x, t.ringAltM, t.z);
    var dist = state.sortie.targetDistM;
    if (!p) {
      // Panah tepi bila tujuan di belakang.
      if (dist != null) {
        var rel = U.angDiff(state.sortie.targetBearingDeg || 0, s.headingDeg);
        var ex = rel > 0 ? W - 54 : 54;
        ctx.fillStyle = PUT.HUD.AMBER;
        ctx.beginPath();
        ctx.moveTo(ex + (rel > 0 ? 22 : -22), H / 2);
        ctx.lineTo(ex - (rel > 0 ? 14 : -14), H / 2 - 20);
        ctx.lineTo(ex - (rel > 0 ? 14 : -14), H / 2 + 20);
        ctx.closePath(); ctx.fill();
        PUT.HUD.label(ctx, (dist / 1000).toFixed(1) + ' km', ex, H / 2 + 44,
                      14, PUT.HUD.INK, 'center', 700);
      }
      return;
    }
    var ground = PUT.Terrain.project(t.x,
      PUT.World.terrainHeight(t.x, t.z), t.z);
    if (ground) {
      var grad = ctx.createLinearGradient(0, p.y, 0, ground.y);
      grad.addColorStop(0, 'rgba(255,184,77,0.5)');
      grad.addColorStop(1, 'rgba(255,184,77,0.03)');
      ctx.fillStyle = grad;
      var pw = Math.max(6, p.scale * 26);
      ctx.fillRect(p.x - pw / 2, p.y, pw, ground.y - p.y);
    }
    var r = U.clamp(p.scale * C.ringRadiusM, 16, 330);
    var pulse = 1 + Math.sin((state.timeSec || 0) * 3.2) * 0.045;
    ctx.strokeStyle = '#ffb84d';
    ctx.lineWidth = Math.max(3, r * 0.055);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * pulse, r * 0.86 * pulse, 0, 0, 6.284);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.85)';
    ctx.lineWidth = Math.max(1.5, r * 0.02);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * 0.9 * pulse, r * 0.78 * pulse, 0, 0, 6.284);
    ctx.stroke();
    if (dist != null) {
      PUT.HUD.label(ctx,
        t.village.name + ' · ' +
        (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m'),
        p.x, p.y - r * 0.86 - 18, 15, '#fff6dd', 'center', 800);
    }
  }

  function drawFlying(state, dt) {
    var shake = PUT.Effects.shake(state);
    PUT.Terrain.cam.shakeX = shake.x;
    PUT.Terrain.cam.shakeY = shake.y;
    PUT.Terrain.setCamera(state, W, H);
    PUT.Terrain.drawSky(ctx, state, W, H);
    PUT.Terrain.drawTerrain(ctx, state, W, H);
    PUT.Terrain.drawVillages(ctx, state);
    PUT.Terrain.drawRidgeMarks(ctx, state);
    PUT.Effects.drawClouds(ctx, state);
    PUT.Effects.drawBirds(ctx, state);
    drawRing(state);
    PUT.Effects.updateParticles(ctx, state, dt);
    drawPlane(state);
    PUT.Effects.drawFogBanks(ctx, state, W, H);
    PUT.Effects.drawRain(ctx, state, W, H);
    PUT.HUD.draw(ctx, state, W, H);
  }

  // --- Layar-layar --------------------------------------------------------
  function backdrop(state) {
    PUT.Terrain.cam.shakeX = 0; PUT.Terrain.cam.shakeY = 0;
    var fake = { plane: state.plane, weather: state.weather || 'clear',
                 sortie: state.sortie, timeSec: state.timeSec };
    if (!fake.plane) {
      var reg = PUT.World.regions[2];
      var p = PUT.Run.ridgePoint(2, +1, 900);
      fake.plane = PUT.Run.newPlaneState(PUT.Data.planes[8],
        p.x, p.z, p.peakM + 320, p.axisDeg, 46, 0.4, 300);
      fake.plane.liftMs = 4.6; fake.plane.airSide = 'windward';
      void reg;
    }
    PUT.Terrain.setCamera(fake, W, H);
    PUT.Terrain.drawSky(ctx, fake, W, H);
    PUT.Terrain.drawTerrain(ctx, fake, W, H);
    PUT.Terrain.drawVillages(ctx, fake);
    PUT.Terrain.drawRidgeMarks(ctx, fake);
    PUT.Effects.drawBirds(ctx, fake);
    ctx.fillStyle = 'rgba(18,26,24,0.42)';
    ctx.fillRect(0, 0, W, H);
  }

  function drawMenu(state) {
    backdrop(state);
    PUT.HUD.label(ctx, 'PUNGGUNG ANGIN', W / 2, H * 0.24, 64,
                  '#fff6dd', 'center', 800);
    PUT.HUD.label(ctx, 'Pesawat pos pegunungan — tunggangi angkat punggungan',
                  W / 2, H * 0.24 + 52, 20, PUT.HUD.INK, 'center');
    PUT.HUD.label(ctx, C.proofLine + ' · 48 pencapaian',
                  W / 2, H * 0.24 + 88, 17, PUT.HUD.AMBER, 'center', 700);
    var lines = [
      'Sisi hadap angin mengangkatmu gratis. Sisi lee menyeretmu turun.',
      'Awan cap + burung berputar = garis lift. Kabut pita = sink.',
      'Panah/WASD terbang · Shift throttle · Space rem udara · M bisu',
      'Enter: papan misi'
    ];
    lines.forEach(function (ln, i) {
      PUT.HUD.label(ctx, ln, W / 2, H * 0.52 + i * 34, 17,
                    PUT.HUD.INK, 'center');
    });
    PUT.HUD.label(ctx, state.completedMissions + '/144 misi selesai · skor ' +
                  state.totalScore, W / 2, H - 44, 15, PUT.HUD.DIM, 'center');
  }

  function drawMissions(state) {
    backdrop(state);
    var mx = 56, my = 44, mw = W - 112, mh = H - 88;
    PUT.HUD.panel(ctx, mx, my, mw, mh);
    PUT.HUD.label(ctx, 'PAPAN MISI', mx + 30, my + 40, 30,
                  PUT.HUD.AMBER, 'left', 800);
    PUT.HUD.label(ctx, C.proofLine + ' · ' + state.completedMissions +
                  '/144 selesai', mx + mw - 30, my + 40, 15,
                  PUT.HUD.DIM, 'right');
    // Tab 12 wilayah.
    var tabW = (mw - 60) / 12;
    PUT.World.regions.forEach(function (reg, i) {
      var tx = mx + 30 + i * tabW;
      var active = reg.id === state.selectedRegionId;
      ctx.fillStyle = active ? '#c8552e' : 'rgba(243,234,214,0.12)';
      ctx.beginPath();
      ctx.roundRect(tx + 2, my + 66, tabW - 4, 40, 8);
      ctx.fill();
      PUT.HUD.label(ctx, reg.name.split(' ')[0], tx + tabW / 2, my + 80,
                    11.5, active ? '#fff6dd' : PUT.HUD.DIM, 'center', 700);
      PUT.HUD.label(ctx, reg.name.split(' ').slice(1).join(' ') || '·',
                    tx + tabW / 2, my + 96, 11.5,
                    active ? '#fff6dd' : PUT.HUD.DIM, 'center', 700);
    });
    var missions = PUT.Data.missions.filter(function (m) {
      return m.regionId === state.selectedRegionId;
    });
    var rowH = (mh - 190) / 12;
    missions.forEach(function (m, i) {
      var ry = my + 122 + i * rowH;
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(243,234,214,0.06)';
        ctx.fillRect(mx + 22, ry, mw - 380, rowH - 3);
      }
      var kindColor = m.kind === 'ridge' ? PUT.HUD.GREEN
        : m.kind === 'lee' ? PUT.HUD.RED : PUT.HUD.AMBER;
      ctx.fillStyle = kindColor;
      ctx.beginPath();
      ctx.arc(mx + 44, ry + rowH / 2 - 2, 6, 0, 6.284);
      ctx.fill();
      PUT.HUD.label(ctx, m.label, mx + 62, ry + rowH / 2 - 2, 15.5,
                    PUT.HUD.INK, 'left', 700);
      PUT.HUD.label(ctx, m.fromName + ' → ' + m.toName,
                    mx + 320, ry + rowH / 2 - 2, 14, PUT.HUD.DIM, 'left');
      PUT.HUD.label(ctx, m.cargoKg + ' kg · ' +
                    (m.distM / 1000).toFixed(1) + ' km · par ' +
                    Math.floor(m.parSec / 60) + ':' +
                    ('0' + (m.parSec % 60)).slice(-2) + ' · ' + m.reward,
                    mx + mw - 372, ry + rowH / 2 - 2, 13.5,
                    PUT.HUD.DIM, 'right');
    });
    // Panel detail wilayah kanan.
    var reg = PUT.World.regions[state.selectedRegionId];
    var dx = mx + mw - 330, dy = my + 122, dw = 300, dh = mh - 190;
    PUT.HUD.panel(ctx, dx, dy, dw, dh);
    PUT.HUD.label(ctx, reg.name, dx + 22, dy + 34, 21,
                  PUT.HUD.AMBER, 'left', 800);
    var info = [
      'Angin dari ' + reg.windFromDeg + '° · ' + reg.windSpeedMs + ' m/dtk',
      'Sumbu punggungan ' + reg.axisDeg + '°',
      'Ketinggian dasar ' + reg.baseAltM + ' m',
      '6 desa berlandasan',
      '12 misi di wilayah ini',
      '',
      'Hijau: ikut garis lift',
      'Merah: potong sisi lee',
      'Kuning: antar biasa',
      '',
      'Pesawat: ' + PUT.Data.planes[state.selectedPlaneId].name,
      'Muatan maks ' +
        PUT.Data.planes[state.selectedPlaneId].maxCargoKg + ' kg'
    ];
    info.forEach(function (ln, i) {
      PUT.HUD.label(ctx, ln, dx + 22, dy + 74 + i * 30, 14.5,
                    PUT.HUD.INK, 'left');
    });
    PUT.HUD.label(ctx, 'Esc: menu', mx + 30, my + mh - 26, 13,
                  PUT.HUD.DIM, 'left');
  }

  function drawHangar(state) {
    backdrop(state);
    var mx = 56, my = 44, mw = W - 112, mh = H - 88;
    PUT.HUD.panel(ctx, mx, my, mw, mh);
    PUT.HUD.label(ctx, 'HANGGAR — 16 PESAWAT', mx + 30, my + 40, 28,
                  PUT.HUD.AMBER, 'left', 800);
    var cols = 4, rows = 4;
    var cw = (mw - 60) / cols, ch = (mh - 120) / rows;
    PUT.Data.planes.forEach(function (pl, i) {
      var x = mx + 30 + (i % cols) * cw;
      var y = my + 72 + Math.floor(i / cols) * ch;
      var active = pl.id === state.selectedPlaneId;
      ctx.fillStyle = active ? 'rgba(200,85,46,0.3)'
        : 'rgba(243,234,214,0.07)';
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 5, cw - 10, ch - 10, 10);
      ctx.fill();
      PUT.HUD.label(ctx, pl.name, x + 18, y + 30, 17,
                    PUT.HUD.INK, 'left', 800);
      PUT.HUD.label(ctx, 'kargo ' + pl.maxCargoKg + ' kg · cruise ' +
                    pl.cruiseKmh + ' km/j', x + 18, y + 56, 12.5,
                    PUT.HUD.DIM, 'left');
      PUT.HUD.bar(ctx, x + 18, y + 76, cw - 36, pl.climbMs / 12,
                  PUT.HUD.GREEN, 'CLIMB', pl.climbMs.toFixed(1));
      PUT.HUD.bar(ctx, x + 18, y + 112, cw - 36, pl.turnDegPerSec / 34,
                  PUT.HUD.AMBER, 'BELOK', String(pl.turnDegPerSec));
    });
  }

  function drawAchievements(state) {
    backdrop(state);
    var mx = 56, my = 44, mw = W - 112, mh = H - 88;
    PUT.HUD.panel(ctx, mx, my, mw, mh);
    PUT.HUD.label(ctx, '48 PENCAPAIAN', mx + 30, my + 40, 28,
                  PUT.HUD.AMBER, 'left', 800);
    var cols = 4, rows = 12;
    var cw = (mw - 60) / cols, ch = (mh - 120) / rows;
    PUT.Data.achievements.forEach(function (a, i) {
      var x = mx + 30 + (i % cols) * cw;
      var y = my + 72 + Math.floor(i / cols) * ch;
      ctx.fillStyle = 'rgba(243,234,214,0.07)';
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 3, cw - 8, ch - 6, 8);
      ctx.fill();
      PUT.HUD.label(ctx, '★ ' + a.name, x + 14, y + ch / 2 - 9, 13.5,
                    PUT.HUD.INK, 'left', 700);
      PUT.HUD.label(ctx, a.desc + ' · ' + a.points,
                    x + 14, y + ch / 2 + 11, 11.5, PUT.HUD.DIM, 'left');
    });
  }

  function drawResult(state) {
    backdrop(state);
    var r = state.sortie && state.sortie.result;
    var mw = 560, mh = 430, mx = W / 2 - mw / 2, my = H / 2 - mh / 2;
    PUT.HUD.panel(ctx, mx, my, mw, mh);
    var ok = r && r.success;
    PUT.HUD.label(ctx, ok ? 'TERKIRIM' : 'GAGAL', W / 2, my + 58, 40,
                  ok ? PUT.HUD.GREEN : PUT.HUD.RED, 'center', 800);
    if (ok) {
      PUT.HUD.label(ctx, '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars),
                    W / 2, my + 106, 34, PUT.HUD.AMBER, 'center');
      var rows = [
        ['Hadiah misi', r.reward],
        ['Bonus waktu (' + r.elapsedSec + ' dtk / par ' + r.parSec + ')',
         r.timeBonus],
        ['Bahan bakar sisa ' + r.fuelLeftPct + '%', r.fuelBonus],
        ['Bonus ridge lift (' + r.liftGainM + ' m gratis, ' +
         r.liftTimeSec + ' dtk)', r.liftBonus],
        ['Kerusakan ' + r.damage + '%', -r.damagePenalty],
        ['TOTAL', r.total]
      ];
      rows.forEach(function (row, i) {
        var y = my + 158 + i * 38;
        var last = i === rows.length - 1;
        PUT.HUD.label(ctx, row[0], mx + 44, y, last ? 19 : 15.5,
                      last ? PUT.HUD.AMBER : PUT.HUD.INK, 'left',
                      last ? 800 : 600);
        PUT.HUD.label(ctx, String(row[1]), mx + mw - 44, y,
                      last ? 19 : 15.5,
                      last ? PUT.HUD.AMBER : PUT.HUD.INK, 'right',
                      last ? 800 : 600);
      });
    } else {
      PUT.HUD.label(ctx, state.message || 'Muatan tidak sampai.',
                    W / 2, my + 130, 17, PUT.HUD.INK, 'center');
    }
    PUT.HUD.label(ctx, 'Esc: menu · Enter: papan misi', W / 2,
                  my + mh - 34, 14, PUT.HUD.DIM, 'center');
  }

  function draw(state, dt) {
    if (!ensureCanvas()) return;
    if (state.screen === 'missions') drawMissions(state);
    else if (state.screen === 'hangar') drawHangar(state);
    else if (state.screen === 'achievements') drawAchievements(state);
    else if (state.screen === 'result') drawResult(state);
    else if (state.screen === 'flying') drawFlying(state, dt || 0.016);
    else drawMenu(state);
  }

  PUT.Render = { draw: draw };
})();
