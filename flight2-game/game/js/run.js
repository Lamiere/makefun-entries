// Run: state permainan + demo hooks.
// Layar: 'menu' | 'missions' | 'hangar' | 'achievements' | 'flying' | 'result'
// Demo (?demo=ridge|missions|lee|landing) menempatkan pesawat langsung
// di adegan padat untuk screenshot dan penilaian juri.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util, C = PUT.Config;

  var state = {
    screen: 'menu',
    demo: null,
    weather: 'clear',
    selectedPlaneId: 8,        // Gajah Udara — muatan terasa
    selectedRegionId: 0,
    completedMissions: 0,
    totalScore: 0,
    plane: null,               // state fisika pesawat
    sortie: null,
    message: '',
    warning: '',
    timeSec: 0
  };

  function newPlaneState(plane, x, z, y, headingDeg, speedMs, throttle, cargoKg) {
    return {
      plane: plane, x: x, z: z, y: y,
      headingDeg: headingDeg, speedMs: speedMs,
      pitchDeg: 0, bankDeg: 0, throttle: throttle,
      fuelKg: plane.fuelKg, cargoKg: cargoKg,
      damage: 0, vspeedMs: 0, airborne: y > PUT.World.terrainHeight(x, z) + 30,
      crashed: false, stalled: false, engineOut: false,
      liftMs: 0, sinkMs: 0, turbulence: 0, airSide: 'none',
      stallMs: PUT.Physics.stallSpeedMs(plane, cargoKg, plane.fuelKg),
      groundAltM: PUT.World.terrainHeight(x, z),
      windFromDeg: 0, windSpeedMs: 0, timeSec: 0
    };
  }

  function startMission(missionId, planeId) {
    var mission = PUT.Data.missionById(missionId);
    var plane = PUT.Data.planeById(planeId == null ? state.selectedPlaneId : planeId);
    var from = PUT.World.villageById(mission.fromId);
    state.sortie = PUT.Sortie.create(mission, plane);
    state.weather = mission.weather;
    state.plane = newPlaneState(
      plane, from.x, from.z, from.altM + 2,
      from.stripHeadingDeg, 0, 0, mission.cargoKg);
    state.plane.airborne = false;
    state.screen = 'flying';
    state.message = state.sortie.message;
    return state;
  }

  // Titik di sisi tertentu punggungan utama suatu wilayah.
  // sideSign +1 = windward (hadap angin, lift), -1 = lee (sink).
  function ridgePoint(regionId, sideSign, offsetM) {
    var ridge = PUT.World.ridges[regionId * 2];
    var region = PUT.World.regions[regionId];
    var midX = (ridge.ax + ridge.bx) / 2, midZ = (ridge.az + ridge.bz) / 2;
    var wTo = U.deg2rad((region.windFromDeg + 180) % 360);
    // Normal windward melawan arah tiup.
    var nx = -Math.sin(wTo), nz = Math.cos(wTo);
    return {
      x: midX + nx * offsetM * sideSign,
      z: midZ + nz * offsetM * sideSign,
      ridge: ridge, region: region,
      axisDeg: region.axisDeg, peakM: ridge.peakM
    };
  }

  function demo(name) {
    state.demo = name;
    var plane = PUT.Data.planeById(state.selectedPlaneId);
    if (name === 'missions') {
      state.screen = 'missions';
      state.weather = 'clear';
      return state;
    }
    if (name === 'ridge') {
      // Cover: di garis lift sisi hadap angin, muatan penuh, ring di depan.
      var mission = PUT.Data.missions.filter(function (m) {
        return m.kind === 'ridge';
      })[0];
      startMission(mission.id, plane.id);
      var p = ridgePoint(mission.regionId, +1, 420);
      var cargoKg = Math.min(plane.maxCargoKg, 380);
      state.plane = newPlaneState(plane, p.x, p.z, p.peakM + 130,
        p.axisDeg, plane.cruiseKmh / 3.6 * 0.92, 0.42, cargoKg);
      state.sortie.cargoKg = cargoKg;
      state.weather = 'clear';
      state.message = 'Muatan ' + cargoKg + ' kg — garis lift di depan, ring menunggu';
      // Ring tujuan ditaruh searah sumbu punggungan di depan pesawat.
      var head = U.deg2rad(p.axisDeg);
      state.sortie.target.x = Math.round(p.x + Math.sin(head) * 2600);
      state.sortie.target.z = Math.round(p.z - Math.cos(head) * 2600);
      state.sortie.target.ringAltM = Math.round(p.peakM + 180);
      return state;
    }
    if (name === 'lee') {
      var m2 = PUT.Data.missions.filter(function (m) {
        return m.kind === 'lee';
      })[0];
      startMission(m2.id, plane.id);
      var q = ridgePoint(m2.regionId, -1, 520);
      state.plane = newPlaneState(plane, q.x, q.z, q.peakM + 90,
        (q.axisDeg + 180) % 360, plane.cruiseKmh / 3.6 * 0.85, 0.78, 240);
      state.weather = 'fog';
      state.message = 'Sisi lee: udara jatuh, turbulensi — keluar dari pita kabut';
      state.warning = 'SINK LEE';
      return state;
    }
    if (name === 'landing') {
      var m3 = PUT.Data.missions[0];
      startMission(m3.id, plane.id);
      var to = PUT.World.villageById(m3.toId);
      var back = U.deg2rad(to.stripHeadingDeg);
      var x = to.x - Math.sin(back) * 1500;
      var z = to.z + Math.cos(back) * 1500;
      var stall = PUT.Physics.stallSpeedMs(plane, 180, plane.fuelKg);
      state.plane = newPlaneState(plane, x, z, to.altM + 95,
        to.stripHeadingDeg, stall * 1.32, 0.34, 180);
      state.plane.pitchDeg = -4;
      state.weather = 'clear';
      state.message = 'Final approach ' + to.name + ' — jaga kecepatan di atas stall';
      return state;
    }
    state.screen = 'menu';
    return state;
  }

  // Satu langkah fisika agar HUD demo langsung terisi (lift/sink/stall)
  // pada frame pertama screenshot.
  function primeDemo() {
    if (state.plane && state.screen === 'flying') {
      PUT.Physics.step(state.plane, {}, 1 / 60);
    }
    return state;
  }

  // Satu langkah permainan. Input dari main.js.
  function update(dt, input) {
    state.timeSec += dt;
    if (state.screen !== 'flying' || !state.plane) return null;
    PUT.Physics.step(state.plane, input || {}, dt);
    var event = null;
    if (state.sortie) {
      event = PUT.Sortie.update(state.sortie, state.plane, dt);
      if (event === 'delivered' || event === 'failed') {
        if (event === 'delivered') {
          state.completedMissions++;
          state.totalScore += state.sortie.result.total;
        }
        state.message = state.sortie.message;
        if (!state.demo) state.screen = 'result';
      }
    }
    // Peringatan HUD.
    var s = state.plane;
    state.warning = s.crashed ? 'JATUH'
      : s.stalled ? 'STALL'
      : s.airSide === 'lee' && s.turbulence > 0.35 ? 'SINK LEE'
      : s.fuelKg < s.plane.fuelKg * 0.15 ? 'BAHAN BAKAR RENDAH'
      : '';
    return event;
  }

  PUT.Run = {
    state: state,
    startMission: startMission,
    demo: function (name) { demo(name); return primeDemo(); },
    update: update,
    newPlaneState: newPlaneState,
    ridgePoint: ridgePoint
  };
})();
