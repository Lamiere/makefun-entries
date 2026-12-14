// Barisan Bambu — maps.js
// 8 terrain terasering sawah + 96 misi (12 template peta x 8 variasi).
// Grid tiap misi dihasilkan deterministik dari seed-nya.
'use strict';

// cover: pengurangan hit% penyerang terhadap unit di petak ini.
// hitMod: pengubah hit% unit yang menyerang DARI petak ini.
// rangeMod: bonus jangkauan maksimum dari petak ini.
BT.TERRAIN = {
  pematang:  { name: 'Pematang',    moveCost: 1, passable: true,  cover: 0,  hitMod: 0,   rangeMod: 0, glyph: '=', color: '#8a7a4a' },
  sawah:     { name: 'Air Sawah',   moveCost: 2, passable: true,  cover: 0,  hitMod: -5,  rangeMod: 0, glyph: '~', color: '#3f7d8c' },
  teras:     { name: 'Teras Tinggi', moveCost: 2, passable: true, cover: 5,  hitMod: 10,  rangeMod: 1, glyph: '^', color: '#7d9b4a' },
  bambu:     { name: 'Rumpun Bambu', moveCost: 2, passable: true, cover: 20, hitMod: 0,   rangeMod: 0, glyph: 'B', color: '#2e6b3e' },
  sungai:    { name: 'Sungai',      moveCost: 99, passable: false, cover: 0, hitMod: 0,   rangeMod: 0, glyph: 'S', color: '#2c5f7c' },
  jembatan:  { name: 'Jembatan',    moveCost: 1, passable: true,  cover: 0,  hitMod: 0,   rangeMod: 0, glyph: '#', color: '#9b6b3f' },
  lumpur:    { name: 'Lumpur',      moveCost: 3, passable: true,  cover: 0,  hitMod: -10, rangeMod: 0, glyph: '.', color: '#5d4a33' },
  gubuk:     { name: 'Gubuk',       moveCost: 1, passable: true,  cover: 15, hitMod: 0,   rangeMod: 0, glyph: 'H', color: '#a9805a' }
};

// 12 template peta: pola terrain khas + ukuran papan.
var TEMPLATES = [
  { name: 'Terasering Pagi',    w: 12, h: 9,  pattern: 'terraces' },
  { name: 'Sungai di Tengah',   w: 12, h: 9,  pattern: 'river' },
  { name: 'Dua Jembatan',       w: 13, h: 9,  pattern: 'twobridges' },
  { name: 'Rumpun Bambu Rapat', w: 12, h: 9,  pattern: 'bamboo' },
  { name: 'Sawah Luas',         w: 13, h: 10, pattern: 'paddy' },
  { name: 'Gubuk Penjaga',      w: 11, h: 9,  pattern: 'huts' },
  { name: 'Lumpur Musim Hujan', w: 12, h: 9,  pattern: 'mud' },
  { name: 'Pematang Berliku',   w: 13, h: 9,  pattern: 'dikes' },
  { name: 'Teras Bertingkat',   w: 12, h: 10, pattern: 'steps' },
  { name: 'Muara Kecil',        w: 12, h: 9,  pattern: 'mouth' },
  { name: 'Kebun di Lereng',    w: 12, h: 9,  pattern: 'slope' },
  { name: 'Gerbang Desa',       w: 13, h: 10, pattern: 'gate' }
];

// 8 variasi: bab kampanye, tujuan, dan tekanan musuh.
var VARIANTS = [
  { chapter: 'Bab 1 · Kabut Turun',   objective: 'rout',    label: 'Usir semua perampok',        enemyBonus: 0, tierBonus: 0 },
  { chapter: 'Bab 2 · Jembatan',      objective: 'rout',    label: 'Tahan jembatan, usir musuh', enemyBonus: 1, tierBonus: 0 },
  { chapter: 'Bab 3 · Panen Raya',    objective: 'defend',  label: 'Jaga gubuk gabah 8 giliran', enemyBonus: 1, tierBonus: 0, surviveTurns: 8 },
  { chapter: 'Bab 4 · Malam Kabut',   objective: 'rout',    label: 'Bertahan di kabut malam',    enemyBonus: 2, tierBonus: 1 },
  { chapter: 'Bab 5 · Sungai Meluap', objective: 'defend',  label: 'Jaga gubuk gabah 10 giliran', enemyBonus: 2, tierBonus: 1, surviveTurns: 10 },
  { chapter: 'Bab 6 · Bayangan',      objective: 'rout',    label: 'Hadapi bayangan senja',      enemyBonus: 3, tierBonus: 1 },
  { chapter: 'Bab 7 · Kepala Perampok', objective: 'boss',  label: 'Kalahkan kepala perampok',   enemyBonus: 3, tierBonus: 2 },
  { chapter: 'Bab 8 · Barisan Terakhir', objective: 'boss', label: 'Barisan terakhir desa',      enemyBonus: 4, tierBonus: 2 }
];

BT.MISSIONS = [];
(function buildMissions() {
  var id = 0;
  VARIANTS.forEach(function (v, vi) {
    TEMPLATES.forEach(function (t, ti) {
      BT.MISSIONS.push({
        id: id,
        index: id,
        name: t.name + ' — ' + v.label,
        shortName: t.name,
        chapter: v.chapter,
        objective: v.objective,
        objectiveLabel: v.label,
        surviveTurns: v.surviveTurns || 0,
        w: t.w, h: t.h,
        template: ti,
        variant: vi,
        pattern: t.pattern,
        enemyCount: 4 + v.enemyBonus + (ti % 2),
        tierBonus: v.tierBonus,
        reward: 40 + vi * 25 + ti * 3,
        seed: 1000 + vi * 131 + ti * 17
      });
      id++;
    });
  });
})();

