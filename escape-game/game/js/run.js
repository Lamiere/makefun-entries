// Keadaan permainan: kamar sekarang, jam, inventory, kemajuan rantai,
// hint yang hanya muncul setelah buntu, dan demo untuk screenshot.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  var state = null;

  function freshState() {
    return {
      screen: 'room',           // room | rooms | mirror | final | bebas
      roomId: 'kamar-13',
      clock: PUT.Clock.create(PUT.Config.startHour, 0),
      inv: PUT.Inventory.create(),
      solved: {},               // puzzleId -> true
      roomDone: {},             // roomId -> true
      achievements: [],         // id pencapaian terbuka
      message: '',
      warning: '',
      // Pelacak buntu untuk hint.
      secondsSinceProgress: 0,
      failsSinceProgress: 0,
      hintTier: 0,
      finalOpen: false,
      demoName: null
    };
  }

  function room() { return PUT.Rooms.byId(state.roomId); }
  function roomState() { return PUT.Rooms.stateAt(room(), state.clock.hour); }

  function unlock(id) {
    if (state.achievements.indexOf(id) < 0) state.achievements.push(id);
  }

  function progress() {
    state.secondsSinceProgress = 0;
    state.failsSinceProgress = 0;
    state.hintTier = 0;
  }
  function fail(msg) {
    state.failsSinceProgress++;
    state.message = msg;
    return { ok: false, message: msg };
  }

  // Puzzle berikutnya dalam rantai kamar sekarang.
  function nextPuzzle() {
    var list = PUT.Data.puzzlesOfRoom(state.roomId);
    for (var i = 0; i < list.length; i++) {
      if (!state.solved[list[i].id]) return list[i];
    }
    return null;
  }

  function solve(p) {
    state.solved[p.id] = true;
    if (p.givesItem) PUT.Inventory.give(state.inv, p.givesItem);
    if (p.givesClue) PUT.Inventory.addClue(state.inv, p.givesClue);
    progress();
    if (p.kind === 'pintu') {
      state.roomDone[state.roomId] = true;
      unlock('pencapaian-10');
      // Membaca clue deduksi kamar ini bila ada.
      PUT.Data.finalLock.clues.forEach(function (c) {
        if (c.roomId === state.roomId) PUT.Inventory.readDeduction(state.inv, c.id);
      });
    }
    state.message = 'Berhasil: ' + p.title;
    return { ok: true, puzzle: p, message: state.message };
  }

  // Satu aksi pemain pada puzzle berikutnya. action:
  // {type:'interact'} untuk bayangan/ambil/radio/hantu/cermin/laci/catatan/pintu,
  // {type:'keypad', code}, {type:'dial', value}, {type:'use'} untuk pakai/kunci.
  function act(action) {
    var p = nextPuzzle();
    if (!p) return fail('Kamar ini sudah bebas.');
    var hour = state.clock.hour;
    if (p.hour !== null && p.hour !== hour) {
      return fail('Tidak terjadi apa-apa. Ruangan ini berubah mengikuti jam.');
    }
    if (p.needsItem && !PUT.Inventory.has(state.inv, p.needsItem)) {
      var need = PUT.Data.itemById(p.needsItem);
      return fail('Butuh ' + (need ? need.name : 'benda') + ' dulu.');
    }
    if (p.kind === 'keypad' && !PUT.Inventory.tryKeypad(room(), action.code)) {
      return fail('Keypad berbunyi salah. Dengarkan radio pada jam siarannya.');
    }
    if (p.kind === 'dial' && !PUT.Inventory.tryDial(room(), action.value)) {
      return fail('Dial tidak bergerak. Angka clue-nya belum tepat.');
    }
    if (p.kind === 'ambil') {
      var item = PUT.Data.itemById(p.givesItem);
      var took = PUT.Inventory.take(state.inv, item, hour);
      if (!took.ok) return fail('Benda itu tidak ada di jam ini.');
    }
    return solve(p);
  }

  function turnClock(delta) {
    PUT.Clock.turn(state.clock, delta);
    var rs = roomState();
    state.message = 'Jam ' + PUT.Clock.label(state.clock) + ' — ' +
      (rs.ghostHere ? rs.ghostName + ' ada di sini.' :
       rs.radioOn ? 'Radio menyiarkan angka.' :
       rs.shadowPointsClue ? 'Bayangan jarum menunjuk sesuatu.' :
       rs.drawerOpen ? 'Laci berderit terbuka.' : 'Ruangan berubah.');
    if (state.clock.turns >= 24) unlock('pencapaian-39');
    return rs;
  }

  // Hint hanya setelah buntu: 45 detik atau 8 aksi gagal tanpa kemajuan.
  function hint() {
    var stalled = state.secondsSinceProgress >= PUT.Config.hintStallSeconds ||
      state.failsSinceProgress >= PUT.Config.hintStallFails;
    if (!stalled) return null;
    var p = nextPuzzle();
    if (!p) return null;
    var tier = Math.min(state.hintTier, PUT.Config.hintTiers - 1);
    state.hintTier++;
    unlock('pencapaian-14');
    return p.hints[tier];
  }

  function tick(dt) {
    state.secondsSinceProgress += dt;
  }

  // Kunci terakhir di kamar 13: putar jam ke jam kematian hasil deduksi.
  function tryFinalLock() {
    var r = PUT.Data.finalLock.tryOpen(
      state.clock.hour, state.clock.minute, state.inv.readDeduction);
    if (r.open) {
      state.finalOpen = true;
      state.screen = 'bebas';
      unlock('pencapaian-18');
      unlock('pencapaian-19');
      unlock('pencapaian-47');
      state.message = 'Jam berhenti di 03:00. Pintu losmen terbuka. Fajar.';
    } else if (r.reason === 'clue-belum-lengkap') {
      state.message = 'Kunci terakhir menolak tebakan. Baca lima clue deduksi dulu.';
    } else {
      state.message = 'Jam terkunci. Itu bukan jam kematiannya.';
    }
    return r;
  }

  function startRoom(roomId) {
    state.roomId = roomId;
    state.screen = 'room';
    progress();
    state.message = PUT.Rooms.byId(roomId).name + '. Jam ' + PUT.Clock.label(state.clock) + '.';
  }

  // Demo untuk screenshot: keadaan padat yang langsung terbaca.
  function demo(name) {
    state = freshState();
    state.demoName = name;
    if (name === 'room') {
      // Cover: kamar 13 jam 03:00, hantu pemilik ada, radio bersiaran,
      // inventory terisi sebagian, tiga kunci terlihat.
      state.roomId = 'kamar-13';
      state.clock = PUT.Clock.create(3, 0);
      state.screen = 'room';
      var items = PUT.Data.items.filter(function (it) { return it.roomId === 'kamar-13'; });
      items.slice(0, 4).forEach(function (it) { PUT.Inventory.give(state.inv, it.id); });
      PUT.Data.clues.filter(function (c) { return c.roomId === 'kamar-13'; })
        .forEach(function (c) { PUT.Inventory.addClue(state.inv, c.id); });
      // Langkah awal rantai sudah selesai agar kunci-kunci terlihat aktif.
      var list = PUT.Data.puzzlesOfRoom('kamar-13');
      list.slice(0, 3).forEach(function (p) { state.solved[p.id] = true; });
      state.message = 'Kamar 13, jam 03:00. Radio menyiarkan angka. Seseorang berdiri di cermin.';
    } else if (name === 'rooms') {
      state.screen = 'rooms';
      state.clock = PUT.Clock.create(23, 0);
      state.roomDone['kamar-1'] = true;
      state.roomDone['kamar-2'] = true;
      state.message = 'Dua belas kamar Losmen Melati. Dua sudah bebas.';
    } else if (name === 'mirror') {
      state.roomId = 'kamar-3';
      state.clock = PUT.Clock.create(23, 0);
      state.screen = 'mirror';
      var mi = PUT.Data.items.filter(function (it) { return it.roomId === 'kamar-3'; });
      mi.slice(0, 3).forEach(function (it) { PUT.Inventory.give(state.inv, it.id); });
      state.message = 'Cermin memantulkan kamar ini pada jam lain.';
    } else if (name === 'final') {
      state.roomId = 'kamar-13';
      state.clock = PUT.Clock.create(2, 58);
      state.screen = 'final';
      PUT.Data.finalLock.clues.forEach(function (c) {
        PUT.Inventory.readDeduction(state.inv, c.id);
      });
      var fi = PUT.Data.items.filter(function (it) { return it.roomId === 'kamar-13'; });
      fi.forEach(function (it) { PUT.Inventory.give(state.inv, it.id); });
      state.message = 'Lima clue terbaca. Putar jam ke jam kematiannya.';
    }
    return state;
  }

  state = freshState();

  PUT.Run = {
    get state() { return state; },
    room: room,
    roomState: roomState,
    nextPuzzle: nextPuzzle,
    act: act,
    turnClock: turnClock,
    hint: hint,
    tick: tick,
    tryFinalLock: tryFinalLock,
    startRoom: startRoom,
    demo: demo,
    reset: function () { state = freshState(); return state; },
    // Tiga kunci yang selalu terlihat di ruangan.
    locksVisible: function () {
      var p = nextPuzzle();
      return PUT.Config.lockKinds.map(function (kind) {
        return { kind: kind, active: !!p && p.kind === kind.replace('kunci-fisik', 'kunci') };
      });
    },
    progressOfRoom: function (roomId) {
      var list = PUT.Data.puzzlesOfRoom(roomId);
      var done = list.filter(function (p) { return state.solved[p.id]; }).length;
      return { done: done, total: list.length };
    }
  };
})();
