// Punggung Angin — konfigurasi global dan util deterministik.
// Semua modul mekanik menempel ke namespace PUT agar builder tampilan
// membaca satu API yang jelas: PUT.Config, PUT.World, PUT.Data,
// PUT.Physics, PUT.Sortie, PUT.Run.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  // RNG deterministik (mulberry32) — dunia sama di setiap run.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function deg2rad(d) { return (d * Math.PI) / 180; }
  function rad2deg(r) { return (r * 180) / Math.PI; }
  // Selisih sudut terpendek a-b dalam derajat, hasil -180..180.
  function angDiff(a, b) {
    var d = (a - b) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }
  function dist2d(ax, az, bx, bz) {
    var dx = ax - bx, dz = az - bz;
    return Math.sqrt(dx * dx + dz * dz);
  }
  // Bearing dari titik A ke B: 0 = utara (-z), 90 = timur (+x).
  function bearing(ax, az, bx, bz) {
    var deg = rad2deg(Math.atan2(bx - ax, -(bz - az)));
    return (deg + 360) % 360;
  }

  PUT.Util = {
    rng: rng, clamp: clamp, lerp: lerp,
    deg2rad: deg2rad, rad2deg: rad2deg,
    angDiff: angDiff, dist2d: dist2d, bearing: bearing
  };

  PUT.Config = {
    title: 'Punggung Angin',
    // Dunia: meter. x timur, z selatan, y ketinggian (MSL).
    worldSizeM: 48000,          // 48 x 48 km
    regionCols: 4,
    regionRows: 3,              // 12 wilayah
    villagesPerRegion: 6,       // 72 landasan/desa
    missionsPerRegion: 12,      // 144 misi
    gravity: 9.81,
    airDensity: 1.05,           // pegunungan, udara lebih tipis
    // Fisika rasa terbang
    pitchRateDeg: 42,           // derajat/detik saat input penuh
    bankRateDeg: 95,
    maxBankDeg: 58,
    maxPitchDeg: 24,
    throttleRate: 0.55,         // per detik
    brakeDrag: 2.6,             // m/s^2 tambahan saat rem udara
    // Ridge lift: kekuatan puncak m/s pada angin wilayah penuh.
    ridgeLiftPeak: 6.5,
    leeSinkPeak: 5.2,
    ridgeBandM: 900,            // lebar pita lift dari garis punggungan
    leeBandM: 1100,
    thermalPeak: 3.4,
    // Sortie
    fuelBurnKgPerSecFull: 0.052,
    hardLandingMs: 3.2,         // vspeed sentuh di atas ini = damage
    crashLandingMs: 6.5,
    ringRadiusM: 130,
    deliverRadiusM: 420,
    proofLine: '144 misi · 72 landasan · 36 kargo · 16 pesawat'
  };
})();
