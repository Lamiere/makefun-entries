/* Roda Copot — efek visual: percikan roda longgar, asap drift, api boost,
   roda copot menggelinding, teks event melayang, confetti finish, hujan.
   Semua digambar canvas, tanpa gambar eksternal. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util;

  var particles = [];
  var confetti = [];
  var MAXP = 420;

  function spawn(p) {
    if (particles.length >= MAXP) particles.splice(0, particles.length - MAXP + 1);
    particles.push(p);
  }

  /* RNG kecil untuk efek (tidak perlu deterministik, tapi stabil per frame). */
  var seed = 987654321;
  function rnd() {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return seed / 4294967296;
  }

  function sparksAt(x, y, angle, strength, n) {
    for (var i = 0; i < n; i++) {
      var a = angle + Math.PI + (rnd() - 0.5) * 1.5;
      var sp = 130 + rnd() * 340 * strength;
      spawn({
        kind: 'spark', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        t: 0, ttl: 0.34 + rnd() * 0.42,
        size: 2.6 + rnd() * 3.4,
        color: rnd() < 0.35 ? '#ffffff' :
               (rnd() < 0.55 ? '#ffd166' : (rnd() < 0.5 ? '#ff8c42' : '#fff3c4'))
      });
    }
  }

  function smokeAt(x, y, vx, vy, n, dark) {
    for (var i = 0; i < n; i++) {
      spawn({
        kind: 'smoke', x: x + (rnd() - 0.5) * 10, y: y + (rnd() - 0.5) * 10,
        vx: vx * 0.25 + (rnd() - 0.5) * 36, vy: vy * 0.25 + (rnd() - 0.5) * 36 - 14,
        t: 0, ttl: 0.55 + rnd() * 0.6,
        size: 6 + rnd() * 9, dark: !!dark
      });
    }
  }

  function flameAt(x, y, angle, big) {
    var back = angle + Math.PI;
    spawn({
      kind: 'flame', x: x, y: y,
      vx: Math.cos(back) * (150 + rnd() * 120), vy: Math.sin(back) * (150 + rnd() * 120),
      t: 0, ttl: 0.22 + rnd() * 0.18,
      size: (big ? 13 : 9) + rnd() * 8,
      color: rnd() < 0.4 ? '#ffd166' : (rnd() < 0.55 ? '#ff8c42' : '#e4572e')
    });
  }

  function burst(x, y, colors, n) {
    for (var i = 0; i < n; i++) {
      var a = rnd() * Math.PI * 2, sp = 60 + rnd() * 260;
      spawn({
        kind: 'burst', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        t: 0, ttl: 0.5 + rnd() * 0.7,
        size: 2.5 + rnd() * 4,
        color: colors[Math.floor(rnd() * colors.length) % colors.length]
      });
    }
  }

  /* Emisi per kart tiap frame: percikan dari sisi longgar, asap drift,
     api boost, lumpur saat melambat, bintang saat berputar. */
  function emitKart(k, dt) {
    var lean = k.lean || 0;
    var side = lean >= 0 ? 1 : -1;
    var rx = -Math.sin(k.angle), ry = Math.cos(k.angle);
    if ((k.sparks || 0) > 0.12 && Math.abs(k.speed) > 60) {
      var n = Math.max(k.sparks > 0.7 ? 4 : 1, Math.round(k.sparks * 170 * dt));
      sparksAt(k.x + rx * 20 * side - Math.cos(k.angle) * 8,
               k.y + ry * 20 * side - Math.sin(k.angle) * 8,
               k.angle, k.sparks, n);
    }
    /* Roda copot menyeret aspal: percikan terus dari poros kosong. */
    if (k.wheels) {
      var offSide = 0;
      if (k.wheels.FL === 'off' || k.wheels.RL === 'off') offSide = -1;
      if (k.wheels.FR === 'off' || k.wheels.RR === 'off') offSide = 1;
      if (offSide !== 0 && Math.abs(k.speed) > 40) {
        sparksAt(k.x + rx * 21 * offSide, k.y + ry * 21 * offSide,
                 k.angle, 1, Math.max(1, Math.round(70 * dt)));
      }
    }
    if (k.drifting && Math.abs(k.speed) > 90) {
      smokeAt(k.x - Math.cos(k.angle) * 16, k.y - Math.sin(k.angle) * 16,
              k.vx || 0, k.vy || 0, Math.max(1, Math.round(46 * dt)), false);
    }
    if (k.boostT > 0) {
      flameAt(k.x - Math.cos(k.angle) * 26, k.y - Math.sin(k.angle) * 26,
              k.angle, k.boostT > 1);
      if (rnd() < 0.6) {
        flameAt(k.x - Math.cos(k.angle) * 26 + rx * 8, k.y - Math.sin(k.angle) * 26 + ry * 8,
                k.angle, false);
      }
    }
    if (k.offTrack && Math.abs(k.speed) > 120 && rnd() < 0.5) {
      smokeAt(k.x, k.y, k.vx || 0, k.vy || 0, 1, true);
    }
  }

  function update(dt, race) {
    var i, p;
    for (i = particles.length - 1; i >= 0; i--) {
      p = particles[i];
      p.t += dt;
      if (p.t >= p.ttl) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'spark' || p.kind === 'burst') p.vy += 320 * dt;
      if (p.kind === 'smoke') { p.vx *= 0.96; p.vy *= 0.96; p.size += 16 * dt; }
      if (p.kind === 'flame') { p.vx *= 0.88; p.vy *= 0.88; p.size *= 0.92; }
    }
    if (race && race.karts && (race.screen === 'race' || race.screen === 'grid')) {
      race.karts.forEach(function (k) { emitKart(k, dt); });
    }
    for (i = confetti.length - 1; i >= 0; i--) {
      p = confetti[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 130 * dt; p.rot += p.vr * dt;
      if (p.y > RC.Config.H + 30 || p.t > 6) confetti.splice(i, 1);
    }
  }

  function drawParticles(ctx) {
    particles.forEach(function (p) {
      var f = 1 - p.t / p.ttl;
      if (p.kind === 'smoke') {
        ctx.globalAlpha = 0.30 * f;
        ctx.fillStyle = p.dark ? '#5a4a38' : '#e8e2d4';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = Math.min(1, f * 1.6);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.055, p.y - p.vy * 0.055);
        ctx.stroke();
      } else {
        ctx.globalAlpha = Math.min(1, f * 1.5);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.kind === 'flame' ? f : 1), 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  }

  /* Roda copot yang menggelinding di trek: ban + hub warna kart pemilik,
     berputar, bayangan, percikan kecil. */
  function drawLooseWheel(ctx, w, time) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(3, 5, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate((w.angle || 0) + (w.t || 0) * (w.spin || 9));
    ctx.fillStyle = '#191919';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = w.color || '#e4572e';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = w.accent || '#ffd166'; ctx.lineWidth = 3;
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI * 2 / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.stroke();
    }
    ctx.fillStyle = '#f7ecd2';
    ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (Math.sin(time * 23 + w.x) > 0.2) {
      sparksAt(w.x, w.y + 10, Math.atan2(w.vy || 0, w.vx || 1), 0.5, 1);
    }
  }

  function drawProjectile(ctx, pr, time) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle + time * 9);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(2, 5, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (pr.kind === 'kelapa') {
      ctx.fillStyle = '#6a994e';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#386641';
      ctx.beginPath(); ctx.arc(-3, -3, 4, 0, Math.PI * 2); ctx.fill();
    } else if (pr.kind === 'durian') {
      ctx.fillStyle = '#a7c957';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#606c38'; ctx.lineWidth = 2.5;
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        ctx.stroke();
      }
    } else { /* sandal jepit */
      ctx.fillStyle = '#ef476f';
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f7ecd2'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-2, -5); ctx.moveTo(10, 0); ctx.lineTo(-2, 5); ctx.stroke();
    }
    ctx.restore();
  }

  /* Teks event melayang dari race.events (naik + memudar). */
  function drawEvents(ctx, race) {
    if (!race || !race.events) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var drawable = race.events.filter(function (e) {
      return e.text && e.type !== 'countdown' && e.type !== 'go' &&
             (e.isPlayer || e.type === 'wheel-off');
    }).slice(-2);
    drawable.forEach(function (e, idx) {
      var f = e.t / Math.max(0.01, e.ttl);
      var alpha = f < 0.12 ? f / 0.12 : (f > 0.72 ? Math.max(0, (1 - f) / 0.28) : 1);
      var y = e.y - 34 - e.t * 30 - (drawable.length - 1 - idx) * 42;
      var big = e.type === 'wheel-off' || e.type === 'lean-corner';
      ctx.font = (big ? 'bold 25px' : 'bold 19px') + " 'Trebuchet MS', Verdana, sans-serif";
      var w = ctx.measureText(e.text).width + 22;
      ctx.globalAlpha = alpha * 0.88;
      ctx.fillStyle = e.isPlayer ? '#2a1a08' : '#101a14';
      roundRect(ctx, e.x - w / 2, y - 17, w, 34, 9); ctx.fill();
      ctx.strokeStyle = e.type === 'wheel-off' ? '#e4572e' : '#f2c14e';
      ctx.lineWidth = 2;
      roundRect(ctx, e.x - w / 2, y - 17, w, 34, 9); ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#f7ecd2';
      ctx.fillText(e.text, e.x, y + 1);
    });
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function launchConfetti(n) {
    var colors = ['#f2c14e', '#e4572e', '#2a9d8f', '#ef476f', '#f7ecd2', '#a7c957'];
    for (var i = 0; i < (n || 130); i++) {
      confetti.push({
        x: rnd() * RC.Config.W, y: -30 - rnd() * 260,
        vx: (rnd() - 0.5) * 90, vy: 60 + rnd() * 130,
        rot: rnd() * Math.PI, vr: (rnd() - 0.5) * 9,
        w: 7 + rnd() * 7, h: 4 + rnd() * 5, t: 0,
        color: colors[Math.floor(rnd() * colors.length) % colors.length]
      });
    }
  }

  function drawConfetti(ctx) {
    confetti.forEach(function (p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
  }

  /* Hujan + angin sesuai cuaca trek. */
  function drawWeather(ctx, weather, time) {
    if (!weather || (!weather.rain && !weather.wind)) return;
    ctx.save();
    if (weather.rain > 0) {
      ctx.strokeStyle = 'rgba(190,220,225,0.5)';
      ctx.lineWidth = 2;
      var n = Math.round(weather.rain * 150);
      var slant = 8 + (weather.wind || 0) * 26;
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var x = ((i * 173 + time * (260 + weather.wind * 300)) % (RC.Config.W + 80)) - 40;
        var y = ((i * 291 + time * 640) % (RC.Config.H + 60)) - 30;
        ctx.moveTo(x, y);
        ctx.lineTo(x - slant, y + 22);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(30,50,60,0.16)';
      ctx.fillRect(0, 0, RC.Config.W, RC.Config.H);
    }
    if (weather.wind > 0.4) {
      ctx.fillStyle = 'rgba(247,236,210,0.75)';
      for (var j = 0; j < 26; j++) {
        var lx = ((j * 211 + time * 420) % (RC.Config.W + 60)) - 30;
        var ly = 90 + ((j * 137 + Math.sin(time * 2 + j) * 26) % 720);
        ctx.beginPath(); ctx.ellipse(lx, ly, 7, 3, time * 3 + j, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  RC.Effects = {
    update: update,
    drawParticles: drawParticles,
    drawLooseWheel: drawLooseWheel,
    drawProjectile: drawProjectile,
    drawEvents: drawEvents,
    drawWeather: drawWeather,
    drawConfetti: drawConfetti,
    launchConfetti: launchConfetti,
    burst: burst,
    sparksAt: sparksAt,
    roundRect: roundRect,
    particleCount: function () { return particles.length; },
    clear: function () { particles = []; confetti = []; }
  };
})();
