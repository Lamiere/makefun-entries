// Bagan Terakhir — konfigurasi inti & utilitas deterministik.
// Semua script klasik menempel ke window.BT; urutan load diatur index.html.
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  BT.CONFIG = {
    W: 1280,
    H: 900,
    NIGHT_SECONDS: 240,        // satu malam penuh di atas bagan
    EVENT_SECONDS: 40,         // cuaca/pasang berganti tiap 40 detik
    SINK_SPEED: 7.5,           // m/detik umpan tenggelam
    DEPTH_SPEED: 9,            // m/detik saat mengatur kedalaman di fase aim
    MIN_DEPTH: 1.5,            // m, jangan sampai umpan di permukaan persis
    MAX_LINE_OUT: 46,          // m, ikan lebih jauh dari ini = lepas
    LANDED_SECONDS: 2.4,       // lama layar "Dapat!" sebelum kembali aim
    START_COINS: 120,
    BAIT_PACK: 5,              // umpan dibeli per pak isi 5
    // Pita kedalaman 0..4: permukaan, atas, tengah (cahaya lampu), bawah, dasar.
    BAND_NAMES: ['Permukaan', 'Atas', 'Tengah · cahaya lampu', 'Bawah', 'Dasar'],
    BAND_FRAC: [0.08, 0.28, 0.5, 0.72, 0.92] // posisi pita sebagai fraksi kedalaman spot
  };

  // mulberry32: RNG deterministik dari seed, supaya demo & screenshot stabil.
  BT.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  BT.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
  BT.lerp = function (a, b, t) { return a + (b - a) * t; };

  // Angka Indonesia: 4,2 kg — bukan 4.2.
  BT.fmtKg = function (kg) {
    return kg.toFixed(kg < 1 ? 2 : 1).replace('.', ',') + ' kg';
  };
  BT.fmtCoins = function (n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  // Pesan layar + antrean suara; main.js mengosongkan sfxQueue tiap frame.
  BT.setMessage = function (state, text, seconds) {
    state.message = text;
    state.messageT = seconds || 3;
  };
  // Pita kedalaman terdekat dari posisi kail — dipakai HUD untuk label target.
  BT.bandAtDepth = function (hookDepth, spotDepth) {
    var frac = BT.clamp(hookDepth / spotDepth, 0, 1);
    var best = 0, bestD = 1e9;
    BT.CONFIG.BAND_FRAC.forEach(function (f, i) {
      var d = Math.abs(f - frac);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  };

  BT.sfx = BT.sfx || null; // diisi audio.js; main.js memanggilnya per antrean
  BT.queueSfx = function (state, name) {
    if (state.sfxQueue.length < 8) state.sfxQueue.push(name);
  };
})();
