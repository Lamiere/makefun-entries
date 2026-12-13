// Bagan Terakhir — bootstrap canvas, input keyboard/mouse, loop utama,
// dan state demo deterministik untuk screenshot (?demo=catch|log|shop|dawn).
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  // ---- Demo: keadaan kaya & stabil, timer berhenti, air tetap beranimasi ----
  function fillCatches(state, count, sold) {
    var rand = BT.rng(4242 + count);
    for (var i = 0; i < count; i++) {
      var sp = BT.SPECIES[Math.floor(rand() * BT.SPECIES.length)];
      var formIdx = rand() < 0.12 ? 2 : (rand() < 0.35 ? 0 : 1);
      var form = BT.speciesForm(sp, formIdx);
      var weight = +(form.weight * (0.85 + rand() * 0.3)).toFixed(2);
      var value = Math.round(form.value * (0.9 + rand() * 0.2));
      state.catches.push({ speciesId: sp.id, formIdx: formIdx,
                           weight: weight, value: value, sold: !!sold });
      state.totals.count += 1;
      state.totals.weight = +(state.totals.weight + weight).toFixed(2);
      state.totals.value += value;
      state.collection[sp.id] = (state.collection[sp.id] || 0) + 1;
    }
  }
  function eventById(id) {
    for (var i = 0; i < BT.EVENTS.length; i++) if (BT.EVENTS[i].id === id) return BT.EVENTS[i];
    return BT.EVENTS[0];
  }

  BT.demoState = function (kind) {
    var state = BT.newRun(777);
    state.demo = kind;
    if (kind === 'catch') {
      state.phase = 'fight';
      state.gearTier = 5;
      state.coins = 640;
      state.spotIdx = 16;              // Bangkai Kapal · Tengah
      state.baitIdx = 9;               // Udang Hidup Premium
      state.event = eventById('plankton');
      state.timeLeft = 152;
      state.clockLabel = 'Tengah Malam';
      state.hookDepth = 16;
      state.hookX = 0.7;
      state.tension = 72;
      fillCatches(state, 14, false);
      var sp = BT.SPECIES[83];         // Kakap Merah
      var form = BT.speciesForm(sp, 2);
      state.fish = {
        species: sp, formIdx: 2,
        weight: +(form.weight * 1.08).toFixed(2),
        value: Math.round(form.value * 1.05),
        mode: 'fighting', stamina: 46, dist: 8.5,
        biteTaps: BT.BITE_PATTERNS.drag.taps
      };
      state.lineOut = 8.5;
      BT.setMessage(state, 'Kakap babon melawan! Lepas Space sebelum tali putus!', 99);
    } else if (kind === 'log') {
      state.phase = 'log';
      state.returnPhase = 'aim';
      state.coins = 1230;
      state.gearTier = 4;
      state.event = eventById('bulan-sabit');
      state.timeLeft = 168;
      state.clockLabel = 'Senja';
      // ~70 spesies terkumpul dari 84 tangkapan deterministik.
      var rand = BT.rng(9911);
      var ids = [];
      while (ids.length < 70) {
        var id = Math.floor(rand() * 120);
        if (ids.indexOf(id) < 0) ids.push(id);
      }
      ids.forEach(function (id, i) {
        var sp2 = BT.SPECIES[id];
        var formIdx = i % 9 === 0 ? 2 : (i % 3 === 0 ? 0 : 1);
        var f = BT.speciesForm(sp2, formIdx);
        state.catches.push({ speciesId: id, formIdx: formIdx,
                             weight: f.weight, value: f.value, sold: i < 40 });
        state.totals.count += 1;
        state.totals.weight = +(state.totals.weight + f.weight).toFixed(2);
        state.totals.value += f.value;
        state.collection[id] = (state.collection[id] || 0) + 1;
      });
      fillCatches(state, 14, false);
      BT.setMessage(state, 'Buku catatan nelayan — 120 spesies menunggu.', 99);
    } else if (kind === 'shop') {
      state.phase = 'shop';
      state.returnPhase = 'aim';
      state.coins = 8450;
      state.gearTier = 4;
      state.baitIdx = 9;               // Udang Hidup Premium
      state.shopIdx = 1;               // baris gear tersorot
      state.event = eventById('pasang-naik');
      state.timeLeft = 141;
      state.clockLabel = 'Tengah Malam';
      fillCatches(state, 6, false);
      BT.setMessage(state, 'Toko dermaga — jual tangkapan, naikkan gear.', 99);
    } else if (kind === 'dawn') {
      state.coins = 310;
      state.gearTier = 6;
      state.event = eventById('hening-total');
      state.timeLeft = 0;
      state.clockLabel = 'Fajar';
      fillCatches(state, 23, false);
      BT.goDawn(state);
      state.demo = 'dawn';
    }
    return state;
  };

  // ---- Bootstrap ----
  var canvas = document.getElementById('game');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'game';
    document.body.appendChild(canvas);
  }
  canvas.width = BT.CONFIG.W;
  canvas.height = BT.CONFIG.H;
  var ctx = canvas.getContext('2d');

  var params = new URLSearchParams(location.search);
  var demo = params.get('demo');
  var seed = parseInt(params.get('seed'), 10) || 20261213;
  var state = demo ? BT.demoState(demo) : BT.newRun(seed);
  BT.state = state; // memudahkan inspeksi & screenshot tooling

  // ---- Input ----
  var held = {};
  var edge = { cast: false, confirm: false, toggleLog: false,
               toggleShop: false, spotDelta: 0, baitIdx: -1 };
  var mouseHeld = false;

  window.addEventListener('keydown', function (e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) {
      e.preventDefault();
    }
    held[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'Space') edge.cast = true;
    else if (e.code === 'Enter') edge.confirm = true;
    else if (e.code === 'KeyM') edge.toggleLog = true;
    else if (e.code === 'KeyS' || e.code === 'KeyB') edge.toggleShop = true;
    else if (e.code === 'ArrowLeft') edge.spotDelta = -1;
    else if (e.code === 'ArrowRight') edge.spotDelta = 1;
    else if (e.code === 'Escape') {
      if (state.phase === 'log') edge.toggleLog = true;
      else if (state.phase === 'shop') edge.toggleShop = true;
    } else if (/^Digit[1-5]$/.test(e.code)) {
      var tier = parseInt(e.code.slice(5), 10); // 1..5 = tier umpan jenis saat ini
      edge.baitIdx = Math.floor(state.baitIdx / 6) * 6 + (tier - 1);
    }
  });
  window.addEventListener('keyup', function (e) { held[e.code] = false; });
  // Alt-tab saat menahan Space tidak boleh membuat reel nyangkut selamanya.
  window.addEventListener('blur', function () { held = {}; mouseHeld = false; });
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    mouseHeld = true;
    edge.cast = true;
  });
  window.addEventListener('pointerup', function () { mouseHeld = false; });
  canvas.addEventListener('pointerleave', function () { mouseHeld = false; });

  // ---- Loop ----
  var last = performance.now();
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var input = {
      cast: edge.cast,
      reelHeld: !!held.Space || mouseHeld,
      depthDelta: (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0),
      baitIdx: edge.baitIdx,
      spotDelta: edge.spotDelta,
      toggleLog: edge.toggleLog,
      toggleShop: edge.toggleShop,
      confirm: edge.confirm
    };
    edge = { cast: false, confirm: false, toggleLog: false,
             toggleShop: false, spotDelta: 0, baitIdx: -1 };
    BT.tick(state, dt, input);
    while (state.sfxQueue.length) {
      var name = state.sfxQueue.shift();
      if (typeof BT.sfx === 'function') BT.sfx(name);
    }
    if (typeof BT.draw === 'function') BT.draw(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
