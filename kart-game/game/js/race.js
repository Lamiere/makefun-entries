/* Roda Copot — mesin balapan: grid, AI, item, tabrakan, pit stop.
   Aturan inti: tabrakan melonggarkan roda sisi yang kena. Kart miring
   menarik setir, tapi tikungan searah miring lebih cepat. Pit stop
   memasang ulang roda sementara lawan terus melaju. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util, P = RC.Physics;

  function pushEvent(state, type, x, y, text, kart) {
    state.events.push({
      id: ++state.eventSeq, type: type, x: x, y: y, text: text || '',
      t: 0, ttl: 1.6, kartId: kart ? kart.kartId : null,
      isPlayer: !!(kart && kart.isPlayer)
    });
    if (state.events.length > 48) state.events.splice(0, state.events.length - 48);
  }
  function say(state, text, secs) {
    state.message = text; state.messageT = secs || 2.6;
  }

  function makeKart(state, spec, isPlayer, slot) {
    var track = state.track;
    var row = Math.floor(slot / 2), col = slot % 2;
    var back = 46 + row * 56;                 // jarak di belakang garis start
    var lane = col === 0 ? -30 : 30;
    var p = RC.pointAt(track, 1 - back / track.length);
    var k = {
      kartId: spec.id, name: spec.name, driver: spec.driver,
      color: spec.color, accent: spec.accent, leanBonus: spec.leanBonus,
      x: p.x - Math.sin(p.angle) * lane, y: p.y + Math.cos(p.angle) * lane,
      angle: p.angle, vx: 0, vy: 0, speed: 0, steer: 0,
      drift: 0, drifting: false, driftDir: 0, driftCharge: 0,
      boostT: 0, spinT: 0, spinCooldown: 0, spinDir: 1,
      shieldT: 0, slowT: 0, ghostT: 0, pitT: 0,
      wheels: { FL: 0, FR: 0, RL: 0, RR: 0 },
      lean: 0, lap: 1, progress: p.progress || ((1 - back / track.length) % 1),
      totalProgress: -back / track.length, position: slot + 1,
      item: null, itemTimer: 0, finished: false, finishTime: null,
      isPlayer: !!isPlayer,
      aiLane: isPlayer ? 0 : (state._rand() * 56 - 28),
      aiSkill: isPlayer ? 1 : 0.66 + state._rand() * 0.10,
      aiPhase: state._rand() * Math.PI * 2,
      sparks: 0, offTrack: false, inShortcut: false, wasShortcut: false,
      loosenCd: 0, boostPadCd: 0, goingPit: false, pitCooldown: 0,
      shortcutLap: -1, useShortcut: false, leanCornerT: 0, bigLeanSeen: false
    };
    k.prevProgress = k.progress;
    return k;
  }

  function createRace(opts) {
    opts = opts || {};
    var track = RC.trackById(opts.trackId);
    var playerSpec = RC.kartById(opts.kartId);
    var state = {
      screen: 'grid', track: track,
      weather: RC.weatherById(opts.weather),
      cupId: opts.cupId || null,
      karts: [], player: null, time: 0, countdown: 3.2,
      lap: 1, position: 8, itemBoxes: [], hazards: [], projectiles: [],
      looseWheels: [], events: [], eventSeq: 0,
      message: '', messageT: 0,
      pit: { active: false, timer: 0, total: 3, positionsLost: 0, positionAtStart: null, fixing: null },
      results: null, worstPosition: 8, seed: opts.seed || 20261222,
      stats: { drifts: 0, boostPads: 0, itemsUsed: 0, itemsTaken: 0, crashes: 0,
               wheelsOff: 0, wheelHits: 0, pitStops: 0, shortcuts: 0,
               leanCorners: 0, bigLeans: 0, spinsCaused: 0 }
    };
    state._rand = U.rng(state.seed);
    /* Pemain di slot 6 (baris ke-4) supaya harus menyalip; 7 AI lain. */
    var aiSpecs = RC.KARTS.filter(function (s) { return s.id !== playerSpec.id; });
    var aiIdx = 0;
    for (var slot = 0; slot < RC.Config.RACERS; slot++) {
      if (slot === 6) {
        state.player = makeKart(state, playerSpec, true, slot);
        state.karts.push(state.player);
      } else {
        state.karts.push(makeKart(state, aiSpecs[aiIdx++ % aiSpecs.length], false, slot));
      }
    }
    state.itemBoxes = track.itemSpots.map(function (s) {
      return { x: s[0], y: s[1], itemId: null, taken: false, timer: 0 };
    });
    updatePositions(state);
    say(state, track.name + ' · ' + state.weather.name, 3.2);
    return state;
  }

  function standings(state) {
    return state.karts.slice().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
  }
  function updatePositions(state) {
    standings(state).forEach(function (k, i) { k.position = i + 1; });
    state.position = state.player.position;
    state.lap = state.player.lap;
    if (state.screen === 'race') {
      state.worstPosition = Math.max(state.worstPosition, state.player.position);
    }
  }

  /* Longgarkan roda + semua akibatnya: percikan, pesan, roda copot
     menjadi proyektil menggelinding yang bisa menabrak kart lain. */
  function applyLoosen(state, k, side, amount, reason) {
    var res = P.loosenWheel(k, side, amount || 1);
    if (!res.wheel) return res;
    k.loosenCd = 1.5;
    if (k.isPlayer) state.stats.crashes++;
    pushEvent(state, res.detached ? 'wheel-off' : 'crash', k.x, k.y,
      res.detached ? 'RODA COPOT!' : 'Roda ' + (side === 'L' ? 'kiri' : 'kanan') + ' longgar!', k);
    if (res.detached) {
      if (k.isPlayer) state.stats.wheelsOff++;
      var rightX = -Math.sin(k.angle), rightY = Math.cos(k.angle);
      var s = side === 'L' ? -1 : 1;
      state.looseWheels.push({
        x: k.x + rightX * 22 * s, y: k.y + rightY * 22 * s,
        vx: Math.cos(k.angle) * k.speed * 0.75 + rightX * 130 * s,
        vy: Math.sin(k.angle) * k.speed * 0.75 + rightY * 130 * s,
        angle: k.angle, spin: 9 * s, t: 0, hitCd: 0, owner: k,
        color: k.color, accent: k.accent
      });
      if (k.isPlayer) say(state, 'Rodamu COPOT! Pit stop (P di zona PIT) atau balapan miring?', 3.4);
    } else if (k.isPlayer && res.level === 3) {
      say(state, 'Roda ' + (side === 'L' ? 'kiri' : 'kanan') + ' hampir copot — miringmu makin cepat di tikungan ' +
        (side === 'L' ? 'kiri' : 'kanan') + '!', 3);
    }
    return res;
  }

  function causeSpin(state, victim, attacker, side) {
    if (P.spinOnce(victim)) {
      pushEvent(state, 'spin', victim.x, victim.y, victim.name + ' berputar!', victim);
      if (attacker && attacker.isPlayer && !victim.isPlayer) state.stats.spinsCaused++;
      if (side) applyLoosen(state, victim, side, 1, 'hit');
      return true;
    }
    if (victim.shieldT > 0) pushEvent(state, 'shield-block', victim.x, victim.y, 'Mental!', victim);
    return false;
  }

  /* Item comeback: posisi belakang dapat tier lebih kuat. */
  function giveItem(state, k) {
    var tiers = k.position <= 2 ? [1, 1, 1, 2] :
                k.position <= 5 ? [1, 2, 2, 3] : [2, 3, 3, 3];
    var tier = tiers[Math.floor(state._rand() * tiers.length)];
    var pool = RC.ITEMS.filter(function (it) { return it.tier === tier; });
    var item = U.pick(state._rand, pool);
    k.item = item.id;
    k.itemTimer = k.isPlayer ? 0 : 2.6 + state._rand() * 3.4;
    if (k.isPlayer) {
      state.stats.itemsTaken++;
      say(state, 'Dapat ' + item.name + ' — tekan Space/E untuk memakai.', 2.4);
    }
    pushEvent(state, 'item', k.x, k.y, item.name, k);
    return item;
  }

  function opponents(state, k) {
    return state.karts.filter(function (o) { return o !== k && !o.finished; });
  }
  function nearestOpponent(state, k, maxDist) {
    var best = null, bd = maxDist || 1e9;
    opponents(state, k).forEach(function (o) {
      var d = U.dist(k.x, k.y, o.x, o.y);
      if (d < bd) { bd = d; best = o; }
    });
    return best;
  }
  function repairWheel(k, power) {
    var worst = null, wv = -1;
    P.WHEEL_NAMES.forEach(function (n) {
      var v = P.wheelValue(k.wheels[n]);
      if (v > wv) { wv = v; worst = n; }
    });
    if (worst) k.wheels[worst] = Math.max(0, Math.min(3, wv - power));
    k.lean = P.leanOf(k).lean;
  }

  function useItem(state, k) {
    if (!k.item || k.finished || k.spinT > 0) return false;
    var item = RC.itemById(k.item);
    if (!item) { k.item = null; return false; }
    k.item = null;
    if (k.isPlayer) state.stats.itemsUsed++;
    pushEvent(state, 'use-item', k.x, k.y, item.name + '!', k);
    var power = item.power, i;
    switch (item.kind) {
      case 'boost':
        k.boostT = Math.max(k.boostT, power);
        break;
      case 'shield':
        k.shieldT = Math.max(k.shieldT, power);
        break;
      case 'oil': {
        var drops = item.tier >= 3 ? [-20, 20] : [0];
        drops.forEach(function (lane) {
          state.hazards.push({
            kind: 'oil',
            x: k.x - Math.cos(k.angle) * 34 - Math.sin(k.angle) * lane,
            y: k.y - Math.sin(k.angle) * 34 + Math.cos(k.angle) * lane,
            r: 22 + power * 5, t: 0, ttl: 14, owner: k
          });
        });
        break;
      }
      case 'magnet': {
        var loose = state.looseWheels.slice();
        if (loose.length) {
          var take = item.tier >= 3 ? loose.length : 1;
          for (i = 0; i < take; i++) {
            var idx = state.looseWheels.indexOf(loose[i]);
            if (idx >= 0) state.looseWheels.splice(idx, 1);
            /* Roda pulang dan terpasang lagi (tingkat 1). */
            P.WHEEL_NAMES.forEach(function (n) {
              if (k.wheels[n] === 'off') k.wheels[n] = 1;
            });
          }
          k.lean = P.leanOf(k).lean;
          pushEvent(state, 'magnet', k.x, k.y, 'Roda pulang!', k);
        } else {
          var foe = nearestOpponent(state, k, 340);
          if (foe) {
            foe.x += (k.x - foe.x) * 0.16 * power;
            foe.y += (k.y - foe.y) * 0.16 * power;
            foe.slowT = Math.max(foe.slowT, 0.8 * power);
            pushEvent(state, 'magnet', foe.x, foe.y, 'Terseret magnet!', foe);
          }
          k.boostT = Math.max(k.boostT, 0.5);
        }
        break;
      }
      case 'repair':
        repairWheel(k, power);
        break;
      case 'tighten':
        P.WHEEL_NAMES.forEach(function (n) {
          var v = P.wheelValue(k.wheels[n]);
          k.wheels[n] = Math.max(0, Math.min(3, v - power));
        });
        k.lean = P.leanOf(k).lean;
        break;
      case 'projectile':
        state.projectiles.push({
          kind: item.id, x: k.x + Math.cos(k.angle) * 30, y: k.y + Math.sin(k.angle) * 30,
          vx: Math.cos(k.angle) * (520 + Math.max(0, k.speed)),
          vy: Math.sin(k.angle) * (520 + Math.max(0, k.speed)),
          angle: k.angle, t: 0, ttl: 2.4, owner: k, power: power,
          loosen: item.tier >= 3 ? 1 : 0, short: item.short
        });
        break;
      case 'spin': {
        var targets = opponents(state, k)
          .filter(function (o) { return U.dist(k.x, k.y, o.x, o.y) < 260; })
          .sort(function (a, b) { return U.dist(k.x, k.y, a.x, a.y) - U.dist(k.x, k.y, b.x, b.y); });
        var count = item.tier >= 3 ? targets.length : item.tier;
        for (i = 0; i < Math.min(count, targets.length); i++) causeSpin(state, targets[i], k, null);
        if (!targets.length) k.boostT = Math.max(k.boostT, 0.4);
        break;
      }
      case 'slow': {
        var ahead = opponents(state, k).filter(function (o) { return o.totalProgress > k.totalProgress; });
        var list = ahead.length ? ahead : opponents(state, k);
        list.forEach(function (o) { o.slowT = Math.max(o.slowT, power); });
        break;
      }
      case 'swaplean': {
        function swapWheels(kart) {
          var a = kart.wheels.FL; kart.wheels.FL = kart.wheels.FR; kart.wheels.FR = a;
          var b = kart.wheels.RL; kart.wheels.RL = kart.wheels.RR; kart.wheels.RR = b;
          kart.lean = P.leanOf(kart).lean;
        }
        swapWheels(k);
        if (item.tier >= 2) k.boostT = Math.max(k.boostT, 0.6);
        if (item.tier >= 3) {
          var near = nearestOpponent(state, k, 400);
          if (near) swapWheels(near);
        }
        break;
      }
      case 'ghost':
        k.ghostT = Math.max(k.ghostT, power);
        if (item.tier >= 3) k.boostT = Math.max(k.boostT, 0.8);
        break;
      case 'wave':
        opponents(state, k).forEach(function (o) {
          var d = U.dist(k.x, k.y, o.x, o.y);
          if (d < 150 + power * 60 && d > 1) {
            o.x += (o.x - k.x) / d * 36 * power;
            o.y += (o.y - k.y) / d * 36 * power;
            o.slowT = Math.max(o.slowT, 1.1 * power);
            if (item.tier >= 3 && d < 120) causeSpin(state, o, k, null);
          }
        });
        break;
      case 'spring':
        k.x = U.clamp(k.x + Math.cos(k.angle) * 72 * power, 40, RC.Config.W - 40);
        k.y = U.clamp(k.y + Math.sin(k.angle) * 72 * power, 40, RC.Config.H - 40);
        k.ghostT = Math.max(k.ghostT, 0.8);
        k.boostT = Math.max(k.boostT, 0.55);
        k.allowProgressJump = true;
        break;
      case 'swapplace': {
        var aheadKart = null;
        opponents(state, k).forEach(function (o) {
          if (o.totalProgress > k.totalProgress &&
              (!aheadKart || o.totalProgress < aheadKart.totalProgress)) aheadKart = o;
        });
        if (aheadKart) {
          ['x', 'y', 'angle', 'speed', 'progress', 'totalProgress', 'lap', 'prevProgress']
            .forEach(function (f) { var tmp = k[f]; k[f] = aheadKart[f]; aheadKart[f] = tmp; });
          pushEvent(state, 'swap', k.x, k.y, 'Tukar posisi!', k);
        } else k.boostT = Math.max(k.boostT, 1);
        break;
      }
      default:
        k.boostT = Math.max(k.boostT, 0.6);
    }
    updatePositions(state);
    return true;
  }

  function inPitZone(track, k, pad) {
    var p = track.pit; pad = pad || 0;
    return k.x >= p.x - pad && k.x <= p.x + p.w + pad &&
           k.y >= p.y - pad && k.y <= p.y + p.h + pad;
  }

  function startPit(state) {
    var k = state.player;
    if (state.screen !== 'race' || k.finished) return false;
    state.screen = 'pit';
    state.pit.active = true;
    state.pit.timer = state.pit.total = 3;
    state.pit.positionsLost = 0;
    state.pit.positionAtStart = k.position;
    state.pit.fixing = 'FR';
    k.speed = 0; k.vx = 0; k.vy = 0;
    state.stats.pitStops++;
    pushEvent(state, 'pit', k.x, k.y, 'PIT STOP — roda dipasang ulang…', k);
    say(state, 'Pit stop! Roda dipasang ulang, lawan terus melaju…', 3);
    return true;
  }

  function finishPit(state) {
    var k = state.player;
    k.wheels = { FL: 0, FR: 0, RL: 0, RR: 0 };
    k.lean = 0; k.sparks = 0;
    k.boostT = Math.max(k.boostT, 0.7);
    state.pit.active = false;
    state.pit.fixing = null;
    state.screen = 'race';
    pushEvent(state, 'pit-done', k.x, k.y, 'Roda baru! Gas!', k);
    say(state, 'Roda baru terpasang. Kejar mereka!', 2.4);
  }

  /* Pit pemain: pemain diam, dunia (AI) terus berjalan. */
  function updatePit(state, dt) {
    state.pit.timer -= dt;
    var order = ['FR', 'FL', 'RR', 'RL'];
    var done = 1 - Math.max(0, state.pit.timer) / state.pit.total;
    state.pit.fixing = order[Math.min(3, Math.floor(done * 4))];
    /* Roda yang sudah selesai terlihat terpasang satu per satu. */
    order.forEach(function (n, i) {
      if (done > (i + 1) / 4) state.player.wheels[n] = 0;
    });
    updateWorld(state, null, dt, true);
    state.pit.positionsLost = Math.max(0,
      state.player.position - (state.pit.positionAtStart || state.player.position));
    if (state.pit.timer <= 0) finishPit(state);
  }

  function shortcutProgress(track, x, y) {
    var pts = track.shortcut.points, best = null, cum = 0, total = 0, i;
    var segs = [];
    for (i = 0; i < pts.length - 1; i++) {
      var len = U.dist(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      segs.push(len); total += len;
    }
    for (i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var abx = b[0] - a[0], aby = b[1] - a[1];
      var len2 = abx * abx + aby * aby || 1;
      var t = U.clamp(((x - a[0]) * abx + (y - a[1]) * aby) / len2, 0, 1);
      var d = U.dist(x, y, a[0] + abx * t, a[1] + aby * t);
      if (!best || d < best.d) best = { d: d, frac: (cum + segs[i] * t) / total };
      cum += segs[i];
    }
    var entry = track.shortcut.entry, exit = track.shortcut.exit;
    var span = exit > entry ? exit - entry : exit + 1 - entry;
    return (entry + best.frac * span) % 1;
  }

  function aiInput(state, k, dt) {
    var input = { up: true, down: false, left: false, right: false, drift: false };
    var track = state.track;
    if (k.pitCooldown > 0) k.pitCooldown -= dt;

    /* AI pit bila roda parah, saat mendekati zona pit dekat garis start. */
    var offCount = P.WHEEL_NAMES.filter(function (n) { return k.wheels[n] === 'off'; }).length;
    if (!k.goingPit && k.pitCooldown <= 0 && !k.finished &&
        (offCount >= 1 || P.severity(k) >= 9) &&
        (k.progress > 0.90 || k.progress < 0.04)) {
      k.goingPit = true;
    }
    var tx, ty;
    if (k.goingPit) {
      tx = track.pit.x + track.pit.w / 2;
      ty = track.pit.y + track.pit.h / 2;
      if (inPitZone(track, k, 6)) {
        k.goingPit = false; k.pitT = 3; k.pitCooldown = 20;
        pushEvent(state, 'pit', k.x, k.y, k.name + ' pit stop', k);
        return { up: false, down: true, left: false, right: false, drift: false };
      }
    } else {
      /* Keputusan shortcut sekali per lap. */
      if (k.shortcutLap !== k.lap) {
        k.shortcutLap = k.lap;
        k.useShortcut = state._rand() < k.aiSkill * 0.42;
      }
      var entry = track.shortcut.entry, exit = track.shortcut.exit;
      var inWindow = entry < exit
        ? (k.progress > entry - 0.035 && k.progress < exit)
        : (k.progress > entry - 0.035 || k.progress < exit);
      if (k.useShortcut && inWindow) {
        var sp = track.shortcut.points;
        var target = k.progress < entry + 0.07 ? sp[2] : sp[3];
        tx = target[0]; ty = target[1];
      } else {
        var look = (72 + Math.abs(k.speed) * 0.23) / track.length;
        var p = RC.pointAt(track, k.progress + look);
        var lane = k.aiLane + Math.sin(state.time * 0.35 + k.aiPhase) * 14;
        tx = p.x - Math.sin(p.angle) * lane;
        ty = p.y + Math.cos(p.angle) * lane;
      }
      /* Hindari oli yang terlihat di depan. */
      state.hazards.forEach(function (h) {
        if (U.dist(k.x, k.y, h.x, h.y) < 95 && U.dist(tx, ty, h.x, h.y) < 70) {
          tx += (tx - h.x) * 0.7; ty += (ty - h.y) * 0.7;
        }
      });
    }
    var diff = U.wrapAngle(Math.atan2(ty - k.y, tx - k.x) - k.angle);
    if (diff > 0.045) input.right = true;
    else if (diff < -0.045) input.left = true;
    if (Math.abs(diff) > 0.55 && k.speed > 195) input.drift = true;
    if (Math.abs(diff) > 1.0 && k.speed > 235) { input.up = false; input.down = true; }

    /* Kecepatan target AI + rubber-band ringan supaya balapan rapat
       dan pemain benar-benar bisa finis pertama. */
    var spec = RC.kartById(k.kartId);
    var gap = state.player.totalProgress - k.totalProgress;
    var rubber = gap > 0.10 ? 1.06 : (gap < -0.60 ? 0.70 : (gap < -0.25 ? 0.79 : (gap < -0.04 ? 0.88 : 1)));
    var targetSpeed = spec.top * k.aiSkill * rubber * (k.goingPit ? 0.55 : 1) *
      (1 - Math.min(0.35, Math.abs(diff) * 0.28));
    if (k.speed > targetSpeed && k.boostT <= 0) {
      input.up = false;
      if (k.speed > targetSpeed + 18) input.down = true;
    }
    return input;
  }

  function trackProgress(state, k, dt) {
    if (k.inShortcut) k.progress = shortcutProgress(state.track, k.x, k.y);
    var delta = k.progress - k.prevProgress;
    if (delta > 0.5) delta -= 1;
    if (delta < -0.5) delta += 1;
    /* Progress tidak boleh berlari lebih cepat dari kart-nya: memotong
       infield tidak menggelembungkan lap. Shortcut sah ~1,4x, item
       pegas/ketapel diberi izin lompat eksplisit. */
    var maxDelta = (Math.abs(k.speed) * (dt || 1 / 60) * 2.2 + 6) / state.track.length;
    if (k.allowProgressJump) { k.allowProgressJump = false; maxDelta = 0.25; }
    if (Math.abs(delta) < 0.25) {
      k.totalProgress += U.clamp(delta, -maxDelta, maxDelta);
    }
    k.prevProgress = k.progress;
    k.lap = U.clamp(Math.floor(k.totalProgress) + 1, 1, RC.Config.LAPS);
    if (k.isPlayer && k.inShortcut && !k.wasShortcut) {
      state.stats.shortcuts++;
      say(state, 'Shortcut: ' + state.track.shortcut.name + '! Sempit, kerb-nya galak.', 2.2);
      pushEvent(state, 'shortcut', k.x, k.y, state.track.shortcut.name, k);
    }
    k.wasShortcut = k.inShortcut;
  }

  function collisions(state, dt) {
    var track = state.track;
    state.karts.forEach(function (k) {
      if (k.ghostT > 0 || k.pitT > 0 || k.finished) return;
      var near = P.nearestOnTrack(track, k.x, k.y);
      var limit = track.width / 2 + 58;
      var nearShortcut = P.distToPolyline(track.shortcut.points, k.x, k.y) < 74;
      if (near.dist > limit && !nearShortcut && !inPitZone(track, k, 30)) {
        var dx = k.x - near.point[0], dy = k.y - near.point[1];
        var d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        k.x = near.point[0] + dx / d * (limit - 6);
        k.y = near.point[1] + dy / d * (limit - 6);
        if (Math.abs(k.speed) > 150 && k.loosenCd <= 0) {
          applyLoosen(state, k, near.lateral > 0 ? 'R' : 'L', 1, 'wall');
        }
        k.speed *= 0.55;
      }
      /* Kerb shortcut: cepat, tapi menyenggol tepinya melonggarkan roda. */
      if (k.inShortcut && k.speed > 240 && k.loosenCd <= 0 &&
          P.distToPolyline(track.shortcut.points, k.x, k.y) > 30) {
        applyLoosen(state, k, state._rand() < 0.5 ? 'L' : 'R', 1, 'kerb');
      }
    });

    for (var i = 0; i < state.karts.length; i++) {
      for (var j = i + 1; j < state.karts.length; j++) {
        var a = state.karts[i], b = state.karts[j];
        if (a.ghostT > 0 || b.ghostT > 0 || a.pitT > 0 || b.pitT > 0 ||
            a.finished || b.finished) continue;
        if (state.screen === 'pit' && (a.isPlayer || b.isPlayer)) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > 0.01 && d < 36) {
          var push = (36 - d) / 2;
          var wa = RC.kartById(a.kartId).weight, wb = RC.kartById(b.kartId).weight;
          a.x -= dx / d * push * (wb / (wa + wb)) * 2 * 0.5;
          a.y -= dy / d * push * (wb / (wa + wb)) * 2 * 0.5;
          b.x += dx / d * push * (wa / (wa + wb)) * 2 * 0.5;
          b.y += dy / d * push * (wa / (wa + wb)) * 2 * 0.5;
          var impact = Math.abs(a.speed - b.speed) +
            Math.min(Math.abs(a.speed), Math.abs(b.speed)) * 0.22;
          if (impact > 150) {
            function sideOf(kart, other) {
              var rx = -Math.sin(kart.angle), ry = Math.cos(kart.angle);
              return (other.x - kart.x) * rx + (other.y - kart.y) * ry > 0 ? 'R' : 'L';
            }
            if (a.loosenCd <= 0) applyLoosen(state, a, sideOf(a, b), 1, 'kart');
            if (b.loosenCd <= 0) applyLoosen(state, b, sideOf(b, a), 1, 'kart');
          }
          a.speed *= 0.86; b.speed *= 0.86;
        }
      }
    }
  }

  function pickupsAndHazards(state, dt) {
    state.itemBoxes.forEach(function (box) {
      if (box.taken) {
        box.timer -= dt;
        if (box.timer <= 0) box.taken = false;
        return;
      }
      state.karts.forEach(function (k) {
        if (!box.taken && !k.item && k.pitT <= 0 && !k.finished &&
            U.dist(k.x, k.y, box.x, box.y) < 38) {
          box.taken = true; box.timer = 6;
          giveItem(state, k);
        }
      });
    });

    state.karts.forEach(function (k) {
      if (k.pitT > 0 || k.finished) return;
      state.track.boostPads.forEach(function (pad) {
        if (k.boostPadCd <= 0 && U.dist(k.x, k.y, pad[0], pad[1]) < 35) {
          k.boostT = Math.max(k.boostT, 0.95);
          k.boostPadCd = 2;
          if (k.isPlayer) state.stats.boostPads++;
          pushEvent(state, 'boost-pad', pad[0], pad[1], 'BOOST!', k);
        }
      });
    });

    state.hazards = state.hazards.filter(function (h) {
      h.t += dt;
      if (h.t > h.ttl) return false;
      var consumed = false;
      state.karts.forEach(function (k) {
        if (consumed || k.pitT > 0 || k.ghostT > 0 || k.finished) return;
        if (k === h.owner && h.t < 1.2) return;
        if (U.dist(k.x, k.y, h.x, h.y) < h.r + 14) {
          consumed = true;
          if (k.shieldT > 0) {
            pushEvent(state, 'shield-block', k.x, k.y, 'Oli mental!', k);
          } else {
            var rx = -Math.sin(k.angle), ry = Math.cos(k.angle);
            var side = (h.x - k.x) * rx + (h.y - k.y) * ry > 0 ? 'R' : 'L';
            causeSpin(state, k, h.owner, side);
          }
        }
      });
      return !consumed;
    });

    state.projectiles = state.projectiles.filter(function (pr) {
      pr.t += dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.t > pr.ttl || pr.x < 20 || pr.x > RC.Config.W - 20 ||
          pr.y < 20 || pr.y > RC.Config.H - 20) return false;
      var hit = false;
      state.karts.forEach(function (k) {
        if (hit || k === pr.owner || k.ghostT > 0 || k.pitT > 0 || k.finished) return;
        if (U.dist(k.x, k.y, pr.x, pr.y) < 27) {
          hit = true;
          var rx = -Math.sin(k.angle), ry = Math.cos(k.angle);
          var side = (pr.x - k.x) * rx + (pr.y - k.y) * ry > 0 ? 'R' : 'L';
          causeSpin(state, k, pr.owner, pr.loosen ? side : null);
        }
      });
      return !hit;
    });

    /* Roda copot menggelinding: proyektil sungguhan di trek. */
    state.looseWheels = state.looseWheels.filter(function (w) {
      w.t += dt;
      if (w.hitCd > 0) w.hitCd -= dt;
      w.x += w.vx * dt; w.y += w.vy * dt;
      w.angle += w.spin * dt;
      var friction = Math.pow(0.55, dt);
      w.vx *= friction; w.vy *= friction;
      if (w.x < 44 || w.x > RC.Config.W - 44) { w.vx *= -0.7; w.x = U.clamp(w.x, 44, RC.Config.W - 44); }
      if (w.y < 44 || w.y > RC.Config.H - 44) { w.vy *= -0.7; w.y = U.clamp(w.y, 44, RC.Config.H - 44); }
      if (w.t > 20) return false;
      if (w.hitCd <= 0) {
        state.karts.forEach(function (k) {
          if (w.hitCd > 0 || k.ghostT > 0 || k.pitT > 0 || k.finished) return;
          if (k === w.owner && w.t < 1.6) return;
          if (U.dist(k.x, k.y, w.x, w.y) < 30) {
            w.hitCd = 1.6;
            w.vx *= -0.35; w.vy *= -0.35;
            if (causeSpin(state, k, w.owner, null) &&
                w.owner && w.owner.isPlayer && !k.isPlayer) {
              state.stats.wheelHits++;
              say(state, 'Roda copotmu menabrak ' + k.name + '!', 2.6);
            }
          }
        });
      }
      return true;
    });
  }

  function playerStatsTick(state, dt) {
    var k = state.player;
    if (k.justDriftBoosted) {
      k.justDriftBoosted = false;
      state.stats.drifts++;
      pushEvent(state, 'drift-boost', k.x, k.y, 'Drift boost!', k);
    }
    if (Math.abs(k.lean) > 0.65 && !k.bigLeanSeen) {
      k.bigLeanSeen = true;
      state.stats.bigLeans++;
    }
    if (k.leanCorner) {
      k.leanCornerT += dt;
      if (k.leanCornerT > 0.5) {
        k.leanCornerT = 0;
        state.stats.leanCorners++;
        pushEvent(state, 'lean-corner', k.x, k.y, 'Miring = cepat!', k);
      }
    } else k.leanCornerT = 0;
  }

  function checkFinish(state) {
    state.karts.forEach(function (k) {
      if (!k.finished && k.totalProgress >= RC.Config.LAPS) {
        k.finished = true;
        k.finishTime = state.time;
        k.lap = RC.Config.LAPS;
        pushEvent(state, 'finish', k.x, k.y, k.name + ' finis!', k);
        if (k.isPlayer) {
          updatePositions(state);
          state.screen = 'finish';
          state.results = standings(state).map(function (o, i) {
            return { position: i + 1, kartId: o.kartId, name: o.name,
                     driver: o.driver, color: o.color, isPlayer: o.isPlayer,
                     finishTime: o.finishTime, totalProgress: o.totalProgress };
          });
          say(state, k.position === 1 ? 'MENANG! Miring-miring juara!' :
            'Finis posisi ' + k.position + ' dari 8.', 5);
        }
      }
    });
  }

  function updateWorld(state, playerInput, dt, playerFrozen) {
    state.time += dt;
    state.karts.forEach(function (k) {
      if (k.isPlayer) {
        if (playerFrozen) { k.speed = 0; k.vx = 0; k.vy = 0; return; }
        P.stepKart(state, k, playerInput || {}, dt);
      } else {
        /* AI yang sudah finis dibekukan: meluncur berhenti lurus, tidak
           lagi balapan, memakai item, atau menabrak siapa pun. */
        if (k.finished) {
          k.speed = Math.max(0, k.speed - 300 * dt);
          k.sparks = 0; k.item = null; k.drifting = false;
          k.vx = Math.cos(k.angle) * k.speed;
          k.vy = Math.sin(k.angle) * k.speed;
          k.x = U.clamp(k.x + k.vx * dt, 36, RC.Config.W - 36);
          k.y = U.clamp(k.y + k.vy * dt, 36, RC.Config.H - 36);
          return;
        }
        if (k.pitT > 0) {
          k.pitT -= dt;
          if (k.pitT <= 0) {
            k.wheels = { FL: 0, FR: 0, RL: 0, RR: 0 };
            k.lean = 0; k.boostT = Math.max(k.boostT, 0.6);
            pushEvent(state, 'pit-done', k.x, k.y, k.name + ' roda baru', k);
          }
          P.stepKart(state, k, {}, dt);
          return;
        }
        var input = aiInput(state, k, dt);
        P.stepKart(state, k, input, dt);
        if (k.item) {
          k.itemTimer -= dt;
          if (k.itemTimer <= 0) useItem(state, k);
        }
      }
      trackProgress(state, k, dt);
    });
    collisions(state, dt);
    pickupsAndHazards(state, dt);
    playerStatsTick(state, dt);
    checkFinish(state);
    updatePositions(state);
  }

  function update(state, input, dt) {
    input = input || {};
    dt = U.clamp(dt || 0, 0, 0.05);
    if (state.messageT > 0) {
      state.messageT -= dt;
      if (state.messageT <= 0) state.message = '';
    }
    state.events.forEach(function (e) { e.t += dt; });
    state.events = state.events.filter(function (e) { return e.t < e.ttl; });

    if (state.screen === 'grid') {
      var before = Math.ceil(state.countdown);
      state.countdown -= dt;
      var after = Math.ceil(state.countdown);
      if (after !== before && after > 0) {
        pushEvent(state, 'countdown', state.player.x, state.player.y, String(after), state.player);
      }
      if (state.countdown <= 0) {
        state.countdown = 0;
        state.screen = 'race';
        state.worstPosition = state.player.position;
        pushEvent(state, 'go', state.player.x, state.player.y, 'GO!', state.player);
        say(state, 'GO! Tabrakan melonggarkan roda — miring itu cepat di tikungan searah.', 3.4);
      }
      return state;
    }
    if (state.screen === 'pit') {
      updatePit(state, dt);
      return state;
    }
    if (state.screen === 'race' || state.screen === 'finish') {
      var itemEdge = input.item && !state._prevItem;
      var pitEdge = input.pit && !state._prevPit;
      state._prevItem = !!input.item;
      state._prevPit = !!input.pit;
      if (state.screen === 'race' && itemEdge) useItem(state, state.player);
      if (state.screen === 'race' && pitEdge) {
        if (inPitZone(state.track, state.player, 34)) { startPit(state); return state; }
        say(state, 'Masuk zona PIT dekat garis start dulu, baru tekan P.', 2.4);
      }
      /* Petunjuk pit saat roda pemain sudah parah dan pit dekat. */
      var sev = P.severity(state.player);
      if (state.screen === 'race' && sev >= 7 && inPitZone(state.track, state.player, 120) &&
          !state._pitHinted) {
        state._pitHinted = true;
        say(state, 'Zona PIT di dekatmu — tekan P untuk pasang ulang roda (kehilangan posisi).', 3);
      }
      updateWorld(state, input, dt, false);
    }
    return state;
  }

  RC.Race = {
    createRace: createRace,
    update: update,
    useItem: useItem,
    startPit: startPit,
    updatePit: updatePit,
    standings: standings,
    applyLoosen: applyLoosen,
    inPitZone: inPitZone
  };
})();
