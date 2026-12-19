// Pos Udara Terakhir — render: chase view, pesawat, ring target, semua layar.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};
  var rgb = PUT._rgb, mix = PUT._mix;

  var CREAM = '#f4ecd8', BRASS = '#c9a227', RUST = '#e4572e', AMBER = '#f2c14e';
  var INK = '#22332e', PAPER = '#f0e6cf';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Pesawat dilihat dari belakang-atas: sayap, badan, ekor, baling-baling, peti kargo.
  // scale = piksel per meter bentang sayap.
  function drawPlane(ctx, x, y, scale, plane, opts) {
    opts = opts || {};
    var span = plane.wingspanM * scale;
    var bodyW = span * 0.13;
    var bodyL = plane.lengthM * scale * 0.92;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((opts.rollDeg || 0) * Math.PI / 180);
    var pitchSquash = 1 - Math.max(-0.22, Math.min(0.3, (opts.pitchDeg || 0) * 0.008));
    ctx.scale(1, pitchSquash);

    var night = opts.night;
    var body = plane.color, accent = plane.accent;
    var shade = night ? 'rgba(8,14,22,0.34)' : 'rgba(30,40,36,0.18)';

    // Sayap utama dengan dihedral ringan.
    [-1, 1].forEach(function (side) {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(side * bodyW * 0.4, -bodyL * 0.06);
      ctx.lineTo(side * span * 0.5, -bodyL * 0.2);
      ctx.lineTo(side * span * 0.5, -bodyL * 0.02);
      ctx.lineTo(side * bodyW * 0.4, bodyL * 0.16);
      ctx.closePath(); ctx.fill();
      // Ujung sayap aksen + garis panel.
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(side * span * 0.42, -bodyL * 0.175);
      ctx.lineTo(side * span * 0.5, -bodyL * 0.2);
      ctx.lineTo(side * span * 0.5, -bodyL * 0.02);
      ctx.lineTo(side * span * 0.42, -bodyL * 0.005);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shade; ctx.lineWidth = Math.max(1, scale * 0.35);
      ctx.beginPath();
      ctx.moveTo(side * span * 0.24, -bodyL * 0.13);
      ctx.lineTo(side * span * 0.24, bodyL * 0.07);
      ctx.stroke();
      // Lampu navigasi: merah kiri, hijau kanan.
      if (night || opts.lights) {
        ctx.fillStyle = side < 0 ? '#ff5544' : '#44dd88';
        ctx.beginPath();
        ctx.arc(side * span * 0.5, -bodyL * 0.11, Math.max(2.4, scale * 0.85), 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Peti kargo terikat di bawah sayap — makin banyak makin berat.
    var crates = Math.min(6, Math.round((opts.cargoKg || 0) / Math.max(1, plane.maxCargoKg) * 6));
    for (var ci = 0; ci < crates; ci++) {
      var side2 = ci % 2 === 0 ? -1 : 1;
      var slot = Math.floor(ci / 2);
      var cxp = side2 * span * (0.17 + slot * 0.1);
      var cyp = bodyL * 0.1;
      var cs = scale * 1.5;
      ctx.fillStyle = ci % 3 === 0 ? '#a1887f' : '#c9a86a';
      ctx.fillRect(cxp - cs / 2, cyp, cs, cs * 0.78);
      ctx.strokeStyle = 'rgba(60,44,28,0.75)';
      ctx.lineWidth = Math.max(1, scale * 0.3);
      ctx.strokeRect(cxp - cs / 2, cyp, cs, cs * 0.78);
      ctx.beginPath();
      ctx.moveTo(cxp - cs / 2, cyp); ctx.lineTo(cxp + cs / 2, cyp + cs * 0.78);
      ctx.moveTo(cxp + cs / 2, cyp); ctx.lineTo(cxp - cs / 2, cyp + cs * 0.78);
      ctx.stroke();
    }

    // Badan: hidung di atas (menjauh), ekor ke bawah (mendekat kamera).
    var bodyGrad = ctx.createLinearGradient(-bodyW, 0, bodyW, 0);
    bodyGrad.addColorStop(0, body);
    bodyGrad.addColorStop(0.5, accent);
    bodyGrad.addColorStop(1, body);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyW, bodyL * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade; ctx.lineWidth = Math.max(1, scale * 0.4); ctx.stroke();
    // Garis punggung + kokpit kaca.
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, -bodyL * 0.05, bodyW * 0.34, bodyL * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#bfe3ee' : '#9fd4e8';
    ctx.beginPath();
    ctx.ellipse(0, -bodyL * 0.3, bodyW * 0.52, bodyL * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,50,60,0.6)';
    ctx.stroke();

    // Cakram baling-baling di hidung.
    var propR = span * 0.17;
    ctx.fillStyle = 'rgba(40,36,30,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -bodyL * 0.52, propR, propR * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,36,30,0.35)';
    ctx.lineWidth = Math.max(1.4, scale * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, -bodyL * 0.52, propR, propR * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#37474f';
    ctx.beginPath();
    ctx.ellipse(0, -bodyL * 0.52, bodyW * 0.4, bodyW * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ekor: stabilizer mendatar + sirip tegak berlogo pos.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-span * 0.19, bodyL * 0.44);
    ctx.lineTo(span * 0.19, bodyL * 0.44);
    ctx.lineTo(span * 0.16, bodyL * 0.56);
    ctx.lineTo(-span * 0.16, bodyL * 0.56);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-bodyW * 0.32, bodyL * 0.34);
    ctx.lineTo(0, bodyL * 0.12);
    ctx.lineTo(bodyW * 0.32, bodyL * 0.34);
    ctx.lineTo(bodyW * 0.32, bodyL * 0.54);
    ctx.lineTo(-bodyW * 0.32, bodyL * 0.54);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold ' + Math.max(9, scale * 2.4) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✉', 0, bodyL * 0.46);

    // Roda pendarat saat rendah/di darat.
    if (opts.gear) {
      ctx.strokeStyle = '#2c3436';
      ctx.lineWidth = Math.max(2, scale * 0.7);
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.moveTo(side * bodyW * 0.7, bodyL * 0.08);
        ctx.lineTo(side * span * 0.13, bodyL * 0.3);
        ctx.stroke();
        ctx.fillStyle = '#1c2124';
        ctx.beginPath();
        ctx.ellipse(side * span * 0.13, bodyL * 0.33, scale * 0.85, scale * 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    if (night) {
      ctx.fillStyle = 'rgba(8,16,30,0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 0, span * 0.52, bodyL * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ring target di atas pulau tujuan + tiang cahaya + label jarak.
  function drawRing(ctx, cam, run) {
    var mission = run.mission;
    if (!mission || run.screen !== 'flight') return;
    var to = PUT.islandById(mission.toIsland);
    var phys = run.phys;
    var dist = Math.hypot(to.runwayX - phys.x, to.runwayY - phys.y);
    var center = PUT.Terrain.project(cam, to.runwayX, to.runwayY, mission.ringAltM);
    var delivered = run.sortie && run.sortie.delivered;
    var color = delivered ? '#2a9d8f' : AMBER;

    if (!center) {
      // Di belakang kamera: panah tepi layar menunjuk arah tujuan.
      var bearing = Math.atan2(to.runwayX - phys.x, to.runwayY - phys.y) * 180 / Math.PI;
      var rel = ((bearing - phys.headingDeg + 540) % 360) - 180;
      var ax = cam.w / 2 + Math.sign(rel || 1) * (cam.w / 2 - 64);
      var ay = cam.h * 0.42;
      ctx.fillStyle = color;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate((rel > 0 ? 0 : Math.PI));
      ctx.beginPath();
      ctx.moveTo(22, 0); ctx.lineTo(-12, -15); ctx.lineTo(-4, 0); ctx.lineTo(-12, 15);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = CREAM;
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(to.name + ' ' + (dist / 1000).toFixed(1) + ' km', ax, ay + 38);
      return;
    }

    // Tiang cahaya dari ring ke landasan.
    var ground = PUT.Terrain.project(cam, to.runwayX, to.runwayY, to.runwayAltM);
    if (ground) {
      var beam = ctx.createLinearGradient(0, center.y, 0, ground.y);
      beam.addColorStop(0, delivered ? 'rgba(42,157,143,0.34)' : 'rgba(242,193,78,0.36)');
      beam.addColorStop(1, 'rgba(242,193,78,0.02)');
      ctx.fillStyle = beam;
      var bw = Math.max(3, PUT.CONFIG.ringRadiusM * center.scale * 0.16);
      ctx.beginPath();
      ctx.moveTo(center.x - bw, center.y);
      ctx.lineTo(center.x + bw, center.y);
      ctx.lineTo(ground.x + bw * 1.7, ground.y);
      ctx.lineTo(ground.x - bw * 1.7, ground.y);
      ctx.closePath(); ctx.fill();
    }

    var pulse = 1 + Math.sin(run.time * 3.2) * 0.045;
    var rx = Math.max(16, PUT.CONFIG.ringRadiusM * center.scale) * pulse;
    var ry = rx * 0.4;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3, center.scale * 7);
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244,236,216,0.85)';
    ctx.lineWidth = Math.max(1.4, center.scale * 2.6);
    ctx.setLineDash([Math.max(5, rx * 0.16), Math.max(4, rx * 0.1)]);
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Penanda ketinggian ring.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(center.x, center.y - ry - 16);
    ctx.lineTo(center.x - 8, center.y - ry - 30);
    ctx.lineTo(center.x + 8, center.y - ry - 30);
    ctx.closePath(); ctx.fill();

    ctx.font = 'bold 16px Georgia, serif';
    var label = (delivered ? '✓ ' : '◎ ') + to.name + ' · ' +
      (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m') +
      ' · ring ' + mission.ringAltM + ' m';
    var lw = ctx.measureText(label).width + 30;
    ctx.fillStyle = 'rgba(20,29,26,0.86)';
    roundRect(ctx, center.x - lw / 2, center.y - ry - 66, lw, 32, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'center';
    ctx.fillText(label, center.x, center.y - ry - 45);
  }

  function drawFlight(ctx, w, h, run) {
    var cam = PUT.Terrain.makeCamera(run, w, h);
    var pal = PUT.Terrain.drawScene(ctx, cam, run);
    PUT.Effects.drawWorld(ctx, cam, pal, run);
    drawRing(ctx, cam, run);

    var phys = run.phys;
    // Bayangan pesawat di tanah/laut.
    var shadow = PUT.Terrain.project(cam, phys.x, phys.y, phys.groundAltM + 1);
    if (shadow && !phys.onGround) {
      var agl = Math.max(0, phys.altM - phys.groundAltM);
      var alpha = Math.max(0.05, 0.34 - agl / 2600);
      ctx.fillStyle = 'rgba(8,30,36,' + alpha + ')';
      ctx.beginPath();
      ctx.ellipse(shadow.x, shadow.y,
        run.plane.wingspanM * shadow.scale * 0.52,
        run.plane.wingspanM * shadow.scale * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (cam.plane) {
      var scale = cam.plane.scale;
      // Guncangan kecil saat stall / badai.
      var shakeX = 0, shakeY = 0;
      if (phys.stalling) { shakeX = Math.sin(run.time * 47) * 3; shakeY = Math.cos(run.time * 53) * 3; }
      else if (run.weather === 'storm') { shakeX = Math.sin(run.time * 9) * 2.4; shakeY = Math.cos(run.time * 11) * 2; }
      drawPlane(ctx, cam.plane.x + shakeX, cam.plane.y + shakeY, scale, run.plane, {
        rollDeg: phys.rollDeg, pitchDeg: phys.pitchDeg, cargoKg: phys.cargoKg,
        gear: phys.onGround || (phys.altM - phys.groundAltM) < 90,
        night: run.weather === 'night', lights: run.weather !== 'clear'
      });
    }
    PUT.Effects.drawOverlay(ctx, cam, pal, run);
    // Vignette lembut.
    var vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
    vg.addColorStop(0, 'rgba(10,20,18,0)');
    vg.addColorStop(1, 'rgba(10,20,18,0.24)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  // Latar menu: adegan dunia sungguhan dari kamera tetap.
  function menuBackdrop(ctx, w, h, run) {
    var island = PUT.ISLANDS[0];
    var fake = {
      phys: {
        x: island.x - 2600, y: island.y - 3100, altM: island.height + 330,
        headingDeg: (Math.atan2(island.peakX - (island.x - 2600), island.peakY - (island.y - 3100)) * 180 / Math.PI + 360) % 360,
        pitchDeg: 0, rollDeg: 0, onGround: false, groundAltM: 0
      },
      weather: 'clear', mission: null, time: run.time
    };
    var cam = PUT.Terrain.makeCamera(fake, w, h);
    var pal = PUT.Terrain.drawScene(ctx, cam, fake);
    PUT.Effects.drawWorld(ctx, cam, pal, fake);
    drawPlane(ctx, w * 0.72, h * 0.34, h / 900 * 13, PUT.PLANES[3], {
      rollDeg: -9, pitchDeg: 3, cargoKg: 90, lights: false
    });
  }

  function drawMenu(ctx, w, h, run) {
    menuBackdrop(ctx, w, h, run);
    var done = run.progress ? Object.keys(run.progress.doneMissions).length : 0;
    ctx.fillStyle = 'rgba(18,27,24,0.66)';
    roundRect(ctx, 54, h * 0.14, 560, 430, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = AMBER;
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('Pos Udara', 88, h * 0.14 + 84);
    ctx.fillText('Terakhir', 88, h * 0.14 + 148);
    ctx.fillStyle = CREAM;
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('Surat terakhir harus sampai sebelum badai.', 90, h * 0.14 + 190);
    ctx.font = '16.5px Georgia, serif';
    ctx.fillText('Muatan berat terasa: stall naik, tanjakan melemah,', 90, h * 0.14 + 232);
    ctx.fillText('belokan melebar. Antar paket, pesawat ringan lagi.', 90, h * 0.14 + 258);
    ctx.fillStyle = AMBER;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('96 misi · 48 landasan · 24 kargo · 12 pesawat · 36 pencapaian', 90, h * 0.14 + 302);
    ctx.fillStyle = CREAM;
    ctx.font = '16px Georgia, serif';
    ctx.fillText('Enter — pilih misi      H — hanggar      G — pencapaian', 90, h * 0.14 + 348);
    ctx.fillStyle = 'rgba(244,236,216,0.78)';
    ctx.font = '14.5px Georgia, serif';
    ctx.fillText('Panah/WASD terbang · Shift throttle · Spasi rem udara · M suara', 90, h * 0.14 + 380);
    if (done > 0) {
      ctx.fillStyle = AMBER;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText('Progres: ' + done + '/96 misi · skor ' + run.progress.totalScore, 90, h * 0.14 + 410);
    }
  }

  var WEATHER_LABEL = { clear: '☀ cerah', fog: '≋ kabut', night: '☾ malam', storm: 'ϟ badai' };

  function drawMissions(ctx, w, h, run) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, h);
    // Pita kepala.
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, 92);
    ctx.fillStyle = BRASS;
    ctx.fillRect(0, 92, w, 4);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Papan Misi Pos Udara', 36, 52);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = AMBER;
    ctx.fillText('96 misi · 8 kepulauan · 48 landasan · 24 kargo · 12 pesawat', 38, 78);
    var done = run.progress ? Object.keys(run.progress.doneMissions).length : 0;
    ctx.textAlign = 'right';
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(done + '/96 selesai', w - 36, 52);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = 'rgba(244,236,216,0.8)';
    ctx.fillText('skor total ' + (run.progress ? run.progress.totalScore : 0), w - 36, 78);

    // Tab kepulauan.
    var tabY = 112, tabW = (w - 72) / 8;
    PUT.ARCHIPELAGOS.forEach(function (arch, i) {
      var x = 36 + i * tabW;
      var active = i === run.archFilter;
      ctx.fillStyle = active ? RUST : '#e2d4b4';
      roundRect(ctx, x + 3, tabY, tabW - 6, 44, 8); ctx.fill();
      ctx.fillStyle = active ? '#fff6e0' : INK;
      ctx.font = 'bold 14.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText((i + 1) + ' ' + arch.name.replace('Kepulauan ', ''), x + tabW / 2, tabY + 28);
    });

    var arch = PUT.ARCHIPELAGOS[run.archFilter];
    ctx.fillStyle = '#6b5a3e';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(arch.name + ' — ' + arch.theme, 38, tabY + 72);

    // Daftar 12 misi.
    var list = PUT.MISSIONS.filter(function (m) { return m.archIndex === run.archFilter; });
    var listX = 36, listY = tabY + 90, listW = w * 0.62, rowH = (h - listY - 58) / 12;
    list.forEach(function (m, i) {
      var y = listY + i * rowH;
      var selected = i === run.missionIndex;
      var isDone = run.progress && run.progress.doneMissions[m.id];
      ctx.fillStyle = selected ? '#fff8e6' : (i % 2 ? '#eadfc6' : '#f4ecd8');
      roundRect(ctx, listX, y + 2, listW, rowH - 4, 7); ctx.fill();
      if (selected) {
        ctx.strokeStyle = RUST; ctx.lineWidth = 2.4;
        roundRect(ctx, listX, y + 2, listW, rowH - 4, 7); ctx.stroke();
      }
      var type = PUT.MISSION_TYPES.filter(function (t) { return t.id === m.type; })[0];
      ctx.fillStyle = RUST;
      ctx.font = 'bold 19px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(type ? type.icon : '✉', listX + 26, y + rowH / 2 + 7);
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = 'bold 16.5px Georgia, serif';
      ctx.fillText(m.title, listX + 52, y + rowH / 2 - 3);
      ctx.font = '13px Georgia, serif';
      ctx.fillStyle = '#6b5a3e';
      ctx.fillText(PUT.islandById(m.fromIsland).name + ' → ' + PUT.islandById(m.toIsland).name +
        ' · ' + m.kg + ' kg · ' + (m.distanceM / 1000).toFixed(1) + ' km · ' + WEATHER_LABEL[m.weather],
        listX + 52, y + rowH / 2 + 17);
      ctx.textAlign = 'right';
      ctx.fillStyle = INK;
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.fillText(String(m.reward), listX + listW - 58, y + rowH / 2 + 2);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#6b5a3e';
      ctx.fillText('par ' + Math.floor(m.parSec / 60) + ':' + String(m.parSec % 60).padStart(2, '0'),
        listX + listW - 58, y + rowH / 2 + 18);
      if (isDone) {
        ctx.fillStyle = '#2a7c5f';
        ctx.font = 'bold 19px Georgia, serif';
        ctx.fillText('✓', listX + listW - 24, y + rowH / 2 + 7);
      }
    });

    // Panel detail misi terpilih.
    var sel = list[Math.max(0, Math.min(11, run.missionIndex))] || list[0];
    var dx = listX + listW + 22, dw = w - dx - 36;
    ctx.fillStyle = INK;
    roundRect(ctx, dx, listY, dw, h - listY - 58, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (sel) {
      var cargo = PUT.cargoById(sel.cargoId);
      var type2 = PUT.MISSION_TYPES.filter(function (t) { return t.id === sel.type; })[0];
      ctx.textAlign = 'left';
      ctx.fillStyle = AMBER;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText((type2 ? type2.icon + ' ' + type2.name : '') + ' · ' + WEATHER_LABEL[sel.weather], dx + 24, listY + 40);
      ctx.fillStyle = CREAM;
      ctx.font = 'bold 25px Georgia, serif';
      wrapText(ctx, sel.title, dx + 24, listY + 78, dw - 48, 30, 2);
      ctx.font = '15px Georgia, serif';
      ctx.fillStyle = 'rgba(244,236,216,0.88)';
      wrapText(ctx, sel.brief, dx + 24, listY + 150, dw - 48, 22, 5);
      var rows = [
        ['Rute', PUT.islandById(sel.fromIsland).name + ' → ' + PUT.islandById(sel.toIsland).name],
        ['Kargo', cargo.icon + ' ' + cargo.name + ' × ' + sel.packages],
        ['Berat', sel.kg + ' kg' + (cargo.fragile ? ' (rapuh)' : '')],
        ['Jarak', (sel.distanceM / 1000).toFixed(1) + ' km'],
        ['Ring', sel.ringAltM + ' m'],
        ['Hadiah', String(sel.reward)],
        ['Par', Math.floor(sel.parSec / 60) + ':' + String(sel.parSec % 60).padStart(2, '0')]
      ];
      var ry = listY + 286;
      rows.forEach(function (row) {
        ctx.fillStyle = 'rgba(244,236,216,0.62)';
        ctx.font = '13.5px Georgia, serif';
        ctx.fillText(row[0], dx + 24, ry);
        ctx.fillStyle = CREAM;
        ctx.font = 'bold 15px Georgia, serif';
        ctx.textAlign = 'right';
        ctx.fillText(row[1], dx + dw - 24, ry);
        ctx.textAlign = 'left';
        ry += 30;
      });
      ctx.fillStyle = AMBER;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText('Enter — ke hanggar, pilih pesawat', dx + 24, h - 92);
    }
    ctx.fillStyle = '#6b5a3e';
    ctx.font = '13.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('↑↓ misi · ←→ kepulauan · 1–8 lompat · Esc menu', 38, h - 20);
  }

  function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
    var words = String(text).split(' ');
    var line = '', lines = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + lines * lineH);
        lines++;
        if (lines >= maxLines) return lines;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
    return lines + 1;
  }

  function statBar(ctx, x, y, w, label, frac, text) {
    ctx.fillStyle = 'rgba(244,236,216,0.7)';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y);
    ctx.fillStyle = 'rgba(244,236,216,0.16)';
    roundRect(ctx, x + 118, y - 11, w - 190, 11, 5); ctx.fill();
    ctx.fillStyle = AMBER;
    roundRect(ctx, x + 118, y - 11, Math.max(11, (w - 190) * Math.min(1, frac)), 11, 5); ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w, y);
    ctx.textAlign = 'left';
  }

  function drawHangar(ctx, w, h, run) {
    ctx.fillStyle = '#1b2a26';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Hanggar — 12 Pesawat Pos', 36, 56);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = AMBER;
    ctx.fillText(run.mission ? 'Misi: ' + run.mission.title + ' · muatan ' + run.mission.kg + ' kg' : '',
      38, 84);

    var listX = 36, listY = 112, listW = w * 0.4, rowH = (h - listY - 64) / 12;
    PUT.PLANES.forEach(function (plane, i) {
      var y = listY + i * rowH;
      var selected = i === run.planeIndex;
      var unlocked = run.progress && run.progress.unlockedPlanes.indexOf(plane.id) >= 0;
      ctx.fillStyle = selected ? 'rgba(244,236,216,0.14)' : 'rgba(244,236,216,0.05)';
      roundRect(ctx, listX, y + 2, listW, rowH - 4, 8); ctx.fill();
      if (selected) {
        ctx.strokeStyle = AMBER; ctx.lineWidth = 2.2;
        roundRect(ctx, listX, y + 2, listW, rowH - 4, 8); ctx.stroke();
      }
      ctx.fillStyle = plane.color;
      ctx.beginPath(); ctx.arc(listX + 26, y + rowH / 2, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = plane.accent;
      ctx.beginPath(); ctx.arc(listX + 26, y + rowH / 2, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = unlocked ? CREAM : 'rgba(244,236,216,0.45)';
      ctx.font = 'bold 16.5px Georgia, serif';
      ctx.fillText(plane.name, listX + 50, y + rowH / 2 - 2);
      ctx.font = '12.5px Georgia, serif';
      ctx.fillStyle = 'rgba(244,236,216,0.66)';
      ctx.fillText(unlocked
        ? 'kargo maks ' + plane.maxCargoKg + ' kg · cruise ' + plane.cruiseKmh + ' km/j · stall ' + plane.stallKmh + ' km/j'
        : '🔒 terbuka setelah ' + plane.unlockMissions + ' misi selesai',
        listX + 50, y + rowH / 2 + 17);
    });

    var plane = PUT.PLANES[run.planeIndex];
    var unlocked2 = run.progress && run.progress.unlockedPlanes.indexOf(plane.id) >= 0;
    var px = listX + listW + 30, pw = w - px - 36;
    ctx.fillStyle = 'rgba(244,236,216,0.06)';
    roundRect(ctx, px, listY, pw, h - listY - 64, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    drawPlane(ctx, px + pw / 2, listY + 150, h / 900 * 21, plane, {
      rollDeg: -6, pitchDeg: 2, cargoKg: run.mission ? run.mission.kg : 0, gear: true
    });
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(plane.name, px + pw / 2, listY + 292);
    ctx.font = 'italic 15.5px Georgia, serif';
    ctx.fillStyle = 'rgba(244,236,216,0.85)';
    ctx.fillText(plane.desc, px + pw / 2, listY + 320);
    var sy = listY + 362;
    statBar(ctx, px + 34, sy, pw - 68, 'Kargo maks', plane.maxCargoKg / 560, plane.maxCargoKg + ' kg'); sy += 34;
    statBar(ctx, px + 34, sy, pw - 68, 'Kecepatan', plane.cruiseKmh / 260, plane.cruiseKmh + ' km/j'); sy += 34;
    statBar(ctx, px + 34, sy, pw - 68, 'Menanjak', plane.climbMs / 16, plane.climbMs.toFixed(1) + ' m/s'); sy += 34;
    statBar(ctx, px + 34, sy, pw - 68, 'Belokan', plane.turnDeg / 28, plane.turnDeg + '°/s'); sy += 34;
    statBar(ctx, px + 34, sy, pw - 68, 'Bahan bakar', plane.fuelL / 300, plane.fuelL + ' L'); sy += 44;
    ctx.textAlign = 'center';
    if (run.mission && run.mission.kg > plane.maxCargoKg) {
      ctx.fillStyle = RUST;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText('⚠ Muatan misi ' + run.mission.kg + ' kg melebihi batas pesawat ini', px + pw / 2, sy);
    } else {
      ctx.fillStyle = unlocked2 ? AMBER : 'rgba(244,236,216,0.55)';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText(unlocked2 ? 'Enter — terbang!' : 'Selesaikan ' + plane.unlockMissions + ' misi untuk membuka', px + pw / 2, sy);
    }
    ctx.fillStyle = 'rgba(244,236,216,0.7)';
    ctx.font = '13.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('←→ pesawat · Enter terbang · Esc kembali', 38, h - 22);
    if (run.message && run.messageT > 0) {
      ctx.fillStyle = AMBER;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(run.message, w / 2, h - 22);
    }
  }

  function drawResult(ctx, w, h, run) {
    menuBackdrop(ctx, w, h, run);
    ctx.fillStyle = 'rgba(14,22,20,0.62)';
    ctx.fillRect(0, 0, w, h);
    var sortie = run.sortie;
    var pw = 560, ph = 470, px = w / 2 - pw / 2, py = h / 2 - ph / 2;
    ctx.fillStyle = PAPER;
    roundRect(ctx, px, py, pw, ph, 16); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 2.4; ctx.stroke();
    var success = sortie && sortie.phase === 'done';
    ctx.textAlign = 'center';
    ctx.fillStyle = success ? '#2a7c5f' : RUST;
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText(success ? '✉ Terkirim!' : 'Sortie Gagal', w / 2, py + 66);
    ctx.fillStyle = INK;
    ctx.font = '17px Georgia, serif';
    ctx.fillText(run.mission ? run.mission.title : '', w / 2, py + 98);
    var y = py + 140;
    if (success && sortie.scoreBreakdown) {
      var b = sortie.scoreBreakdown;
      var qualityWord = { soft: 'Sentuhan sutra', firm: 'Mendarat mantap', hard: 'Landing keras', rough: 'Di luar landasan', ditch: 'Di air' }[sortie.landingQuality] || '-';
      var rows = [
        ['Landing', qualityWord],
        ['Hadiah misi', String(b.reward)],
        ['Bonus waktu', '+' + b.timeBonus],
        ['Bonus landing', '+' + b.landingBonus],
        ['Bonus rapuh utuh', '+' + b.fragileBonus],
        ['Penalti kerusakan', '−' + b.damagePenalty]
      ];
      rows.forEach(function (row) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#6b5a3e';
        ctx.font = '15.5px Georgia, serif';
        ctx.fillText(row[0], px + 70, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = INK;
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.fillText(row[1], px + pw - 70, y);
        y += 32;
      });
      ctx.strokeStyle = BRASS; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px + 70, y - 8); ctx.lineTo(px + pw - 70, y - 8); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = INK;
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('Skor ' + sortie.score, w / 2, y + 38);
      y += 66;
    } else if (sortie) {
      ctx.fillStyle = INK;
      ctx.font = '16.5px Georgia, serif';
      ctx.textAlign = 'left';
      wrapText(ctx, sortie.failReason || 'Misi belum selesai.', px + 70, y, pw - 140, 24, 3);
      y += 90;
    }
    if (run.newAchievements && run.newAchievements.length) {
      ctx.fillStyle = RUST;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'center';
      var names = run.newAchievements.map(function (id) {
        var ach = PUT.ACHIEVEMENTS.filter(function (a) { return a.id === id; })[0];
        return ach ? ach.icon + ' ' + ach.name : id;
      });
      ctx.fillText('Pencapaian baru: ' + names.join(' · '), w / 2, y + 6);
    }
    ctx.fillStyle = '#6b5a3e';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enter — papan misi', w / 2, py + ph - 30);
  }

  function drawAchievements(ctx, w, h, run) {
    ctx.fillStyle = '#1b2a26';
    ctx.fillRect(0, 0, w, h);
    var got = run.progress ? Object.keys(run.progress.achievements).length : 0;
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Pencapaian — ' + got + '/36', 36, 56);
    var cols = 6, rowsN = 6;
    var gx = 36, gy = 84, gw = (w - 72) / cols, gh = (h - gy - 56) / rowsN;
    PUT.ACHIEVEMENTS.forEach(function (ach, i) {
      var x = gx + (i % cols) * gw, y = gy + Math.floor(i / cols) * gh;
      var has = run.progress && run.progress.achievements[ach.id];
      ctx.fillStyle = has ? 'rgba(242,193,78,0.16)' : 'rgba(244,236,216,0.05)';
      roundRect(ctx, x + 5, y + 5, gw - 10, gh - 10, 10); ctx.fill();
      if (has) { ctx.strokeStyle = 'rgba(201,162,39,0.8)'; ctx.lineWidth = 1.6; ctx.stroke(); }
      ctx.textAlign = 'center';
      ctx.font = '26px Georgia, serif';
      ctx.fillStyle = has ? AMBER : 'rgba(244,236,216,0.35)';
      ctx.fillText(ach.icon, x + gw / 2, y + 42);
      ctx.font = 'bold 13.5px Georgia, serif';
      ctx.fillStyle = has ? CREAM : 'rgba(244,236,216,0.45)';
      ctx.fillText(ach.name, x + gw / 2, y + 66);
      ctx.font = '11px Georgia, serif';
      ctx.fillStyle = has ? 'rgba(244,236,216,0.75)' : 'rgba(244,236,216,0.35)';
      wrapText(ctx, ach.desc, x + gw / 2, y + 84, gw - 26, 14, 2);
    });
    ctx.fillStyle = 'rgba(244,236,216,0.7)';
    ctx.font = '13.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Esc — kembali', 38, h - 20);
  }

  PUT.Render = {
    drawPlane: drawPlane,
    draw: function (ctx, w, h, run) {
      ctx.textBaseline = 'alphabetic';
      if (run.screen === 'flight' && run.phys) drawFlight(ctx, w, h, run);
      else if (run.screen === 'missions') drawMissions(ctx, w, h, run);
      else if (run.screen === 'hangar') drawHangar(ctx, w, h, run);
      else if (run.screen === 'result') drawResult(ctx, w, h, run);
      else if (run.screen === 'achievements') drawAchievements(ctx, w, h, run);
      else drawMenu(ctx, w, h, run);
    }
  };
})();
