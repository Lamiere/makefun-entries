/* Roda Copot — render utama: kart miring yang terbaca sekilas,
   semua layar, hitTest tombol. Cover = demo lean: kart pemain miring
   ekstrem + percikan + lawan di belakang + lap/posisi/counts satu frame. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util;
  var rr = RC.Effects.roundRect;

  var canvas = null, ctx = null;
  var time = 0;
  var lastScreen = null;
  var confettiDone = false;

  function ensureCtx() {
    if (ctx) return ctx;
    if (typeof document === 'undefined') return null;
    canvas = document.getElementById('game') || document.querySelector('canvas');
    if (!canvas) return null;
    ctx = canvas.getContext('2d');
    try { ctx.fontVariantNumeric = 'tabular-nums'; } catch (e) { /* abaikan */ }
    return ctx;
  }

  var WHEEL_HUB = ['#57cc99', '#f2c14e', '#ff8c42', '#e4572e', '#ff2e2e'];
  function wheelLevel(v) { return v === 'off' ? 4 : (v || 0); }

  /* Satu roda kart. level 0..3 makin bergeser keluar + bergetar + miring;
     'off' = tidak ada roda, hanya poros + percikan. */
  function drawWheel(ctx2, x, y, side, level, time2, scale) {
    if (level === 4) {
      ctx2.save();
      ctx2.translate(x, y);
      ctx2.strokeStyle = '#9aa5a1'; ctx2.lineWidth = 4;
      ctx2.beginPath(); ctx2.moveTo(0, 0); ctx2.lineTo(0, side * 9); ctx2.stroke();
      ctx2.fillStyle = '#cfd8dc';
      ctx2.beginPath(); ctx2.arc(0, side * 10, 3.4, 0, Math.PI * 2); ctx2.fill();
      /* Percikan dari poros kosong menyeret aspal. */
      ctx2.strokeStyle = '#ffd166'; ctx2.lineWidth = 2.2;
      for (var i = 0; i < 5; i++) {
        var a = Math.PI + (Math.sin(time2 * 31 + i * 2.4) * 0.7);
        var len = (12 + ((i * 7 + Math.floor(time2 * 24)) % 13)) / Math.pow(scale || 1, 0.7);
        ctx2.beginPath();
        ctx2.moveTo(0, side * 11);
        ctx2.lineTo(Math.cos(a) * len, side * 11 + Math.sin(a) * len * 0.5);
        ctx2.stroke();
      }
      ctx2.restore();
      return;
    }
    var out = level * 4.6;                                  /* geser keluar */
    var wobble = level > 0 ? Math.sin(time2 * 42 + x * 0.7 + y) * level * 1.5 : 0;
    var tilt = side * level * 0.17 + (level > 0 ? Math.sin(time2 * 38 + y) * level * 0.05 : 0);
    ctx2.save();
    ctx2.translate(x + wobble * 0.6, y + side * out + wobble);
    ctx2.rotate(tilt);
    /* Ban. */
    ctx2.fillStyle = '#16181c';
    rr(ctx2, -8, -5.5, 16, 11, 4); ctx2.fill();
    ctx2.strokeStyle = '#000'; ctx2.lineWidth = 1.6;
    rr(ctx2, -8, -5.5, 16, 11, 4); ctx2.stroke();
    /* Alur ban. */
    ctx2.strokeStyle = 'rgba(247,236,210,0.35)'; ctx2.lineWidth = 1.6;
    [-4.5, 0, 4.5].forEach(function (ox) {
      ctx2.beginPath(); ctx2.moveTo(ox, -5); ctx2.lineTo(ox, 5); ctx2.stroke();
    });
    /* Hub berwarna tingkat longgar (hijau→kuning→oranye→merah berkedip). */
    var hub = WHEEL_HUB[level];
    if (level === 3 && Math.sin(time2 * 10) > 0.25) hub = '#ffffff';
    ctx2.fillStyle = hub;
    ctx2.beginPath(); ctx2.arc(0, 0, 3.6, 0, Math.PI * 2); ctx2.fill();
    ctx2.fillStyle = '#10160f';
    ctx2.beginPath(); ctx2.arc(0, 0, 1.5, 0, Math.PI * 2); ctx2.fill();
    ctx2.restore();
    /* Percikan roda tingkat 3 yang hampir lepas: semburan garis api
       oranye-putih besar ke belakang, terbaca sekilas di cover. */
    if (level === 3) {
      ctx2.save();
      ctx2.translate(x - 8, y + side * (out + 5));
      ctx2.lineCap = 'round';
      var sparkColors = ['#ffffff', '#ffd166', '#ff8c42', '#ffb703'];
      for (var j = 0; j < 13; j++) {
        var a2 = Math.PI + Math.sin(time2 * 37 + j * 2.1) * 0.95 +
                 (j - 6) * 0.10;
        var len2 = (30 + ((j * 13 + Math.floor(time2 * 34)) % 30)) /
                   Math.pow(scale || 1, 0.55);
        var ex = Math.cos(a2) * len2, ey = Math.sin(a2) * len2 * 0.62;
        ctx2.strokeStyle = sparkColors[j % sparkColors.length];
        ctx2.lineWidth = j % 3 === 0 ? 4.4 : 3.1;
        ctx2.beginPath();
        ctx2.moveTo(0, 0);
        ctx2.lineTo(ex, ey);
        ctx2.stroke();
        ctx2.fillStyle = '#fff3c4';
        ctx2.beginPath(); ctx2.arc(ex, ey, 2.6, 0, Math.PI * 2); ctx2.fill();
      }
      /* Inti api terang di titik gesek. */
      ctx2.fillStyle = 'rgba(255,183,3,0.85)';
      ctx2.beginPath(); ctx2.arc(-4, 0, 7.5, 0, Math.PI * 2); ctx2.fill();
      ctx2.fillStyle = '#ffffff';
      ctx2.beginPath(); ctx2.arc(-4, 0, 3.6, 0, Math.PI * 2); ctx2.fill();
      ctx2.restore();
    }
  }

  /* Kart top-down ~48x34. Kemiringan dibaca dari: badan berputar ke sisi
     longgar + bergeser + menyusut, roda longgar keluar bergetar,
     bayangan bergeser berlawanan. */
  function drawKart(ctx2, k, x, y, angle, scale, time2, opts) {
    opts = opts || {};
    scale = scale || 1;
    var lean = U.clamp(k.lean || 0, -1, 1);
    ctx2.save();
    ctx2.translate(x, y);
    if (k.ghostT > 0) ctx2.globalAlpha = 0.45;

    /* Bayangan offset (makin miring makin jauh dari badan). */
    ctx2.save();
    ctx2.rotate(angle);
    ctx2.translate(5 - lean * 7, 8 + Math.abs(lean) * 4);
    ctx2.scale(scale, scale);
    ctx2.fillStyle = 'rgba(0,0,0,0.38)';
    ctx2.beginPath(); ctx2.ellipse(0, 0, 27, 19, 0, 0, Math.PI * 2); ctx2.fill();
    ctx2.restore();

    /* Cincin + panah penanda pemain: besar, berdenyut, beroutline gelap
       supaya kart pemain bisa ditunjuk dalam 2 detik di cover. */
    if (k.isPlayer && !opts.hero) {
      ctx2.save();
      var pulse = 1 + 0.07 * Math.sin(time2 * 7);
      ctx2.strokeStyle = 'rgba(255,209,102,' + (0.8 + 0.2 * Math.sin(time2 * 7)) + ')';
      ctx2.lineWidth = 5.5;
      ctx2.setLineDash([14, 9]);
      ctx2.lineDashOffset = -time2 * 52;
      ctx2.beginPath(); ctx2.arc(0, 0, 48 * pulse, 0, Math.PI * 2); ctx2.stroke();
      ctx2.setLineDash([]);
      ctx2.strokeStyle = 'rgba(255,247,224,0.85)';
      ctx2.lineWidth = 2.5;
      ctx2.beginPath(); ctx2.arc(0, 0, 40 * pulse, 0, Math.PI * 2); ctx2.stroke();
      var bob = Math.sin(time2 * 7) * 4;
      ctx2.translate(0, -62 + bob);
      ctx2.scale(pulse, pulse);
      ctx2.beginPath();
      ctx2.moveTo(0, 16); ctx2.lineTo(19, -14); ctx2.lineTo(-19, -14);
      ctx2.closePath();
      ctx2.fillStyle = '#ffd166'; ctx2.fill();
      ctx2.strokeStyle = '#2a1a08'; ctx2.lineWidth = 3.5; ctx2.stroke();
      ctx2.beginPath();
      ctx2.moveTo(0, 6); ctx2.lineTo(9, -8); ctx2.lineTo(-9, -8);
      ctx2.closePath();
      ctx2.fillStyle = '#fff7e0'; ctx2.fill();
      ctx2.restore();
    }

    ctx2.rotate(angle + lean * 0.30);          /* hidung menunjuk sisi miring */
    ctx2.scale(scale, scale);
    ctx2.translate(0, lean * 8);               /* badan jatuh ke sisi longgar */
    ctx2.transform(1, lean * 0.22, 0, 1 - Math.abs(lean) * 0.17, 0, 0); /* skew miring */

    /* Api boost di knalpot. */
    if (k.boostT > 0) {
      var fl = 20 + Math.sin(time2 * 40) * 7 + Math.min(16, k.boostT * 10);
      ctx2.fillStyle = '#e4572e';
      ctx2.beginPath();
      ctx2.moveTo(-24, -7); ctx2.lineTo(-24 - fl, 0); ctx2.lineTo(-24, 7);
      ctx2.closePath(); ctx2.fill();
      ctx2.fillStyle = '#ffd166';
      ctx2.beginPath();
      ctx2.moveTo(-24, -4); ctx2.lineTo(-24 - fl * 0.62, 0); ctx2.lineTo(-24, 4);
      ctx2.closePath(); ctx2.fill();
    }

    /* Roda dulu (di bawah bodi sebagian, tetap terlihat). */
    var w = k.wheels || { FL: 0, FR: 0, RL: 0, RR: 0 };
    drawWheel(ctx2, 15, -16, -1, wheelLevel(w.FL), time2, scale);
    drawWheel(ctx2, 15, 16, 1, wheelLevel(w.FR), time2, scale);
    drawWheel(ctx2, -15, -16, -1, wheelLevel(w.RL), time2, scale);
    drawWheel(ctx2, -15, 16, 1, wheelLevel(w.RR), time2, scale);

    /* Sayap belakang + sayap depan. */
    ctx2.fillStyle = '#1c2420';
    rr(ctx2, -27, -17, 8, 34, 3); ctx2.fill();
    ctx2.fillStyle = k.accent;
    ctx2.fillRect(-27, -17, 8, 6);
    ctx2.fillRect(-27, 11, 8, 6);
    rr(ctx2, 21, -16, 7, 32, 3); ctx2.fillStyle = '#1c2420'; ctx2.fill();

    /* Bodi: hidung runcing ke depan (+x). */
    ctx2.beginPath();
    ctx2.moveTo(26, 0);
    ctx2.quadraticCurveTo(24, -11, 12, -13);
    ctx2.lineTo(-14, -14);
    ctx2.quadraticCurveTo(-23, -13, -23, -6);
    ctx2.lineTo(-23, 6);
    ctx2.quadraticCurveTo(-23, 13, -14, 14);
    ctx2.lineTo(12, 13);
    ctx2.quadraticCurveTo(24, 11, 26, 0);
    ctx2.closePath();
    ctx2.fillStyle = k.color;
    ctx2.fill();
    ctx2.strokeStyle = 'rgba(0,0,0,0.55)'; ctx2.lineWidth = 2;
    ctx2.stroke();
    /* Garis aksen tengah + panel sisi. */
    ctx2.fillStyle = k.accent;
    ctx2.beginPath();
    ctx2.moveTo(25, 0); ctx2.lineTo(8, -5); ctx2.lineTo(-20, -5);
    ctx2.lineTo(-20, 5); ctx2.lineTo(8, 5); ctx2.closePath(); ctx2.fill();
    ctx2.fillStyle = 'rgba(255,255,255,0.20)';
    ctx2.fillRect(-16, -13, 26, 4);
    /* Kokpit + helm pengemudi. */
    ctx2.fillStyle = '#1c2420';
    ctx2.beginPath(); ctx2.ellipse(-4, 0, 13, 10, 0, 0, Math.PI * 2); ctx2.fill();
    ctx2.fillStyle = k.accent;
    ctx2.beginPath(); ctx2.arc(-5, 0, 7.6, 0, Math.PI * 2); ctx2.fill();
    ctx2.strokeStyle = 'rgba(0,0,0,0.5)'; ctx2.lineWidth = 1.6;
    ctx2.beginPath(); ctx2.arc(-5, 0, 7.6, 0, Math.PI * 2); ctx2.stroke();
    ctx2.fillStyle = '#14202a';               /* visor */
    ctx2.beginPath(); ctx2.ellipse(-1.5, 0, 4.2, 5.6, 0, -Math.PI / 2, Math.PI / 2); ctx2.fill();
    ctx2.fillStyle = k.color;                 /* garis helm */
    ctx2.fillRect(-12.5, -2, 15, 4);
    /* Setir miring mengikuti kemiringan. */
    ctx2.save();
    ctx2.translate(7, 0);
    ctx2.rotate(lean * 0.9 + (k.steer || 0) * 0.5);
    ctx2.strokeStyle = '#10160f'; ctx2.lineWidth = 2.6;
    ctx2.beginPath(); ctx2.arc(0, 0, 5, 0, Math.PI * 2); ctx2.stroke();
    ctx2.beginPath(); ctx2.moveTo(-5, 0); ctx2.lineTo(5, 0); ctx2.stroke();
    ctx2.restore();
    /* Nomor posisi di hidung. */
    if (k.position) {
      ctx2.fillStyle = '#f7ecd2';
      ctx2.beginPath(); ctx2.arc(16, 0, 6.4, 0, Math.PI * 2); ctx2.fill();
      ctx2.fillStyle = '#10160f';
      ctx2.font = "bold 10px 'Trebuchet MS', Verdana, sans-serif";
      ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
      ctx2.fillText(String(k.position), 16, 0.5);
    }
    /* Perisai / lambat / berputar. */
    if (k.shieldT > 0) {
      ctx2.strokeStyle = 'rgba(127,179,200,0.9)'; ctx2.lineWidth = 3.5;
      ctx2.beginPath(); ctx2.arc(0, 0, 33, 0, Math.PI * 2); ctx2.stroke();
      ctx2.fillStyle = 'rgba(127,179,200,0.14)';
      ctx2.beginPath(); ctx2.arc(0, 0, 33, 0, Math.PI * 2); ctx2.fill();
    }
    if (k.slowT > 0) {
      ctx2.fillStyle = 'rgba(90,64,38,0.75)';
      [[-14, -10], [4, 11], [14, -8], [-4, -12]].forEach(function (p) {
        ctx2.beginPath(); ctx2.arc(p[0], p[1], 5.5, 0, Math.PI * 2); ctx2.fill();
      });
    }
    if (k.spinT > 0) {
      ctx2.fillStyle = '#ffd166';
      ctx2.font = "bold 17px 'Trebuchet MS', Verdana, sans-serif";
      ctx2.textAlign = 'center';
      for (var s = 0; s < 3; s++) {
        var sa = time2 * 9 + s * Math.PI * 2 / 3;
        ctx2.fillText('★', Math.cos(sa) * 24, -22 + Math.sin(sa) * 6);
      }
    }
    ctx2.restore();

    /* Label nama lawan (kecil, terbaca, tidak menutupi kart). */
    if (opts.label && k.name) {
      ctx2.save();
      ctx2.font = "bold 14px 'Trebuchet MS', Verdana, sans-serif";
      var label = (k.position ? k.position + ' ' : '') + (k.driver || k.name);
      var lw = ctx2.measureText(label).width + 14;
      ctx2.globalAlpha = 0.82;
      ctx2.fillStyle = '#0e1a13';
      rr(ctx2, x - lw / 2, y - 54 * scale, lw, 21, 8); ctx2.fill();
      ctx2.globalAlpha = 1;
      ctx2.fillStyle = k.isPlayer ? '#ffd166' : '#f7ecd2';
      ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
      ctx2.fillText(label, x, y - 54 * scale + 11);
      ctx2.restore();
    }
  }

  function drawRaceScene(ctx2, state, dt) {
    var race = state.race;
    RC.TrackDraw.draw(ctx2, race.track, race, time);
    /* Proyektil + roda copot di bawah kart. */
    (race.projectiles || []).forEach(function (pr) {
      RC.Effects.drawProjectile(ctx2, pr, time);
    });
    (race.looseWheels || []).forEach(function (w) {
      RC.Effects.drawLooseWheel(ctx2, w, time);
    });
    /* Kart: lawan dulu, pemain terakhir (paling atas). */
    var sorted = race.karts.slice().sort(function (a, b) {
      return (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0);
    });
    sorted.forEach(function (k) {
      /* Pemain paling atas (urutan terakhir) dan jelas lebih besar. */
      drawKart(ctx2, k, k.x, k.y, k.angle, k.isPlayer ? 1.34 : 0.98, time,
               { label: !k.isPlayer && state.screen === 'race' });
    });
    RC.Effects.drawParticles(ctx2);
    RC.Effects.drawEvents(ctx2, race);
    RC.Effects.drawWeather(ctx2, race.weather, time);
  }

  function draw(state, dt) {
    var c = ensureCtx();
    if (!c || !state) return;
    dt = U.clamp(dt || 0.016, 0, 0.05);
    time += dt;
    if (state.screen !== lastScreen) {
      if (state.screen === 'finish' && !confettiDone) {
        RC.Effects.launchConfetti(150);
        confettiDone = true;
      }
      if (state.screen !== 'finish') confettiDone = false;
      lastScreen = state.screen;
    }
    RC.Effects.update(dt, state.race);

    c.save();
    c.clearRect(0, 0, RC.Config.W, RC.Config.H);
    if (state.screen === 'menu') {
      var track = RC.TRACKS[state.selectedTrack];
      RC.TrackDraw.draw(c, track, null, time);
      c.fillStyle = 'rgba(8,16,11,0.72)';
      c.fillRect(0, 0, RC.Config.W, RC.Config.H);
      RC.Hud.drawMenu(c, state, time);
    } else if (state.screen === 'cups') {
      var cupTrack = RC.trackById(RC.CUPS[state.selectedCup].trackIds[0]);
      RC.TrackDraw.draw(c, cupTrack, null, time);
      c.fillStyle = 'rgba(8,16,11,0.80)';
      c.fillRect(0, 0, RC.Config.W, RC.Config.H);
      RC.Hud.drawCups(c, state, time);
    } else if (state.race && state.screen === 'grid') {
      drawRaceScene(c, state, dt);
      RC.Hud.drawGrid(c, state, time);
    } else if (state.race && state.screen === 'pit') {
      drawRaceScene(c, state, dt);
      RC.Hud.drawPit(c, state, time);
    } else if (state.race && state.screen === 'finish') {
      drawRaceScene(c, state, dt);
      c.fillStyle = 'rgba(8,16,11,0.45)';
      c.fillRect(0, 0, RC.Config.W, RC.Config.H);
      RC.Hud.drawFinish(c, state, time);
      RC.Effects.drawConfetti(c);
    } else if (state.race) {
      drawRaceScene(c, state, dt);
      RC.Hud.drawRaceHud(c, state, time);
    } else {
      c.fillStyle = '#173d2c';
      c.fillRect(0, 0, RC.Config.W, RC.Config.H);
      RC.Hud.drawMenu(c, state, time);
    }
    c.restore();
  }

  /* Klik/sentuh: tombol dari layout HUD. Di layar balapan mengembalikan
     string zona ('left'/'right'/'up'/'down'/'drift'/'item'/'pit') —
     main.js meneruskannya ke logika tahan-sentuh zoneFor. */
  function hitTest(x, y, state) {
    state = state || (RC.Run && RC.Run.state);
    if (!state || !RC.Hud) return null;
    var buttons = RC.Hud.buttonsFor(state);
    for (var i = buttons.length - 1; i >= 0; i--) {
      var b = buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        return b.action;
      }
    }
    return null;
  }

  RC.Render = {
    draw: draw,
    hitTest: hitTest,
    drawKart: drawKart,
    _setContext: function (c2) { ctx = c2; }  /* untuk uji stub di node */
  };
})();
