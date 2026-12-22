/* Roda Copot — HUD + layar menu/piala/grid/pit/finish.
   Satu sumber layout tombol: buttonsFor(state) dipakai gambar DAN hitTest,
   jadi yang terlihat persis yang bisa diklik. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util;
  var rr = RC.Effects.roundRect;

  var CREAM = '#f7ecd2';
  var AMBER = '#f2c14e';
  var AMBER2 = '#ffd166';
  var PANEL = 'rgba(14,26,19,0.92)';
  var PANEL_LINE = 'rgba(242,193,78,0.55)';
  var SERIF = "Georgia, 'Times New Roman', serif";
  var SANS = "'Trebuchet MS', Verdana, sans-serif";
  var COUNTS = '24 trek · 16 kart · 12 piala · 36 item · 96 balapan';
  var CUP_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

  function font(ctx, size, family, bold) {
    ctx.font = (bold ? 'bold ' : '') + size + 'px ' + (family || SANS);
  }
  function text(ctx, str, x, y, size, color, align, family, bold) {
    font(ctx, size, family, bold !== false);
    ctx.fillStyle = color || CREAM;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  function panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill || PANEL;
    rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = PANEL_LINE; ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 14); ctx.stroke();
  }
  function wrap(ctx, str, x, y, maxW, size, color, lineH, align, family) {
    font(ctx, size, family, true);
    var words = str.split(' '), line = '', yy = y;
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy); yy += lineH; line = word;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, yy);
    return yy;
  }
  function fmtTime(t) {
    if (t == null) return '—';
    var m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }
  function trackShort(track) {
    var city = track.venue.split(', ').pop();
    var layout = track.layout.replace('Oval Lampion', 'Oval')
      .replace('Tikungan S', 'S').replace('Hairpin Gerobak', 'Hairpin')
      .replace('Jepit Bianglala', 'Jepit');
    return city + ' · ' + layout;
  }

  /* ---------------- Layout tombol (gambar = klik) ---------------- */
  function buttonsFor(state) {
    var b = [];
    if (!state) return b;
    if (state.screen === 'menu') {
      b.push({ x: 48, y: 352, w: 58, h: 76, action: 'kart-prev', label: '‹' });
      b.push({ x: 494, y: 352, w: 58, h: 76, action: 'kart-next', label: '›' });
      for (var i = 0; i < 16; i++) {
        b.push({
          x: 56 + (i % 8) * 62, y: 700 + Math.floor(i / 8) * 48, w: 56, h: 42,
          action: { type: 'kart', index: i }, kind: 'kart-chip', index: i
        });
      }
      b.push({ x: 660, y: 210, w: 54, h: 72, action: 'track-prev', label: '‹' });
      b.push({ x: 1150, y: 210, w: 54, h: 72, action: 'track-next', label: '›' });
      for (var wI = 0; wI < 4; wI++) {
        b.push({
          x: 660 + wI * 138, y: 438, w: 130, h: 54,
          action: { type: 'weather', index: wI }, kind: 'weather', index: wI
        });
      }
      b.push({ x: 660, y: 516, w: 544, h: 86, action: 'start', label: 'BALAPAN', kind: 'primary' });
      b.push({ x: 660, y: 618, w: 264, h: 68, action: 'cups', label: '12 PIALA', kind: 'big' });
      b.push({ x: 940, y: 618, w: 264, h: 68, action: 'career', label: 'KARIER 96', kind: 'big' });
    } else if (state.screen === 'cups') {
      for (var c = 0; c < 12; c++) {
        b.push({
          x: 40 + (c % 3) * 412, y: 92 + Math.floor(c / 3) * 112, w: 400, h: 102,
          action: { type: 'cup', index: c }, kind: 'cup', index: c
        });
      }
      b.push({ x: 40, y: 806, w: 190, h: 58, action: 'menu', label: '‹ MENU', kind: 'big' });
      b.push({ x: 1050, y: 806, w: 190, h: 58, action: 'start', label: 'BALAPAN ›', kind: 'primary' });
    } else if (state.screen === 'race' || state.screen === 'grid') {
      /* Tombol sentuh sejajar zona sentuh main.js (zoneFor):
         hitTest mengembalikan string zona, main.js meneruskannya ke
         logika tahan-sentuh. Di mode demo (?demo=) tombol disembunyikan
         supaya trek bawah + grid start terlihat bersih di screenshot;
         main biasa tetap dapat tombolnya. */
      if (!state.isDemo) {
        b.push({ x: 16, y: 782, w: 172, h: 100, action: 'left', label: '◀ KIRI', kind: 'touch' });
        b.push({ x: 216, y: 782, w: 172, h: 100, action: 'right', label: 'KANAN ▶', kind: 'touch' });
        b.push({ x: 430, y: 782, w: 120, h: 100, action: 'pit', label: 'PIT', kind: 'touch' });
        b.push({ x: 578, y: 782, w: 148, h: 100, action: 'drift', label: 'DRIFT', kind: 'touch' });
        b.push({ x: 750, y: 782, w: 150, h: 100, action: 'item', label: 'ITEM', kind: 'touch' });
        b.push({ x: 930, y: 782, w: 156, h: 100, action: 'down', label: 'REM ▼', kind: 'touch' });
        b.push({ x: 1110, y: 782, w: 154, h: 100, action: 'up', label: 'GAS ▲', kind: 'touch' });
      }
    } else if (state.screen === 'finish') {
      b.push({ x: 430, y: 788, w: 250, h: 66, action: 'next', label: 'LANJUT ›', kind: 'primary' });
      b.push({ x: 700, y: 788, w: 190, h: 66, action: 'menu', label: 'MENU', kind: 'big' });
    } else if (state.screen === 'pit') {
      b.push({ x: 1136, y: 806, w: 128, h: 58, action: 'menu', label: 'MENU', kind: 'big' });
    }
    return b;
  }

  function drawButton(ctx, btn, state, time) {
    var selected = false;
    if (btn.kind === 'weather') selected = state.selectedWeather === btn.index;
    if (btn.kind === 'kart-chip') selected = state.selectedKart === btn.index;
    if (btn.kind === 'cup') selected = state.selectedCup === btn.index;
    ctx.save();
    if (btn.kind === 'touch') {
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#0e1a13';
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 16); ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5;
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 16); ctx.stroke();
      text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2, 23, AMBER2, 'center');
    } else if (btn.kind === 'primary') {
      ctx.fillStyle = '#e4572e';
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 14); ctx.fill();
      ctx.strokeStyle = AMBER2; ctx.lineWidth = 3;
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 14); ctx.stroke();
      text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1,
           btn.h > 70 ? 40 : 28, '#fff7e0', 'center', SERIF);
    } else if (btn.kind === 'weather') {
      var w = RC.Config.WEATHERS[btn.index];
      ctx.fillStyle = selected ? '#8a4b12' : 'rgba(14,26,19,0.92)';
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 11); ctx.fill();
      ctx.strokeStyle = selected ? AMBER2 : PANEL_LINE;
      ctx.lineWidth = selected ? 3.5 : 2;
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 11); ctx.stroke();
      text(ctx, w.name.replace(' Pasar', '').replace(' Kencang', ''), btn.x + btn.w / 2, btn.y + btn.h / 2, 19,
           selected ? '#fff7e0' : CREAM, 'center');
    } else if (btn.kind === 'kart-chip') {
      var spec = RC.KARTS[btn.index];
      ctx.fillStyle = spec.color;
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 9); ctx.fill();
      ctx.fillStyle = spec.accent;
      ctx.fillRect(btn.x + 6, btn.y + btn.h / 2 - 4, btn.w - 12, 8);
      ctx.strokeStyle = selected ? '#ffffff' : 'rgba(0,0,0,0.45)';
      ctx.lineWidth = selected ? 4 : 2;
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 9); ctx.stroke();
    } else if (btn.kind === 'cup') {
      drawCupCell(ctx, btn, state, selected, time);
    } else {
      ctx.fillStyle = 'rgba(14,26,19,0.92)';
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
      ctx.strokeStyle = PANEL_LINE; ctx.lineWidth = 2;
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.stroke();
      text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1,
           btn.label.length <= 2 ? 44 : 26, AMBER2, 'center',
           btn.label.length <= 2 ? SANS : SERIF);
    }
    ctx.restore();
  }

  function drawCupCell(ctx, btn, state, selected, time) {
    var cup = RC.CUPS[btn.index];
    var weather = RC.weatherById(cup.weather);
    ctx.fillStyle = selected ? 'rgba(74,44,10,0.96)' : 'rgba(14,26,19,0.92)';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 13); ctx.fill();
    ctx.strokeStyle = selected ? AMBER2 : PANEL_LINE;
    ctx.lineWidth = selected ? 4 : 2;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 13); ctx.stroke();
    /* Piala kecil. */
    ctx.save();
    ctx.translate(btn.x + 34, btn.y + 36);
    ctx.fillStyle = selected ? AMBER2 : '#c9a24d';
    ctx.beginPath();
    ctx.moveTo(-15, -17); ctx.lineTo(15, -17); ctx.lineTo(11, 4);
    ctx.quadraticCurveTo(0, 13, -11, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = selected ? AMBER2 : '#c9a24d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-17, -9, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(17, -9, 8, Math.PI * 1.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillRect(-3, 10, 6, 9);
    ctx.fillRect(-12, 19, 24, 5);
    ctx.restore();
    text(ctx, cup.name, btn.x + 62, btn.y + 24, 22, selected ? AMBER2 : CREAM, 'left', SERIF);
    text(ctx, weather.name, btn.x + btn.w - 14, btn.y + 24, 15.5, '#b9d3c0', 'right');
    cup.trackIds.forEach(function (id, i) {
      var t = RC.trackById(id);
      var cx = btn.x + 62 + (i % 2) * 172;
      var cy = btn.y + 54 + Math.floor(i / 2) * 25;
      ctx.fillStyle = (t.palette && t.palette.accent) || AMBER;
      ctx.beginPath(); ctx.arc(cx + 5, cy, 5, 0, Math.PI * 2); ctx.fill();
      text(ctx, trackShort(t), cx + 16, cy, 15.5, CREAM, 'left');
    });
  }

  /* ---------------- Bilah atas + HUD balapan ---------------- */
  function drawTopBar(ctx, state, race) {
    ctx.fillStyle = 'rgba(10,18,13,0.94)';
    ctx.fillRect(0, 0, RC.Config.W, 64);
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, 64, RC.Config.W, 3);
    if (race) {
      var p = race.player;
      text(ctx, 'LAP ' + p.lap + '/' + RC.Config.LAPS, 22, 33, 40, AMBER2, 'left', SERIF);
      text(ctx, 'POSISI ' + p.position + '/8', 212, 33, 34, CREAM, 'left', SERIF);
      text(ctx, race.track.name + ' · ' + race.weather.name, 612, 33, 20.5, CREAM, 'center');
    } else {
      text(ctx, 'RODA COPOT', 22, 33, 34, AMBER2, 'left', SERIF);
    }
    text(ctx, COUNTS, 1258, 24, 17.5, AMBER2, 'right');
    text(ctx, '48 pencapaian · 7 lawan AI', 1258, 47, 15.5, '#b9d3c0', 'right');
  }

  var WHEEL_WORD = ['AMAN', 'LONGGAR', 'PARAH', 'HAMPIR!', 'COPOT!'];
  var WHEEL_COLOR = ['#57cc99', '#f2c14e', '#ff8c42', '#e4572e', '#ff2e2e'];
  function wheelLevel(v) { return v === 'off' ? 4 : (v || 0); }

  function drawWheelDiagram(ctx, x, y, kart, time) {
    /* Skema kart dari atas: 4 roda berwarna tingkat longgarnya. */
    var cx = x + 58, cy = y + 52;
    ctx.save();
    ctx.fillStyle = kart.color;
    rr(ctx, cx - 30, cy - 42, 60, 84, 16); ctx.fill();
    ctx.fillStyle = kart.accent;
    ctx.fillRect(cx - 6, cy - 42, 12, 84);
    ctx.fillStyle = '#1c2420';
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 17, 22, 0, 0, Math.PI * 2); ctx.fill();
    text(ctx, '▲', cx, cy - 52, 17, AMBER2, 'center');
    var pos = {
      FL: [cx - 42, cy - 30], FR: [cx + 42, cy - 30],
      RL: [cx - 42, cy + 30], RR: [cx + 42, cy + 30]
    };
    var labels = { FL: 'depan kiri', FR: 'depan kanan', RL: 'belakang kiri', RR: 'belakang kanan' };
    ['FL', 'FR', 'RL', 'RR'].forEach(function (name, i) {
      var lv = wheelLevel(kart.wheels[name]);
      var px = pos[name][0], py = pos[name][1];
      var flash = lv >= 3 && Math.sin(time * 9) > 0;
      ctx.fillStyle = lv === 4 ? 'rgba(255,46,46,0.25)' : WHEEL_COLOR[lv];
      if (flash) ctx.fillStyle = '#ffffff';
      rr(ctx, px - 11, py - 17, 22, 34, 6); ctx.fill();
      ctx.strokeStyle = '#10160f'; ctx.lineWidth = 2.5;
      rr(ctx, px - 11, py - 17, 22, 34, 6); ctx.stroke();
      if (lv === 4) {
        ctx.strokeStyle = '#ff2e2e'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px - 9, py - 14); ctx.lineTo(px + 9, py + 14);
        ctx.moveTo(px + 9, py - 14); ctx.lineTo(px - 9, py + 14);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#10160f';
        for (var pip = 0; pip < lv; pip++) {
          ctx.beginPath(); ctx.arc(px, py - 9 + pip * 9, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
      var lx = x + 124, ly = y + 14 + i * 27;
      ctx.fillStyle = WHEEL_COLOR[lv];
      ctx.beginPath(); ctx.arc(lx, ly, 6, 0, Math.PI * 2); ctx.fill();
      /* 14px + panel dilebarkan: "belakang kanan: HAMPIR!" muat penuh. */
      text(ctx, labels[name] + ': ' + WHEEL_WORD[lv], lx + 12, ly, 14,
           lv >= 3 ? WHEEL_COLOR[lv] : CREAM, 'left');
    });
    ctx.restore();
  }

  function drawRaceHud(ctx, state, time) {
    var race = state.race;
    if (!race) return;
    var p = race.player;
    drawTopBar(ctx, state, race);

    /* Panel roda + miring (kiri). Lebar 340 supaya label roda terpanjang
       ("belakang kanan: HAMPIR!") tidak keluar panel. */
    panel(ctx, 14, 76, 340, 252);
    text(ctx, 'Roda kamu', 30, 98, 21, AMBER2, 'left', SERIF);
    drawWheelDiagram(ctx, 18, 108, p, time);
    var info = RC.Physics.leanOf(p);
    var lean = p.lean || 0;
    var pct = Math.round(Math.abs(lean) * 100);
    var bonus = Math.round(info.cornerBonus * 100);
    var sideWord = lean > 0.08 ? 'KANAN' : (lean < -0.08 ? 'KIRI' : 'SEIMBANG');
    /* Panah miring. */
    ctx.save();
    ctx.translate(52, 292);
    ctx.rotate(lean * 0.55);
    ctx.fillStyle = Math.abs(lean) > 0.55 ? '#e4572e' : AMBER;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(4, 12);
    ctx.lineTo(4, 22); ctx.lineTo(-4, 22); ctx.lineTo(-4, 12); ctx.lineTo(-13, 12);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    if (Math.abs(lean) <= 0.08) {
      text(ctx, 'Kart seimbang', 84, 282, 20, CREAM, 'left');
      text(ctx, 'Tabrakan melonggarkan roda!', 84, 306, 16.5, '#b9d3c0', 'left');
    } else {
      text(ctx, 'MIRING ' + sideWord + ' ' + pct + '%', 84, 280, 22,
           Math.abs(lean) > 0.55 ? '#ff8c42' : AMBER2, 'left');
      var fast = p.leanCorner || (p.drifting && Math.sign(p.driftDir || 0) === Math.sign(lean));
      text(ctx, (fast ? 'MIRING = CEPAT +' : 'tikungan ' + sideWord.toLowerCase() + ' +') +
           bonus + '%', 84, 306, 19, fast ? '#57cc99' : CREAM, 'left');
    }

    /* Panel kecepatan + item (kanan). */
    panel(ctx, 1058, 76, 208, 218);
    var kmh = Math.round(Math.abs(p.speed) * 0.42);
    text(ctx, String(kmh), 1246, 112, 52, AMBER2, 'right', SERIF);
    text(ctx, 'km/jam', 1246, 146, 16, '#b9d3c0', 'right');
    var item = p.item ? RC.itemById(p.item) : null;
    ctx.fillStyle = item ? '#b96a12' : 'rgba(247,236,210,0.12)';
    rr(ctx, 1078, 166, 62, 62, 10); ctx.fill();
    ctx.strokeStyle = item ? '#fff3c4' : PANEL_LINE; ctx.lineWidth = 2.5;
    rr(ctx, 1078, 166, 62, 62, 10); ctx.stroke();
    if (item) {
      text(ctx, item.short, 1109, 198, item.short.length > 2 ? 26 : 32, '#fff7e0', 'center');
      wrap(ctx, item.name, 1152, 178, 104, 17.5, CREAM, 20, 'left');
      text(ctx, 'Space / E', 1152, 238, 14.5, '#b9d3c0', 'left');
    } else {
      text(ctx, '?', 1109, 198, 34, 'rgba(247,236,210,0.5)', 'center', SERIF);
      text(ctx, 'item kosong', 1152, 190, 17, '#b9d3c0', 'left');
      text(ctx, 'ambil kotak ?', 1152, 212, 15.5, '#b9d3c0', 'left');
    }
    /* Bar drift-boost. */
    text(ctx, 'DRIFT', 1078, 250, 15, '#b9d3c0', 'left');
    ctx.fillStyle = 'rgba(247,236,210,0.16)';
    rr(ctx, 1078, 262, 168, 14, 7); ctx.fill();
    var charge = U.clamp((p.driftCharge || 0) / 1.6, 0, 1);
    if (charge > 0.01 || p.boostT > 0) {
      ctx.fillStyle = p.boostT > 0 ? '#ff8c42' : (charge > 0.22 ? '#57cc99' : AMBER);
      rr(ctx, 1078, 262, Math.max(14, 168 * (p.boostT > 0 ? 1 : charge)), 14, 7); ctx.fill();
    }

    /* Klasemen mini. */
    panel(ctx, 1058, 306, 208, 224);
    text(ctx, 'Klasemen', 1078, 328, 19, AMBER2, 'left', SERIF);
    var standings = RC.Race.standings(race);
    standings.forEach(function (k, i) {
      var y = 354 + i * 22;
      if (k.isPlayer) {
        ctx.fillStyle = 'rgba(242,193,78,0.22)';
        rr(ctx, 1068, y - 10, 188, 20, 6); ctx.fill();
      }
      text(ctx, String(i + 1), 1082, y, 16.5, k.isPlayer ? AMBER2 : '#b9d3c0', 'left');
      ctx.fillStyle = k.color;
      ctx.beginPath(); ctx.arc(1106, y, 6.5, 0, Math.PI * 2); ctx.fill();
      text(ctx, k.isPlayer ? k.name + ' ★' : k.name, 1119, y, 15,
           k.isPlayer ? AMBER2 : CREAM, 'left');
    });

    /* Banner pesan di tengah atas. */
    if (race.message) {
      font(ctx, 22, SANS, true);
      var w = Math.min(616, ctx.measureText(race.message).width + 44);
      ctx.fillStyle = 'rgba(42,26,8,0.92)';
      rr(ctx, 640 - w / 2, 76, w, 46, 12); ctx.fill();
      ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5;
      rr(ctx, 640 - w / 2, 76, w, 46, 12); ctx.stroke();
      text(ctx, race.message, 640, 100, race.message.length > 52 ? 19 : 22, '#fff7e0', 'center');
    }
    if (state.unlockMessage) {
      text(ctx, state.unlockMessage, 640, 742, 19, AMBER2, 'center');
    }

    /* Tombol sentuh. */
    buttonsFor(state).forEach(function (btn) { drawButton(ctx, btn, state, time); });
  }

  /* ---------------- Layar menu ---------------- */
  function statBar(ctx, label, value, max, x, y, w, color) {
    text(ctx, label, x, y, 16.5, '#b9d3c0', 'left');
    ctx.fillStyle = 'rgba(247,236,210,0.16)';
    rr(ctx, x + 118, y - 8, w, 15, 7); ctx.fill();
    ctx.fillStyle = color;
    rr(ctx, x + 118, y - 8, Math.max(15, w * U.clamp(value / max, 0, 1)), 15, 7); ctx.fill();
  }

  function drawMenu(ctx, state, time) {
    var spec = RC.KARTS[state.selectedKart];
    var track = RC.TRACKS[state.selectedTrack];
    var weather = RC.Config.WEATHERS[state.selectedWeather];

    text(ctx, 'RODA COPOT', 54, 84, 82, AMBER2, 'left', SERIF);
    wrap(ctx, 'Tiap tabrakan melonggarkan roda — kart miring, setir menarik, ' +
              'tapi tikungan searah miringnya lebih cepat.',
         56, 142, 548, 24, CREAM, 29, 'left');
    ctx.fillStyle = 'rgba(42,26,8,0.92)';
    rr(ctx, 56, 218, 500, 38, 10); ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2;
    rr(ctx, 56, 218, 500, 38, 10); ctx.stroke();
    text(ctx, COUNTS, 306, 238, 20, AMBER2, 'center');

    /* Hero: kart terpilih miring ekstrem, roda kanan hampir copot. */
    var hero = {
      kartId: spec.id, name: spec.name, driver: spec.driver,
      color: spec.color, accent: spec.accent, leanBonus: spec.leanBonus,
      wheels: { FL: 0, FR: 3, RL: 1, RR: 2 },
      speed: 270, sparks: 0.9, drifting: true, driftDir: 1, boostT: 0,
      angle: -0.16, isPlayer: true
    };
    hero.lean = RC.Physics.leanOf(hero).lean;
    ctx.save();
    ctx.globalAlpha = 0.20;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.ellipse(300, 398, 215, 118, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (RC.Render && RC.Render.drawKart) {
      RC.Render.drawKart(ctx, hero, 300, 386, -0.16, 3.1, time, { hero: true });
    }
    text(ctx, spec.name, 300, 516, 36, CREAM, 'center', SERIF);
    text(ctx, 'pengemudi ' + spec.driver + ' · bonus miring x' + spec.leanBonus.toFixed(2),
         300, 544, 18, '#b9d3c0', 'center');
    statBar(ctx, 'Kecepatan', spec.top, 345, 92, 580, 300, '#e4572e');
    statBar(ctx, 'Akselerasi', spec.accel, 260, 92, 608, 300, AMBER);
    statBar(ctx, 'Cengkeraman', spec.grip, 1.12, 92, 636, 300, '#2a9d8f');
    statBar(ctx, 'Ketahanan', spec.weight, 1.32, 92, 664, 300, '#457b9d');
    text(ctx, 'Pilih kart (16 warna):', 56, 688, 17, AMBER2, 'left');

    /* Panel trek kanan. */
    panel(ctx, 640, 64, 584, 344);
    text(ctx, track.name, 932, 98, 29, CREAM, 'center', SERIF);
    text(ctx, track.venue + ' · shortcut: ' + track.shortcut.name, 932, 128, 18, '#b9d3c0', 'center');
    RC.TrackDraw.drawMini(ctx, track, 742, 150, 380, 224);
    text(ctx, 'trek ' + (state.selectedTrack + 1) + '/24 · 3 lap · 8 kart',
         932, 392, 18, AMBER2, 'center');

    text(ctx, 'Cuaca balapan (96 = 24 trek x 4 cuaca):', 660, 426, 17, AMBER2, 'left');
    text(ctx, weather.desc, 932, 506 - 6, 17.5, '#b9d3c0', 'center');

    buttonsFor(state).forEach(function (btn) { drawButton(ctx, btn, state, time); });

    var unlocked = Object.keys(state.unlocked || {}).length;
    text(ctx, 'Pencapaian terbuka: ' + unlocked + '/48', 660, 716, 18, CREAM, 'left');
    text(ctx, 'Panah/WASD setir+gas · Shift drift · Space item · P pit stop',
         660, 748, 18, '#b9d3c0', 'left');
    text(ctx, 'C = piala · K = karier · 1–4 cuaca · Enter mulai',
         660, 776, 18, '#b9d3c0', 'left');
    text(ctx, 'Masuk zona PIT dekat garis start untuk memasang ulang roda — posisi hilang, roda baru.',
         640, 856, 19, AMBER2, 'center');
  }

  /* ---------------- Layar piala ---------------- */
  function drawCups(ctx, state, time) {
    text(ctx, '12 Piala Pasar Malam', 40, 48, 46, AMBER2, 'left', SERIF);
    text(ctx, COUNTS, 1240, 48, 20, CREAM, 'right');
    buttonsFor(state).forEach(function (btn) { drawButton(ctx, btn, state, time); });
    var cup = RC.CUPS[state.selectedCup];
    text(ctx, '24 trek — 6 pasar malam x 4 layout', 40, 566, 26, AMBER2, 'left', SERIF);
    text(ctx, cup.name + ': ' + cup.desc, 1240, 566, 18, '#b9d3c0', 'right');
    var venues = [];
    RC.TRACKS.forEach(function (t) {
      var v = t.venue.split(', ')[0];
      if (venues.indexOf(v) < 0) venues.push(v);
    });
    venues.forEach(function (venue, vi) {
      var x = 40 + vi * 202;
      var first = RC.TRACKS[vi * 4];
      ctx.fillStyle = (first.palette && first.palette.accent) || AMBER;
      rr(ctx, x, 590, 190, 34, 8); ctx.fill();
      text(ctx, venue, x + 95, 608, 16.5, '#fff7e0', 'center');
      for (var li = 0; li < 4; li++) {
        var t = RC.TRACKS[vi * 4 + li];
        var y = 646 + li * 36;
        panel(ctx, x, y - 15, 190, 31, 'rgba(14,26,19,0.88)');
        text(ctx, t.layout, x + 12, y, 16.5, CREAM, 'left');
        text(ctx, String(vi * 4 + li + 1), x + 178, y, 15, '#b9d3c0', 'right');
      }
    });
    text(ctx, 'Klik piala untuk mulai 4 balapan · poin 10-8-6-5-4-3-2-1 · panah kiri/kanan memilih',
         640, 838, 19, '#b9d3c0', 'center');
  }

  /* ---------------- Overlay grid / countdown ---------------- */
  function drawGrid(ctx, state, time) {
    var race = state.race;
    if (!race) return;
    drawTopBar(ctx, state, race);
    var cd = race.countdown;
    var num = Math.max(1, Math.ceil(cd));
    /* Lampu start. */
    for (var i = 0; i < 3; i++) {
      var lit = cd <= 3 - i;
      ctx.fillStyle = lit ? '#e4572e' : 'rgba(247,236,210,0.18)';
      ctx.beginPath(); ctx.arc(640 + (i - 1) * 64, 150, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#10160f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(640 + (i - 1) * 64, 150, 24, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#0e1a13';
    ctx.beginPath(); ctx.arc(640, 330, 96, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(640, 330, 96, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, cd > 0.05 ? String(num) : 'GO!', 640, 336, cd > 0.05 ? 118 : 76,
         AMBER2, 'center', SERIF);
    panel(ctx, 340, 452, 600, 92);
    text(ctx, race.track.name, 640, 482, 30, CREAM, 'center', SERIF);
    text(ctx, race.weather.name + ' · 3 lap · kamu posisi ' + race.player.position +
         '/8 — tabrakan melonggarkan roda!', 640, 518, 19, '#b9d3c0', 'center');
    buttonsFor(state).forEach(function (btn) { drawButton(ctx, btn, state, time); });
  }

  /* ---------------- Layar pit stop ---------------- */
  function drawMechanic(ctx, x, y, time, fixing) {
    ctx.save();
    ctx.translate(x, y);
    /* Kaki + badan mekanik. */
    ctx.strokeStyle = '#264653'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, 34); ctx.lineTo(-20, 86); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 34); ctx.lineTo(24, 86); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    rr(ctx, -24, -34, 50, 74, 14); ctx.fill();
    ctx.fillStyle = AMBER;
    ctx.fillRect(-24, 6, 50, 10);
    /* Kepala + topi. */
    ctx.fillStyle = '#e8b08a';
    ctx.beginPath(); ctx.arc(2, -56, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath(); ctx.arc(2, -62, 22, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(14, -66, 26, 7);
    ctx.fillStyle = '#10160f';
    ctx.beginPath(); ctx.arc(10, -54, 3, 0, Math.PI * 2); ctx.fill();
    /* Lengan memutar kunci pas. */
    var swing = Math.sin(time * 7) * 0.65;
    ctx.save();
    ctx.translate(20, -18);
    ctx.rotate(0.7 + swing);
    ctx.strokeStyle = '#e8b08a'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52, 10); ctx.stroke();
    ctx.translate(58, 12);
    ctx.rotate(swing * 1.4);
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(20, 0); ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(26, 0, 11, 0.7, Math.PI * 2 - 0.7); ctx.stroke();
    ctx.restore();
    ctx.restore();
    if (fixing) {
      text(ctx, 'mengencangkan baut…', x + 6, y + 118, 18, '#b9d3c0', 'center');
    }
  }

  function drawPit(ctx, state, time) {
    var race = state.race;
    if (!race) return;
    var p = race.player;
    var pit = race.pit;
    drawTopBar(ctx, state, race);
    panel(ctx, 190, 104, 900, 592, 'rgba(12,22,16,0.94)');
    text(ctx, 'PIT STOP — pasang ulang roda', 640, 152, 44, AMBER2, 'center', SERIF);
    text(ctx, 'Lawan terus melaju di latar. Roda baru, posisi hilang.',
         640, 192, 20, '#b9d3c0', 'center');

    /* Kart besar miring; kemiringan berkurang seiring perbaikan. */
    var done = 1 - U.clamp(pit.timer / Math.max(0.01, pit.total), 0, 1);
    var hero = {
      kartId: p.kartId, name: p.name, driver: p.driver,
      color: p.color, accent: p.accent, leanBonus: p.leanBonus,
      wheels: p.wheels, speed: 0, sparks: 0,
      lean: (p.lean || 0) * (1 - done * 0.85), isPlayer: true
    };
    if (RC.Render && RC.Render.drawKart) {
      RC.Render.drawKart(ctx, hero, 500, 392, -0.10, 4.1, time, { hero: true });
    }
    /* Lingkaran penanda roda yang sedang dipasang. */
    var wheelPos = { FL: [500 + 62, 392 - 66], FR: [500 + 62, 392 + 66],
                     RL: [500 - 62, 392 - 66], RR: [500 - 62, 392 + 66] };
    if (pit.fixing && wheelPos[pit.fixing]) {
      var wp = wheelPos[pit.fixing];
      ctx.save();
      ctx.strokeStyle = AMBER2; ctx.lineWidth = 4;
      ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 40;
      ctx.beginPath(); ctx.arc(wp[0], wp[1], 40 + Math.sin(time * 6) * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    drawMechanic(ctx, 760, 430, time, pit.fixing);

    drawWheelDiagram(ctx, 230, 496, p, time);
    /* Timer bar + posisi hilang. */
    text(ctx, 'Selesai dalam ' + Math.max(0, pit.timer).toFixed(1) + ' detik',
         730, 606, 24, CREAM, 'center');
    ctx.fillStyle = 'rgba(247,236,210,0.16)';
    rr(ctx, 480, 626, 500, 24, 12); ctx.fill();
    ctx.fillStyle = '#57cc99';
    rr(ctx, 480, 626, Math.max(24, 500 * done), 24, 12); ctx.fill();
    var lost = pit.positionsLost || 0;
    text(ctx, 'Posisi hilang: ' + lost + '  ·  sekarang ' + p.position + '/8' +
         (pit.positionAtStart ? ' (masuk pit posisi ' + pit.positionAtStart + ')' : ''),
         640, 674, 25, lost > 0 ? '#ff8c42' : '#57cc99', 'center');
    buttonsFor(state).forEach(function (btn) { drawButton(ctx, btn, state, time); });
  }

  /* ---------------- Layar finish ---------------- */
  function drawFinish(ctx, state, time) {
    var race = state.race;
    if (!race) return;
    drawTopBar(ctx, state, race);
    panel(ctx, 320, 92, 640, 672, 'rgba(12,22,16,0.95)');
    var pos = race.player.position;
    text(ctx, pos === 1 ? 'MENANG! Miring-miring juara!' : 'Finis posisi ' + pos + ' dari 8',
         640, 142, 42, pos === 1 ? AMBER2 : CREAM, 'center', SERIF);
    text(ctx, race.track.name + ' · ' + race.weather.name + ' · waktu ' +
         fmtTime(race.player.finishTime), 640, 182, 19, '#b9d3c0', 'center');
    var results = race.results || RC.Race.standings(race).map(function (o, i) {
      return { position: i + 1, kartId: o.kartId, name: o.name, driver: o.driver,
               color: o.color, isPlayer: o.isPlayer, finishTime: o.finishTime };
    });
    results.forEach(function (r, i) {
      var y = 228 + i * 54;
      if (r.isPlayer) {
        ctx.fillStyle = 'rgba(242,193,78,0.20)';
        rr(ctx, 348, y - 23, 584, 46, 10); ctx.fill();
        ctx.strokeStyle = AMBER; ctx.lineWidth = 2;
        rr(ctx, 348, y - 23, 584, 46, 10); ctx.stroke();
      }
      text(ctx, String(r.position), 386, y, 30, i === 0 ? AMBER2 : CREAM, 'center', SERIF);
      ctx.fillStyle = r.color;
      rr(ctx, 416, y - 14, 46, 28, 8); ctx.fill();
      text(ctx, r.name + (r.isPlayer ? ' (kamu)' : ''), 478, y - 8, 22,
           r.isPlayer ? AMBER2 : CREAM, 'left');
      text(ctx, 'pengemudi ' + r.driver, 478, y + 15, 15.5, '#b9d3c0', 'left');
      text(ctx, fmtTime(r.finishTime), 800, y, 21, CREAM, 'right');
      if (state.mode === 'cup') {
        var total = (state.cupPoints && state.cupPoints[r.kartId]) || 0;
        text(ctx, '+' + CUP_POINTS[i] + ' poin · total ' + total, 922, y, 17, AMBER2, 'right');
      }
    });
    if (state.message) {
      text(ctx, state.message, 640, 672, 21, AMBER2, 'center');
    }
    if (state.unlockMessage) {
      wrap(ctx, state.unlockMessage, 640, 706, 580, 18, '#57cc99', 23, 'center');
    }
    var stats = race.stats || {};
    text(ctx, 'Drift boost ' + (stats.drifts || 0) + ' · item ' + (stats.itemsUsed || 0) +
         ' · tabrakan ' + (stats.crashes || 0) + ' · roda copot ' + (stats.wheelsOff || 0) +
         ' · pit ' + (stats.pitStops || 0), 640, 742, 17.5, '#b9d3c0', 'center');
    buttonsFor(state).forEach(function (btn) { drawButton(ctx, btn, state, time); });
  }

  RC.Hud = {
    buttonsFor: buttonsFor,
    drawButton: drawButton,
    drawTopBar: drawTopBar,
    drawRaceHud: drawRaceHud,
    drawMenu: drawMenu,
    drawCups: drawCups,
    drawGrid: drawGrid,
    drawPit: drawPit,
    drawFinish: drawFinish,
    drawWheelDiagram: drawWheelDiagram,
    COUNTS: COUNTS
  };
})();
