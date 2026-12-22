/* Roda Copot — fisika kart dan mekanik roda longgar.
   Inti permainan: tabrakan melonggarkan satu roda (tingkat 0..3,
   lewat itu lepas). Sisi yang longgar menarik setir ke arahnya,
   TAPI tikungan searah kemiringan lebih cepat. Miring itu hukuman
   sekaligus senjata — pemain memilih kapan pit stop. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util;
  var WHEEL_NAMES = ['FL', 'FR', 'RL', 'RR'];

  function wheelValue(v) { return v === 'off' ? 4 : (v || 0); }

  /* Kemiringan dari selisih kelonggaran kanan vs kiri.
     lean -1..1 (positif = miring kanan), pull = tarikan setir rad/dtk,
     cornerBonus = fraksi bonus kecepatan puncak di tikungan searah. */
  function leanOf(k) {
    var w = k.wheels || {};
    var left = wheelValue(w.FL) * 0.6 + wheelValue(w.RL) * 0.4;
    var right = wheelValue(w.FR) * 0.6 + wheelValue(w.RR) * 0.4;
    var lean = U.clamp((right - left) / 3.2, -1, 1);
    var bonus = Math.min(0.45, Math.abs(lean) * 0.34 * (k.leanBonus || 1));
    return { lean: lean, pull: lean * 0.48, cornerBonus: bonus };
  }

  /* Longgarkan satu roda di sisi 'L'/'R'. Roda terparah di sisi itu
     yang makin parah, jadi tabrakan beruntun benar-benar mencopotnya.
     Mengembalikan {wheel, level, detached}. */
  function loosenWheel(k, side, amount) {
    amount = amount || 1;
    var names = side === 'L' ? ['FL', 'RL'] : ['FR', 'RR'];
    var target = null, worst = -1;
    names.forEach(function (n) {
      var v = k.wheels[n];
      if (v !== 'off' && v > worst) { worst = v; target = n; }
    });
    if (!target) return { wheel: null, level: 'off', detached: false };
    var level = k.wheels[target] + amount;
    var detached = false;
    if (level > 3) { k.wheels[target] = 'off'; level = 'off'; detached = true; }
    else k.wheels[target] = level;
    k.lean = leanOf(k).lean;
    return { wheel: target, level: level, detached: detached };
  }

  function severity(k) {
    var s = 0;
    WHEEL_NAMES.forEach(function (n) { s += wheelValue(k.wheels[n]); });
    return s;
  }

  /* Hit memutar tepat sekali: selama berputar / baru selesai berputar,
     hit berikutnya tidak menumpuk putaran. */
  function spinOnce(k) {
    if (k.spinT > 0 || (k.spinCooldown || 0) > 0) return false;
    if (k.shieldT > 0 || k.ghostT > 0) return false;
    k.spinT = 0.85;
    k.spinCooldown = 1.6;
    k.spinDir = (k.lean >= 0 ? 1 : -1);
    k.speed *= 0.35;
    k.driftCharge = 0;
    k.drifting = false;
    return true;
  }

  /* Titik terdekat di centerline: jarak, progress 0..1, titik, arah. */
  function nearestOnTrack(track, x, y) {
    var pts = track.points, best = null;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      var abx = b[0] - a[0], aby = b[1] - a[1];
      var len2 = abx * abx + aby * aby || 1;
      var t = U.clamp(((x - a[0]) * abx + (y - a[1]) * aby) / len2, 0, 1);
      var px = a[0] + abx * t, py = a[1] + aby * t;
      var d = U.dist(x, y, px, py);
      if (!best || d < best.dist) {
        var segLen = Math.sqrt(len2);
        var before = track.cum ? track.cum[i] : 0;
        best = {
          dist: d, segT: t, point: [px, py],
          angle: Math.atan2(aby, abx),
          progress: track.length ? ((before + segLen * t) / track.length) % 1 : 0,
          /* lateral positif = di kanan arah jalan */
          lateral: ((x - px) * -Math.sin(Math.atan2(aby, abx)) +
                    (y - py) * Math.cos(Math.atan2(aby, abx)))
        };
      }
    }
    return best;
  }

  function distToPolyline(points, x, y) {
    var best = Infinity;
    for (var i = 0; i < points.length - 1; i++) {
      var a = points[i], b = points[i + 1];
      var abx = b[0] - a[0], aby = b[1] - a[1];
      var len2 = abx * abx + aby * aby || 1;
      var t = U.clamp(((x - a[0]) * abx + (y - a[1]) * aby) / len2, 0, 1);
      best = Math.min(best, U.dist(x, y, a[0] + abx * t, a[1] + aby * t));
    }
    return best;
  }

  /* Satu langkah gerak kart. input {up,down,left,right,drift}.
     state = state balapan (track+weather) atau null untuk uji bebas. */
  function stepKart(state, k, input, dt) {
    input = input || {};
    var spec = RC.kartById(k.kartId);
    var weather = state && state.weather ? state.weather : RC.Config.WEATHERS[0];
    var track = state && state.track ? state.track : null;

    ['boostT', 'shieldT', 'slowT', 'ghostT', 'spinCooldown', 'loosenCd', 'boostPadCd']
      .forEach(function (key) { if (k[key] > 0) k[key] = Math.max(0, k[key] - dt); });

    var leanInfo = leanOf(k);
    k.lean = leanInfo.lean;

    var near = track ? nearestOnTrack(track, k.x, k.y) : null;
    if (near) {
      k.progress = near.progress;
      k.nearestDist = near.dist;
      k.inShortcut = distToPolyline(track.shortcut.points, k.x, k.y) < 36 &&
                     near.dist > track.width / 2 - 6;
      k.offTrack = near.dist > track.width / 2 && !k.inShortcut;
    }

    if (k.spinT > 0) {
      k.spinT = Math.max(0, k.spinT - dt);
      k.angle += (k.spinDir || 1) * (Math.PI * 2 / 0.85) * dt;
      k.speed *= Math.pow(0.12, dt);
      k.sparks = Math.max(0, (k.sparks || 0) - dt * 2);
      move(k, dt);
      return k;
    }
    if (k.pitT > 0) { k.speed = 0; k.vx = 0; k.vy = 0; return k; }

    var steerIn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    k.steer = U.lerp(k.steer || 0, steerIn, Math.min(1, dt * 10));

    /* Drift: tahan Shift + setir saat kencang. Lepas = boost. */
    var wantDrift = !!(input.drift && steerIn !== 0 && k.speed > 125);
    if (wantDrift) {
      if (!k.drifting) { k.drifting = true; k.driftDir = steerIn; }
      var chargeRate = 0.75 + (steerIn === Math.sign(leanInfo.lean) ?
        Math.abs(leanInfo.lean) * 0.9 : 0);
      k.driftCharge = Math.min(1.6, (k.driftCharge || 0) + dt * chargeRate);
    } else if (k.drifting) {
      k.drifting = false;
      if (k.driftCharge > 0.35) {
        k.boostT = Math.max(k.boostT || 0, 0.45 + k.driftCharge * 0.75);
        k.justDriftBoosted = true;
      }
      k.driftCharge = 0;
    }
    k.drift = k.drifting ? (k.driftDir || steerIn) : 0;

    /* Tikungan searah miring: bonus nyata. Melawan miring: sedikit rugi. */
    var withLean = steerIn !== 0 && Math.sign(steerIn) === Math.sign(leanInfo.lean) &&
                   Math.abs(leanInfo.lean) > 0.12;
    var againstLean = steerIn !== 0 && Math.sign(steerIn) === -Math.sign(leanInfo.lean) &&
                      Math.abs(leanInfo.lean) > 0.12;
    k.leanCorner = withLean && k.speed > 130;

    var top = spec.top * weather.top;
    if (withLean) top *= 1 + leanInfo.cornerBonus;
    if (againstLean) top *= 1 - Math.abs(leanInfo.lean) * 0.10;
    if (k.offTrack && k.ghostT <= 0) top *= 0.58;
    if (k.inShortcut) top *= 1.04;
    if (k.slowT > 0) top *= 0.55;
    if (k.boostT > 0) top *= 1.42;
    /* Roda copot menyeret: tanpa roda, lurus pun lambat. */
    var offCount = WHEEL_NAMES.filter(function (n) { return k.wheels[n] === 'off'; }).length;
    top *= 1 - offCount * 0.13;
    k.currentTop = top;

    if (input.up) {
      var accel = spec.accel * (k.boostT > 0 ? 1.7 : 1) * (k.offTrack && k.ghostT <= 0 ? 0.55 : 1);
      k.speed += accel * dt * (k.speed < top ? 1 : 0.25);
    } else if (input.down) {
      k.speed -= (k.speed > 0 ? 340 : 150) * dt;
    }
    /* Drag menuju kecepatan puncak / berhenti. */
    if (k.speed > top) k.speed = Math.max(top, k.speed - 190 * dt);
    if (!input.up && !input.down) {
      var drag = 95 * dt;
      k.speed = Math.abs(k.speed) <= drag ? 0 : k.speed - Math.sign(k.speed) * drag;
    }
    k.speed = U.clamp(k.speed, -95, spec.top * 1.65);

    /* Belok: cengkeraman cuaca x kart, drift memutar lebih tajam,
       kemiringan menarik setir walau pemain tidak menyentuhnya. */
    var speedFactor = U.clamp(Math.abs(k.speed) / 150, 0, 1) *
                      (1 - U.clamp((Math.abs(k.speed) - 260) / 420, 0, 0.35));
    var turn = k.steer * 2.55 * spec.grip * weather.grip *
               (k.drifting ? 1.5 : 1) * (withLean ? 1 + Math.abs(leanInfo.lean) * 0.35 : 1);
    var pull = leanInfo.pull * (1 + weather.wind * 0.5) *
               U.clamp(Math.abs(k.speed) / 200, 0, 1);
    if (k.speed < 0) { turn = -turn; pull = -pull; }
    k.angle = U.wrapAngle(k.angle + (turn * speedFactor + pull) * dt);

    /* Percikan: roda longgar menyeret aspal saat miring dan kencang. */
    var sparkTarget = (Math.abs(leanInfo.lean) > 0.3 && k.speed > 135)
      ? U.clamp((Math.abs(leanInfo.lean) - 0.25) * 1.5, 0, 1) : 0;
    if (k.offTrack && k.speed > 160) sparkTarget = Math.max(sparkTarget, 0.35);
    k.sparks = U.lerp(k.sparks || 0, sparkTarget, Math.min(1, dt * 8));

    move(k, dt);
    return k;
  }

  function move(k, dt) {
    k.vx = Math.cos(k.angle) * k.speed;
    k.vy = Math.sin(k.angle) * k.speed;
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.x = U.clamp(k.x, 36, RC.Config.W - 36);
    k.y = U.clamp(k.y, 36, RC.Config.H - 36);
  }

  RC.Physics = {
    loosenWheel: loosenWheel,
    leanOf: leanOf,
    stepKart: stepKart,
    spinOnce: spinOnce,
    nearestOnTrack: nearestOnTrack,
    distToPolyline: distToPolyline,
    severity: severity,
    wheelValue: wheelValue,
    WHEEL_NAMES: WHEEL_NAMES
  };
})();
