// Bagan Terakhir — state satu malam & orkestrasi fase permainan.
// BT.newRun(seed) membuat state; BT.tick(state, dt, input) memajukannya.
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  BT.newRun = function (seed) {
    var rand = BT.rng(seed || 20261213);
    var baitStock = new Array(BT.BAITS.length).fill(0);
    baitStock[0] = 10;  // Cacing Tanah Biasa
    baitStock[6] = 6;   // Udang Hidup Biasa
    baitStock[18] = 6;  // Ikan Rucah Biasa
    baitStock[42] = 8;  // Pelet Udang Biasa
    return {
      phase: 'menu',
      seed: seed || 20261213,
      rand: rand,
      t: 0,
      timeLeft: BT.CONFIG.NIGHT_SECONDS,
      clockLabel: 'Senja',
      event: BT.EVENTS[Math.floor(rand() * 28)],
      eventT: BT.CONFIG.EVENT_SECONDS,
      spotIdx: 1,               // Ujung Bagan · Tengah
      baitIdx: 6,               // Udang Hidup Biasa
      baitStock: baitStock,
      gearTier: 1,
      coins: BT.CONFIG.START_COINS,
      hookDepth: 7,
      targetDepth: 7,
      hookX: 0.68,
      tension: 0,
      lineOut: 0,
      fish: null,
      catches: [],
      totals: { count: 0, weight: 0, value: 0 },
      collection: {},
      message: 'Malam terakhir di bagan. Tekan Space untuk mulai memancing.',
      messageT: 6,
      demo: null,
      sfxQueue: [],
      // internal
      prevReel: false, prevDepthDir: 0,
      waitT: 0, biteT: 0, biteWindow: [0, 0], biteHint: '',
      modeT: 0, overT: 0, landedT: 0, lastCatch: null,
      shopIdx: 0, logScroll: 0, returnPhase: 'aim', dawnSummary: null
    };
  };

  // Progres malam 0 (senja) .. 1 (fajar) untuk gradasi langit & posisi bulan.
  BT.nightProgress = function (state) {
    return BT.clamp(1 - state.timeLeft / BT.CONFIG.NIGHT_SECONDS, 0, 1);
  };

  function clockLabel(state) {
    var frac = state.timeLeft / BT.CONFIG.NIGHT_SECONDS;
    return frac > 0.66 ? 'Senja' : (frac > 0.33 ? 'Tengah Malam' : 'Fajar');
  }

  function rotateEvent(state) {
    var next = state.event;
    while (next === state.event) {
      next = BT.EVENTS[Math.floor(state.rand() * BT.EVENTS.length)];
    }
    state.event = next;
    state.eventT = BT.CONFIG.EVENT_SECONDS;
    BT.setMessage(state, next.name + ' — ' + next.desc, 4.5);
  }

  function goDawn(state) {
    var earned = BT.sellAll(state);
    var best = null;
    state.catches.forEach(function (c) { if (!best || c.value > best.value) best = c; });
    state.dawnSummary = {
      count: state.totals.count,
      weight: state.totals.weight,
      value: state.totals.value,
      earned: earned,
      coins: state.coins,
      speciesFound: Object.keys(state.collection).length,
      best: best ? { species: BT.SPECIES[best.speciesId], formIdx: best.formIdx,
                     weight: best.weight, value: best.value } : null
    };
    state.fish = null;
    state.phase = 'dawn';
    state.tension = 0;
    BT.setMessage(state, 'Fajar tiba. Semua tangkapan terjual di dermaga.', 6);
    BT.queueSfx(state, 'dawn');
  }
  BT.goDawn = goDawn;

  function tryCast(state) {
    var bait = BT.baitOf(state);
    if ((state.baitStock[state.baitIdx] || 0) <= 0) {
      BT.setMessage(state, bait.name + ' habis! Beli di toko (S) atau ganti umpan (1-5).', 3.5);
      BT.queueSfx(state, 'deny');
      return;
    }
    state.baitStock[state.baitIdx] -= 1;
    state.targetDepth = state.hookDepth;
    state.hookDepth = 0.2;
    state.hookX = 0.56 + state.rand() * 0.26;
    state.phase = 'sinking';
    BT.queueSfx(state, 'cast');
  }

  BT.tick = function (state, dt, input) {
    input = input || {};
    state.t += dt; // animasi air selalu jalan, termasuk demo & overlay
    if (state.messageT > 0) state.messageT -= dt;
    input.reelEdge = !!input.reelHeld && !state.prevReel;
    var depthDir = input.depthDelta > 0 ? 1 : (input.depthDelta < 0 ? -1 : 0);
    var depthEdge = depthDir !== 0 && depthDir !== state.prevDepthDir ? depthDir : 0;

    // Demo screenshot: dunia membeku kecuali air; Space/Enter keluar ke permainan.
    if (state.demo) {
      if (input.cast || input.confirm) {
        var wasDawn = state.demo === 'dawn';
        Object.assign(state, BT.newRun(state.seed + 1));
        state.phase = 'aim';
        if (wasDawn) BT.setMessage(state, 'Malam baru di bagan. Selamat memancing!', 4);
      }
      state.prevReel = !!input.reelHeld;
      state.prevDepthDir = depthDir;
      return;
    }

    var timed = ['aim', 'sinking', 'waiting', 'bite', 'fight', 'landed']
      .indexOf(state.phase) >= 0;
    if (timed) {
      state.timeLeft -= dt;
      state.eventT -= dt;
      if (state.eventT <= 0) rotateEvent(state);
      state.clockLabel = clockLabel(state);
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        goDawn(state);
        state.prevReel = !!input.reelHeld;
        state.prevDepthDir = depthDir;
        return;
      }
    }

    switch (state.phase) {
      case 'menu':
        if (input.cast || input.confirm) {
          state.phase = 'aim';
          BT.setMessage(state, '↑↓ atur kedalaman · ←→ pindah spot · Space lempar umpan.', 5);
        }
        break;

      case 'aim': {
        var spot = BT.SPOTS[state.spotIdx];
        if (depthDir !== 0) {
          state.hookDepth = BT.clamp(
            state.hookDepth + depthDir * BT.CONFIG.DEPTH_SPEED * dt,
            BT.CONFIG.MIN_DEPTH, spot.depth);
        }
        if (input.spotDelta) {
          state.spotIdx = (state.spotIdx + input.spotDelta + BT.SPOTS.length) % BT.SPOTS.length;
          var ns = BT.SPOTS[state.spotIdx];
          state.hookDepth = BT.clamp(state.hookDepth, BT.CONFIG.MIN_DEPTH, ns.depth);
          BT.setMessage(state, ns.name + ' — dalam ' + ns.depth + ' m. ' + ns.note + '.', 3);
          BT.queueSfx(state, 'move');
        }
        if (input.baitIdx != null && input.baitIdx >= 0 && input.baitIdx !== state.baitIdx) {
          state.baitIdx = input.baitIdx;
          var b = BT.baitOf(state);
          BT.setMessage(state, 'Umpan: ' + b.name + ' (stok ' +
            (state.baitStock[state.baitIdx] || 0) + ').', 2.5);
        }
        if (input.toggleLog) { state.returnPhase = 'aim'; state.phase = 'log'; }
        else if (input.toggleShop) { state.returnPhase = 'aim'; state.phase = 'shop'; state.shopIdx = 0; }
        else if (input.cast) tryCast(state);
        break;
      }

      case 'sinking':
      case 'waiting':
      case 'bite':
        BT.castStep(state, dt, input);
        break;

      case 'fight':
        BT.fightStep(state, dt, input);
        break;

      case 'landed':
        state.landedT -= dt;
        if (state.landedT <= 0 || input.cast || input.confirm) state.phase = 'aim';
        break;

      case 'log':
        if (depthEdge) {
          state.logScroll = BT.clamp(state.logScroll + depthEdge * 4, 0, 112);
        }
        if (input.toggleLog || input.confirm) state.phase = state.returnPhase;
        break;

      case 'shop': {
        var items = BT.shopItems(state);
        if (depthEdge) {
          state.shopIdx = (state.shopIdx + depthEdge + items.length) % items.length;
          BT.queueSfx(state, 'move');
        }
        if (input.spotDelta) { // ganti jenis umpan yang ditampilkan
          var base = (Math.floor(state.baitIdx / 6) + input.spotDelta + 8) % 8;
          state.baitIdx = base * 6 + (state.baitIdx % 6);
          BT.queueSfx(state, 'move');
        }
        if (input.baitIdx != null && input.baitIdx >= 0) state.baitIdx = input.baitIdx;
        if (input.confirm) {
          var item = items[state.shopIdx];
          if (item.kind === 'sell') {
            var got = BT.sellAll(state);
            BT.setMessage(state, got > 0
              ? 'Terjual! +' + BT.fmtCoins(got) + ' koin. Saldo ' + BT.fmtCoins(state.coins) + '.'
              : 'Keranjang kosong — belum ada yang dijual.', 3.5);
            if (!got) BT.queueSfx(state, 'deny');
          } else if (item.kind === 'gear') BT.buyGear(state);
          else BT.buyBait(state, item.baitIdx);
        }
        if (input.toggleShop) state.phase = state.returnPhase;
        break;
      }

      case 'dawn':
        if (input.confirm || input.cast) {
          Object.assign(state, BT.newRun(state.seed + 1));
          state.phase = 'aim';
          BT.setMessage(state, 'Malam baru di bagan. Selamat memancing!', 4);
        }
        break;
    }

    state.prevReel = !!input.reelHeld;
    state.prevDepthDir = depthDir;
  };
})();
