// Pos Udara Terakhir — efek: awan, thermal gunung, kabut, hujan, debu & asap.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};
  var rgb = PUT._rgb, mix = PUT._mix;

  // Awan tetap di dunia (deterministik), melayang pelan searah angin.
  var clouds = null;
  function buildClouds() {
    var rng = PUT.makeRng(424242);
    clouds = [];
    for (var i = 0; i < 120; i++) {
      clouds.push({
        x: (rng() * 2 - 1) * 11500,
        y: (rng() * 2 - 1) * 11500,
        alt: 520 + rng() * 680,
        r: 170 + rng() * 380,
        puffs: 3 + Math.floor(rng() * 3),
        seed: rng() * 100
      });
    }
  }

  var particles = [];
  var lastLandingSeen = null;

  PUT.Effects = {
    reset: function () { particles = []; lastLandingSeen = null; },

    drawClouds: function (ctx, cam, pal, time) {
      if (!clouds) buildClouds();
      var drift = (time * 7) % 24000;
      var list = [];
      clouds.forEach(function (c) {
        var x = c.x + drift * 0.6;
        if (x > 12000) x -= 24000;
        var p = PUT.Terrain.project(cam, x, c.y, c.alt);
        if (!p || p.fwd < 160 || p.fwd > 9800) return;
        if (p.x < -420 || p.x > cam.w + 420 || p.y < -220 || p.y > cam.h + 120) return;
        list.push({ c: c, p: p });
      });
      list.sort(function (a, b) { return b.p.fwd - a.p.fwd; });
      var baseAlpha = cam.weather === 'night' ? 0.34 : cam.weather === 'storm' ? 0.62 : 0.78;
      list.forEach(function (item) {
        var c = item.c, p = item.p;
        var wpx = c.r * p.scale;
        if (wpx < 6) return;
        var hazeT = 1 - Math.exp(-p.fwd / pal.hazeDist);
        var col = mix(pal.cloud, pal.haze, hazeT * 0.8);
        ctx.fillStyle = 'rgba(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ',' + baseAlpha + ')';
        var rng = PUT.makeRng(Math.floor(c.seed * 1000) + 5);
        for (var i = 0; i < c.puffs; i++) {
          var ox = (rng() * 2 - 1) * wpx * 0.55;
          var oy = (rng() * 2 - 1) * wpx * 0.13;
          var rw = wpx * (0.42 + rng() * 0.4);
          ctx.beginPath();
          ctx.ellipse(p.x + ox, p.y + oy, rw, rw * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Bayangan awan di laut/darat.
        var sh = PUT.Terrain.project(cam, c.x + drift * 0.6, c.y, 0);
        if (sh && cam.weather === 'clear') {
          ctx.fillStyle = 'rgba(10,40,50,0.13)';
          ctx.beginPath();
          ctx.ellipse(sh.x, sh.y, wpx * 0.8, wpx * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    },

    // Thermal terlihat: cincin udara naik di atas puncak gunung.
    drawThermals: function (ctx, cam, pal, time) {
      if (cam.weather === 'night') return;
      PUT.ISLANDS.forEach(function (island) {
        var d = Math.hypot(island.peakX - cam.cx, island.peakY - cam.cy);
        if (d > 5200 || island.height < 380) return;
        for (var k = 0; k < 3; k++) {
          var rise = ((time * 26 + k * 95 + island.seed) % 285);
          var alt = island.height + 30 + rise;
          var p = PUT.Terrain.project(cam, island.peakX, island.peakY, alt);
          if (!p) continue;
          var radius = (60 + rise * 0.55) * p.scale;
          if (radius < 3) continue;
          var alpha = 0.34 * (1 - rise / 285);
          ctx.strokeStyle = 'rgba(255,244,214,' + alpha + ')';
          ctx.lineWidth = Math.max(1.2, p.scale * 3);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, radius, radius * 0.3, 0, Math.PI * 0.08, Math.PI * 1.55);
          ctx.stroke();
        }
      });
    },

    // Partikel: debu roda, asap kerusakan, percikan air, puing crash.
    updateParticles: function (run) {
      var phys = run.phys;
      if (!phys) return;
      if (phys.onGround && phys.speedMs > 9 && !phys.crashed) {
        for (var i = 0; i < 2; i++) {
          particles.push({
            x: phys.x + (Math.random() * 2 - 1) * 6, y: phys.y + (Math.random() * 2 - 1) * 6,
            alt: phys.altM + 1 + Math.random() * 2, r: 3 + Math.random() * 4,
            life: 0.9, maxLife: 0.9, kind: phys.groundAltM < 2 ? 'spray' : 'dust',
            vx: (Math.random() * 2 - 1) * 3, vy: (Math.random() * 2 - 1) * 3, va: 2.4
          });
        }
      }
      if ((phys.damage > 55 || phys.crashed) && Math.random() < 0.75) {
        particles.push({
          x: phys.x, y: phys.y, alt: phys.altM + 2, r: 4 + Math.random() * 5,
          life: 1.6, maxLife: 1.6, kind: phys.crashed ? 'fire' : 'smoke',
          vx: (Math.random() * 2 - 1) * 2, vy: (Math.random() * 2 - 1) * 2, va: 5
        });
      }
      if (phys.lastLanding && phys.lastLanding !== lastLandingSeen) {
        lastLandingSeen = phys.lastLanding;
        var q = phys.lastLanding.quality;
        if (q === 'hard' || q === 'rough' || q === 'ditch' || q === 'crash') {
          for (var j = 0; j < 26; j++) {
            particles.push({
              x: phys.x + (Math.random() * 2 - 1) * 10, y: phys.y + (Math.random() * 2 - 1) * 10,
              alt: phys.altM + Math.random() * 4, r: 3 + Math.random() * 6,
              life: 1.3, maxLife: 1.3, kind: q === 'ditch' ? 'spray' : q === 'crash' ? 'fire' : 'dust',
              vx: (Math.random() * 2 - 1) * 9, vy: (Math.random() * 2 - 1) * 9, va: 3 + Math.random() * 5
            });
          }
        }
      }
      var dt = 1 / 60;
      particles = particles.filter(function (pt) {
        pt.life -= dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.alt += pt.va * dt;
        pt.r += dt * 7;
        return pt.life > 0;
      });
      if (particles.length > 320) particles.splice(0, particles.length - 320);
    },

    drawParticles: function (ctx, cam) {
      particles.forEach(function (pt) {
        var p = PUT.Terrain.project(cam, pt.x, pt.y, pt.alt);
        if (!p) return;
        var t = pt.life / pt.maxLife;
        var r = Math.max(1.5, pt.r * p.scale);
        if (pt.kind === 'dust') ctx.fillStyle = 'rgba(214,192,150,' + (0.4 * t) + ')';
        else if (pt.kind === 'spray') ctx.fillStyle = 'rgba(225,244,244,' + (0.55 * t) + ')';
        else if (pt.kind === 'smoke') ctx.fillStyle = 'rgba(52,52,52,' + (0.45 * t) + ')';
        else ctx.fillStyle = 'rgba(232,110,40,' + (0.65 * t) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      });
    },

    // Kabut: lapisan mendatar + selimut jarak. Malam berkabut paling tebal.
    drawFog: function (ctx, cam, pal, time) {
      var strength = cam.weather === 'fog' ? 0.5 : cam.weather === 'night' ? 0.34 : cam.weather === 'storm' ? 0.3 : 0.1;
      var g = ctx.createLinearGradient(0, cam.horizonY - cam.h * 0.16, 0, cam.h);
      var hc = pal.haze;
      g.addColorStop(0, 'rgba(' + (hc[0] | 0) + ',' + (hc[1] | 0) + ',' + (hc[2] | 0) + ',0)');
      g.addColorStop(0.45, 'rgba(' + (hc[0] | 0) + ',' + (hc[1] | 0) + ',' + (hc[2] | 0) + ',' + strength * 0.55 + ')');
      g.addColorStop(1, 'rgba(' + (hc[0] | 0) + ',' + (hc[1] | 0) + ',' + (hc[2] | 0) + ',' + strength * 0.32 + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cam.w, cam.h);
      if (cam.weather === 'fog' || cam.weather === 'night') {
        for (var i = 0; i < 5; i++) {
          var y = cam.horizonY + cam.h * (0.02 + i * 0.075) + Math.sin(time * 0.24 + i * 1.7) * 7;
          ctx.fillStyle = 'rgba(' + (hc[0] | 0) + ',' + (hc[1] | 0) + ',' + (hc[2] | 0) + ',' + (0.16 - i * 0.02) + ')';
          ctx.beginPath();
          ctx.ellipse(cam.w / 2 + Math.sin(time * 0.11 + i * 2.3) * 90, y, cam.w * 0.62, cam.h * 0.045, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },

    drawRain: function (ctx, cam, time) {
      if (cam.weather !== 'storm') return;
      var rng = PUT.makeRng(99);
      ctx.strokeStyle = 'rgba(215,232,232,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var i = 0; i < 150; i++) {
        var x = (rng() * cam.w + time * 260) % (cam.w + 60) - 30;
        var y = (rng() * cam.h + time * 780) % cam.h;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 7, y + 22);
      }
      ctx.stroke();
    },

    // Dipanggil render: dunia (awan+thermal) lalu overlay (partikel, kabut, hujan).
    drawWorld: function (ctx, cam, pal, run) {
      PUT.Effects.drawClouds(ctx, cam, pal, run.time);
      PUT.Effects.drawThermals(ctx, cam, pal, run.time);
    },
    drawOverlay: function (ctx, cam, pal, run) {
      PUT.Effects.updateParticles(run);
      PUT.Effects.drawParticles(ctx, cam);
      PUT.Effects.drawFog(ctx, cam, pal, run.time);
      PUT.Effects.drawRain(ctx, cam, run.time);
    }
  };
})();
