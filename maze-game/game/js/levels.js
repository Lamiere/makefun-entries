// Pasar Malam — 12 level, 3 distrik (4 level per distrik).
// Ukuran naik monoton 15x11 -> 31x21; level 4/8/12 gerbangnya terkunci.
window.PM = window.PM || {};

PM.LEVELS = [
  // --- Distrik 1: Pasar Pagi ---
  { n: 1,  district: 'Pasar Pagi',  name: 'Gang Kenanga',    seed: 'kenanga-pagi-01',
    w: 15, h: 11, oil: 0, locked: false, toolCharges: [2, 3, 2, 2, 1] },
  { n: 2,  district: 'Pasar Pagi',  name: 'Gang Melati',     seed: 'melati-pagi-02-6',
    w: 17, h: 11, oil: 0, locked: false, toolCharges: [2, 3, 2, 2, 1] },
  { n: 3,  district: 'Pasar Pagi',  name: 'Gang Flamboyan',  seed: 'flamboyan-pagi-03-19',
    w: 17, h: 13, oil: 0, locked: false, toolCharges: [2, 3, 2, 2, 1] },
  { n: 4,  district: 'Pasar Pagi',  name: 'Gang Beringin',   seed: 'beringin-pagi-04',
    w: 19, h: 13, oil: 0, locked: true,  toolCharges: [2, 3, 2, 2, 1] },
  // --- Distrik 2: Gang Sempit ---
  { n: 5,  district: 'Gang Sempit', name: 'Gang Cempaka',    seed: 'cempaka-sempit-05',
    w: 21, h: 13, oil: 0, locked: false, toolCharges: [3, 3, 2, 2, 1] },
  { n: 6,  district: 'Gang Sempit', name: 'Gang Kamboja',    seed: 'kamboja-sempit-06',
    w: 21, h: 15, oil: 0, locked: false, toolCharges: [3, 3, 2, 2, 1] },
  { n: 7,  district: 'Gang Sempit', name: 'Gang Seroja',     seed: 'seroja-sempit-07',
    w: 23, h: 15, oil: 0, locked: false, toolCharges: [3, 4, 2, 2, 1] },
  { n: 8,  district: 'Gang Sempit', name: 'Gang Tembaga',    seed: 'tembaga-sempit-08-17',
    w: 25, h: 15, oil: 0, locked: true,  toolCharges: [3, 4, 3, 2, 1] },
  // --- Distrik 3: Atap Pasar ---
  { n: 9,  district: 'Atap Pasar',  name: 'Gang Layang',     seed: 'layang-atap-09-6',
    w: 25, h: 17, oil: 0, locked: false, toolCharges: [3, 4, 3, 3, 2] },
  { n: 10, district: 'Atap Pasar',  name: 'Gang Genting',    seed: 'genting-atap-10-19',
    w: 27, h: 17, oil: 0, locked: false, toolCharges: [3, 4, 3, 3, 2] },
  { n: 11, district: 'Atap Pasar',  name: 'Gang Purnama',    seed: 'purnama-atap-11',
    w: 29, h: 19, oil: 0, locked: false, toolCharges: [4, 5, 3, 3, 2] },
  { n: 12, district: 'Atap Pasar',  name: 'Gang Lentera',    seed: 'lentera-atap-12-3',
    w: 31, h: 21, oil: 0, locked: true,  toolCharges: [4, 5, 4, 3, 2] }
];

(function () {
  'use strict';
  var cache = {};

  // Info turunan per level (di-cache): grid, start, exit, jalur terpendek,
  // par langkah & par waktu untuk medali.
  PM.levelInfo = function (i) {
    if (cache[i]) return cache[i];
    var level = PM.LEVELS[i];
    if (!level) return null;
    var grid = PM.Maze.generate(level.w, level.h, level.seed);
    var start = { x: 1, y: 1 };
    var exit = { x: level.w - 2, y: level.h - 2 };
    var path = PM.Maze.bfs(grid, start.x, start.y, exit.x, exit.y);
    var shortest = path ? path.length - 1 : 0;
    var info = {
      level: level,
      grid: grid,
      start: start,
      exit: exit,
      path: path,
      shortest: shortest,
      parSteps: shortest,
      parTime: Math.round(shortest * 0.55 + 18)
    };
    cache[i] = info;
    return info;
  };

  // Minyak awal (detik) diisi dari jalur terpendek supaya adil di
  // semua ukuran: kira-kira parSteps*0.55 + 35, cukup longgar untuk
  // menjelajah, dan lapak minyak di jalan bisa mengisi ulang penuh.
  for (var i = 0; i < PM.LEVELS.length; i++) {
    var info = PM.levelInfo(i);
    PM.LEVELS[i].oil = Math.round(info.parSteps * 0.55 + 35);
  }

  // Label tombol daftar level, mis. "1 · Gang Kenanga · 15×11 · jalur 38".
  PM.levelLabel = function (i) {
    var level = PM.LEVELS[i];
    var info = PM.levelInfo(i);
    var label = level.n + ' · ' + level.name + ' · ' +
      level.w + '×' + level.h + ' · jalur ' + info.shortest;
    if (level.locked) label += ' · terkunci';
    return label;
  };

  // Indeks distrik 0/1/2 untuk pewarnaan tombol & suasana render.
  PM.districtIndex = function (i) {
    var d = PM.LEVELS[i].district;
    var list = PM.CONFIG.districts;
    for (var k = 0; k < list.length; k++) {
      if (list[k] === d) return k;
    }
    return 0;
  };
})();
