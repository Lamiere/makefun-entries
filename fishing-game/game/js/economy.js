// Bagan Terakhir — ekonomi: 48 umpan (8 jenis x 6 tier), 12 tier gear, toko.
// Umpan habis 1 per lemparan; hasil tangkapan jadi koin hanya saat dijual.
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  var BAIT_BASES = [
    { name: 'Cacing Tanah', price: 3, depthBias: 0.1,
      attracts: ['Belanak', 'Baronang', 'Bawal', 'Kerapu'] },
    { name: 'Udang Hidup', price: 6, depthBias: 0,
      attracts: ['Kakap', 'Kuwe', 'Ekor Kuning', 'Baronang', 'Cumi'] },
    { name: 'Cumi Potong', price: 5, depthBias: 0.05,
      attracts: ['Kerapu', 'Kakap', 'Pari', 'Layur'] },
    { name: 'Ikan Rucah', price: 4, depthBias: -0.05,
      attracts: ['Tongkol', 'Tenggiri', 'Kuwe', 'Kembung', 'Selar'] },
    { name: 'Kepiting Kecil', price: 7, depthBias: 0.15,
      attracts: ['Kerapu', 'Pari', 'Kakap', 'Bawal'] },
    { name: 'Jig Metal', price: 8, depthBias: -0.1,
      attracts: ['Tongkol', 'Tenggiri', 'Kuwe', 'Layur', 'Ekor Kuning'] },
    { name: 'Umpan Karet', price: 6, depthBias: 0,
      attracts: ['Selar', 'Kembung', 'Tembang', 'Cumi', 'Baronang'] },
    { name: 'Pelet Udang', price: 2, depthBias: 0.05,
      attracts: ['Tembang', 'Belanak', 'Selar', 'Kembung', 'Baronang'] }
  ];
  var BAIT_TIERS = [
    { suffix: 'Biasa', mult: 1 }, { suffix: 'Segar', mult: 2.2 },
    { suffix: 'Pilihan', mult: 4.5 }, { suffix: 'Premium', mult: 9 },
    { suffix: 'Emas', mult: 18 }, { suffix: 'Legendaris', mult: 36 }
  ];

  BT.BAITS = [];
  BAIT_BASES.forEach(function (base, bi) {
    BAIT_TIERS.forEach(function (tier, ti) {
      BT.BAITS.push({
        id: bi * 6 + ti,
        name: base.name + ' ' + tier.suffix,
        base: base.name,
        tier: ti + 1,
        price: Math.round(base.price * tier.mult), // per pak isi BT.CONFIG.BAIT_PACK
        attracts: base.attracts.slice(),
        depthBias: base.depthBias,
        // Tier tinggi: sambaran lebih cepat & ikan langka lebih berani.
        power: 1 + ti * 0.22,
        rarePull: ti * 0.07
      });
    });
  });

  var GEAR_NAMES = [
    'Joran Bambu Kampung', 'Bambu Petung Pilihan', 'Joran Fiber Pemula',
    'Fiber Karbon Campuran', 'Joran Karbon Ringan', 'Karbon Ultra-Light',
    'Joran Bagan Pro', 'Karbon High-Modulus', 'Joran Tuna Mini',
    'Karbon Toray Kelas Atas', 'Joran Legenda Nelayan', 'Bagan Terakhir — Pusaka'
  ];
  var GEAR_PRICES = [0, 150, 320, 600, 1050, 1700, 2600, 3900, 5600, 8000, 11500, 16000];

  BT.GEAR = GEAR_NAMES.map(function (name, i) {
    return {
      tier: i + 1,
      name: name,
      price: GEAR_PRICES[i],
      maxTension: 62 + i * 7,              // 62 .. 139
      lineStrength: 8 + i * 4,             // detik ekstra sebelum tali putus di zona merah
      reelSpeed: +(1.9 + i * 0.24).toFixed(2) // m/detik
    };
  });

  BT.gearOf = function (state) { return BT.GEAR[state.gearTier - 1]; };
  BT.baitOf = function (state) { return BT.BAITS[state.baitIdx]; };

  // Jual semua isi keranjang; mengembalikan total koin yang didapat.
  BT.sellAll = function (state) {
    var total = 0;
    state.catches.forEach(function (c) { if (!c.sold) { total += c.value; c.sold = true; } });
    if (total > 0) {
      state.coins += total;
      BT.queueSfx(state, 'coin');
    }
    return total;
  };
  BT.unsoldValue = function (state) {
    var total = 0;
    state.catches.forEach(function (c) { if (!c.sold) total += c.value; });
    return total;
  };

  BT.buyGear = function (state) {
    if (state.gearTier >= BT.GEAR.length) {
      BT.setMessage(state, 'Gear sudah tingkat tertinggi: ' + BT.GEAR[11].name + '.', 3);
      BT.queueSfx(state, 'deny');
      return false;
    }
    var next = BT.GEAR[state.gearTier]; // tier berikutnya (gearTier 1-based)
    if (state.coins < next.price) {
      BT.setMessage(state, 'Koin kurang untuk ' + next.name + ' (' +
        BT.fmtCoins(next.price) + ' koin). Jual tangkapan dulu.', 3.5);
      BT.queueSfx(state, 'deny');
      return false;
    }
    state.coins -= next.price;
    state.gearTier += 1;
    BT.setMessage(state, 'Gear naik: ' + next.name + ' — tegangan maks ' + next.maxTension + '.', 3.5);
    BT.queueSfx(state, 'buy');
    return true;
  };

  BT.buyBait = function (state, idx) {
    var bait = BT.BAITS[idx];
    if (!bait) return false;
    if (state.coins < bait.price) {
      BT.setMessage(state, 'Koin kurang untuk ' + bait.name + ' (' +
        BT.fmtCoins(bait.price) + ' koin/pak).', 3);
      BT.queueSfx(state, 'deny');
      return false;
    }
    state.coins -= bait.price;
    state.baitStock[idx] = (state.baitStock[idx] || 0) + BT.CONFIG.BAIT_PACK;
    state.baitIdx = idx;
    BT.setMessage(state, bait.name + ' +' + BT.CONFIG.BAIT_PACK +
      ' (stok ' + state.baitStock[idx] + ').', 3);
    BT.queueSfx(state, 'buy');
    return true;
  };

  BT.baitStockTotal = function (state) {
    return state.baitStock.reduce(function (a, b) { return a + (b || 0); }, 0);
  };
  // Peringatan dini HUD: umpan menipis sebelum benar-benar habis di tengah malam.
  BT.baitWarning = function (state) {
    if ((state.baitStock[state.baitIdx] || 0) === 0) return 'umpan habis';
    if (BT.baitStockTotal(state) <= 3) return 'umpan hampir habis';
    return null;
  };

  // Daftar baris toko untuk render & navigasi: jual, gear, lalu umpan per tier
  // dari jenis yang sedang dipilih (ganti jenis dengan ←/→ di toko).
  BT.shopItems = function (state) {
    var items = [];
    var unsold = BT.unsoldValue(state);
    items.push({ kind: 'sell', label: 'Jual semua tangkapan',
                 price: -unsold, detail: unsold > 0 ? '+' + BT.fmtCoins(unsold) + ' koin' : 'keranjang kosong' });
    if (state.gearTier < BT.GEAR.length) {
      var next = BT.GEAR[state.gearTier];
      items.push({ kind: 'gear', label: 'Gear: ' + next.name, price: next.price,
                   detail: 'tegangan maks ' + next.maxTension + ' · reel ' + next.reelSpeed + ' m/s' });
    } else {
      items.push({ kind: 'gear', label: 'Gear: ' + BT.GEAR[11].name, price: 0, detail: 'tingkat tertinggi' });
    }
    var baseIdx = Math.floor(state.baitIdx / 6);
    for (var ti = 0; ti < 6; ti++) {
      var idx = baseIdx * 6 + ti;
      var bait = BT.BAITS[idx];
      items.push({ kind: 'bait', baitIdx: idx, label: bait.name, price: bait.price,
                   detail: 'stok ' + (state.baitStock[idx] || 0) + ' · pak isi ' + BT.CONFIG.BAIT_PACK });
    }
    return items;
  };
})();
