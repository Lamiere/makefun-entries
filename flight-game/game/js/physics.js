// Pos Udara Terakhir — fisika terbang. Inti: MUATAN BERAT terasa di stall, climb, belokan.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var DEG = Math.PI / 180;

  function refMassKg(plane) {
    // Massa acuan: pesawat + setengah kargo maks + setengah bahan bakar.
    return plane.emptyKg + plane.maxCargoKg * 0.5 + plane.fuelL * 0.5 * PUT.CONFIG.fuelKgPerL;
  }
  function totalMassKg(state) {
    return state.plane.emptyKg + state.cargoKg + state.fuelL * PUT.CONFIG.fuelKgPerL;
  }
  // Stall speed naik dengan akar massa: muatan berat = stall lebih cepat.
  function stallSpeedMs(state) {
    var base = state.plane.stallKmh / 3.6;
    return base * Math.sqrt(totalMassKg(state) / refMassKg(state.plane));
  }
  // Laju belok turun saat berat: belokan melebar.
  function turnRateDeg(state) {
    var massFactor = Math.min(1.08, Math.pow(refMassKg(state.plane) / totalMassKg(state), 0.65));
    var speedFactor = clamp(state.speedMs / Math.max(1, stallSpeedMs(state) * 1.6), 0.35, 1);
    return state.plane.turnDeg * massFactor * speedFactor;
  }
  // Climb maksimum dibatasi tenaga per berat.
  function maxClimbMs(state) {
    var massFactor = refMassKg(state.plane) / totalMassKg(state);
    return state.plane.climbMs * massFactor * clamp(state.throttle * 1.25, 0, 1);
  }

  PUT.Physics = {
    refMassKg: refMassKg,
    totalMassKg: totalMassKg,
    stallSpeedMs: stallSpeedMs,
    turnRateDeg: turnRateDeg,
    maxClimbMs: maxClimbMs,

    createState: function (plane, island) {
      var ends = PUT.runwayEnds(island);
      var state = {
        plane: plane,
        x: ends.ax + ends.hx * 60,
        y: ends.ay + ends.hy * 60,
        altM: island.runwayAltM,
        headingDeg: island.runwayHeadingDeg,
        pitchDeg: 0,
        rollDeg: 0,
        speedMs: 0,
        throttle: 0,
        fuelL: plane.fuelL,
        cargoKg: 0,
        damage: 0,
        verticalMs: 0,
        onGround: true,
        crashed: false,
        stalling: false,
        stallSpeedMs: 0,
        totalMassKg: 0,
        groundAltM: island.runwayAltM,
        warnings: [],
        lastLanding: null,   // {verticalMs, speedMs, onRunway, quality}
        airTimeSec: 0,
        thermalGainM: 0,
        wasStalling: false,
        stallRecovered: false
      };
      state.totalMassKg = totalMassKg(state);
      state.stallSpeedMs = stallSpeedMs(state);
      return state;
    },

    // input: {pitch:-1..1 (naik positif), roll:-1..1 (kanan positif), throttleDelta, brake}
    // env: {windX, windY, thermalMs}
    step: function (state, input, dt, env) {
      if (state.crashed) { state.speedMs = 0; state.verticalMs = 0; return state; }
      input = input || {};
      env = env || { windX: 0, windY: 0, thermalMs: 0 };
      dt = clamp(dt || 0, 0, 0.05);
      var plane = state.plane;
      state.warnings = [];

      state.totalMassKg = totalMassKg(state);
      state.stallSpeedMs = stallSpeedMs(state);
      var massRatio = state.totalMassKg / refMassKg(plane);

      // Throttle & bahan bakar: terbakar sebanding throttle.
      state.throttle = clamp(state.throttle + (input.throttleDelta || 0) * dt, 0, 1);
      if (state.fuelL > 0) {
        var burn = (0.012 + state.throttle * state.throttle * 0.11) * (plane.engineHp / 120) * dt;
        state.fuelL = Math.max(0, state.fuelL - burn);
      } else {
        state.throttle = 0;
        state.warnings.push('Bahan bakar habis!');
      }
      if (state.fuelL < plane.fuelL * 0.15) state.warnings.push('Bahan bakar rendah');

      var pitchIn = clamp(input.pitch || 0, -1, 1);
      var rollIn = clamp(input.roll || 0, -1, 1);
      var maxSpeed = plane.cruiseKmh / 3.6 * 1.38;

      if (state.onGround) {
        // Di darat: akselerasi lambat saat berat, rem, kemudi roda.
        var accel = (state.throttle * plane.engineHp * 38 / state.totalMassKg) - 0.55;
        if (input.brake) accel -= 4.2;
        state.speedMs = Math.max(0, state.speedMs + accel * dt);
        state.headingDeg = (state.headingDeg + rollIn * 14 * clamp(state.speedMs / 12, 0, 1) * dt + 360) % 360;
        state.rollDeg += ((rollIn * 6) - state.rollDeg) * Math.min(1, dt * 5);
        state.pitchDeg += (0 - state.pitchDeg) * Math.min(1, dt * 5);
        state.verticalMs = 0;
        state.altM = PUT.terrainHeightAt(state.x, state.y);
        state.groundAltM = state.altM;
        // Rotasi: hidung naik hanya bila kecepatan cukup di atas stall (yang naik saat berat).
        if (pitchIn > 0.25 && state.speedMs > state.stallSpeedMs * 1.08) {
          state.onGround = false;
          state.pitchDeg = 9;
          state.verticalMs = 2.0;
          state.altM += 1.6; // roda lepas dari landasan
        } else if (pitchIn > 0.25 && state.speedMs > state.stallSpeedMs * 0.8) {
          state.warnings.push('Terlalu berat untuk rotasi — tambah kecepatan');
        }
        if (state.cargoKg > plane.maxCargoKg) state.warnings.push('Muatan melebihi batas!');
      } else {
        state.airTimeSec += dt;
        // Pitch menjawab di semua kecepatan, tapi hidung berat terasa malas.
        var pitchRate = 28 / Math.sqrt(massRatio);
        state.pitchDeg = clamp(state.pitchDeg + pitchIn * pitchRate * dt, -32, 26);
        if (Math.abs(pitchIn) < 0.05) state.pitchDeg += (2 - state.pitchDeg) * dt * 0.55; // stabil pelan
        // Roll & belokan: berat = belokan lebar.
        var targetRoll = rollIn * 52;
        state.rollDeg += (targetRoll - state.rollDeg) * Math.min(1, dt * 3.2);
        var turn = turnRateDeg(state) * (state.rollDeg / 52);
        state.headingDeg = (state.headingDeg + turn * dt + 360) % 360;

        // Kecepatan: throttle mendorong, menanjak memperlambat, menukik mempercepat, drag & rem udara.
        var targetSpeed = state.throttle * maxSpeed - Math.sin(state.pitchDeg * DEG) * 26;
        if (input.brake) targetSpeed *= 0.55;
        var response = 0.16 / Math.sqrt(massRatio); // berat = akselerasi lambat
        state.speedMs += (targetSpeed - state.speedMs) * Math.min(1, dt * response * 4);
        state.speedMs = clamp(state.speedMs, 0, maxSpeed * 1.25);

        // Lift & stall.
        var wasStalling = state.stalling;
        state.stalling = state.speedMs < state.stallSpeedMs;
        if (state.stalling) {
          state.warnings.push('STALL! Turunkan hidung, tambah throttle');
          state.pitchDeg = Math.max(-24, state.pitchDeg - 26 * dt); // hidung jatuh sendiri
          if (!wasStalling) state.wasStalling = true;
        } else if (wasStalling && state.wasStalling) {
          state.stallRecovered = true;
        }

        // Gerak vertikal: komponen pitch dibatasi climb maks (tenaga/berat), sink saat stall.
        var climb = Math.sin(state.pitchDeg * DEG) * state.speedMs;
        if (climb > 0) climb = Math.min(climb, maxClimbMs(state));
        var sink = state.stalling
          ? (state.stallSpeedMs - state.speedMs) * 0.55 + 2.2
          : clamp(1.7 - state.speedMs / Math.max(1, state.stallSpeedMs), 0.35, 1.3);
        var thermal = env.thermalMs || 0;
        if (thermal > 0.4) state.thermalGainM += thermal * dt;
        state.verticalMs = climb - sink + thermal;
        state.altM += state.verticalMs * dt;
      }

      // Gerak horizontal + angin.
      var hRad = state.headingDeg * DEG;
      state.x += (Math.sin(hRad) * state.speedMs + (env.windX || 0) * (state.onGround ? 0.15 : 1)) * dt;
      state.y += (Math.cos(hRad) * state.speedMs + (env.windY || 0) * (state.onGround ? 0.15 : 1)) * dt;
      var half = PUT.CONFIG.worldSize / 2;
      if (Math.abs(state.x) > half || Math.abs(state.y) > half) {
        state.x = clamp(state.x, -half, half);
        state.y = clamp(state.y, -half, half);
        state.warnings.push('Di tepi peta — berbaliklah');
      }

      // Sentuh tanah / tabrakan.
      state.groundAltM = PUT.terrainHeightAt(state.x, state.y);
      if (!state.onGround && state.altM <= state.groundAltM + 0.4 &&
          (state.verticalMs <= 0.5 || state.altM < state.groundAltM - 2)) {
        var runway = PUT.isOverRunway(state.x, state.y, state.altM);
        var v = state.verticalMs;
        var quality = 'crash';
        if (runway && v > -2.2 && state.speedMs < state.stallSpeedMs * 2.1) quality = 'soft';
        else if (runway && v > -4.6 && state.speedMs < state.stallSpeedMs * 2.6) quality = 'firm';
        else if (runway && v > -8.5) quality = 'hard';
        else if (!runway && state.groundAltM < 2 && v > -3.2 && state.speedMs < state.stallSpeedMs * 1.5) quality = 'ditch';
        else if (!runway && state.groundAltM < 45 && v > -3.6 && state.speedMs < state.stallSpeedMs * 1.9) quality = 'rough';
        state.lastLanding = { verticalMs: v, speedMs: state.speedMs, onRunway: !!runway, quality: quality, island: runway };
        if (quality === 'soft' || quality === 'firm') {
          if (quality === 'firm') state.damage = Math.min(100, state.damage + 6);
          state.onGround = true;
          state.altM = state.groundAltM;
          state.verticalMs = 0;
          state.pitchDeg = 0;
          state.stalling = false;
        } else if (quality === 'hard' || quality === 'ditch' || quality === 'rough') {
          state.damage = Math.min(100, state.damage + (quality === 'hard' ? 34 : quality === 'rough' ? 16 : 26));
          state.onGround = true;
          state.altM = state.groundAltM;
          state.verticalMs = 0;
          state.speedMs *= 0.45;
          state.pitchDeg = 0;
          state.stalling = false;
          state.warnings.push(quality === 'hard' ? 'Landing keras! Rangka rusak' :
            quality === 'rough' ? 'Mendarat di luar landasan — kasar!' : 'Mendarat darurat di air!');
          if (state.damage >= 100) state.crashed = true;
        } else {
          state.crashed = true;
          state.damage = 100;
          state.altM = state.groundAltM;
          state.warnings.push(runway ? 'Tabrakan di landasan!' : (state.groundAltM < 2 ? 'Menabrak laut!' : 'Menabrak gunung!'));
        }
      }
      if (state.onGround) state.altM = Math.max(state.altM, state.groundAltM);
      if (state.damage > 55 && !state.crashed) state.warnings.push('Kerusakan berat: ' + Math.round(state.damage) + '%');
      state.totalMassKg = totalMassKg(state);
      state.stallSpeedMs = stallSpeedMs(state);
      return state;
    }
  };
})();
