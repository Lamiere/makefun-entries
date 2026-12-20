// Fisika terbang Punggung Angin.
// Inti rasa: ridge lift menaikkan pesawat tanpa throttle di sisi hadap
// angin; lee menyeret turun + turbulensi; muatan menaikkan stall speed
// (akar massa), jadi pesawat berat harus terbang lebih cepat.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util, C = PUT.Config;

  function totalMassKg(plane, cargoKg, fuelKg) {
    return plane.emptyKg + cargoKg + fuelKg;
  }
  // Stall naik dengan akar massa total terhadap massa acuan
  // (kosong + setengah bahan bakar).
  function stallSpeedMs(plane, cargoKg, fuelKg) {
    var ref = plane.emptyKg + plane.fuelKg * 0.5;
    var mass = totalMassKg(plane, cargoKg, fuelKg);
    return (plane.stallKmh / 3.6) * Math.sqrt(mass / ref);
  }
  function maxClimbMs(plane, cargoKg, fuelKg) {
    var ref = plane.emptyKg + plane.fuelKg * 0.5;
    return plane.climbMs * (ref / totalMassKg(plane, cargoKg, fuelKg));
  }
  function turnRateDeg(plane, cargoKg, fuelKg, bankDeg) {
    var ref = plane.emptyKg + plane.fuelKg * 0.5;
    var load = ref / totalMassKg(plane, cargoKg, fuelKg);
    return plane.turnDegPerSec * load *
           Math.sin(U.deg2rad(Math.abs(bankDeg))) / Math.sin(U.deg2rad(45));
  }

  // State pesawat (dibuat PUT.Run / PUT.Sortie):
  // { x,z,y, headingDeg, speedMs, pitchDeg, bankDeg, throttle 0..1,
  //   fuelKg, cargoKg, damage 0..100, vspeedMs, airborne, crashed,
  //   plane, liftMs, sinkMs, turbulence, stalled, groundAltM }
  // Input: { pitch -1..1 (positif = hidung naik), roll -1..1,
  //          throttleDelta, brake bool }
  function step(s, input, dt) {
    if (s.crashed) return s;
    var plane = s.plane;
    var stall = stallSpeedMs(plane, s.cargoKg, s.fuelKg);
    s.stallMs = stall;

    // --- Kontrol ------------------------------------------------------
    s.throttle = U.clamp(s.throttle + (input.throttleDelta || 0) * dt, 0, 1);
    if (s.fuelKg <= 0) { s.throttle = 0; s.engineOut = true; }
    var authority = U.clamp(s.speedMs / (stall * 1.6), 0.25, 1);
    s.bankDeg = U.clamp(
      s.bankDeg + (input.roll || 0) * C.bankRateDeg * authority * dt -
        s.bankDeg * 0.55 * dt, // kembali datar perlahan
      -C.maxBankDeg, C.maxBankDeg);
    s.pitchDeg = U.clamp(
      s.pitchDeg + (input.pitch || 0) * C.pitchRateDeg * authority * dt -
        s.pitchDeg * 0.35 * dt,
      -C.maxPitchDeg, C.maxPitchDeg);

    // Stall: hidung jatuh, kontrol melemah.
    s.stalled = s.airborne && s.speedMs < stall;
    if (s.stalled) {
      s.pitchDeg = Math.max(-16, s.pitchDeg - 26 * dt);
    }

    // --- Kecepatan ------------------------------------------------------
    var thrust = s.throttle * (plane.engineKw * 9.5) /
                 totalMassKg(plane, s.cargoKg, s.fuelKg); // m/s^2 kasar
    var cruiseMs = plane.cruiseKmh / 3.6;
    var drag = 0.011 * s.speedMs * s.speedMs / 10 +
               Math.max(0, s.speedMs - cruiseMs) * 0.09;
    var gravityAlong = C.gravity * Math.sin(U.deg2rad(s.pitchDeg));
    var accel = thrust - drag - gravityAlong;
    if (input.brake) accel -= C.brakeDrag;
    if (!s.airborne) accel -= 1.1; // gesekan roda
    s.speedMs = Math.max(0, s.speedMs + accel * dt);

    // --- Belok ------------------------------------------------------------
    if (s.airborne && s.speedMs > 4) {
      var rate = turnRateDeg(plane, s.cargoKg, s.fuelKg, s.bankDeg);
      s.headingDeg = (s.headingDeg +
        Math.sign(s.bankDeg) * rate * dt + 360) % 360;
    }

    // --- Udara gunung -------------------------------------------------------
    var air = PUT.World.ridgeAir(s.x, s.z, s.y);
    var thermal = PUT.World.thermalAt(s.x, s.z, s.y);
    s.liftMs = air.liftMs + thermal;
    s.sinkMs = air.sinkMs;
    s.turbulence = air.turbulence;
    s.airSide = air.side;
    s.ridgeSignedDistM = air.signedDistM;

    // Turbulensi lee mengguncang bank/pitch (deterministik dari waktu).
    if (air.turbulence > 0.05 && s.airborne) {
      var t = s.timeSec || 0;
      s.bankDeg += Math.sin(t * 7.3 + s.x * 0.01) * air.turbulence * 14 * dt;
      s.pitchDeg += Math.cos(t * 9.1 + s.z * 0.01) * air.turbulence * 9 * dt;
    }

    // --- Vertikal -----------------------------------------------------------
    var polarSink = 1.15 + Math.pow(Math.max(0, stall * 1.25 - s.speedMs), 2) * 0.02;
    var climbFromPitch = s.speedMs * Math.sin(U.deg2rad(s.pitchDeg));
    var climbCap = maxClimbMs(plane, s.cargoKg, s.fuelKg) *
                   U.clamp(s.throttle + 0.25, 0, 1.15);
    var engineClimb = Math.min(climbFromPitch, climbCap + s.liftMs);
    var vspeed = engineClimb + air.verticalMs + thermal - polarSink;
    if (s.stalled) vspeed -= 4.5;
    s.vspeedMs = s.airborne ? vspeed : 0;

    // --- Posisi ---------------------------------------------------------------
    var wind = PUT.World.windVector(s.x, s.z);
    s.windFromDeg = wind.fromDeg;
    s.windSpeedMs = wind.speedMs;
    var head = U.deg2rad(s.headingDeg);
    var vx = Math.sin(head) * s.speedMs + wind.x * 0.55;
    var vz = -Math.cos(head) * s.speedMs + wind.z * 0.55;
    s.x = U.clamp(s.x + vx * dt, -C.worldSizeM / 2, C.worldSizeM / 2);
    s.z = U.clamp(s.z + vz * dt, -C.worldSizeM / 2, C.worldSizeM / 2);
    if (s.airborne) s.y += s.vspeedMs * dt;

    // --- Tanah: lepas landas / mendarat / tabrak ------------------------------
    s.groundAltM = PUT.World.terrainHeight(s.x, s.z);
    if (!s.airborne) {
      s.y = s.groundAltM + 2;
      if (s.speedMs > stall * 1.08 && s.pitchDeg > 2) {
        s.airborne = true;
        s.justTookOff = true;
      }
    } else if (s.y <= s.groundAltM + 2) {
      s.y = s.groundAltM + 2;
      s.touchdownVspeedMs = s.vspeedMs;
      if (s.vspeedMs < -C.crashLandingMs || Math.abs(s.bankDeg) > 34) {
        s.crashed = true;
        s.damage = 100;
      } else {
        if (s.vspeedMs < -C.hardLandingMs) {
          s.damage = Math.min(100, s.damage +
            (-s.vspeedMs - C.hardLandingMs) * 14);
          s.hardLanding = true;
        }
        s.airborne = false;
        s.justLanded = true;
      }
      s.vspeedMs = 0;
    }

    // --- Bahan bakar ------------------------------------------------------------
    if (s.throttle > 0.02 && s.fuelKg > 0) {
      s.fuelKg = Math.max(0, s.fuelKg -
        C.fuelBurnKgPerSecFull * (0.25 + s.throttle) *
        (plane.engineKw / 130) * dt);
    }
    s.timeSec = (s.timeSec || 0) + dt;
    return s;
  }

  PUT.Physics = {
    totalMassKg: totalMassKg,
    stallSpeedMs: stallSpeedMs,
    maxClimbMs: maxClimbMs,
    turnRateDeg: turnRateDeg,
    step: step
  };
})();
