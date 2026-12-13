// Bagan Terakhir — pertarungan dengan ikan: baca mode, jaga tegangan tali.
// Reel saat ikan tenang = jarak berkurang. Reel saat ikan melawan = tegangan
// melonjak. Lepas reel untuk meredakan tegangan, tapi ikan bisa lari menjauh.
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  // Karakter lawan per pola gigitan: burst = lama melawan, calm = lama tenang.
  var FIGHT_STYLE = {
    tap:    { burst: 1.1, calm: 3.2, power: 0.8 },
    double: { burst: 1.4, calm: 2.8, power: 0.95 },
    drag:   { burst: 2.0, calm: 2.4, power: 1.15 },
    still:  { burst: 1.6, calm: 3.6, power: 1.0 },
    surge:  { burst: 1.8, calm: 2.2, power: 1.3 }
  };

  BT.beginFight = function (state) {
    var fish = state.fish;
    fish.dist = BT.clamp(11 + fish.weight * 2, 12, 30);
    fish.mode = 'fighting'; // sentakan pertama selalu dibalas larian
    fish.stamina = 100;
    state.modeT = 1.4;
    state.tension = 26;
    state.overT = 0;
    state.phase = 'fight';
    BT.setMessage(state, 'Kena! ' + fish.species.family + ' melawan — tahan Space saat tenang!', 3);
    BT.queueSfx(state, 'hook');
  };

  function landFish(state) {
    var fish = state.fish;
    var form = BT.SIZE_FORMS[fish.formIdx];
    state.catches.push({
      speciesId: fish.species.id, formIdx: fish.formIdx,
      weight: fish.weight, value: fish.value, sold: false
    });
    state.totals.count += 1;
    state.totals.weight = +(state.totals.weight + fish.weight).toFixed(2);
    state.totals.value += fish.value;
    state.collection[fish.species.id] = (state.collection[fish.species.id] || 0) + 1;
    state.lastCatch = { species: fish.species, formIdx: fish.formIdx,
                        weight: fish.weight, value: fish.value };
    state.fish = null;
    state.phase = 'landed';
    state.landedT = BT.CONFIG.LANDED_SECONDS;
    state.tension = 0;
    state.lineOut = 0;
    BT.setMessage(state, 'Dapat! ' + fish.species.name + ' ' + form.key + ' · ' +
      BT.fmtKg(fish.weight) + ' · ' + BT.fmtCoins(fish.value) + ' koin di keranjang.', 4);
    BT.queueSfx(state, 'land');
  }
  BT.landFish = landFish;

  BT.fightStep = function (state, dt, input) {
    var fish = state.fish;
    var gear = BT.gearOf(state);
    var style = FIGHT_STYLE[fish.species.bite];
    var power = style.power * BT.clamp(0.45 + fish.weight / 6, 0.5, 2.1);
    var ease = state.event.effect.tensionEase;

    // Pergantian mode menurut stamina: lelah = tenang lebih lama, larian lemah.
    state.modeT -= dt;
    if (state.modeT <= 0) {
      var tired = fish.stamina < 28;
      if (fish.mode === 'fighting') {
        fish.mode = tired ? 'tired' : 'calm';
        state.modeT = style.calm * (tired ? 1.7 : 1) * (0.8 + state.rand() * 0.5);
      } else {
        fish.mode = 'fighting';
        state.modeT = style.burst * (tired ? 0.55 : 1) * (0.8 + state.rand() * 0.5);
        BT.queueSfx(state, 'run');
      }
    }

    var reeling = !!input.reelHeld;
    // Joran melengkung & drag selip: makin dekat tegangan maks, makin lambat
    // tegangan naik — pemain pemula yang menahan reel tetap punya peluang.
    var taper = BT.clamp(1 - state.tension / (gear.maxTension * 1.2), 0.12, 1);
    if (fish.mode === 'fighting') {
      fish.stamina = Math.max(0, fish.stamina - 4.5 * dt);
      if (reeling) {
        fish.dist -= gear.reelSpeed * 0.12 * dt;
        state.tension += (15 + power * 9) * ease * taper * dt;
      } else {
        fish.dist += (0.9 + power * 0.95) * (fish.stamina < 28 ? 0.55 : 1) * dt;
        state.tension -= 36 * dt;
      }
    } else {
      var tiredBonus = fish.mode === 'tired' ? 1.3 : 1;
      if (reeling) {
        fish.dist -= gear.reelSpeed * tiredBonus * dt;
        fish.stamina = Math.max(0, fish.stamina - 8 * dt);
        state.tension += (6 + power * 4.5) * ease * taper * dt;
      } else {
        fish.dist += 0.18 * dt; // hanyut pelan menjauh
        fish.stamina = Math.min(100, fish.stamina + 2.2 * dt);
        state.tension -= 44 * dt;
      }
    }
    state.tension = BT.clamp(state.tension, 0, 130);
    state.lineOut = Math.max(0, fish.dist);

    // Zona merah: lewati tegangan maks terlalu lama = tali putus.
    // lineStrength gear memberi waktu reaksi ekstra.
    if (state.tension >= gear.maxTension) {
      state.overT += dt;
      if (state.overT > 0.45 + gear.lineStrength * 0.02) {
        BT.endToAim(state, 'Tali putus! ' + fish.species.name + ' kabur membawa umpan.', 'snap');
        return;
      }
    } else {
      state.overT = Math.max(0, state.overT - dt * 2);
    }

    if (fish.dist > BT.CONFIG.MAX_LINE_OUT) {
      BT.endToAim(state, 'Ikan lari terlalu jauh — kail lepas.', 'snap');
      return;
    }
    if (fish.dist <= 0) landFish(state);
  };

  // Zona tegangan untuk warna bar HUD: aman / waspada / bahaya (zona merah).
  BT.tensionZone = function (state) {
    var max = BT.gearOf(state).maxTension;
    if (state.tension >= max) return 'bahaya';
    if (state.tension >= max * 0.72) return 'waspada';
    return 'aman';
  };
})();