// Misi dikelompokkan per bab untuk layar pilih misi (8 bab x 12 misi).
BT.missionsByChapter = function () {
  var chapters = [];
  BT.MISSIONS.forEach(function (m) {
    var last = chapters[chapters.length - 1];
    if (!last || last.chapter !== m.chapter) {
      last = { chapter: m.chapter, missions: [] };
      chapters.push(last);
    }
    last.missions.push(m);
  });
  return chapters;
};

// Hasilkan grid terrain deterministik untuk misi.
// Baris bawah = daerah pemain (pematang), baris atas = daerah musuh.
BT.buildGrid = function (mission) {
  var w = mission.w, h = mission.h;
  var rand = BT.rng(mission.seed * 7919 + 13);
  var tiles = [];
  var x, y;
  for (y = 0; y < h; y++) {
    for (x = 0; x < w; x++) tiles.push('pematang');
  }
  function set(x, y, t) { if (x >= 0 && y >= 0 && x < w && y < h) tiles[y * w + x] = t; }
  function scatter(t, count, yMin, yMax) {
    for (var i = 0; i < count; i++) {
      var sx = Math.floor(rand() * w);
      var sy = yMin + Math.floor(rand() * Math.max(1, yMax - yMin));
      set(sx, sy, t);
    }
  }
  var midY = Math.floor(h / 2);
  switch (mission.pattern) {
    case 'terraces':
      for (y = 1; y < h - 1; y += 2) for (x = 0; x < w; x++) if (rand() < 0.75) set(x, y, 'teras');
      scatter('bambu', 6, 1, h - 1); scatter('sawah', 8, 1, h - 1);
      break;
    case 'river':
      for (x = 0; x < w; x++) set(x, midY, 'sungai');
      set(Math.floor(w / 2), midY, 'jembatan');
      scatter('bambu', 5, 0, h); scatter('sawah', 7, 0, h);
      break;
    case 'twobridges':
      for (x = 0; x < w; x++) set(x, midY, 'sungai');
      set(2, midY, 'jembatan'); set(w - 3, midY, 'jembatan');
      scatter('teras', 8, 0, h); scatter('lumpur', 5, 0, h);
      break;
    case 'bamboo':
      scatter('bambu', 26, 1, h - 1); scatter('sawah', 6, 1, h - 1);
      break;
    case 'paddy':
      scatter('sawah', 34, 1, h - 1); scatter('lumpur', 8, 1, h - 1);
      for (x = 0; x < w; x += 3) for (y = 0; y < h; y++) if (rand() < 0.8) set(x, y, 'pematang');
      break;
    case 'huts':
      scatter('gubuk', 7, 1, h - 1); scatter('bambu', 8, 1, h - 1); scatter('sawah', 6, 1, h - 1);
      set(Math.floor(w / 2), h - 2, 'gubuk');
      break;
    case 'mud':
      scatter('lumpur', 26, 1, h - 1); scatter('sawah', 12, 1, h - 1); scatter('bambu', 4, 1, h - 1);
      break;
    case 'dikes':
      scatter('sawah', 30, 0, h);
      for (x = 0; x < w; x++) { set(x, midY, 'pematang'); set(x, 1, 'pematang'); set(x, h - 2, 'pematang'); }
      for (y = 0; y < h; y++) set(Math.floor(w / 2), y, 'pematang');
      scatter('bambu', 5, 1, h - 1);
      break;
    case 'steps':
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) if ((x + y) % 3 === 0 && rand() < 0.8) set(x, y, 'teras');
      scatter('bambu', 6, 1, h - 1); scatter('lumpur', 5, 1, h - 1);
      break;
    case 'mouth':
      for (y = 0; y < midY; y++) { set(Math.floor(w / 2), y, 'sungai'); set(Math.floor(w / 2) + 1, y, 'sungai'); }
      set(Math.floor(w / 2), midY, 'jembatan'); set(Math.floor(w / 2) + 1, midY, 'jembatan');
      scatter('sawah', 12, 0, h); scatter('bambu', 6, 0, h);
      break;
    case 'slope':
      for (y = 0; y < Math.floor(h / 2); y++) for (x = 0; x < w; x++) if (rand() < 0.6) set(x, y, 'teras');
      scatter('bambu', 9, 0, h); scatter('gubuk', 3, h - 3, h - 1);
      break;
    case 'gate':
      for (x = 0; x < w; x++) set(x, 2, 'bambu');
      set(Math.floor(w / 2), 2, 'pematang'); set(Math.floor(w / 2) - 1, 2, 'pematang');
      scatter('gubuk', 5, h - 4, h - 1); scatter('sawah', 10, 3, h - 1); scatter('teras', 6, 0, 2);
      break;
    default:
      scatter('sawah', 10, 1, h - 1);
  }
  // Daerah lahir selalu bisa dilewati: dua baris bawah pemain, dua baris atas musuh.
  for (x = 0; x < w; x++) {
    if (!BT.TERRAIN[tiles[(h - 1) * w + x]].passable) set(x, h - 1, 'pematang');
    if (!BT.TERRAIN[tiles[(h - 2) * w + x]].passable) set(x, h - 2, 'pematang');
    if (!BT.TERRAIN[tiles[x]].passable) set(x, 0, 'pematang');
    if (!BT.TERRAIN[tiles[w + x]].passable) set(x, 1, 'pematang');
  }
  if (mission.objective === 'defend') set(Math.floor(w / 2), h - 2, 'gubuk');
  return { w: w, h: h, tiles: tiles };
};
