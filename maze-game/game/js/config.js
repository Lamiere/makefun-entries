// Pasar Malam — konfigurasi global, definisi alat & landmark.
// Semua file classic script, berbagi namespace window.PM. Tanpa module.
window.PM = window.PM || {};

PM.CONFIG = {
  title: 'Pasar Malam',
  subtitle: 'Labirin lentera di pasar malam',
  startRadius: 3.8,          // radius cahaya lentera (sel)
  bigLanternBonus: 2,        // tambahan radius per Lentera Besar
  compassMs: 8000,           // durasi panah kompas
  fireflyRadius: 6,          // radius ungkap kunang-kunang (Chebyshev)
  coffeeBonusMs: 10000,      // warung kopi: kurangi waktu tercatat
  clockFreezeMs: 10000,      // tukang jam: bekukan timer & minyak
  stepMs: 110,               // jeda langkah antrian klik
  sprintStepMs: 70,          // jeda langkah saat sprint
  sprintOilFactor: 1.8,      // minyak terbakar lebih cepat saat sprint
  toastMs: 2600,             // durasi pesan toast HUD
  districts: ['Pasar Pagi', 'Gang Sempit', 'Atap Pasar'],
  // Warna per distrik dipakai renderer untuk suasana lapak.
  districtColors: {
    'Pasar Pagi':  { stall: '#8a5a33', roof: '#b5502f', glow: '#ffd98a' },
    'Gang Sempit': { stall: '#5d4a6b', roof: '#7a3b5e', glow: '#ffb3d9' },
    'Atap Pasar':  { stall: '#33475e', roof: '#2f6b6b', glow: '#a8e6ff' }
  }
};

// Lima alat bantu; key = tombol keyboard 1..5.
PM.TOOL_DEFS = [
  { id: 'compass',    name: 'Kompas',        key: '1',
    desc: 'Panah penunjuk gerbang selama 8 detik' },
  { id: 'chalk',      name: 'Kapur',         key: '2',
    desc: 'Tandai jalan di sekitarmu, permanen' },
  { id: 'rope',       name: 'Tali',          key: '3',
    desc: 'Buka satu dinding lapak di depanmu' },
  { id: 'fireflies',  name: 'Kunang-kunang', key: '4',
    desc: 'Ungkap peta radius 6 sel di sekitarmu' },
  { id: 'biglantern', name: 'Lentera Besar', key: '5',
    desc: 'Radius cahaya +2, permanen run ini' }
];

// Jenis landmark di sel jalan. icon satu karakter untuk minimap/render.
PM.LANDMARK_DEFS = [
  { id: 'oil',    name: 'Lapak Minyak',  icon: '◉', color: '#ffb347' },
  { id: 'coin',   name: 'Koin',          icon: '●', color: '#ffd700' },
  { id: 'key',    name: 'Kunci Gerbang', icon: '⚿', color: '#ffe27a' },
  { id: 'gate',   name: 'Gerbang Keluar',icon: '⌂', color: '#7be495' },
  { id: 'coffee', name: 'Warung Kopi',   icon: '☕', color: '#c98a5a' },
  { id: 'clock',  name: 'Tukang Jam',    icon: '◷', color: '#9fd8ff' }
];

// Ambang medali: pengali parSteps & parTime.
// Emas ketat, perak longgar, selain itu perunggu (asal sampai gerbang).
PM.MEDALS = {
  emas:     { stepFactor: 1.25, timeFactor: 1.0, label: 'Emas',     icon: '★' },
  perak:    { stepFactor: 1.7,  timeFactor: 1.7, label: 'Perak',    icon: '☆' },
  perunggu: { stepFactor: Infinity, timeFactor: Infinity, label: 'Perunggu', icon: '✦' }
};

// Format durasi ms -> "mm:ss.t" (dipakai HUD & overlay).
PM.formatTime = function (ms) {
  if (ms < 0) ms = 0;
  var totalTenths = Math.floor(ms / 100);
  var tenths = totalTenths % 10;
  var totalSec = Math.floor(totalTenths / 10);
  var sec = totalSec % 60;
  var min = Math.floor(totalSec / 60);
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  return pad(min) + ':' + pad(sec) + '.' + tenths;
};

// Format detik minyak -> "1:05" ringkas untuk HUD.
PM.formatOil = function (ms) {
  var sec = Math.max(0, Math.ceil(ms / 1000));
  var min = Math.floor(sec / 60);
  var rest = sec % 60;
  return min + ':' + (rest < 10 ? '0' : '') + rest;
};

// Peta cepat id -> definisi landmark.
PM.landmarkDef = function (id) {
  for (var i = 0; i < PM.LANDMARK_DEFS.length; i++) {
    if (PM.LANDMARK_DEFS[i].id === id) return PM.LANDMARK_DEFS[i];
  }
  return null;
};

// Peta cepat id -> definisi alat.
PM.toolDef = function (id) {
  for (var i = 0; i < PM.TOOL_DEFS.length; i++) {
    if (PM.TOOL_DEFS[i].id === id) return PM.TOOL_DEFS[i];
  }
  return null;
};
