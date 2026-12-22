/* Roda Copot — konfigurasi bersama.
   Kart pasar malam: tiap tabrakan melonggarkan roda, kart miring,
   setir menarik ke sisi miring, tapi tikungan searah miring lebih cepat. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};

  RC.Config = {
    W: 1280,
    H: 900,
    LAPS: 3,
    RACERS: 8,          // pemain + 7 AI
    TITLE: 'Roda Copot',
    TAGLINE: 'Every crash loosens a wheel — she leans, she pulls, and the lean is faster through the turn.',
    WEATHERS: [
      { id: 'cerah',  name: 'Cerah',        grip: 1.00, rain: 0,    wind: 0,    top: 1.00, desc: 'Aspal kering, cengkeraman penuh.' },
      { id: 'gerimis', name: 'Gerimis',     grip: 0.88, rain: 0.45, wind: 0.10, top: 0.97, desc: 'Aspal lembap, drift lebih mudah lepas.' },
      { id: 'hujan',  name: 'Hujan Pasar',  grip: 0.74, rain: 1.00, wind: 0.15, top: 0.93, desc: 'Genangan di mana-mana. Miring terasa dua kali lipat.' },
      { id: 'angin',  name: 'Angin Kencang', grip: 0.93, rain: 0.12, wind: 1.00, top: 0.98, desc: 'Angin mendorong kart miring makin jauh.' }
    ],
    COUNTS: { tracks: 24, karts: 16, cups: 12, items: 36, achievements: 48, races: 96 }
  };

  /* Util kecil yang dipakai semua modul mekanik. */
  RC.Util = {
    clamp: function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    wrapAngle: function (a) {
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return a;
    },
    dist: function (x1, y1, x2, y2) {
      var dx = x2 - x1, dy = y2 - y1;
      return Math.sqrt(dx * dx + dy * dy);
    },
    /* RNG deterministik (mulberry32) — demo dan AI bisa diulang persis. */
    rng: function (seed) {
      var s = (seed >>> 0) || 1;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    pick: function (rand, arr) { return arr[Math.floor(rand() * arr.length) % arr.length]; }
  };
})();
