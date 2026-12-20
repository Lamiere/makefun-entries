// Sortie: satu penerbangan misi — muat kargo, terbang, antar lewat ring
// atau mendarat di desa tujuan, skor dari waktu/bahan bakar/kerusakan
// dan bonus hemat karena menunggang ridge lift.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util, C = PUT.Config;

  function create(mission, plane) {
    var from = PUT.World.villageById(mission.fromId);
    var to = PUT.World.villageById(mission.toId);
    return {
      mission: mission,
      plane: plane,
      phase: 'loaded', // loaded -> flying -> delivered | failed
      cargoKg: mission.cargoKg,
      startFuelKg: plane.fuelKg,
      elapsedSec: 0,
      liftTimeSec: 0,      // waktu di garis lift (bonus)
      liftGainM: 0,        // ketinggian gratis dari ridge lift
      leeTimeSec: 0,
      ringPassed: false,
      message: 'Muatan ' + mission.cargoKg + ' kg — ' + mission.cargoName +
               ' untuk ' + mission.toName,
      result: null,
      target: {
        village: to,
        x: to.x, z: to.z,
        ringAltM: to.altM + 260
      },
      origin: from
    };
  }

  // Dipanggil tiap frame dengan state pesawat; mengembalikan event
  // string atau null: 'delivered', 'failed', 'ring', 'hard-landing'.
  function update(sortie, s, dt) {
    if (sortie.phase === 'delivered' || sortie.phase === 'failed') return null;
    sortie.elapsedSec += dt;
    if (s.airborne) sortie.phase = 'flying';

    if (s.liftMs > 1.2 && s.airborne) {
      sortie.liftTimeSec += dt;
      sortie.liftGainM += s.liftMs * dt;
    }
    if (s.airSide === 'lee' && s.turbulence > 0.25) sortie.leeTimeSec += dt;

    if (s.crashed) {
      sortie.phase = 'failed';
      sortie.result = score(sortie, s, false);
      sortie.message = 'Pesawat jatuh. Muatan tidak sampai.';
      return 'failed';
    }
    if (s.damage >= 100) {
      sortie.phase = 'failed';
      sortie.result = score(sortie, s, false);
      sortie.message = 'Pesawat rusak berat.';
      return 'failed';
    }

    var t = sortie.target;
    var distM = U.dist2d(s.x, s.z, t.x, t.z);
    sortie.targetDistM = Math.round(distM);
    sortie.targetBearingDeg = Math.round(U.bearing(s.x, s.z, t.x, t.z));

    // Lewat ring di atas desa tujuan = antar dari udara.
    if (s.airborne && distM < C.ringRadiusM &&
        Math.abs(s.y - t.ringAltM) < 150) {
      sortie.ringPassed = true;
      return deliver(sortie, s, 'ring');
    }
    // Mendarat berhenti di dekat desa tujuan = antar di darat.
    if (!s.airborne && sortie.phase === 'flying' &&
        distM < C.deliverRadiusM && s.speedMs < 6) {
      return deliver(sortie, s, 'landed');
    }
    if (s.hardLanding) { s.hardLanding = false; return 'hard-landing'; }
    return null;
  }

  function deliver(sortie, s, how) {
    sortie.phase = 'delivered';
    sortie.deliveredHow = how;
    sortie.result = score(sortie, s, true);
    sortie.message = how === 'ring'
      ? 'Paket dijatuhkan tepat di ring ' + sortie.mission.toName + '!'
      : 'Mendarat di ' + sortie.mission.toName + ', muatan diserahkan.';
    return 'delivered';
  }

  function score(sortie, s, success) {
    var m = sortie.mission;
    if (!success) {
      return { total: 0, stars: 0, success: false,
               elapsedSec: Math.round(sortie.elapsedSec) };
    }
    var timeBonus = Math.max(0, Math.round((m.parSec - sortie.elapsedSec) * 2));
    var fuelLeftPct = Math.round(100 * s.fuelKg / sortie.startFuelKg);
    var fuelBonus = fuelLeftPct * 3;
    var liftBonus = Math.round(sortie.liftGainM * 0.6);
    var damagePenalty = Math.round(s.damage * 4);
    var total = Math.max(50, m.reward + timeBonus + fuelBonus +
                         liftBonus - damagePenalty);
    var stars = total > m.reward * 2.1 ? 3 : total > m.reward * 1.35 ? 2 : 1;
    return {
      total: total, stars: stars, success: true,
      reward: m.reward, timeBonus: timeBonus,
      fuelLeftPct: fuelLeftPct, fuelBonus: fuelBonus,
      liftBonus: liftBonus, liftGainM: Math.round(sortie.liftGainM),
      liftTimeSec: Math.round(sortie.liftTimeSec),
      leeTimeSec: Math.round(sortie.leeTimeSec),
      damage: Math.round(s.damage), damagePenalty: damagePenalty,
      elapsedSec: Math.round(sortie.elapsedSec), parSec: m.parSec
    };
  }

  PUT.Sortie = { create: create, update: update, score: score };
})();
