// Barisan Bambu — units.js
// 48 jenis unit pemain (12 kelas x 4 senjata) x 3 pangkat = 144 forms,
// dan 36 jenis musuh (12 arketipe x 3 tingkat). Semua dihasilkan dari
// template kelas/senjata/pangkat dengan stat dan nama yang berbeda.
'use strict';

// 12 kelas: stat dasar + jangkauan + siluet untuk tampilan.
var CLASSES = [
  { name: 'Tombak Bambu', silhouette: 'spear',  hue: 95,  hp: 26, atk: 9,  def: 4, move: 4, rangeMin: 1, rangeMax: 2, hit: 88, crit: 10, speed: 6, role: 'garis depan; menusuk dari balik barisan' },
  { name: 'Perisai Rotan', silhouette: 'shield', hue: 35,  hp: 36, atk: 6,  def: 8, move: 3, rangeMin: 1, rangeMax: 1, hit: 84, crit: 5,  speed: 4, role: 'tembok barisan; perisai untuk tetangga' },
  { name: 'Pemanah', silhouette: 'bow',    hue: 130, hp: 20, atk: 8,  def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 86, crit: 14, speed: 7, role: 'hujan anak panah dari teras tinggi' },
  { name: 'Penembak Sumpit', silhouette: 'blowgun', hue: 160, hp: 19, atk: 7, def: 2, move: 5, rangeMin: 2, rangeMax: 3, hit: 90, crit: 18, speed: 8, role: 'racun senyap dari rumpun bambu' },
  { name: 'Pendekar', silhouette: 'sword',  hue: 0,   hp: 28, atk: 11, def: 4, move: 5, rangeMin: 1, rangeMax: 1, hit: 90, crit: 16, speed: 8, role: 'pemecah barisan musuh' },
  { name: 'Pengintai', silhouette: 'scout',  hue: 200, hp: 21, atk: 7,  def: 3, move: 6, rangeMin: 1, rangeMax: 2, hit: 89, crit: 15, speed: 10, role: 'mata desa; cepat di pematang' },
  { name: 'Tabib', silhouette: 'healer', hue: 320, hp: 20, atk: 4,  def: 2, move: 4, rangeMin: 1, rangeMax: 2, hit: 92, crit: 0,  speed: 6, role: 'menyembuhkan kawan di barisan', healer: true },
  { name: 'Dukun Sawah', silhouette: 'shaman', hue: 270, hp: 19, atk: 10, def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 84, crit: 12, speed: 5, role: 'mantra kabut dan petir sawah' },
  { name: 'Petani Berani', silhouette: 'farmer', hue: 55, hp: 27, atk: 7, def: 3, move: 4, rangeMin: 1, rangeMax: 1, hit: 85, crit: 8, speed: 5, role: 'cangkul dan arit; tulang punggung desa' },
  { name: 'Pemburu', silhouette: 'hunter', hue: 25,  hp: 23, atk: 9,  def: 3, move: 5, rangeMin: 2, rangeMax: 4, hit: 87, crit: 20, speed: 7, role: 'tembakan jauh penentu' },
  { name: 'Penjaga Gerbang', silhouette: 'guard', hue: 220, hp: 33, atk: 8, def: 7, move: 3, rangeMin: 1, rangeMax: 1, hit: 86, crit: 7, speed: 4, role: 'tidak mundur dari jembatan' },
  { name: 'Penabuh Kentongan', silhouette: 'drummer', hue: 45, hp: 22, atk: 5, def: 3, move: 4, rangeMin: 1, rangeMax: 2, hit: 88, crit: 5, speed: 6, role: 'irama kentongan menaikkan moral', buffer: true }
];

// 4 senjata: pengubah stat yang membuat tiap jenis beda rasa.
var WEAPONS = [
  { name: 'Bambu Runcing', atk: 0, def: 0, hit: 3, crit: 0, move: 0, hp: 0 },
  { name: 'Kayu Ulin',     atk: 1, def: 2, hit: 0, crit: 0, move: -1, hp: 4 },
  { name: 'Besi Tempa',    atk: 3, def: 0, hit: -2, crit: 4, move: 0, hp: 0 },
  { name: 'Pusaka Leluhur', atk: 2, def: 1, hit: 4, crit: 8, move: 1, hp: 2 }
];

// 3 pangkat: skala stat + akhiran nama.
var RANKS = [
  { name: 'Rekrutan', scale: 1.0, bonus: 0 },
  { name: 'Terlatih', scale: 1.25, bonus: 2 },
  { name: 'Veteran',  scale: 1.55, bonus: 4 }
];

BT.FORMS = [];
(function buildForms() {
  var id = 0;
  CLASSES.forEach(function (cls, ci) {
    WEAPONS.forEach(function (wpn, wi) {
      RANKS.forEach(function (rank, ri) {
        var s = rank.scale;
        BT.FORMS.push({
          id: id++,
          kind: ci * 4 + wi,               // 0..47 jenis
          className: cls.name,
          weapon: wpn.name,
          rank: rank.name,
          rankIndex: ri,
          name: cls.name + ' ' + wpn.name + ' ' + rank.name,
          role: cls.role,
          healer: !!cls.healer,
          buffer: !!cls.buffer,
          silhouette: cls.silhouette,
          hue: (cls.hue + wi * 12 + ri * 6) % 360,
          hp: Math.round((cls.hp + wpn.hp) * s) + rank.bonus,
          atk: Math.round((cls.atk + wpn.atk) * s) + (ri > 0 ? ri : 0),
          def: Math.round((cls.def + wpn.def) * s),
          move: Math.max(2, cls.move + wpn.move + (ri === 2 ? 1 : 0)),
          rangeMin: cls.rangeMin,
          rangeMax: cls.rangeMax + (ri === 2 && cls.rangeMax >= 3 ? 1 : 0),
          hit: BT.clamp(cls.hit + wpn.hit + ri * 2, 50, 99),
          crit: BT.clamp(cls.crit + wpn.crit + ri * 3, 0, 60),
          speed: cls.speed + ri,
          // Dua skill per form, dipilih deterministik dari 96 skill
          // (skills.js dimuat sebelum file ini dipakai; id saja di sini).
          skills: [ (ci * 8 + wi * 2 + ri) % 96, (ci * 8 + wi * 2 + ri + 37) % 96 ]
        });
      });
    });
  });
})();

