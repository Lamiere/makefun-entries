// Bagan Terakhir — lemparan, menunggu, dan membaca pola gigitan.
// Inti rasa game: kedalaman pita vs umpan vs cahaya lampu menentukan siapa
// yang menyambar; pola ketukan menentukan kapan harus menyentak (reel).
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  // Skor kecocokan satu spesies dengan kondisi umpan saat ini.
  BT.castScore = function (state, sp) {
    var spot = BT.SPOTS[state.spotIdx];
    var bait = BT.baitOf(state);
    var hookFrac = BT.clamp(state.hookDepth / spot.depth + bait.depthBias, 0, 1);
    var bandFrac = BT.CONFIG.BAND_FRAC[sp.depthBand];
    var d = hookFrac - bandFrac;
    var depthMatch = Math.exp(-(d * d) / (2 * 0.17 * 0.17)) + 0.015;
    var baitMatch = bait.attracts.indexOf(sp.family) >= 0 ? 2.3 : 0.5;
    // Cahaya lampu bagan menarik ikan pita atas-tengah; ikan dasar menjauh.
    var lamp = [1.25, 1.55, 1.5, 1.0, 0.75][sp.depthBand];
    // Arus kuat menguntungkan ikan pelagis pita atas.
    var current = 1 + spot.current * (sp.depthBand <= 1 ? 0.7 : -0.25);
    var rarityW = Math.pow(1 - sp.rarity, 1.6) *
      (1 + sp.rarity * (state.event.effect.rareBoost * 5 + bait.rarePull * 3 + spot.bonus * 2));
    return depthMatch * baitMatch * lamp * current * rarityW;
  };

  BT.pickSpecies = function (state) {
    var total = 0, scores = new Array(BT.SPECIES.length), i;
    for (i = 0; i < BT.SPECIES.length; i++) {
      scores[i] = BT.castScore(state, BT.SPECIES[i]);
      total += scores[i];
    }
    var roll = state.rand() * total;
    for (i = 0; i < BT.SPECIES.length; i++) {
      roll -= scores[i];
      if (roll <= 0) return BT.SPECIES[i];
    }
    return BT.SPECIES[BT.SPECIES.length - 1];
  };

  // Rata-rata skor = seberapa "hidup" titik umpan; menentukan laju sambaran.
  function biteRate(state) {
    var sum = 0;
    for (var i = 0; i < BT.SPECIES.length; i++) sum += BT.castScore(state, BT.SPECIES[i]);
    var avg = sum / BT.SPECIES.length;
    var bait = BT.baitOf(state);
    var rate = (0.05 + avg * 0.34) * bait.power * state.event.effect.biteRate;
    // Ikan berkumpul di bawah lampu: makin lama menunggu, makin ramai.
    rate *= 1 + Math.min(state.waitT, 30) / 30;
    return BT.clamp(rate, 0.03, 0.5);
  }

  var BITE_PATTERNS = {
    tap:    { taps: [{ t: 0.5, s: 0.7 }], window: [0.5, 1.2],
              hint: 'Satu ketukan — sentak sekarang!' },
    double: { taps: [{ t: 0.45, s: 0.5 }, { t: 1.05, s: 0.9 }], window: [1.05, 1.7],
              hint: 'Ketukan ganda — tunggu ketukan kedua…' },
    drag:   { taps: [{ t: 0.4, s: 0.45 }, { t: 0.75, s: 0.6 }, { t: 1.1, s: 0.85 }],
              window: [1.1, 2.0], hint: 'Tarikan pelan makin mantap — sentak saat berat!' },
    still:  { taps: [{ t: 0.6, s: 0.3 }], window: [1.9, 2.9],
              hint: 'Sentuhan sangat halus… jangan buru-buru.' },
    surge:  { taps: [{ t: 0.35, s: 1 }], window: [0.35, 0.95],
              hint: 'Sambaran keras! Sentak cepat!' }
  };
  BT.BITE_PATTERNS = BITE_PATTERNS;

  function rollForm(state) {
    var bait = BT.baitOf(state);
    var babon = 0.07 + state.event.effect.rareBoost * 0.09 +
      BT.SPOTS[state.spotIdx].bonus * 0.22 + bait.rarePull * 0.4;
    var r = state.rand();
    if (r < babon) return 2;
    if (r < babon + 0.34) return 0;
    return 1;
  }

  BT.beginBite = function (state) {
    var sp = BT.pickSpecies(state);
    var formIdx = rollForm(state);
    var form = BT.speciesForm(sp, formIdx);
    var pattern = BITE_PATTERNS[sp.bite];
    state.fish = {
      species: sp, formIdx: formIdx,
      weight: +(form.weight * (0.85 + state.rand() * 0.3)).toFixed(2),
      value: Math.round(form.value * (0.9 + state.rand() * 0.2)),
      mode: 'calm', stamina: 100, dist: 0,
      biteTaps: pattern.taps
    };
    state.phase = 'bite';
    state.biteT = 0;
    state.biteWindow = pattern.window;
    state.biteHint = pattern.hint;
    BT.queueSfx(state, 'bite');
  };

  function endToAim(state, msg, sfx) {
    state.fish = null;
    state.phase = 'aim';
    state.tension = 0;
    state.lineOut = 0;
    if (msg) BT.setMessage(state, msg, 3);
    if (sfx) BT.queueSfx(state, sfx);
  }
  BT.endToAim = endToAim;

  // Petunjuk menunggu untuk HUD: memberi tahu apakah titik umpan "hidup"
  // tanpa membocorkan angka peluang mentah.
  BT.waitHint = function (state) {
    var rate = biteRate(state);
    if (rate > 0.3) return 'Air di bawah lampu ramai — siap-siap!';
    if (rate > 0.18) return 'Ada gerakan di sekitar umpan…';
    if (rate > 0.1) return 'Sepi. Coba geser kedalaman atau ganti umpan.';
    return 'Sangat sepi di sini. Pindah spot atau kedalaman lain?';
  };

  // Menangani fase sinking / waiting / bite. input.reelEdge disiapkan run.js.
  BT.castStep = function (state, dt, input) {
    if (state.phase === 'sinking') {
      state.hookDepth = Math.min(state.targetDepth,
        state.hookDepth + BT.CONFIG.SINK_SPEED * dt);
      state.lineOut = state.hookDepth * 1.15;
      if (state.hookDepth >= state.targetDepth) {
        state.phase = 'waiting';
        state.waitT = 0;
        BT.queueSfx(state, 'splash');
      }
      return;
    }

    if (state.phase === 'waiting') {
      state.waitT += dt;
      // Tarik umpan pulang sebelum disambar (reel) — ganti kedalaman/umpan.
      if (input.reelEdge) { endToAim(state, 'Umpan ditarik pulang.', null); return; }
      if (state.rand() < biteRate(state) * dt) BT.beginBite(state);
      return;
    }

    if (state.phase === 'bite') {
      state.biteT += dt;
      var win = state.biteWindow;
      if (input.reelEdge) {
        if (state.biteT >= win[0] && state.biteT <= win[1]) {
          BT.beginFight(state);
        } else if (state.biteT < win[0]) {
          endToAim(state, 'Terlalu cepat — ikan kaget dan kabur.', 'deny');
        } else {
          endToAim(state, 'Terlambat menyentak — umpan lepas.', 'deny');
        }
        return;
      }
      if (state.biteT > win[1] + 0.25) {
        endToAim(state, 'Ikan mencicipi lalu pergi. Coba lagi.', null);
      }
    }
  };
})();
