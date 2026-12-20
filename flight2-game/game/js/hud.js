// HUD Punggung Angin: panel instrumen kokpit (kecepatan + busur stall
// yang bergerak naik saat muatan berat, altimeter, variometer, horizon),
// pita kompas dengan penanda tujuan, indikator LIFT/SINK besar, chip
// objektif, bukti terhitung, bar throttle/bahan bakar/muatan/kerusakan.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util, C = PUT.Config;

  var INK = '#f3ead6', DIM = '#c9bfa4', PANEL = 'rgba(24,30,28,0.86)',
      EDGE = 'rgba(243,234,214,0.28)', AMBER = '#ffb84d',
      GREEN = '#7dd87d', RED = '#ff6b57';

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill(); ctx.stroke();
  }
  function label(ctx, text, x, y, size, color, align, weight) {
    ctx.fillStyle = color || INK;
    ctx.font = (weight || 600) + ' ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  // Gauge jarum: busur dari a0..a1, zona merah 0..redTo (stall).
  function gauge(ctx, cx, cy, r, frac, redFrac, title, value, unit) {
    var a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(243,234,214,0.22)';
    ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
    if (redFrac > 0) {
      ctx.strokeStyle = RED;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * U.clamp(redFrac, 0, 1));
      ctx.stroke();
    }
    var ang = a0 + (a1 - a0) * U.clamp(frac, 0, 1);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * (r - 6), cy + Math.sin(ang) * (r - 6));
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 6.284); ctx.fill();
    label(ctx, value, cx, cy + r * 0.52, 21, INK, 'center', 700);
    label(ctx, title + ' ' + unit, cx, cy + r * 0.52 + 19, 10.5, DIM, 'center');
  }

  function horizon(ctx, cx, cy, r, pitchDeg, bankDeg) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.284); ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(U.deg2rad(-bankDeg));
    var off = U.clamp(pitchDeg, -30, 30) * (r / 30);
    ctx.fillStyle = '#7fb2d9';
    ctx.fillRect(-r * 1.6, -r * 1.6 + off, r * 3.2, r * 1.6);
    ctx.fillStyle = '#6d5a3a';
    ctx.fillRect(-r * 1.6, off, r * 3.2, r * 1.6);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-r * 1.6, off); ctx.lineTo(r * 1.6, off); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = EDGE; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.284); ctx.stroke();
    // Simbol pesawat tetap.
    ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.2, cy);
    ctx.lineTo(cx, cy + 5); ctx.lineTo(cx + r * 0.2, cy);
    ctx.lineTo(cx + r * 0.62, cy);
    ctx.stroke();
    label(ctx, 'HORIZON', cx, cy + r + 13, 10.5, DIM, 'center');
  }

  function bar(ctx, x, y, w, frac, color, title, valueText) {
    label(ctx, title, x, y, 11, DIM, 'left');
    label(ctx, valueText, x + w, y, 11.5, INK, 'right', 700);
    ctx.fillStyle = 'rgba(243,234,214,0.18)';
    ctx.beginPath(); ctx.roundRect(x, y + 8, w, 9, 4); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y + 8, Math.max(4, w * U.clamp(frac, 0, 1)), 9, 4);
    ctx.fill();
  }

  // Indikator LIFT/SINK besar di kanan: panah hijau naik saat ridge
  // lift, merah turun saat lee — mekanik terbaca sekilas.
  function liftIndicator(ctx, state, W, H) {
    var s = state.plane;
    var lift = s.liftMs || 0, sink = s.sinkMs || 0;
    var net = lift - sink;
    var x = W - 168, y = H * 0.30, w = 140, h = 168;
    panel(ctx, x, y, w, h);
    var active = Math.abs(net) > 0.25;
    var up = net > 0;
    var col = !active ? DIM : up ? GREEN : RED;
    var cx = x + w / 2, cy = y + 62;
    var bob = Math.sin((state.timeSec || 0) * 4) * (active ? 5 : 0);
    ctx.fillStyle = col;
    ctx.beginPath();
    if (up || !active) {
      ctx.moveTo(cx, cy - 38 + bob);
      ctx.lineTo(cx + 27, cy - 4 + bob);
      ctx.lineTo(cx + 11, cy - 4 + bob);
      ctx.lineTo(cx + 11, cy + 34 + bob);
      ctx.lineTo(cx - 11, cy + 34 + bob);
      ctx.lineTo(cx - 11, cy - 4 + bob);
      ctx.lineTo(cx - 27, cy - 4 + bob);
    } else {
      ctx.moveTo(cx, cy + 38 + bob);
      ctx.lineTo(cx + 27, cy + 4 + bob);
      ctx.lineTo(cx + 11, cy + 4 + bob);
      ctx.lineTo(cx + 11, cy - 34 + bob);
      ctx.lineTo(cx - 11, cy - 34 + bob);
      ctx.lineTo(cx - 11, cy + 4 + bob);
      ctx.lineTo(cx - 27, cy + 4 + bob);
    }
    ctx.closePath(); ctx.fill();
    var word = !active ? 'UDARA TENANG'
      : up ? 'RIDGE LIFT' : 'SINK LEE';
    label(ctx, word, cx, y + 122, 16, col, 'center', 800);
    label(ctx, (net >= 0 ? '+' : '') + net.toFixed(1) + ' m/dtk',
          cx, y + 146, 15, INK, 'center', 700);
  }

  function compass(ctx, state, W) {
    var s = state.plane;
    var w = 460, x = W / 2 - w / 2, y = 16;
    panel(ctx, x, y, w, 46);
    var pxPerDeg = w / 120;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, 38, 9); ctx.clip();
    var names = { 0: 'U', 45: 'TL', 90: 'T', 135: 'TG',
                  180: 'S', 225: 'BD', 270: 'B', 315: 'BL' };
    for (var d = -60; d <= 60; d += 15) {
      var heading = ((Math.round(s.headingDeg / 15) * 15 + d) % 360 + 360) % 360;
      var off = U.angDiff(heading, s.headingDeg);
      var tx = W / 2 + off * pxPerDeg;
      ctx.strokeStyle = DIM; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(tx, y + 30); ctx.lineTo(tx, y + 40); ctx.stroke();
      label(ctx, names[heading] || String(heading), tx, y + 18, 13,
            names[heading] ? INK : DIM, 'center', 700);
    }
    // Penanda bearing tujuan + angin.
    if (state.sortie && state.sortie.targetBearingDeg != null) {
      var rel = U.angDiff(state.sortie.targetBearingDeg, s.headingDeg);
      if (Math.abs(rel) <= 62) {
        var mx = W / 2 + rel * pxPerDeg;
        ctx.fillStyle = AMBER;
        ctx.beginPath();
        ctx.moveTo(mx, y + 42); ctx.lineTo(mx - 8, y + 30);
        ctx.lineTo(mx + 8, y + 30);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.moveTo(W / 2, y + 8); ctx.lineTo(W / 2 - 7, y - 2);
    ctx.lineTo(W / 2 + 7, y - 2);
    ctx.closePath(); ctx.fill();
    label(ctx, Math.round(s.headingDeg) + '°', W / 2 + w / 2 + 8, y + 23,
          16, INK, 'left', 800);
    label(ctx, 'angin ' + Math.round(s.windFromDeg || 0) + '° ' +
          (s.windSpeedMs || 0).toFixed(0) + ' m/dtk',
          x - 8, y + 23, 12.5, DIM, 'right');
  }

  function draw(ctx, state, W, H) {
    var s = state.plane;
    if (!s) return;
    compass(ctx, state, W);
    liftIndicator(ctx, state, W, H);

    // Chip objektif kiri atas.
    var m = state.sortie ? state.sortie.mission : null;
    panel(ctx, 18, 16, 330, m ? 108 : 62);
    label(ctx, 'PUNGGUNG ANGIN', 36, 40, 19, AMBER, 'left', 800);
    label(ctx, C.proofLine, 36, 64, 12.5, DIM, 'left');
    if (m) {
      var dist = state.sortie.targetDistM;
      var distText = dist == null ? ''
        : dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m';
      label(ctx, m.label + ' → ' + m.toName, 36, 90, 14.5, INK, 'left', 700);
      label(ctx, m.cargoName + ' ' + state.sortie.cargoKg + ' kg · ring ' +
            distText + ' · par ' + Math.floor(m.parSec / 60) + ':' +
            ('0' + (m.parSec % 60)).slice(-2),
            36, 111, 12.5, DIM, 'left');
    }

    // Banner pesan + peringatan.
    if (state.message) {
      var tw = ctx.measureText(state.message).width;
      ctx.font = '600 16px system-ui, sans-serif';
      tw = ctx.measureText(state.message).width + 44;
      panel(ctx, W / 2 - tw / 2, 76, tw, 38);
      label(ctx, state.message, W / 2, 95, 16, INK, 'center');
    }
    if (state.warning && Math.floor((state.timeSec || 0) * 2.4) % 2 === 0) {
      label(ctx, '⚠ ' + state.warning, W / 2, 140, 24, RED, 'center', 800);
    }

    // Panel instrumen bawah.
    var pw = 780, ph = 168, px = W / 2 - pw / 2, py = H - ph - 16;
    panel(ctx, px, py, pw, ph);
    var speedKmh = s.speedMs * 3.6;
    var stallKmh = (s.stallMs || 0) * 3.6;
    gauge(ctx, px + 92, py + 74, 56, speedKmh / 260, stallKmh / 260,
          'KECEPATAN', String(Math.round(speedKmh)), 'km/j');
    label(ctx, 'stall ' + Math.round(stallKmh), px + 92, py + 150,
          11.5, RED, 'center', 700);
    gauge(ctx, px + 252, py + 74, 56, (s.y % 1000) / 1000, 0,
          'KETINGGIAN', String(Math.round(s.y)), 'm');
    label(ctx, 'tanah ' + Math.round(s.groundAltM) + ' m', px + 252,
          py + 150, 11.5, DIM, 'center');
    horizon(ctx, px + 408, py + 74, 52, s.pitchDeg, s.bankDeg);
    gauge(ctx, px + 560, py + 74, 56,
          0.5 + U.clamp(s.vspeedMs, -10, 10) / 20, 0,
          'NAIK/TURUN', (s.vspeedMs >= 0 ? '+' : '') + s.vspeedMs.toFixed(1),
          'm/dtk');
    // Bar kanan panel.
    var bx = px + 640, bw = 118;
    bar(ctx, bx, py + 18, bw, s.throttle, AMBER, 'THROTTLE',
        Math.round(s.throttle * 100) + '%');
    bar(ctx, bx, py + 58, bw, s.fuelKg / s.plane.fuelKg,
        s.fuelKg < s.plane.fuelKg * 0.15 ? RED : GREEN, 'BAHAN BAKAR',
        Math.round(s.fuelKg) + ' kg');
    bar(ctx, bx, py + 98, bw, s.cargoKg / s.plane.maxCargoKg, '#e0a458',
        'MUATAN', Math.round(s.cargoKg) + '/' + s.plane.maxCargoKg);
    bar(ctx, bx, py + 138, bw, s.damage / 100, RED, 'KERUSAKAN',
        Math.round(s.damage) + '%');
    label(ctx, s.plane.name, px + 18, py + ph - 14, 12, DIM, 'left');
  }

  PUT.HUD = { draw: draw, panel: panel, label: label, bar: bar,
              INK: INK, DIM: DIM, AMBER: AMBER, GREEN: GREEN, RED: RED };
})();
