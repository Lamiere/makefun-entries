// Efek Punggung Angin: awan dunia, burung berputar di garis lift,
// kabut lee berlapis, hujan badai, partikel debu/asap, guncangan
// turbulensi. Semua deterministik dari posisi + waktu state.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util;

  // Awan dunia: jangkar tetap tersebar, digambar bila dekat.
  var clouds = [];
  (function () {
    var rand = U.rng(20261221);
    for (var i = 0; i < 150; i++) {
      clouds.push({
        x: (rand() * 2 - 1) * 23000,
        z: (rand() * 2 - 1) * 23000,
        y: 2400 + rand() * 1100,
        w: 500 + rand() * 900,
        drift: 2 + rand() * 4
      });
    }
  })();

  function drawClouds(ctx, state) {
    var s = state.plane;
    if (!s) return;
    var t = state.timeSec || 0;
    var list = clouds.map(function (c) {
      var cx = c.x + ((t * c.drift) % 4000);
      return { c: c, x: cx, d: U.dist2d(s.x, s.z, cx, c.z) };
    }).filter(function (o) { return o.d < 14000; })
      .sort(function (a, b) { return b.d - a.d; });
    list.forEach(function (o) {
      var p = PUT.Terrain.project(o.x, o.c.y, o.c.z);
      if (!p) return;
      var w = Math.max(20, p.scale * o.c.w);
      ctx.fillStyle = state.weather === 'night'
        ? 'rgba(170,186,204,0.4)' : 'rgba(255,253,248,0.82)';
      for (var k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(p.x + (k - 1.5) * w * 0.3,
                    p.y - Math.abs(k - 1.5) * -w * 0.04,
                    w * (0.34 - Math.abs(k - 1.5) * 0.05), w * 0.1,
                    0, 0, 6.284);
        ctx.fill();
      }
    });
  }

  // Burung berputar di thermal/lift dekat punggungan terdekat —
  // penanda hidup garis angkat.
  function drawBirds(ctx, state) {
    var s = state.plane;
    if (!s) return;
    var t = state.timeSec || 0;
    // Tiga kawanan di titik punggungan terdekat dari pesawat.
    var anchors = [];
    PUT.World.ridges.forEach(function (rg) {
      var n = PUT.Terrain.windwardNormal(rg);
      [0.3, 0.55, 0.8].forEach(function (tt) {
        var cx = rg.ax + (rg.bx - rg.ax) * tt + n.nx * 380;
        var cz = rg.az + (rg.bz - rg.az) * tt + n.nz * 380;
        anchors.push({ x: cx, z: cz,
                       y: PUT.World.terrainHeight(cx, cz) + 190,
                       d: U.dist2d(s.x, s.z, cx, cz) });
      });
    });
    anchors.sort(function (a, b) { return a.d - b.d; });
    anchors.slice(0, 3).forEach(function (a, flock) {
      if (a.d > 9000) return;
      for (var i = 0; i < 7; i++) {
        var ang = t * (0.35 + flock * 0.07) + i * 0.9 + flock * 2.1;
        var rad = 130 + (i % 3) * 70;
        var bx = a.x + Math.cos(ang) * rad;
        var bz = a.z + Math.sin(ang) * rad;
        var by = a.y + Math.sin(t * 0.8 + i) * 22 + i * 6;
        var p = PUT.Terrain.project(bx, by, bz);
        if (!p) continue;
        var w = Math.max(3, p.scale * 7);
        var flap = Math.sin(t * 9 + i * 1.7) * w * 0.45;
        ctx.strokeStyle = state.weather === 'night'
          ? 'rgba(220,228,238,0.9)' : 'rgba(38,44,40,0.92)';
        ctx.lineWidth = Math.max(1.2, p.scale * 1.1);
        ctx.beginPath();
        ctx.moveTo(p.x - w, p.y + flap);
        ctx.quadraticCurveTo(p.x - w * 0.4, p.y - w * 0.25, p.x, p.y);
        ctx.quadraticCurveTo(p.x + w * 0.4, p.y - w * 0.25, p.x + w, p.y + flap);
        ctx.stroke();
      }
    });
  }

  // Selimut kabut berlapis (cuaca fog / sisi lee).
  function drawFogBanks(ctx, state, W, H) {
    var strength = state.weather === 'fog' ? 0.5
      : state.weather === 'storm' ? 0.3
      : (state.plane && state.plane.airSide === 'lee' ? 0.22 : 0);
    if (!strength) return;
    var t = state.timeSec || 0;
    for (var i = 0; i < 5; i++) {
      var y = H * (0.42 + i * 0.11) + Math.sin(t * 0.4 + i * 1.9) * 9;
      var g = ctx.createLinearGradient(0, y - 46, 0, y + 46);
      g.addColorStop(0, 'rgba(232,236,238,0)');
      g.addColorStop(0.5, 'rgba(232,236,238,' + (strength * (0.5 + i * 0.13)) + ')');
      g.addColorStop(1, 'rgba(232,236,238,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 46, W, 92);
    }
  }

  function drawRain(ctx, state, W, H) {
    if (state.weather !== 'storm') return;
    var t = state.timeSec || 0;
    var rand = U.rng(777);
    ctx.strokeStyle = 'rgba(210,222,230,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var i = 0; i < 150; i++) {
      var x = (rand() * W + t * 260) % W;
      var y = (rand() * H + t * 900) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }

  // Partikel: debu roda saat rendah, asap kerusakan, api crash.
  var particles = [];
  function emit(x, y, z, kind, n) {
    for (var i = 0; i < n; i++) {
      particles.push({
        x: x + (Math.random() * 2 - 1) * 4,
        y: y + Math.random() * 2,
        z: z + (Math.random() * 2 - 1) * 4,
        vx: (Math.random() * 2 - 1) * 3, vy: 1 + Math.random() * 3,
        vz: (Math.random() * 2 - 1) * 3,
        life: 0, max: 0.9 + Math.random() * 0.9, kind: kind
      });
    }
    if (particles.length > 260) particles.splice(0, particles.length - 260);
  }
  function updateParticles(ctx, state, dt) {
    var s = state.plane;
    if (s) {
      var agl = s.y - s.groundAltM;
      if (!s.airborne && s.speedMs > 6) emit(s.x, s.groundAltM + 1, s.z, 'dust', 2);
      else if (agl < 14 && s.airborne && s.vspeedMs < -1.5)
        emit(s.x, s.groundAltM + 1, s.z, 'dust', 1);
      if (s.damage > 35 && s.airborne) emit(s.x, s.y, s.z, 'smoke', 1);
      if (s.crashed) emit(s.x, s.y + 1, s.z, 'fire', 3);
    }
    particles = particles.filter(function (p) {
      p.life += dt;
      if (p.life > p.max) return false;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      var pr = PUT.Terrain.project(p.x, p.y, p.z);
      if (!pr) return true;
      var a = 1 - p.life / p.max;
      var r = Math.max(2, pr.scale * (2.5 + p.life * 6));
      ctx.fillStyle = p.kind === 'fire'
        ? 'rgba(255,' + Math.round(120 + a * 90) + ',40,' + (a * 0.85) + ')'
        : p.kind === 'smoke'
          ? 'rgba(70,70,72,' + (a * 0.55) + ')'
          : 'rgba(196,178,140,' + (a * 0.5) + ')';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, r, 0, 6.284); ctx.fill();
      return true;
    });
  }

  // Guncangan kamera dari turbulensi lee + stall.
  function shake(state) {
    var s = state.plane;
    if (!s) return { x: 0, y: 0 };
    var t = (state.timeSec || 0) * 31;
    var amp = (s.turbulence || 0) * 7 + (s.stalled ? 4 : 0);
    return {
      x: Math.sin(t * 1.7) * amp + Math.sin(t * 4.3) * amp * 0.4,
      y: Math.cos(t * 2.3) * amp + Math.sin(t * 5.1) * amp * 0.4
    };
  }

  PUT.Effects = {
    drawClouds: drawClouds,
    drawBirds: drawBirds,
    drawFogBanks: drawFogBanks,
    drawRain: drawRain,
    updateParticles: updateParticles,
    shake: shake
  };
})();
