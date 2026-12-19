// Pos Udara Terakhir — HUD: instrumen hidup, panel kokpit, banner misi.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};

  var CREAM = '#f4ecd8', BRASS = '#c9a227', PANEL = 'rgba(26,38,34,0.92)';
  var RUST = '#e4572e', AMBER = '#f2c14e', TEAL = '#2a9d8f', RED = '#d64541';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Jarum gauge bundar bergaya instrumen tua: bezel kuningan, muka krem gelap.
  function gauge(ctx, cx, cy, r, label, valueText, frac, opts) {
    opts = opts || {};
    ctx.fillStyle = '#141d1a';
    ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#1f2c28';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

    var a0 = Math.PI * 0.75, a1 = Math.PI * 2.25; // sapuan 270°
    // Busur merah (zona bahaya), mis. di bawah kecepatan stall.
    if (opts.redTo !== undefined && opts.redTo > 0) {
      ctx.strokeStyle = RED; ctx.lineWidth = r * 0.13;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.82, a0, a0 + (a1 - a0) * Math.min(1, opts.redTo));
      ctx.stroke();
    }
    if (opts.greenFrom !== undefined) {
      ctx.strokeStyle = TEAL; ctx.lineWidth = r * 0.13;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.82, a0 + (a1 - a0) * opts.greenFrom, a1);
      ctx.stroke();
    }
    // Garis skala.
    ctx.strokeStyle = 'rgba(244,236,216,0.75)';
    for (var i = 0; i <= 10; i++) {
      var a = a0 + (a1 - a0) * i / 10;
      var inner = i % 5 === 0 ? r * 0.66 : r * 0.74;
      ctx.lineWidth = i % 5 === 0 ? 2.2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
      ctx.stroke();
    }
    // Jarum.
    var f = Math.max(0, Math.min(1, frac));
    var na = a0 + (a1 - a0) * f;
    ctx.strokeStyle = opts.needle || AMBER;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(na) * r * 0.18, cy - Math.sin(na) * r * 0.18);
    ctx.lineTo(cx + Math.cos(na) * r * 0.8, cy + Math.sin(na) * r * 0.8);
    ctx.stroke();
    ctx.fillStyle = BRASS;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2); ctx.fill();
    // Label + angka digital.
    ctx.fillStyle = 'rgba(244,236,216,0.72)';
    ctx.font = '600 ' + Math.max(9, r * 0.2) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + r * 0.52);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold ' + Math.max(12, r * 0.34) + 'px "Courier New", monospace';
    ctx.fillText(valueText, cx, cy + r * 0.86);
  }

  function bar(ctx, x, y, w, h, frac, color, label, valueText) {
    ctx.fillStyle = 'rgba(244,236,216,0.16)';
    roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    var f = Math.max(0, Math.min(1, frac));
    if (f > 0.01) {
      ctx.fillStyle = color;
      roundRect(ctx, x, y, Math.max(h, w * f), h, h / 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(244,236,216,0.78)';
    ctx.font = '600 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 5);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + w, y - 5);
    ctx.textAlign = 'left';
  }

  PUT.HUD = {
    draw: function (ctx, w, h, run) {
      if (run.screen !== 'flight' || !run.phys) return;
      var phys = run.phys, plane = run.plane, mission = run.mission;
      var speedKmh = phys.speedMs * 3.6;
      var stallKmh = phys.stallSpeedMs * 3.6;
      var to = mission ? PUT.islandById(mission.toIsland) : null;
      var distTo = to ? Math.hypot(to.runwayX - phys.x, to.runwayY - phys.y) : 0;

      // --- Pita kompas di atas tengah ---
      var tapeW = Math.min(430, w * 0.42), tapeX = w / 2 - tapeW / 2, tapeY = 14;
      ctx.fillStyle = PANEL;
      roundRect(ctx, tapeX, tapeY, tapeW, 40, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(201,162,39,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
      var pxPerDeg = tapeW / 90;
      ctx.save();
      roundRect(ctx, tapeX + 3, tapeY + 3, tapeW - 6, 34, 7); ctx.clip();
      var dirs = { 0: 'U', 45: 'TL', 90: 'T', 135: 'TG', 180: 'S', 225: 'BD', 270: 'B', 315: 'BL' };
      for (var deg = -60; deg <= 420; deg += 5) {
        var rel = ((deg - phys.headingDeg + 540) % 360) - 180;
        if (Math.abs(rel) > 48) continue;
        var x = w / 2 + rel * pxPerDeg;
        var norm = ((deg % 360) + 360) % 360;
        ctx.strokeStyle = 'rgba(244,236,216,0.8)';
        ctx.lineWidth = norm % 45 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, tapeY + 30);
        ctx.lineTo(x, tapeY + (norm % 45 === 0 ? 20 : 25));
        ctx.stroke();
        if (dirs[norm] !== undefined) {
          ctx.fillStyle = norm === 0 ? RUST : CREAM;
          ctx.font = 'bold 14px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText(dirs[norm], x, tapeY + 17);
        } else if (norm % 30 === 0) {
          ctx.fillStyle = 'rgba(244,236,216,0.65)';
          ctx.font = '10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(norm / 10), x, tapeY + 16);
        }
      }
      // Penanda arah tujuan (segitiga kuningan).
      if (to) {
        var bearing = (Math.atan2(to.runwayX - phys.x, to.runwayY - phys.y) * 180 / Math.PI + 360) % 360;
        var bRel = ((bearing - phys.headingDeg + 540) % 360) - 180;
        var bx = w / 2 + Math.max(-46, Math.min(46, bRel)) * pxPerDeg;
        ctx.fillStyle = AMBER;
        ctx.beginPath();
        ctx.moveTo(bx, tapeY + 36); ctx.lineTo(bx - 6, tapeY + 27); ctx.lineTo(bx + 6, tapeY + 27);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = AMBER;
      ctx.beginPath();
      ctx.moveTo(w / 2, tapeY + 40); ctx.lineTo(w / 2 - 7, tapeY + 30); ctx.lineTo(w / 2 + 7, tapeY + 30);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = CREAM;
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.round(phys.headingDeg)).padStart(3, '0') + '°', w / 2, tapeY + 58);

      // --- Chip objektif kiri atas ---
      if (mission) {
        var chipW = 318;
        ctx.fillStyle = PANEL;
        roundRect(ctx, 16, 14, chipW, 86, 10); ctx.fill();
        ctx.strokeStyle = 'rgba(201,162,39,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = AMBER;
        ctx.font = 'bold 16px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText(mission.title, 30, 40);
        ctx.fillStyle = CREAM;
        ctx.font = '13.5px Georgia, serif';
        var cargo = PUT.cargoById(mission.cargoId);
        ctx.fillText(cargo.icon + ' ' + cargo.name + ' · ' + mission.kg + ' kg · hadiah ' + mission.reward, 30, 62);
        ctx.fillStyle = 'rgba(244,236,216,0.78)';
        ctx.fillText('Tujuan ' + (to ? to.name : '-') + ' · ' +
          (distTo >= 1000 ? (distTo / 1000).toFixed(1) + ' km' : Math.round(distTo) + ' m') +
          ' · ring ' + mission.ringAltM + ' m', 30, 84);
      }

      // --- Bukti terhitung kanan atas ---
      var proof = '96 misi · 48 landasan · 24 kargo · 12 pesawat';
      ctx.font = '600 13px Georgia, serif';
      var proofW = ctx.measureText(proof).width + 28;
      ctx.fillStyle = PANEL;
      roundRect(ctx, w - proofW - 16, 14, proofW, 34, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(201,162,39,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'center';
      ctx.fillText(proof, w - proofW / 2 - 16, 36);
      // Waktu sortie + par.
      if (run.sortie) {
        var t = Math.floor(run.sortie.elapsedSec);
        var tText = 'Waktu ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') +
          ' / par ' + Math.floor(mission.parSec / 60) + ':' + String(mission.parSec % 60).padStart(2, '0');
        ctx.fillStyle = PANEL;
        roundRect(ctx, w - proofW - 16, 56, proofW, 30, 9); ctx.fill();
        ctx.fillStyle = run.sortie.elapsedSec > mission.parSec ? RUST : CREAM;
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText(tText, w - proofW / 2 - 16, 76);
      }

      // --- Banner pesan ---
      if (run.message && run.messageT > 0) {
        ctx.font = '600 17px Georgia, serif';
        var mw = Math.min(w - 80, ctx.measureText(run.message).width + 44);
        ctx.fillStyle = 'rgba(20,29,26,0.88)';
        roundRect(ctx, w / 2 - mw / 2, 84, mw, 40, 10); ctx.fill();
        ctx.strokeStyle = 'rgba(201,162,39,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = CREAM;
        ctx.textAlign = 'center';
        ctx.fillText(run.message, w / 2, 110);
      }

      // --- Peringatan ---
      var warnY = 140;
      phys.warnings.slice(0, 2).forEach(function (warn) {
        var urgent = warn.indexOf('STALL') >= 0 || warn.indexOf('habis') >= 0;
        if (urgent && Math.floor(run.time * 3) % 2 === 0) return; // berkedip
        ctx.font = 'bold 17px Georgia, serif';
        var ww = ctx.measureText(warn).width + 40;
        ctx.fillStyle = urgent ? 'rgba(160,32,28,0.92)' : 'rgba(120,72,16,0.92)';
        roundRect(ctx, w / 2 - ww / 2, warnY, ww, 36, 9); ctx.fill();
        ctx.fillStyle = '#fff6e0';
        ctx.textAlign = 'center';
        ctx.fillText(warn, w / 2, warnY + 24);
        warnY += 44;
      });

      // --- Panel instrumen bawah ---
      var panelH = 158, panelY = h - panelH;
      var grad = ctx.createLinearGradient(0, panelY, 0, h);
      grad.addColorStop(0, 'rgba(34,51,46,0.94)');
      grad.addColorStop(1, 'rgba(18,27,24,0.97)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, panelY, w, panelH);
      ctx.fillStyle = BRASS;
      ctx.fillRect(0, panelY, w, 3);
      // Sekrup panel.
      ctx.fillStyle = 'rgba(201,162,39,0.8)';
      [18, w - 18].forEach(function (sx) {
        ctx.beginPath(); ctx.arc(sx, panelY + 16, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx, h - 16, 4, 0, Math.PI * 2); ctx.fill();
      });

      var cy = panelY + panelH / 2 - 4;
      var r = 56;
      var maxSpeedKmh = plane.cruiseKmh * 1.45;
      // Kecepatan: busur merah sampai stall — bergerak naik saat muatan berat.
      gauge(ctx, 96, cy, r, 'KECEPATAN km/j', String(Math.round(speedKmh)),
        speedKmh / maxSpeedKmh, { redTo: stallKmh / maxSpeedKmh, needle: phys.stalling ? RED : AMBER });
      // Ketinggian.
      gauge(ctx, 240, cy, r, 'KETINGGIAN m', String(Math.round(phys.altM)),
        phys.altM / 1600, {});
      // Variometer: tengah = 0.
      gauge(ctx, 384, cy, r, 'NAIK/TURUN m/s',
        (phys.verticalMs >= 0 ? '+' : '') + phys.verticalMs.toFixed(1),
        0.5 + phys.verticalMs / 24, { needle: phys.verticalMs < -4 ? RED : TEAL });

      // Horizon buatan kecil.
      var hx = 512, hr = 44;
      ctx.save();
      ctx.beginPath(); ctx.arc(hx, cy, hr, 0, Math.PI * 2); ctx.clip();
      ctx.translate(hx, cy);
      ctx.rotate(-phys.rollDeg * Math.PI / 180);
      var pitchPx = phys.pitchDeg * 1.7;
      ctx.fillStyle = '#7fb5c9';
      ctx.fillRect(-hr * 1.6, -hr * 1.6 + pitchPx, hr * 3.2, hr * 1.6);
      ctx.fillStyle = '#6b5136';
      ctx.fillRect(-hr * 1.6, pitchPx, hr * 3.2, hr * 1.6);
      ctx.strokeStyle = CREAM; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-hr, pitchPx); ctx.lineTo(hr, pitchPx); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = BRASS; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(hx, cy, hr + 3, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx - 26, cy); ctx.lineTo(hx - 8, cy); ctx.lineTo(hx, cy + 6);
      ctx.lineTo(hx + 8, cy); ctx.lineTo(hx + 26, cy);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244,236,216,0.72)';
      ctx.font = '600 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('HORIZON', hx, cy + hr + 18);

      // Bar kanan: throttle, bahan bakar, muatan, kerusakan.
      var barX = Math.max(600, w - 470), barW = w - barX - 34;
      var by = panelY + 40;
      bar(ctx, barX, by, barW, 13, phys.throttle, AMBER, 'THROTTLE',
        Math.round(phys.throttle * 100) + '%');
      by += 40;
      var fuelFrac = phys.fuelL / plane.fuelL;
      bar(ctx, barX, by, barW, 13, fuelFrac, fuelFrac < 0.15 ? RED : TEAL, 'BAHAN BAKAR',
        Math.round(phys.fuelL) + ' / ' + plane.fuelL + ' L');
      by += 40;
      var cargoFrac = phys.cargoKg / plane.maxCargoKg;
      bar(ctx, barX, by, barW, 13, cargoFrac,
        cargoFrac > 0.85 ? RED : cargoFrac > 0.55 ? RUST : AMBER,
        'MUATAN — stall ' + Math.round(stallKmh) + ' km/j',
        Math.round(phys.cargoKg) + ' / ' + plane.maxCargoKg + ' kg');
      if (phys.damage > 0) {
        by += 34;
        bar(ctx, barX, by, barW, 10, phys.damage / 100, RED, 'KERUSAKAN',
          Math.round(phys.damage) + '%');
      }

      // Nama pesawat + berat total di panel kiri bawah gauge.
      ctx.fillStyle = 'rgba(244,236,216,0.66)';
      ctx.font = 'italic 12.5px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(plane.name + ' · berat total ' + Math.round(phys.totalMassKg) + ' kg', 30, h - 12);

      if (run.paused) {
        ctx.fillStyle = 'rgba(10,16,14,0.55)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = CREAM;
        ctx.font = 'bold 40px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('Jeda', w / 2, h / 2 - 8);
        ctx.font = '16px Georgia, serif';
        ctx.fillText('P untuk lanjut · Esc ke menu', w / 2, h / 2 + 28);
      }
    }
  };
})();
