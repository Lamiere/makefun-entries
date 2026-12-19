// Pos Udara Terakhir — sortie (satu misi diterbangkan), progres, pencapaian.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};
  var STORAGE_KEY = 'pos-udara-terakhir-v1';

  PUT.Progress = {
    fresh: function () {
      return {
        doneMissions: {}, unlockedPlanes: ['capung'], achievements: {},
        totalScore: 0, flights: 0, deliveries: 0, kgDelivered: 0,
        cargoKinds: {}, archDone: {}, typeDone: {}
      };
    },
    load: function () {
      try {
        var raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return PUT.Progress.fresh();
        var data = JSON.parse(raw);
        var base = PUT.Progress.fresh();
        for (var k in base) if (data[k] === undefined) data[k] = base[k];
        return data;
      } catch (e) { return PUT.Progress.fresh(); }
    },
    save: function (progress) {
      try {
        if (window.localStorage) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      } catch (e) { /* penyimpanan penuh/diblokir: permainan tetap jalan */ }
      return progress;
    },
    // Pesawat terbuka berdasarkan jumlah misi selesai.
    refreshUnlocks: function (progress) {
      var done = Object.keys(progress.doneMissions).length;
      progress.unlockedPlanes = PUT.PLANES
        .filter(function (p) { return done >= p.unlockMissions; })
        .map(function (p) { return p.id; });
      return progress.unlockedPlanes;
    }
  };

  PUT.Sortie = {
    create: function (mission, plane) {
      return {
        mission: mission,
        plane: plane,
        phase: 'toPickup',       // toPickup | loaded | toDrop | done | failed
        packagesAboard: 0,
        deliveredKg: 0,
        delivered: false,
        score: 0,
        events: [],
        elapsedSec: 0,
        message: 'Ambil muatan di ' + PUT.islandById(mission.fromIsland).name,
        failReason: null,
        landingQuality: null,
        recorded: false
      };
    },

    _event: function (sortie, type, message) {
      sortie.events.push({ type: type, t: Math.round(sortie.elapsedSec), message: message });
      sortie.message = message;
    },

    _finishScore: function (sortie, state) {
      var m = sortie.mission;
      var timeBonus = Math.max(0, Math.round((m.parSec - sortie.elapsedSec) * 2));
      var landingBonus = sortie.landingQuality === 'soft' ? 150 : sortie.landingQuality === 'firm' ? 60 : 0;
      var fragileBonus = 0;
      var cargo = PUT.cargoById(m.cargoId);
      if (cargo.fragile && state.damage === 0) fragileBonus = 120;
      sortie.score = Math.max(50, m.reward + timeBonus + landingBonus + fragileBonus - Math.round(state.damage * 4));
      sortie.scoreBreakdown = {
        reward: m.reward, timeBonus: timeBonus, landingBonus: landingBonus,
        fragileBonus: fragileBonus, damagePenalty: Math.round(state.damage * 4)
      };
      return sortie.score;
    },

    // Dipanggil tiap frame setelah Physics.step.
    update: function (sortie, state, dt) {
      if (sortie.phase === 'done' || sortie.phase === 'failed') return sortie;
      sortie.elapsedSec += dt;
      var m = sortie.mission;
      var from = PUT.islandById(m.fromIsland);
      var to = PUT.islandById(m.toIsland);
      var stopped = state.onGround && state.speedMs < 3.5;

      if (state.crashed) {
        sortie.phase = 'failed';
        sortie.failReason = 'Pesawat hancur. Suratnya ikut basah.';
        PUT.Sortie._event(sortie, 'crash', sortie.failReason);
        return sortie;
      }
      if (state.fuelL <= 0 && stopped && !PUT.isOverRunway(state.x, state.y, state.altM)) {
        sortie.phase = 'failed';
        sortie.failReason = 'Bahan bakar habis jauh dari landasan.';
        PUT.Sortie._event(sortie, 'fuel', sortie.failReason);
        return sortie;
      }

      // 1) Muat paket: berhenti di landasan pulau asal.
      if (sortie.phase === 'toPickup') {
        var atFrom = PUT.isOverRunway(state.x, state.y, state.altM);
        if (stopped && atFrom && atFrom.id === from.id) {
          sortie.packagesAboard = m.packages;
          state.cargoKg = m.kg;
          sortie.phase = 'loaded';
          PUT.Sortie._event(sortie, 'pickup',
            'Muatan naik: ' + m.packages + ' paket, ' + m.kg + ' kg. Pesawat terasa berat sekarang.');
          sortie.phase = 'toDrop';
          sortie.message = 'Antar ke ' + to.name + ' — ring di ' + m.ringAltM + ' m';
        }
        return sortie;
      }

      // 2) Antar: lewat ring target, atau mendarat di tujuan (wajib untuk penumpang/kargo berat).
      if (sortie.phase === 'toDrop' && !sortie.delivered) {
        var mustLand = (m.type === 'penumpang' || m.type === 'berat');
        var dx = state.x - to.runwayX, dy = state.y - to.runwayY;
        var distTo = Math.hypot(dx, dy);
        var inRing = !state.onGround && distTo < PUT.CONFIG.ringRadiusM &&
                     Math.abs(state.altM - m.ringAltM) < PUT.CONFIG.ringAltToleranceM;
        var landedAtTo = stopped && (function () {
          var r = PUT.isOverRunway(state.x, state.y, state.altM);
          return r && r.id === to.id;
        })();
        if ((inRing && !mustLand) || landedAtTo) {
          sortie.delivered = true;
          sortie.deliveredKg = m.kg;
          sortie.packagesAboard = 0;
          state.cargoKg = 0;
          PUT.Sortie._event(sortie, 'deliver',
            'Terkirim ke ' + to.name + '! ' + m.kg + ' kg lepas — pesawat ringan lagi.');
          if (landedAtTo) {
            sortie.landingQuality = state.lastLanding ? state.lastLanding.quality : 'firm';
            sortie.phase = 'done';
            PUT.Sortie._finishScore(sortie, state);
            PUT.Sortie._event(sortie, 'done', 'Misi selesai. Skor ' + sortie.score + '.');
          } else {
            sortie.message = 'Terkirim! Sekarang mendaratlah dengan selamat.';
          }
          return sortie;
        }
        if (mustLand && inRing) sortie.message = 'Di atas ' + to.name + ' — mendaratlah di landasannya.';
        return sortie;
      }

      // 3) Sudah terkirim lewat ring: mendarat aman di landasan mana pun = selesai.
      if (sortie.phase === 'toDrop' && sortie.delivered && stopped &&
          PUT.isOverRunway(state.x, state.y, state.altM)) {
        sortie.landingQuality = state.lastLanding ? state.lastLanding.quality : 'firm';
        sortie.phase = 'done';
        PUT.Sortie._finishScore(sortie, state);
        PUT.Sortie._event(sortie, 'done', 'Mendarat selamat. Misi selesai, skor ' + sortie.score + '.');
      }
      return sortie;
    },

    // Catat hasil ke progres (sekali saja) dan kembalikan pencapaian baru.
    recordResult: function (progress, sortie, state) {
      if (sortie.recorded) return [];
      sortie.recorded = true;
      progress.flights += 1;
      if (sortie.phase === 'done') {
        var m = sortie.mission;
        var prev = progress.doneMissions[m.id] || 0;
        progress.doneMissions[m.id] = Math.max(prev, sortie.score);
        progress.totalScore += sortie.score;
        progress.deliveries += 1;
        progress.kgDelivered += sortie.deliveredKg;
        progress.cargoKinds[m.cargoId] = true;
        progress.archDone[m.arch] = true;
        progress.typeDone[m.type] = (progress.typeDone[m.type] || 0) + 1;
        PUT.Progress.refreshUnlocks(progress);
      }
      var fresh = PUT.Sortie.checkAchievements(progress, sortie, state);
      PUT.Progress.save(progress);
      return fresh;
    },

    checkAchievements: function (progress, sortie, state) {
      var m = sortie.mission;
      var doneCount = Object.keys(progress.doneMissions).length;
      var conditions = {
        'first-flight': sortie.phase === 'done',
        'first-letter': sortie.phase === 'done' && m.type === 'surat',
        'ten-missions': doneCount >= 10,
        'twenty-five': doneCount >= 25,
        'fifty': doneCount >= 50,
        'all-96': doneCount >= 96,
        'heavy-100': m.kg >= 100 && sortie.delivered,
        'heavy-200': m.kg >= 200 && sortie.delivered,
        'heavy-400': m.kg >= 400 && sortie.delivered,
        'engine-run': m.cargoId === 'mesin-perahu' && sortie.phase === 'done',
        'soft-touch': sortie.landingQuality === 'soft',
        'no-damage': sortie.phase === 'done' && state.damage === 0,
        'night-owl': sortie.phase === 'done' && m.weather === 'night',
        'storm-rider': sortie.phase === 'done' && m.weather === 'storm',
        'fog-cutter': sortie.phase === 'done' && m.weather === 'fog',
        'medic': (progress.typeDone.obat || 0) >= 5,
        'passenger-10': (progress.typeDone.penumpang || 0) >= 10,
        'photo-5': (progress.typeDone.foto || 0) >= 5,
        'patrol-5': (progress.typeDone.patroli || 0) >= 5,
        'kg-1000': progress.kgDelivered >= 1000,
        'kg-5000': progress.kgDelivered >= 5000,
        'kg-20000': progress.kgDelivered >= 20000,
        'fast-delivery': sortie.phase === 'done' && sortie.elapsedSec < m.parSec,
        'fuel-saver': sortie.phase === 'done' && state.fuelL > sortie.plane.fuelL * 0.6,
        'low-fuel': sortie.phase === 'done' && state.fuelL < sortie.plane.fuelL * 0.05,
        'stall-recover': !!state.stallRecovered && state.damage === 0,
        'thermal-ride': (state.thermalGainM || 0) >= 100,
        'arch-visit': Object.keys(progress.archDone).length >= 8,
        'all-cargo': Object.keys(progress.cargoKinds).length >= 24,
        'all-planes': progress.unlockedPlanes.length >= 12,
        'score-10000': progress.totalScore >= 10000,
        'score-50000': progress.totalScore >= 50000,
        'gentle-fragile': sortie.phase === 'done' && PUT.cargoById(m.cargoId).fragile && state.damage === 0,
        'long-haul': sortie.phase === 'done' && m.parSec > 240,
        'dawn-patrol': sortie.phase === 'done' && m.type === 'patroli' && state.damage === 0,
        'legend': sortie.phase === 'done' && sortie.plane.id === 'legenda'
      };
      var fresh = [];
      PUT.ACHIEVEMENTS.forEach(function (ach) {
        if (conditions[ach.id] && !progress.achievements[ach.id]) {
          progress.achievements[ach.id] = true;
          fresh.push(ach.id);
        }
      });
      return fresh;
    }
  };
})();