// 36 jenis musuh: 12 arketipe perampok kabut x 3 tingkat.
var ENEMY_ARCHETYPES = [
  { name: 'Perampok Kabut', silhouette: 'raider', hue: 260, hp: 24, atk: 8, def: 3, move: 4, rangeMin: 1, rangeMax: 1, hit: 84, crit: 8, speed: 6 },
  { name: 'Pembakar Lumbung', silhouette: 'torch', hue: 15, hp: 21, atk: 10, def: 2, move: 4, rangeMin: 1, rangeMax: 2, hit: 82, crit: 12, speed: 6 },
  { name: 'Penunggang Kerbau', silhouette: 'rider', hue: 30, hp: 34, atk: 9, def: 5, move: 6, rangeMin: 1, rangeMax: 1, hit: 83, crit: 10, speed: 9 },
  { name: 'Dukun Kabut', silhouette: 'fogshaman', hue: 285, hp: 19, atk: 11, def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 85, crit: 12, speed: 5 },
  { name: 'Raksasa Rawa', silhouette: 'giant', hue: 150, hp: 52, atk: 13, def: 6, move: 3, rangeMin: 1, rangeMax: 1, hit: 78, crit: 6, speed: 3 },
  { name: 'Pemanah Kabut', silhouette: 'fogbow', hue: 240, hp: 20, atk: 8, def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 86, crit: 14, speed: 7 },
  { name: 'Pencuri Gabah', silhouette: 'thief', hue: 50, hp: 20, atk: 7, def: 2, move: 6, rangeMin: 1, rangeMax: 1, hit: 88, crit: 18, speed: 10 },
  { name: 'Penombak Hitam', silhouette: 'lancer', hue: 0, hp: 27, atk: 10, def: 4, move: 4, rangeMin: 1, rangeMax: 2, hit: 86, crit: 10, speed: 6 },
  { name: 'Anjing Hutan', silhouette: 'hound', hue: 40, hp: 18, atk: 8, def: 1, move: 7, rangeMin: 1, rangeMax: 1, hit: 89, crit: 15, speed: 11 },
  { name: 'Roh Rawa', silhouette: 'wraith', hue: 180, hp: 23, atk: 11, def: 3, move: 5, rangeMin: 1, rangeMax: 2, hit: 87, crit: 16, speed: 8 },
  { name: 'Kepala Perampok', silhouette: 'chief', hue: 350, hp: 44, atk: 13, def: 6, move: 4, rangeMin: 1, rangeMax: 2, hit: 90, crit: 15, speed: 7 },
  { name: 'Bayangan Senja', silhouette: 'shadow', hue: 300, hp: 22, atk: 12, def: 3, move: 6, rangeMin: 1, rangeMax: 1, hit: 91, crit: 24, speed: 10 }
];
var ENEMY_TIERS = [
  { name: '', scale: 1.0 },
  { name: 'Buas', scale: 1.3 },
  { name: 'Legenda', scale: 1.65 }
];

BT.ENEMY_KINDS = [];
(function buildEnemies() {
  var id = 0;
  ENEMY_ARCHETYPES.forEach(function (a) {
    ENEMY_TIERS.forEach(function (tier, ti) {
      var s = tier.scale;
      BT.ENEMY_KINDS.push({
        id: id++,
        name: tier.name ? a.name + ' ' + tier.name : a.name,
        tier: ti,
        silhouette: a.silhouette,
        hue: (a.hue + ti * 18) % 360,
        hp: Math.round(a.hp * s),
        atk: Math.round(a.atk * s),
        def: Math.round(a.def * s),
        move: a.move + (ti === 2 ? 1 : 0),
        rangeMin: a.rangeMin,
        rangeMax: a.rangeMax,
        hit: BT.clamp(a.hit + ti * 2, 50, 97),
        crit: a.crit + ti * 3,
        speed: a.speed + ti
      });
    });
  });
})();

// Ringkasan satu baris untuk roster: nama + stat kunci.
BT.formSummary = function (form) {
  return form.name + ' · HP ' + form.hp + ' ATK ' + form.atk +
    ' DEF ' + form.def + ' MOV ' + form.move +
    ' RNG ' + form.rangeMin + '-' + form.rangeMax;
};

// Buat instans unit hidup dari form (pemain) atau jenis musuh.
BT.makeUnit = function (spec, side, x, y, uid) {
  return {
    id: uid,
    formId: side === 'player' ? spec.id : null,
    enemyId: side === 'enemy' ? spec.id : null,
    side: side,
    name: spec.name,
    className: spec.className || spec.name,
    silhouette: spec.silhouette,
    hue: spec.hue,
    healer: !!spec.healer,
    buffer: !!spec.buffer,
    x: x, y: y,
    hp: spec.hp, maxHp: spec.hp,
    atk: spec.atk, def: spec.def, move: spec.move,
    rangeMin: spec.rangeMin, rangeMax: spec.rangeMax,
    hit: spec.hit, crit: spec.crit, speed: spec.speed,
    skills: spec.skills ? spec.skills.slice() : [],
    cooldowns: {},
    moved: false, acted: false, alive: true
  };
};
