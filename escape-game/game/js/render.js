// Layar Losmen Melati: kamar satu frame, papan 12 kamar, cermin jam
// lain, kunci terakhir deduksi, dan fajar. hitTest memetakan klik ke aksi.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});
  var zones = [];
  var t0 = (typeof performance !== 'undefined' ? performance.now() : 0);

  function zone(x, y, w, h, action) { zones.push({ x: x, y: y, w: w, h: h, action: action }); }
  function inBox(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

  function backdrop(ctx, state) {
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, 64, 1280, 762);
    ctx.fillStyle = 'rgba(255,240,210,0.04)';
    for (var x = 30; x < 1280; x += 74) for (var y = 110; y < 800; y += 74) {
      ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
    }
  }

  function drawRooms(ctx, state, t) {
    backdrop(ctx, state);
    ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText('Dua belas kamar Losmen Melati', 48, 122);
    ctx.fillStyle = '#c9b48a'; ctx.font = '17px Georgia, serif';
    ctx.fillText('Jam sekarang ' + PUT.Clock.label(state.clock) +
      ' — tiap kamar berubah mengikuti jam dindingnya.', 48, 152);
    PUT.Rooms.all.forEach(function (room, i) {
      var col = i % 4, row = Math.floor(i / 4);
      var x = 48 + col * 302, y = 178 + row * 168, w = 282, h = 148;
      var rs = PUT.Rooms.stateAt(room, state.clock.hour);
      var prog = PUT.Run.progressOfRoom(room.id);
      var done = state.roomDone[room.id];
      ctx.fillStyle = PUT.shade(room.wall, 0.55 + rs.brightness * 0.6);
      PUT.rr(ctx, x, y, w, h, 12); ctx.fill();
      ctx.strokeStyle = done ? '#7fd08a' : '#c9a24e'; ctx.lineWidth = 2;
      PUT.rr(ctx, x, y, w, h, 12); ctx.stroke();
      // Pintu mini + nomor.
      ctx.fillStyle = '#4a3018';
      ctx.fillRect(x + w - 64, y + 34, 46, h - 34);
      ctx.fillStyle = '#e6dcc2'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(String(room.no), x + w - 41, y + 62);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#efe3c2'; ctx.font = 'bold 21px Georgia, serif';
      ctx.fillText(room.name, x + 18, y + 38);
      ctx.fillStyle = 'rgba(239,227,194,0.85)'; ctx.font = '15px Georgia, serif';
      ctx.fillText(room.guest, x + 18, y + 64);
      ctx.fillText(room.theme, x + 18, y + 86);
      var tags = [];
      if (rs.ghostHere) tags.push('👻 hantu ada');
      if (rs.radioOn) tags.push('📻 radio ' + rs.radioCode);
      if (rs.drawerOpen) tags.push('laci terbuka');
      if (rs.shadowPointsClue) tags.push('bayangan menunjuk');
      ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(tags.length ? tags.join(' · ') : rs.light, x + 18, y + 112);
      ctx.fillStyle = '#2a2018';
      PUT.rr(ctx, x + 18, y + h - 24, 180, 10, 5); ctx.fill();
      ctx.fillStyle = done ? '#7fd08a' : '#f2c14e';
      if (prog.done) { PUT.rr(ctx, x + 18, y + h - 24, 180 * prog.done / prog.total, 10, 5); ctx.fill(); }
      ctx.fillStyle = '#efe3c2'; ctx.font = '14px Georgia, serif';
      ctx.fillText(prog.done + '/' + prog.total + ' puzzle', x + 206, y + h - 14);
      zone(x, y, w, h, { type: 'room', roomId: room.id });
    });
    // Pencapaian terbuka.
    ctx.fillStyle = '#c9b48a'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText('Pencapaian ' + state.achievements.length + '/48', 48, 716);
    PUT.Data.achievements.forEach(function (a, i) {
      var x = 48 + (i % 24) * 50, y = 730 + Math.floor(i / 24) * 42;
      var open = state.achievements.indexOf(a.id) >= 0;
      ctx.fillStyle = open ? '#f2c14e' : '#3a2e20';
      ctx.beginPath(); ctx.arc(x + 16, y + 16, 14, 0, 7); ctx.fill();
      ctx.fillStyle = open ? '#33261a' : '#6a5a44';
      ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(open ? '★' : '·', x + 16, y + 22);
    });
  }

  function drawMirror(ctx, state, t) {
    PUT.Room.draw(ctx, state, t);
    var room = PUT.Run.room(), rs = PUT.Run.roomState();
    // Cermin membesar: kamar yang sama pada jam lain.
    ctx.fillStyle = 'rgba(10,8,12,0.55)';
    ctx.fillRect(0, 64, 1280, 762);
    var x = 390, y = 110, w = 500, h = 620;
    ctx.fillStyle = '#6a4d22';
    PUT.rr(ctx, x - 14, y - 14, w + 28, h + 28, 90); ctx.fill();
    ctx.save();
    PUT.rr(ctx, x, y, w, h, 80); ctx.clip();
    var mh = rs.mirrorHour, mDay = mh >= 6 && mh < 18;
    ctx.fillStyle = mDay ? '#9aa88e' : '#1e262e';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PUT.shade(room.wall, mDay ? 1.05 : 0.45);
    ctx.fillRect(x, y, w, h - 130);
    // Jam di jam lain.
    ctx.fillStyle = '#efe3c2';
    ctx.beginPath(); ctx.arc(x + 250, y + 190, 104, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(x + 250, y + 190, 104, 0, 7); ctx.stroke();
    var ha = ((mh % 12) * 30 - 90) * Math.PI / 180;
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 250, y + 190);
    ctx.lineTo(x + 250 + Math.cos(ha) * 62, y + 190 + Math.sin(ha) * 62); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 250, y + 190); ctx.lineTo(x + 250, y + 112); ctx.stroke();
    // Jendela + pintu terbalik, hantu bila jam cermin = jam hantu.
    ctx.fillStyle = mDay ? '#c8d4bc' : '#141c26';
    ctx.fillRect(x + 330, y + 90, 120, 210);
    ctx.fillStyle = '#4a3018';
    ctx.fillRect(x + 40, y + 240, 110, 280);
    if (mh === room.ghostHour) PUT.Effects.ghost(ctx, x + 250, y + 470, t, 1.7);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.moveTo(x + 90, y + h); ctx.lineTo(x + 300, y); ctx.lineTo(x + 380, y); ctx.lineTo(x + 170, y + h);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f2e2b0'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(room.name + ' pada jam ' + (mh < 10 ? '0' : '') + mh + ':00', 640, 786);
    ctx.fillStyle = '#c9b48a'; ctx.font = '16px Georgia, serif';
    ctx.fillText('Cermin tidak berbohong, hanya beda jam. Klik untuk kembali.', 640, 812);
    zone(0, 64, 1280, 762, { type: 'screen', screen: 'room' });
  }

  function drawFinal(ctx, state, t) {
    backdrop(ctx, state);
    ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 36px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('Kunci terakhir Losmen Melati', 640, 128);
    ctx.fillStyle = '#c9b48a'; ctx.font = '18px Georgia, serif';
    ctx.fillText('Lima clue, satu jam kematian. Kunci ini tidak menerima tebakan.', 640, 160);
    // Lima clue deduksi.
    PUT.Data.finalLock.clues.forEach(function (c, i) {
      var x = 90 + i * 226, y = 196;
      var read = state.inv.readDeduction.indexOf(c.id) >= 0;
      ctx.fillStyle = read ? '#efe3c2' : '#4a3e2e';
      PUT.rr(ctx, x, y, 206, 196, 10); ctx.fill();
      ctx.strokeStyle = read ? '#c9a24e' : '#6a5a44'; ctx.lineWidth = 2;
      PUT.rr(ctx, x, y, 206, 196, 10); ctx.stroke();
      ctx.fillStyle = read ? '#8a2f26' : '#8a7a64';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText('clue ' + (i + 1), x + 103, y + 34);
      ctx.fillStyle = read ? '#33261a' : '#a8946e';
      ctx.font = '15px Georgia, serif';
      wrapText(ctx, read ? c.text : 'belum dibaca — cari di kamar-kamar', x + 103, y + 66, 178, 21);
      if (read) {
        ctx.fillStyle = '#8a2f26'; ctx.font = 'bold 16px Georgia, serif';
        ctx.fillText('→ ' + c.narrows, x + 103, y + 172);
      }
    });
    // Jam besar untuk diputar ke jam deduksi.
    var cx = 640, cy = 580, r = 128;
    ctx.fillStyle = '#4a3018';
    ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#efe3c2';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    var numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#33261a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < 12; i++) {
      var a = (i * 30 - 90) * Math.PI / 180;
      ctx.font = 'bold 22px Georgia, serif';
      ctx.fillText(numerals[i], cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30));
    }
    ctx.textBaseline = 'alphabetic';
    var ang = PUT.Clock.angles(state.clock);
    function hand(deg, len, width) {
      var a2 = (deg - 90) * Math.PI / 180;
      ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = width; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a2) * len, cy + Math.sin(a2) * len); ctx.stroke();
    }
    hand(ang.hourHand, r - 58, 11);
    hand(ang.minuteHand, r - 32, 7);
    ctx.fillStyle = '#a03a2a';
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill();
    // Panah putar + tombol buka.
    [{ x: 420, label: '◀ −1 jam', delta: -1 }, { x: 770, label: '+1 jam ▶', delta: 1 }].forEach(function (b) {
      ctx.fillStyle = '#33261a';
      PUT.rr(ctx, b.x, cy - 30, 96, 60, 12); ctx.fill();
      ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 2;
      PUT.rr(ctx, b.x, cy - 30, 96, 60, 12); ctx.stroke();
      ctx.fillStyle = '#f2e2b0'; ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(b.label, b.x + 48, cy + 6);
      zone(b.x, cy - 30, 96, 60, { type: 'clock', delta: b.delta });
    });
    ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(PUT.Clock.label(state.clock), cx, cy + r + 52);
    ctx.fillStyle = '#5a2e22';
    PUT.rr(ctx, 520, 752, 240, 56, 14); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2;
    PUT.rr(ctx, 520, 752, 240, 56, 14); ctx.stroke();
    ctx.fillStyle = '#f2e2b0'; ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText('putar kunci terakhir', 640, 788);
    zone(520, 752, 240, 56, { type: 'final' });
  }

  function wrapText(ctx, text, cx, y, maxW, lh) {
    var words = text.split(' '), line = '', yy = y;
    words.forEach(function (w) {
      if (ctx.measureText(line + ' ' + w).width > maxW && line) {
        ctx.fillText(line, cx, yy); yy += lh; line = w;
      } else line = line ? line + ' ' + w : w;
    });
    if (line) ctx.fillText(line, cx, yy);
  }

  function drawBebas(ctx, state, t) {
    ctx.fillStyle = '#c97e4a';
    ctx.fillRect(0, 64, 1280, 762);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(640, 560, 130, 0, 7); ctx.fill();
    ctx.fillStyle = '#33261a';
    ctx.beginPath();
    ctx.moveTo(0, 640); ctx.lineTo(300, 520); ctx.lineTo(560, 610);
    ctx.lineTo(860, 500); ctx.lineTo(1280, 620); ctx.lineTo(1280, 826); ctx.lineTo(0, 826);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe3c2'; ctx.font = 'bold 46px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('Fajar di Losmen Melati', 640, 220);
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Jam berhenti di 03:00. Kamu bebas, penjaga malam.', 640, 262);
    ctx.fillText(PUT.Config.proofLine + ' · pencapaian ' + state.achievements.length + '/48', 640, 296);
  }

  PUT.Render = {
    draw: function (state, dt) {
      var canvas = document.getElementById('game');
      if (!canvas) return;
      var ctx = canvas.getContext('2d');
      var t = (performance.now() - t0) / 1000;
      zones = [];
      if (state.screen === 'rooms') drawRooms(ctx, state, t);
      else if (state.screen === 'mirror') drawMirror(ctx, state, t);
      else if (state.screen === 'final') drawFinal(ctx, state, t);
      else if (state.screen === 'bebas') drawBebas(ctx, state, t);
      else {
        PUT.Room.draw(ctx, state, t);
        PUT.Hud.drawClockChip(ctx, state);
        var L = PUT.Layout;
        zone(L.clockBack.x, L.clockBack.y, L.clockBack.w, L.clockBack.h, { type: 'clock', delta: -1 });
        zone(L.clockFwd.x, L.clockFwd.y, L.clockFwd.w, L.clockFwd.h, { type: 'clock', delta: 1 });
        zone(L.clock.x - L.clock.r, L.clock.y - L.clock.r, L.clock.r * 2, L.clock.r * 2, { type: 'clock', delta: 1 });
        zone(L.mirror.x, L.mirror.y, L.mirror.w, L.mirror.h, { type: 'screen', screen: 'mirror' });
        zone(L.keypad.x, L.keypad.y, L.keypad.w, L.keypad.h + 20, { type: 'interact' });
        zone(L.dial.x, L.dial.y, L.dial.w, L.dial.h + 20, { type: 'interact' });
        zone(L.physKey.x, L.physKey.y, L.physKey.w, L.physKey.h + 20, { type: 'interact' });
        zone(L.radio.x, L.radio.y - 30, L.radio.w, L.radio.h + 30, { type: 'interact' });
        zone(L.drawer.x, L.drawer.y - 80, L.drawer.w, L.drawer.h + 80, { type: 'interact' });
        zone(L.window.x, L.window.y, L.window.w, L.window.h, { type: 'interact' });
        zone(L.bed.x, L.bed.y - 60, L.bed.w, L.bed.h + 60, { type: 'interact' });
        zone(L.door.x, L.door.y + 380, L.door.w, 140, { type: 'screen', screen: 'final' });
      }
      PUT.Hud.drawTop(ctx, state);
      PUT.Hud.buttons.forEach(function (b) { zone(b.x, b.y, b.w, b.h, b.action); });
      PUT.Hud.drawBottom(ctx, state);
      if (PUT.Audio && PUT.Audio.update) PUT.Audio.update(state, null);
    },

    hitTest: function (x, y) {
      for (var i = zones.length - 1; i >= 0; i--) {
        if (inBox(zones[i], x, y)) return zones[i].action;
      }
      return null;
    }
  };
})();
