// Ruangan Losmen Melati dalam satu frame: dinding 1974, jam besar yang
// bisa diputar, pintu tiga kunci, radio, cermin, jendela hujan, laci.
// Yang penting tertangkap mata kedua: jam dulu, lalu kunci-kuncinya.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, ((n >> 16) & 255) * f) | 0;
    var g = Math.min(255, ((n >> 8) & 255) * f) | 0;
    var b = Math.min(255, (n & 255) * f) | 0;
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  PUT.shade = shade;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  PUT.rr = rr;

  // Geometri hotspot ruangan, dipakai gambar dan hitTest bersama.
  PUT.Layout = {
    clock: { x: 640, y: 300, r: 158 },
    clockBack: { x: 428, y: 262, w: 52, h: 76 },
    clockFwd: { x: 800, y: 262, w: 52, h: 76 },
    door: { x: 1010, y: 210, w: 210, h: 520 },
    keypad: { x: 1032, y: 330, w: 74, h: 104 },
    dial: { x: 1124, y: 330, w: 74, h: 104 },
    physKey: { x: 1062, y: 470, w: 106, h: 74 },
    window: { x: 70, y: 170, w: 220, h: 330 },
    mirror: { x: 330, y: 190, w: 130, h: 260 },
    radio: { x: 96, y: 560, w: 190, h: 110 },
    drawer: { x: 520, y: 600, w: 250, h: 130 },
    bed: { x: 800, y: 640, w: 230, h: 96 },
    lamp: { x: 640, y: 96 }
  };

  function drawWall(ctx, room, rs, t) {
    var b = 0.35 + rs.brightness * 0.75;
    ctx.fillStyle = shade(room.wall, b);
    ctx.fillRect(0, 64, 1280, 666);
    // Pola wallpaper bunga tua, samar.
    ctx.fillStyle = 'rgba(255,240,210,0.05)';
    for (var x = 30; x < 1280; x += 74) {
      for (var y = 110; y < 700; y += 74) {
        ctx.beginPath();
        ctx.arc(x + ((y / 74) % 2) * 30, y, 7, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + ((y / 74) % 2) * 30, y, 2.5, 0, 7);
        ctx.fill();
      }
    }
    // Noda lembap di sudut — losmen tua tidak pernah kering.
    ctx.fillStyle = 'rgba(30,24,16,0.20)';
    ctx.beginPath(); ctx.ellipse(60, 700, 150, 60, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1240, 130, 130, 80, 0, 0, 7); ctx.fill();
    // Lis kayu + lantai papan.
    ctx.fillStyle = shade('#4a3520', b);
    ctx.fillRect(0, 700, 1280, 30);
    ctx.fillStyle = shade('#5d4226', b);
    ctx.fillRect(0, 730, 1280, 96);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (var px = 0; px < 1280; px += 92) {
      ctx.beginPath(); ctx.moveTo(px, 730); ctx.lineTo(px - 40, 826); ctx.stroke();
    }
    // Karpet lusuh di tengah.
    ctx.fillStyle = shade('#6e2f28', b);
    rr(ctx, 430, 748, 430, 62, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(240,210,150,0.35)';
    rr(ctx, 446, 758, 398, 42, 6); ctx.stroke();
    // Lampu gantung, berkedip pelan saat malam.
    var flick = rs.light === 'malam' ? 0.9 + Math.sin(t * 23) * 0.04 + (Math.sin(t * 7.3) > 0.97 ? -0.25 : 0) : 1;
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(640, 64); ctx.lineTo(640, 96); ctx.stroke();
    ctx.fillStyle = '#8a6a34';
    ctx.beginPath(); ctx.moveTo(606, 128); ctx.lineTo(674, 128); ctx.lineTo(656, 96); ctx.lineTo(624, 96); ctx.closePath(); ctx.fill();
    var glow = ctx.createRadialGradient(640, 150, 10, 640, 150, 420);
    glow.addColorStop(0, 'rgba(255,214,140,' + (0.34 * flick * (0.4 + rs.brightness)) + ')');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(180, 64, 920, 660);
    ctx.fillStyle = 'rgba(255,226,160,' + flick + ')';
    ctx.beginPath(); ctx.arc(640, 134, 13, 0, 7); ctx.fill();
  }

  function drawWindow(ctx, rs, t) {
    var w = PUT.Layout.window;
    ctx.fillStyle = '#3d2c1a';
    rr(ctx, w.x - 10, w.y - 10, w.w + 20, w.h + 20, 6); ctx.fill();
    var sky = rs.light === 'siang' ? '#b8c4b2' : rs.light === 'senja' ? '#c97e4a' : '#141c26';
    ctx.fillStyle = sky;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    if (rs.light === 'malam') {
      ctx.fillStyle = '#e8e2cc';
      ctx.beginPath(); ctx.arc(w.x + 168, w.y + 62, 24, 0, 7); ctx.fill();
      ctx.fillStyle = sky;
      ctx.beginPath(); ctx.arc(w.x + 180, w.y + 54, 21, 0, 7); ctx.fill();
      // Atap tetangga + antena.
      ctx.fillStyle = '#0c1118';
      ctx.beginPath();
      ctx.moveTo(w.x, w.y + 300); ctx.lineTo(w.x + 70, w.y + 252);
      ctx.lineTo(w.x + 150, w.y + 286); ctx.lineTo(w.x + w.w, w.y + 262);
      ctx.lineTo(w.x + w.w, w.y + w.h); ctx.lineTo(w.x, w.y + w.h);
      ctx.closePath(); ctx.fill();
    }
    // Palang jendela.
    ctx.fillStyle = '#3d2c1a';
    ctx.fillRect(w.x + w.w / 2 - 5, w.y, 10, w.h);
    ctx.fillRect(w.x, w.y + w.h / 2 - 5, w.w, 10);
    // Gorden renda setengah.
    ctx.fillStyle = 'rgba(232,220,196,0.75)';
    ctx.beginPath();
    ctx.moveTo(w.x, w.y);
    for (var i = 0; i <= 10; i++) ctx.lineTo(w.x + i * w.w / 10, w.y + 64 + Math.sin(i * 2.1) * 12);
    ctx.lineTo(w.x + w.w, w.y); ctx.closePath(); ctx.fill();
    if (rs.rain) PUT.Effects.rainOnGlass(ctx, w, t);
    // Kalender 1974 — clue tersembunyi di depan mata: angka dilingkari.
    ctx.fillStyle = '#e6dcc2';
    rr(ctx, 306, 500, 86, 108, 3); ctx.fill();
    ctx.fillStyle = '#8a2f26';
    ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('1974', 349, 526);
    ctx.fillStyle = '#3a3128'; ctx.font = '12px Georgia, serif';
    for (var r = 0; r < 4; r++) for (var c = 0; c < 7; c++) {
      ctx.fillText(String(r * 7 + c + 1), 320 + c * 10, 546 + r * 15);
    }
    ctx.strokeStyle = '#8a2f26'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(340, 572, 11, 8, -0.3, 0, 7); ctx.stroke();
  }

  function drawMirror(ctx, room, rs, t) {
    var m = PUT.Layout.mirror;
    ctx.fillStyle = '#6a4d22';
    rr(ctx, m.x - 9, m.y - 9, m.w + 18, m.h + 18, 60); ctx.fill();
    var mh = rs.mirrorHour;
    var mDay = mh >= 6 && mh < 18;
    ctx.save();
    rr(ctx, m.x, m.y, m.w, m.h, 52); ctx.clip();
    ctx.fillStyle = mDay ? '#a8b39a' : '#232a30';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    // Kamar di jam lain: jam kecil + jendela terbalik.
    ctx.fillStyle = mDay ? '#e6dcc2' : '#39424a';
    ctx.beginPath(); ctx.arc(m.x + 65, m.y + 78, 34, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 3;
    var ha = ((mh % 12) * 30 - 90) * Math.PI / 180;
    ctx.beginPath(); ctx.moveTo(m.x + 65, m.y + 78);
    ctx.lineTo(m.x + 65 + Math.cos(ha) * 22, m.y + 78 + Math.sin(ha) * 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(m.x + 65, m.y + 78); ctx.lineTo(m.x + 65, m.y + 48); ctx.stroke();
    ctx.fillStyle = mDay ? 'rgba(255,240,200,0.5)' : 'rgba(160,190,220,0.18)';
    ctx.fillRect(m.x + 18, m.y + 140, 40, 80);
    if (rs.ghostHere) PUT.Effects.ghost(ctx, m.x + 78, m.y + 196, t, 0.85);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(m.x + 20, m.y + m.h); ctx.lineTo(m.x + 84, m.y);
    ctx.lineTo(m.x + 112, m.y); ctx.lineTo(m.x + 48, m.y + m.h);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#e6dcc2'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('cermin: jam ' + (mh < 10 ? '0' : '') + mh + ':00', m.x + m.w / 2, m.y + m.h + 30);
  }

  function drawClock(ctx, state, rs, t) {
    var c = PUT.Layout.clock;
    // Bayangan jarum panjang di dinding — bergerak per jam, menunjuk clue.
    var sa = (rs.shadowAngle - 90) * Math.PI / 180;
    ctx.strokeStyle = rs.shadowPointsClue ? 'rgba(20,12,6,0.75)' : 'rgba(20,12,6,0.45)';
    ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c.x + 26, c.y + 34);
    ctx.lineTo(c.x + 26 + Math.cos(sa) * 300, c.y + 34 + Math.sin(sa) * 300);
    ctx.stroke();
    if (rs.shadowPointsClue) {
      ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('bayangan menunjuk sesuatu…', c.x, c.y + c.r + 96);
    }
    // Badan jam kayu.
    ctx.fillStyle = '#4a3018';
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#6a4a24';
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#efe3c2';
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r - 8, 0, 7); ctx.fill();
    // Angka Romawi.
    var numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#33261a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < 12; i++) {
      var a = (i * 30 - 90) * Math.PI / 180;
      ctx.font = 'bold ' + (numerals[i].length > 2 ? 24 : 30) + 'px Georgia, serif';
      ctx.fillText(numerals[i], c.x + Math.cos(a) * (c.r - 42), c.y + Math.sin(a) * (c.r - 42));
    }
    for (var mI = 0; mI < 60; mI++) {
      var ma = (mI * 6 - 90) * Math.PI / 180;
      ctx.strokeStyle = '#8a7550'; ctx.lineWidth = mI % 5 === 0 ? 3 : 1;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(ma) * (c.r - 16), c.y + Math.sin(ma) * (c.r - 16));
      ctx.lineTo(c.x + Math.cos(ma) * (c.r - 24), c.y + Math.sin(ma) * (c.r - 24));
      ctx.stroke();
    }
    var ang = PUT.Clock.angles(state.clock);
    function hand(deg, len, width, color) {
      var a = (deg - 90) * Math.PI / 180;
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x - Math.cos(a) * 22, c.y - Math.sin(a) * 22);
      ctx.lineTo(c.x + Math.cos(a) * len, c.y + Math.sin(a) * len);
      ctx.stroke();
    }
    hand(ang.hourHand, c.r - 78, 13, '#2a1c10');
    hand(ang.minuteHand, c.r - 40, 8, '#2a1c10');
    // Detik hidup.
    var sec = (t % 60) * 6;
    hand(sec, c.r - 30, 2.5, '#a03a2a');
    ctx.fillStyle = '#a03a2a';
    ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#6a4a24'; ctx.font = 'italic 17px Georgia, serif';
    ctx.fillText('Losmen Melati · 1974', c.x, c.y + 58);
    ctx.textBaseline = 'alphabetic';
    // Panah putar jam.
    [PUT.Layout.clockBack, PUT.Layout.clockFwd].forEach(function (b, idx) {
      ctx.fillStyle = 'rgba(30,20,12,0.78)';
      rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 2; rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(idx === 0 ? '◀' : '▶', b.x + b.w / 2, b.y + 50);
      ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#e6dcc2';
      ctx.fillText(idx === 0 ? '−1 jam' : '+1 jam', b.x + b.w / 2, b.y + 70);
    });
  }

  function drawDoor(ctx, state, rs, locks) {
    var d = PUT.Layout.door;
    ctx.fillStyle = '#3a2814';
    rr(ctx, d.x - 12, d.y - 12, d.w + 24, d.h + 12, 8); ctx.fill();
    ctx.fillStyle = '#5a3d1e';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3;
    for (var i = 0; i < 4; i++) {
      rr(ctx, d.x + 22, d.y + 26 + i * 66, d.w - 44, 52, 6); ctx.stroke();
    }
    // Papan nomor kamar.
    ctx.fillStyle = '#e6dcc2';
    rr(ctx, d.x + 62, d.y + 18, 86, 44, 6); ctx.fill();
    ctx.fillStyle = '#8a2f26'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(PUT.Run.room().no), d.x + 105, d.y + 52);
    // Tiga kunci terlihat: keypad, dial, kunci fisik berantai.
    var kp = PUT.Layout.keypad;
    ctx.fillStyle = locks[0].active ? '#2e4a3a' : '#26302c';
    rr(ctx, kp.x, kp.y, kp.w, kp.h, 8); ctx.fill();
    ctx.strokeStyle = locks[0].active ? '#7fd08a' : '#5a6a60'; ctx.lineWidth = 2;
    rr(ctx, kp.x, kp.y, kp.w, kp.h, 8); ctx.stroke();
    ctx.fillStyle = '#b8e6c0'; ctx.font = 'bold 17px monospace';
    ctx.fillText(rs.radioOn ? rs.radioCode : '••••', kp.x + kp.w / 2, kp.y + 26);
    ctx.fillStyle = '#d8e2d2';
    for (var r = 0; r < 3; r++) for (var cc = 0; cc < 3; cc++) {
      ctx.beginPath(); ctx.arc(kp.x + 18 + cc * 19, kp.y + 46 + r * 19, 6.5, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#e6dcc2'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('keypad', kp.x + kp.w / 2, kp.y + kp.h + 18);

    var dl = PUT.Layout.dial;
    ctx.fillStyle = '#33291c';
    rr(ctx, dl.x, dl.y, dl.w, dl.h, 8); ctx.fill();
    ctx.strokeStyle = locks[1].active ? '#f2c14e' : '#7a6a4a'; ctx.lineWidth = 2;
    rr(ctx, dl.x, dl.y, dl.w, dl.h, 8); ctx.stroke();
    ctx.fillStyle = '#c9a24e';
    ctx.beginPath(); ctx.arc(dl.x + dl.w / 2, dl.y + 46, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6a34';
    ctx.beginPath(); ctx.arc(dl.x + dl.w / 2, dl.y + 46, 21, 0, 7); ctx.fill();
    for (var n = 0; n < 12; n++) {
      var a = n * Math.PI / 6;
      ctx.fillStyle = '#f2e2b0';
      ctx.beginPath();
      ctx.arc(dl.x + dl.w / 2 + Math.cos(a) * 26, dl.y + 46 + Math.sin(a) * 26, 2.4, 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(dl.x + dl.w / 2, dl.y + 46);
    ctx.lineTo(dl.x + dl.w / 2, dl.y + 24); ctx.stroke();
    ctx.fillStyle = '#e6dcc2'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('dial', dl.x + dl.w / 2, dl.y + dl.h + 18);

    var pk = PUT.Layout.physKey;
    ctx.strokeStyle = '#9a9a92'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(d.x + 8, pk.y + 16); ctx.lineTo(d.x + d.w - 8, pk.y + 40); ctx.stroke();
    ctx.fillStyle = '#4a4a44';
    rr(ctx, pk.x, pk.y, pk.w, pk.h, 10); ctx.fill();
    ctx.strokeStyle = locks[2].active ? '#f2c14e' : '#8a8a80'; ctx.lineWidth = 2;
    rr(ctx, pk.x, pk.y, pk.w, pk.h, 10); ctx.stroke();
    ctx.fillStyle = '#1c1c18';
    ctx.beginPath(); ctx.arc(pk.x + pk.w / 2, pk.y + 30, 11, 0, 7); ctx.fill();
    ctx.fillRect(pk.x + pk.w / 2 - 4, pk.y + 34, 8, 20);
    ctx.fillStyle = '#e6dcc2'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('kunci rantai', pk.x + pk.w / 2, pk.y + pk.h + 18);
    // Gagang + cahaya celah pintu.
    ctx.fillStyle = '#c9a24e';
    ctx.beginPath(); ctx.arc(d.x + 26, d.y + 330, 11, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,0.5)';
    ctx.fillRect(d.x - 3, d.y + d.h - 6, d.w + 6, 5);
  }

  function drawFurniture(ctx, room, rs, state, t) {
    // Radio di meja kecil.
    var rd = PUT.Layout.radio;
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(rd.x - 14, rd.y + rd.h, rd.w + 28, 14);
    ctx.fillRect(rd.x - 4, rd.y + rd.h + 14, 12, 60);
    ctx.fillRect(rd.x + rd.w - 8, rd.y + rd.h + 14, 12, 60);
    ctx.fillStyle = '#7a4a26';
    rr(ctx, rd.x, rd.y, rd.w, rd.h, 12); ctx.fill();
    ctx.fillStyle = '#5d3a1e';
    rr(ctx, rd.x + 12, rd.y + 14, 92, rd.h - 28, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(230,210,170,0.5)'; ctx.lineWidth = 2;
    for (var i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(rd.x + 20, rd.y + 26 + i * 13);
      ctx.lineTo(rd.x + 96, rd.y + 26 + i * 13); ctx.stroke();
    }
    // Skala frekuensi + jarum.
    ctx.fillStyle = rs.radioOn ? '#f2d98a' : '#c9b48a';
    rr(ctx, rd.x + 114, rd.y + 16, 62, 34, 4); ctx.fill();
    ctx.strokeStyle = '#8a2f26'; ctx.lineWidth = 2;
    var nx = rd.x + 122 + (rs.radioOn ? 44 : 12);
    ctx.beginPath(); ctx.moveTo(nx, rd.y + 20); ctx.lineTo(nx, rd.y + 46); ctx.stroke();
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath(); ctx.arc(rd.x + 132, rd.y + 76, 13, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(rd.x + 162, rd.y + 76, 13, 0, 7); ctx.fill();
    // Antena miring.
    ctx.strokeStyle = '#b8b8ae'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(rd.x + rd.w - 16, rd.y + 6);
    ctx.lineTo(rd.x + rd.w + 62, rd.y - 96); ctx.stroke();
    if (rs.radioOn) {
      ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 21px monospace'; ctx.textAlign = 'center';
      ctx.fillText('♪ ' + rs.radioCode + ' ♪', rd.x + rd.w / 2, rd.y - 18);
      PUT.Effects.soundWaves(ctx, rd.x + 58, rd.y + 52, t);
    } else {
      ctx.fillStyle = 'rgba(230,220,194,0.75)'; ctx.font = 'italic 14px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('radio diam…', rd.x + rd.w / 2, rd.y - 14);
    }

    // Lemari laci di bawah jam.
    var dr = PUT.Layout.drawer;
    ctx.fillStyle = '#5a4024';
    rr(ctx, dr.x, dr.y, dr.w, dr.h, 8); ctx.fill();
    for (var r2 = 0; r2 < 2; r2++) for (var c2 = 0; c2 < 2; c2++) {
      var open = rs.drawerOpen && r2 === 0 && c2 === 1;
      ctx.fillStyle = open ? '#2e2012' : '#6a4c2a';
      rr(ctx, dr.x + 14 + c2 * 116, dr.y + 14 + r2 * 56 + (open ? 10 : 0), 104, 44, 5); ctx.fill();
      ctx.fillStyle = '#c9a24e';
      ctx.beginPath();
      ctx.arc(dr.x + 66 + c2 * 116, dr.y + 36 + r2 * 56 + (open ? 10 : 0), 6, 0, 7); ctx.fill();
      if (open) {
        ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('laci terbuka!', dr.x + 182, dr.y + 8);
      }
    }
    // Foto lama + lilin di atas lemari: clue di depan mata.
    ctx.fillStyle = '#e6dcc2';
    rr(ctx, dr.x + 18, dr.y - 74, 62, 78, 3); ctx.fill();
    ctx.fillStyle = '#8a7a5e';
    ctx.fillRect(dr.x + 25, dr.y - 67, 48, 52);
    ctx.fillStyle = '#4a3c2a';
    ctx.beginPath(); ctx.arc(dr.x + 49, dr.y - 48, 11, 0, 7); ctx.fill();
    ctx.fillRect(dr.x + 34, dr.y - 38, 30, 22);
    ctx.fillStyle = '#33261a'; ctx.font = 'italic 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('pemilik, 1974', dr.x + 49, dr.y - 6);
    // Lilin menyala.
    ctx.fillStyle = '#e8e0cc';
    ctx.fillRect(dr.x + 206, dr.y - 44, 16, 44);
    var fl = Math.sin(t * 11) * 2;
    ctx.fillStyle = '#f2a83e';
    ctx.beginPath(); ctx.ellipse(dr.x + 214 + fl, dr.y - 56, 6, 12, fl * 0.04, 0, 7); ctx.fill();
    ctx.fillStyle = '#fbe3a0';
    ctx.beginPath(); ctx.ellipse(dr.x + 214 + fl, dr.y - 52, 3, 6, 0, 0, 7); ctx.fill();

    // Ranjang besi + bantal; hantu duduk bila jamnya.
    var bd = PUT.Layout.bed;
    ctx.fillStyle = '#3c3c38';
    ctx.fillRect(bd.x, bd.y - 46, 10, 130);
    ctx.fillRect(bd.x + bd.w - 10, bd.y - 30, 10, 114);
    ctx.fillStyle = '#b8a888';
    rr(ctx, bd.x, bd.y, bd.w, 34, 8); ctx.fill();
    ctx.fillStyle = '#7a4a3e';
    rr(ctx, bd.x + 66, bd.y + 6, bd.w - 66, 40, 8); ctx.fill();
    ctx.fillStyle = '#e6dcc2';
    rr(ctx, bd.x + 10, bd.y - 8, 62, 26, 10); ctx.fill();
    if (rs.ghostHere) {
      PUT.Effects.ghost(ctx, bd.x + 120, bd.y - 26, t, 1.25);
      ctx.fillStyle = 'rgba(220,232,240,0.9)'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(rs.ghostName, bd.x + 120, bd.y - 118);
    }
    // Tema kamar: benda khas tamu terakhir di dinding.
    ctx.fillStyle = 'rgba(230,220,194,0.85)'; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(room.theme + ' — ' + room.guest, 76, 148);
  }

  PUT.Room = {
    draw: function (ctx, state, t) {
      var room = PUT.Run.room();
      var rs = PUT.Run.roomState();
      drawWall(ctx, room, rs, t);
      drawWindow(ctx, rs, t);
      drawMirror(ctx, room, rs, t);
      drawClock(ctx, state, rs, t);
      drawDoor(ctx, state, rs, PUT.Run.locksVisible());
      drawFurniture(ctx, room, rs, state, t);
      PUT.Effects.dust(ctx, t, rs.brightness);
      if (rs.trainPassing) PUT.Effects.trainShake(ctx, t);
      // Gelap malam menelan sudut ruangan.
      if (rs.light === 'malam') {
        var vg = ctx.createRadialGradient(640, 420, 260, 640, 420, 820);
        vg.addColorStop(0, 'rgba(8,6,10,0)');
        vg.addColorStop(1, 'rgba(8,6,10,0.55)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 64, 1280, 762);
      }
    }
  };
})();
