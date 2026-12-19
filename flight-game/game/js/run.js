// Pos Udara Terakhir — state machine permainan + demo hooks untuk screenshot.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};

  function headingTo(x1, y1, x2, y2) {
    var deg = Math.atan2(x2 - x1, y2 - y1) * 180 / Math.PI;
    return (deg + 360) % 360;
  }

  PUT.Run = {
    screen: 'menu', // menu | missions | hangar | flight | result | achievements
    mission: null,
    plane: PUT.PLANES[0],
    sortie: null,
    phys: null,
    time: 0,
    paused: false,
    message: '',
    messageT: 0,
    progress: null,
    missionIndex: 0,
    planeIndex: 0,
    archFilter: 0,
    demoName: null,
    newAchievements: [],
    weather: 'clear',

    init: function () {
      PUT.Run.progress = PUT.Progress.load();
      PUT.Progress.refreshUnlocks(PUT.Run.progress);
      PUT.Run.mission = PUT.MISSIONS[0];
      return PUT.Run;
    },

    say: function (text, seconds) {
      PUT.Run.message = text;
      PUT.Run.messageT = seconds || 4;
    },

    startMission: function (missionId, planeId) {
      var run = PUT.Run;
      if (!run.progress) run.init();
      run.mission = PUT.missionById(missionId);
      run.plane = PUT.planeById(planeId || run.plane.id);
      run.weather = run.mission.weather;
      var from = PUT.islandById(run.mission.fromIsland);
      run.phys = PUT.Physics.createState(run.plane, from);
      run.sortie = PUT.Sortie.create(run.mission, run.plane);
      run.screen = 'flight';
      run.paused = false;
      run.newAchievements = [];
      run.say(run.mission.title + ' — muatan menunggu di ' + from.name + '. Tunggu sebentar untuk memuat, lalu throttle penuh.', 6);
      return run;
    },

    update: function (dt, input) {
      var run = PUT.Run;
      run.time += dt;
      if (run.messageT > 0) run.messageT -= dt;
      if (run.screen !== 'flight' || run.paused || !run.phys) return run;

      var wind = PUT.windAt(run.phys.x, run.phys.y, run.phys.altM, run.time);
      var stormBoost = run.weather === 'storm' ? 2.1 : run.weather === 'fog' ? 0.7 : 1;
      PUT.Physics.step(run.phys, input, dt, {
        windX: wind.x * stormBoost,
        windY: wind.y * stormBoost,
        thermalMs: wind.vertical * (run.weather === 'storm' ? 1.6 : 1)
      });
      var prevEvents = run.sortie.events.length;
      PUT.Sortie.update(run.sortie, run.phys, dt);
      if (run.sortie.events.length > prevEvents) {
        run.say(run.sortie.events[run.sortie.events.length - 1].message, 5);
      }
      if ((run.sortie.phase === 'done' || run.sortie.phase === 'failed') && !run.sortie.recorded) {
        run.newAchievements = PUT.Sortie.recordResult(run.progress, run.sortie, run.phys);
        // Beri jeda singkat supaya pemain melihat landing sebelum layar hasil.
        run._resultAt = run.time + 1.6;
      }
      if (run._resultAt && run.time >= run._resultAt && run.screen === 'flight') {
        run.screen = 'result';
        run._resultAt = null;
      }
      return run;
    },

    // Demo deterministik siap-screenshot: ?demo=flight|missions|night|landing
    demo: function (name) {
      var run = PUT.Run;
      if (!run.progress) run.init();
      run.demoName = name;
      run.time = 420; // cahaya tetap, tidak berubah antar run
      run.paused = false;

      if (name === 'missions') {
        run.screen = 'missions';
        run.missionIndex = 0;
        run.archFilter = 0;
        run.mission = PUT.MISSIONS[0];
        run.say('96 misi — 8 kepulauan, 12 misi tiap kepulauan', 999);
        return run;
      }

      var mission, plane, from, to, frac, altM, cargoFrac;
      if (name === 'night') {
        mission = PUT.MISSIONS.filter(function (m) { return m.weather === 'night'; })[0] || PUT.MISSIONS[6];
        plane = PUT.planeById('kabut');
        frac = 0.78; cargoFrac = 0.45;
        altM = mission.ringAltM + 40;
      } else if (name === 'landing') {
        mission = PUT.MISSIONS.filter(function (m) { return m.type === 'penumpang'; })[0] || PUT.MISSIONS[4];
        plane = PUT.planeById('karang');
        frac = 1; cargoFrac = 0.3;
        altM = null; // dihitung dari landasan tujuan
      } else { // flight (cover): chase view menuju ring, muatan berat 60%
        mission = PUT.MISSIONS.filter(function (m) { return m.type === 'berat' && m.weather === 'clear'; })[0] || PUT.MISSIONS[5];
        plane = PUT.planeById('gajah');
        frac = 0.55; cargoFrac = 0.6;
        altM = mission.ringAltM + 90;
      }

      run.startMission(mission.id, plane.id);
      run.time = 420;
      from = PUT.islandById(mission.fromIsland);
      to = PUT.islandById(mission.toIsland);
      var phys = run.phys;

      if (name === 'landing') {
        // Final approach rendah sejajar landasan tujuan.
        var ends = PUT.runwayEnds(to);
        phys.x = ends.ax - ends.hx * 850;
        phys.y = ends.ay - ends.hy * 850;
        phys.altM = to.runwayAltM + 62;
        phys.headingDeg = to.runwayHeadingDeg;
        phys.pitchDeg = -3;
        phys.throttle = 0.34;
      } else {
        phys.x = from.runwayX + (to.runwayX - from.runwayX) * frac;
        phys.y = from.runwayY + (to.runwayY - from.runwayY) * frac;
        phys.altM = Math.max(altM, PUT.terrainHeightAt(phys.x, phys.y) + 220);
        phys.headingDeg = headingTo(phys.x, phys.y, to.runwayX, to.runwayY);
        phys.pitchDeg = 3;
        phys.throttle = 0.78;
      }
      phys.onGround = false;
      phys.cargoKg = Math.round(plane.maxCargoKg * cargoFrac);
      phys.fuelL = plane.fuelL * 0.72;
      phys.damage = 0;
      phys.crashed = false;
      phys.stalling = false;
      phys.totalMassKg = PUT.Physics.totalMassKg(phys);
      phys.stallSpeedMs = PUT.Physics.stallSpeedMs(phys);
      phys.speedMs = name === 'landing'
        ? phys.stallSpeedMs * 1.5
        : Math.max(plane.cruiseKmh / 3.6 * 0.92, phys.stallSpeedMs * 1.65);
      phys.verticalMs = name === 'landing' ? -2.4 : 1.6;
      phys.groundAltM = PUT.terrainHeightAt(phys.x, phys.y);
      phys.rollDeg = name === 'flight' ? 7 : 0;

      run.sortie.phase = 'toDrop';
      run.sortie.packagesAboard = mission.packages;
      run.sortie.deliveredKg = 0;
      run.sortie.elapsedSec = Math.round(mission.parSec * 0.45);
      run.sortie.message = 'Antar ' + mission.kg + ' kg ke ' + to.name;
      run.screen = 'flight';
      run.say(
        name === 'night' ? 'Malam berkabut — ikuti lampu landasan ' + to.name :
        name === 'landing' ? 'Final approach ' + to.name + ' — jaga kecepatan di atas stall' :
        mission.title + ' — muatan ' + phys.cargoKg + ' kg, ring di depan',
        999
      );
      return run;
    }
  };
})();
