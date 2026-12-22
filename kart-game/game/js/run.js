/* Roda Copot — alur permainan: menu, piala, karier, pencapaian, demo.
   Layar: menu | cups | grid | race | pit | finish.
   Demo ?demo=lean|grid|cups|pit deterministik untuk screenshot. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util;

  function freshStats() {
    return {
      races: 0, wins: 0, podiums: 0, cupsDone: 0, cupsWon: 0,
      drifts: 0, boostPads: 0, itemsUsed: 0, crashes: 0,
      bigLeans: 0, leanCorners: 0, wheelsOff: 0, wheelHits: 0,
      pitStops: 0, pitPodiums: 0, shortcuts: 0, spinsCaused: 0,
      comebacks: 0, photoFinishes: 0, cleanRaces: 0, leanWins: 0,
      tracksRaced: 0, kartsUsed: 0, rainWins: 0, weathersRaced: 0,
      careerRaces: 0
    };
  }

  var state = {
    screen: 'menu', race: null, mode: 'single',
    selectedKart: 0, selectedTrack: 0, selectedCup: 0, selectedWeather: 0,
    careerIndex: 0, cupRaceIndex: 0, cupPoints: {}, playerCupPoints: 0,
    unlocked: {}, unlockMessage: '', message: '',
    stats: freshStats(), seen: { tracks: {}, karts: {}, weathers: {} }
  };

  function syncScreen() {
    if (state.race && (state.screen === 'grid' || state.screen === 'race' ||
        state.screen === 'pit' || state.screen === 'finish')) {
      state.screen = state.race.screen;
    }
  }

  function unlock(id) {
    if (state.unlocked[id]) return false;
    state.unlocked[id] = true;
    var ach = null;
    RC.ACHIEVEMENTS.forEach(function (a) { if (a.id === id) ach = a; });
    if (ach) state.unlockMessage = 'Pencapaian: ' + ach.name + ' — ' + ach.desc;
    return true;
  }

  /* check berbentuk "kunci>=n" atas statistik karier. */
  function checkAchievements() {
    var newly = [];
    RC.ACHIEVEMENTS.forEach(function (a) {
      if (state.unlocked[a.id]) return;
      var m = /^([A-Za-z]+)>=(\d+)$/.exec(a.check);
      if (m && (state.stats[m[1]] || 0) >= parseInt(m[2], 10)) {
        if (unlock(a.id)) newly.push(a.id);
      }
    });
    return newly;
  }

  function beginRace(trackId, kartId, weather) {
    state.isDemo = false;
    state.race = RC.Race.createRace({
      trackId: trackId, kartId: kartId, weather: weather,
      cupId: state.mode === 'cup' ? RC.CUPS[state.selectedCup].id : null,
      seed: 20261222 + state.stats.races * 7919 +
            RC.TRACKS.indexOf(RC.trackById(trackId)) * 131
    });
    state.screen = 'grid';
    state.message = '';
    return state.race;
  }

  function startRace(trackId, kartId, weather) {
    state.mode = 'single';
    return beginRace(
      trackId || RC.TRACKS[state.selectedTrack].id,
      kartId || RC.KARTS[state.selectedKart].id,
      weather || RC.Config.WEATHERS[state.selectedWeather].id);
  }

  function startCup(cupId) {
    var cup = cupId ? RC.cupById(cupId) : RC.CUPS[state.selectedCup];
    state.selectedCup = RC.CUPS.indexOf(cup);
    state.mode = 'cup';
    state.cupRaceIndex = 0;
    state.cupPoints = {};
    state.playerCupPoints = 0;
    return beginRace(cup.trackIds[0], RC.KARTS[state.selectedKart].id, cup.weather);
  }

  function startCareer(index) {
    state.mode = 'career';
    state.careerIndex = U.clamp(index || 0, 0, RC.CAREER.length - 1);
    var entry = RC.CAREER[state.careerIndex];
    return beginRace(entry.trackId, RC.KARTS[state.selectedKart].id, entry.weather);
  }

  var CUP_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

  function recordFinish() {
    var race = state.race;
    if (!race || race._counted || race.screen !== 'finish') return;
    race._counted = true;
    var s = state.stats, rs = race.stats, player = race.player;
    s.races++;
    if (player.position === 1) s.wins++;
    if (player.position <= 3) s.podiums++;
    ['drifts', 'boostPads', 'itemsUsed', 'crashes', 'bigLeans', 'leanCorners',
     'wheelsOff', 'wheelHits', 'pitStops', 'shortcuts', 'spinsCaused']
      .forEach(function (key) { s[key] += rs[key] || 0; });
    if (rs.pitStops > 0 && player.position <= 3) s.pitPodiums++;
    if (rs.crashes === 0) s.cleanRaces++;
    if (player.position === 1 && race.worstPosition >= 6) s.comebacks++;
    if (player.position === 1 && Math.abs(player.lean) > 0.4) s.leanWins++;
    if (player.position === 1 && race.weather.id === 'hujan') s.rainWins++;
    if (player.position === 1 && race.results && race.results[1]) {
      var second = race.results[1];
      var gap = second.finishTime != null
        ? second.finishTime - player.finishTime
        : (player.totalProgress - second.totalProgress) * race.track.length / 260;
      if (gap < 1) s.photoFinishes++;
    }
    if (state.mode === 'career') s.careerRaces++;
    state.seen.tracks[race.track.id] = true;
    state.seen.karts[player.kartId] = true;
    state.seen.weathers[race.weather.id] = true;
    s.tracksRaced = Object.keys(state.seen.tracks).length;
    s.kartsUsed = Object.keys(state.seen.karts).length;
    s.weathersRaced = Object.keys(state.seen.weathers).length;

    if (state.mode === 'cup' && race.results) {
      race.results.forEach(function (r) {
        state.cupPoints[r.kartId] = (state.cupPoints[r.kartId] || 0) +
          (CUP_POINTS[r.position - 1] || 0);
        if (r.isPlayer) state.playerCupPoints = state.cupPoints[r.kartId];
      });
      if (state.cupRaceIndex >= 3) {
        s.cupsDone++;
        var best = -1, winner = null;
        Object.keys(state.cupPoints).forEach(function (id) {
          if (state.cupPoints[id] > best) { best = state.cupPoints[id]; winner = id; }
        });
        if (winner === player.kartId) s.cupsWon++;
        state.message = winner === player.kartId
          ? 'Kamu menjuarai ' + RC.CUPS[state.selectedCup].name + '!'
          : RC.CUPS[state.selectedCup].name + ' selesai. Poinmu: ' + state.playerCupPoints + '.';
      }
    }
    checkAchievements();
  }

  function nextRace() {
    if (state.mode === 'cup') {
      var cup = RC.CUPS[state.selectedCup];
      if (state.cupRaceIndex < 3) {
        state.cupRaceIndex++;
        return beginRace(cup.trackIds[state.cupRaceIndex],
          RC.KARTS[state.selectedKart].id, cup.weather);
      }
      state.screen = 'cups';
      state.race = null;
      return null;
    }
    if (state.mode === 'career' && state.careerIndex < RC.CAREER.length - 1) {
      return startCareer(state.careerIndex + 1);
    }
    state.screen = 'menu';
    state.race = null;
    return null;
  }

  function toMenu() {
    state.screen = 'menu';
    state.race = null;
    state.mode = 'single';
  }
  function toCups() {
    state.screen = 'cups';
    state.race = null;
  }

  function update(dt, input) {
    if (state.race) {
      RC.Race.update(state.race, input || {}, dt);
      syncScreen();
      if (state.race.screen === 'finish') recordFinish();
    }
    return state;
  }

  /* --- Demo deterministik untuk screenshot --- */
  function place(race, k, totalProgress, lane, speed) {
    var p = RC.pointAt(race.track, totalProgress);
    k.x = p.x - Math.sin(p.angle) * lane;
    k.y = p.y + Math.cos(p.angle) * lane;
    k.angle = p.angle;
    k.speed = speed;
    k.vx = Math.cos(p.angle) * speed;
    k.vy = Math.sin(p.angle) * speed;
    k.totalProgress = totalProgress;
    k.progress = ((totalProgress % 1) + 1) % 1;
    k.prevProgress = k.progress;
    k.lap = U.clamp(Math.floor(totalProgress) + 1, 1, RC.Config.LAPS);
  }
  function assignPositions(race) {
    RC.Race.standings(race).forEach(function (k, i) { k.position = i + 1; });
    race.position = race.player.position;
    race.lap = race.player.lap;
  }

  function demo(name) {
    state.unlockMessage = '';
    state.isDemo = true;   /* HUD menyembunyikan tombol sentuh di demo */
    if (name === 'cups') {
      state.screen = 'cups';
      state.race = null;
      state.selectedCup = 0;
      state.message = '12 piala · 24 trek · 16 kart · 36 item · 96 balapan karier';
      return state;
    }
    if (name === 'grid') {
      state.mode = 'single';
      state.race = RC.Race.createRace({
        trackId: RC.TRACKS[0].id, kartId: RC.KARTS[0].id,
        weather: 'cerah', seed: 424242
      });
      state.screen = 'grid';
      state.race.countdown = 3;
      assignPositions(state.race);
      return state;
    }
    if (name === 'pit') {
      state.mode = 'single';
      var pitRace = RC.Race.createRace({
        trackId: RC.TRACKS[0].id, kartId: RC.KARTS[0].id,
        weather: 'cerah', seed: 777
      });
      state.race = pitRace;
      var pit = pitRace.track.pit;
      pitRace.player.x = pit.x + pit.w / 2;
      pitRace.player.y = pit.y + pit.h / 2;
      pitRace.player.angle = pitRace.track.startAngle;
      pitRace.player.speed = 0;
      pitRace.player.wheels = { FL: 1, FR: 3, RL: 0, RR: 2 };
      pitRace.player.lean = RC.Physics.leanOf(pitRace.player).lean;
      pitRace.player.totalProgress = 1.02;
      pitRace.player.progress = 0.02;
      pitRace.player.prevProgress = 0.02;
      pitRace.player.lap = 2;
      var lanes = [-28, 26, -14, 30, -32, 12, 0];
      pitRace.karts.forEach(function (k, i) {
        if (k.isPlayer) return;
        place(pitRace, k, 1.02 + (4 - i) * 0.016, lanes[i % lanes.length], 240);
      });
      assignPositions(pitRace);
      pitRace.screen = 'race';
      RC.Race.startPit(pitRace);
      pitRace.pit.timer = 1.7;
      pitRace.pit.fixing = 'FR';
      pitRace.pit.positionAtStart = Math.max(1, pitRace.player.position - 2);
      pitRace.pit.positionsLost = 2;
      pitRace.time = 83.4;
      state.screen = 'pit';
      return state;
    }
    /* lean (cover): lap 2 di tikungan kanan-atas yang terbuka (di bawah
       banner, kiri panel kecepatan), roda kanan tingkat 3 hampir copot,
       kart miring ekstrem + percikan. Lawan DISEBAR renggang: pemimpin
       terlihat di depan kanan, tiga pengejar berjarak jelas di lurusan
       atas, sisanya menyebar di sisi kiri/bawah trek — bukan menumpuk. */
    state.mode = 'single';
    var race = RC.Race.createRace({
      trackId: RC.TRACKS[4].id, kartId: RC.KARTS[0].id,
      weather: 'cerah', seed: 20261222
    });
    state.race = race;
    race.screen = 'race';
    race.countdown = 0;
    race.time = 47.3;
    var base = 1.585;
    place(race, race.player, base, 8, 298);
    race.player.wheels = { FL: 0, FR: 3, RL: 1, RR: 2 };
    race.player.lean = RC.Physics.leanOf(race.player).lean;
    race.player.sparks = 1;
    race.player.steer = 1;
    race.player.drifting = true;
    race.player.drift = 1;
    race.player.driftDir = 1;
    /* Di bawah ambang boost: tanpa input drift lepas di frame pertama,
       dan charge >= 0.35 akan memunculkan label "Drift boost!" tepat
       di atas kart pemain, menutupi cover. */
    race.player.driftCharge = 0.32;
    race.player.item = 'roket';
    race.player.boostT = 0.9;
    var offsets = [0.050, -0.065, -0.125, -0.190, -0.315, -0.410, -0.510];
    var aiLanes = [24, -20, 24, -26, 18, 26, -10];
    var aiWheels = [
      { FL: 1, FR: 0, RL: 0, RR: 1 }, { FL: 2, FR: 1, RL: 1, RR: 0 },
      { FL: 0, FR: 2, RL: 0, RR: 2 }, { FL: 1, FR: 1, RL: 2, RR: 0 },
      { FL: 0, FR: 1, RL: 0, RR: 0 }, { FL: 0, FR: 0, RL: 1, RR: 0 },
      { FL: 2, FR: 0, RL: 0, RR: 1 }
    ];
    var ai = 0;
    race.karts.forEach(function (k) {
      if (k.isPlayer) return;
      place(race, k, base + offsets[ai], aiLanes[ai], 262 - ai * 7);
      k.wheels = aiWheels[ai];
      k.lean = RC.Physics.leanOf(k).lean;
      k.sparks = ai === 2 ? 0.7 : 0.25;
      ai++;
    });
    /* Kotak item + oli di lurusan atas belakang pemain (terlihat, tidak
       menimpa kart mana pun); roda copot menggelinding di infield
       kiri-bawah pemain, jauh dari bodi kartnya. */
    /* Kotak bawaan yang akan menimpa pemimpin/pengejar di lurusan atas
       disembunyikan; kotak lain tetap terlihat di trek bawah. */
    race.itemBoxes[0].taken = true;
    race.itemBoxes[0].timer = 99;
    race.itemBoxes[4].taken = true;
    race.itemBoxes[4].timer = 99;
    var oilP = RC.pointAt(race.track, base - 0.205);
    race.hazards.push({
      kind: 'oil', x: oilP.x - Math.sin(oilP.angle) * 40,
      y: oilP.y + Math.cos(oilP.angle) * 40,
      r: 22, t: 1, ttl: 14, owner: race.karts[1]
    });
    race.looseWheels.push({
      x: race.player.x - 98, y: race.player.y + 72,
      vx: 55, vy: 28, angle: 0.6, spin: 9, t: 0.8, hitCd: 0,
      owner: race.karts[2], color: race.karts[2].color, accent: race.karts[2].accent
    });
    /* Teks event digeser ke infield kiri-bawah pemain supaya tidak
       pernah menutupi kart pemain di cover. */
    race.events.push({
      id: ++race.eventSeq, type: 'lean-corner',
      x: race.player.x - 235, y: race.player.y + 118,
      text: 'Miring kanan = lebih cepat!',
      t: 0.35, ttl: 3, kartId: race.player.kartId, isPlayer: true
    });
    race.message = 'Lap 2/3 · Roda kanan hampir copot — miringnya justru lebih cepat!';
    race.messageT = 4;
    assignPositions(race);
    state.screen = 'race';
    return state;
  }

  RC.Run = {
    state: state,
    stats: state.stats,
    newGame: function () {
      state.screen = 'menu'; state.race = null; state.mode = 'single';
      state.selectedKart = 0; state.selectedTrack = 0;
      state.selectedCup = 0; state.selectedWeather = 0;
      state.careerIndex = 0; state.cupRaceIndex = 0;
      state.cupPoints = {}; state.playerCupPoints = 0;
      state.unlocked = {}; state.unlockMessage = ''; state.message = '';
      state.stats = freshStats();
      RC.Run.stats = state.stats;
      state.seen = { tracks: {}, karts: {}, weathers: {} };
      return state;
    },
    startRace: startRace,
    startCup: startCup,
    startCareer: startCareer,
    nextRace: nextRace,
    toMenu: toMenu,
    toCups: toCups,
    update: update,
    demo: demo,
    unlock: unlock,
    checkAchievements: checkAchievements,
    selectKart: function (i) {
      state.selectedKart = ((i % RC.KARTS.length) + RC.KARTS.length) % RC.KARTS.length;
      return RC.KARTS[state.selectedKart];
    },
    selectTrack: function (i) {
      state.selectedTrack = ((i % RC.TRACKS.length) + RC.TRACKS.length) % RC.TRACKS.length;
      return RC.TRACKS[state.selectedTrack];
    },
    selectCup: function (i) {
      state.selectedCup = ((i % RC.CUPS.length) + RC.CUPS.length) % RC.CUPS.length;
      return RC.CUPS[state.selectedCup];
    },
    selectWeather: function (i) {
      state.selectedWeather = ((i % 4) + 4) % 4;
      return RC.Config.WEATHERS[state.selectedWeather];
    }
  };
})();
