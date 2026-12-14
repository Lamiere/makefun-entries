// Barisan Bambu — config.js
// Konstanta permainan + KONTRAK API antara mekanik (file ini dan kawan-kawan)
// dan tampilan (render.js, board.js, hud.js, audio.js, effects.js).
//
// Namespace global: BT. Semua state tinggal di BT.state.
//
// DATA (dihasilkan kombinatorial, dihitung auditor):
//   BT.TERRAIN   : 8 jenis terrain, kunci -> {name, moveCost, passable, cover,
//                  hitMod, rangeMod, glyph, color}
//   BT.FORMS     : 144 bentuk unit pemain (48 jenis x 3 pangkat)
//                  {id, kind, className, weapon, rank, name, hp, atk, def,
//                   move, rangeMin, rangeMax, hit, crit, speed, skills[2],
//                   silhouette, hue}
//   BT.ENEMY_KINDS: 36 jenis musuh {id, name, tier, hp, atk, def, move,
//                   rangeMin, rangeMax, hit, crit, speed, silhouette, hue}
//   BT.SKILLS    : 96 skill {id, name, tier, kind, desc, power, range, cooldown}
//   BT.MISSIONS  : 96 misi {id, index, name, chapter, objective, w, h,
//                  template, variant, enemyCount, reward, seed}
//
// STATE (BT.state):
//   screen      : 'missions' | 'battle' | 'roster' | 'victory' | 'defeat'
//   mission     : objek misi aktif atau null
//   grid        : {w, h, tiles: [kunci terrain per sel, row-major]}
//   units       : [instans unit] {id, formId|enemyId, side, name, x, y, hp,
//                  maxHp, atk, def, move, rangeMin, rangeMax, hit, crit,
//                  speed, skills, silhouette, hue, moved, acted, alive}
//   turn        : nomor giliran (mulai 1)
//   phase       : 'player' | 'enemy'
//   selectedId  : id unit terpilih atau null
//   cursor      : {x, y} kursor papan
//   moveTiles   : [{x, y, cost}] petak yang bisa dicapai unit terpilih
//   attackTiles : [{x, y}] petak dalam jangkauan serangan unit terpilih
//   preview     : hasil BT.previewAttack untuk target di bawah kursor, atau null
//   turnOrder   : [id unit] urutan kecepatan untuk bar urutan giliran
//   morale      : {player: 0..100, enemy: 0..100}
//   log         : [string] catatan kejadian terakhir (terbaru di akhir)
//   lastEvent   : {type, ...} kejadian terakhir untuk efek tampilan
//                  type: 'move'|'hit'|'miss'|'crit'|'death'|'heal'|'win'|'lose'
//   objectiveText: string tujuan misi aktif
//
// FUNGSI yang dipanggil tampilan:
//   BT.startMission(index)      mulai misi ke-index (0..95)
//   BT.toMissions()             kembali ke layar pilih misi
//   BT.toRoster()               layar roster unit + skill
//   BT.selectUnit(id)           pilih unit pemain (isi moveTiles/attackTiles)
//   BT.moveSelectedTo(x, y)     gerakkan unit terpilih bila petak sah
//   BT.attackTarget(id)         serang musuh id dengan unit terpilih
//   BT.useSkill(skillId, targetId) pakai skill aktif unit terpilih
//   BT.endTurn()                akhiri fase pemain, AI musuh jalan
//   BT.nextUnit()               Tab: unit pemain berikutnya yang belum bertindak
//   BT.cursorMove(dx, dy)       geser kursor (panah/WASD)
//   BT.confirmCursor()          Enter/klik: pilih/gerak/serang di kursor
//   BT.cancel()                 Esc: batalkan pilihan
//   BT.previewAttack(aId, dId)  -> {hit, dmgMin, dmgMax, crit, killChance,
//                                  counter:{hit,dmgMin,dmgMax}|null, notes[]}
//   BT.formationBonus(unit)     -> {def, neighbors} bonus perisai barisan
//   BT.unitAt(x, y)             -> instans unit hidup di petak, atau null
//   BT.tileAt(x, y)             -> kunci terrain di petak
//   BT.demo(name)               'battle'|'missions'|'roster'|'victory'
//   BT.counts()                 -> {forms, missions, skills, enemies, terrain}
//
// HOOK tampilan:
//   BT.onChange = fn()  dipanggil mekanik setiap state berubah (render ulang)
//   BT.sfxQueue = []    nama suara yang diminta mekanik; tampilan mengurasnya
//                       nama: select, move, hit, miss, crit, death, heal,
//                             turn, win, lose, deny, skill
'use strict';
var BT = window.BT || {};
window.BT = BT;

BT.VERSION = '1.0.0';
BT.TITLE = 'Barisan Bambu';

// Ukuran papan baku; misi boleh lebih kecil/besar lewat template.
BT.BOARD = { w: 12, h: 9 };

// Mekanik barisan: tiap tetangga sebaris (kiri/kanan, baris y sama)
// memberi +DEF_PER_NEIGHBOR pertahanan. Barisan pecah menurunkan moral.
BT.FORMATION = {
  defPerNeighbor: 2,
  moraleLossOnBreak: 8,
  moraleGainOnKill: 4,
  moraleStart: 70,
  moraleMin: 0,
  moraleMax: 100,
  brokenBelow: 30,      // moral di bawah ini: -15% hit
  brokenHitPenalty: 15,
  inspiredAbove: 85,    // moral di atas ini: +10% hit
  inspiredHitBonus: 10
};

BT.COMBAT = {
  baseHit: 85,
  critMultiplier: 1.8,
  minDamage: 1,
  variance: 2           // damage akhir = dasar +/- variance (deterministik per seed)
};

// RNG deterministik (mulberry32) supaya peta & simulasi bisa diulang persis.
BT.rng = function (seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Seed berjalan untuk pertarungan; di-reset tiap misi dari seed misi.
BT.battleSeed = 1;
BT.roll = function () {
  BT.battleSeed = (Math.imul(BT.battleSeed, 1103515245) + 12345) & 0x7fffffff;
  return BT.battleSeed / 0x7fffffff;
};

BT.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
BT.key = function (x, y) { return x + ',' + y; };
BT.dist = function (ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); };

// Papan demo cover memakai misi indeks ini (Sungai di Tengah, Bab 2).
BT.DEMO_MISSION = 13;

// Pasukan desa: 8 unit. Form dipilih menyebar kelas supaya siluet beda-beda
// dan dua baris langsung membentuk barisan saat lahir.
BT.SQUAD_SIZE = 8;

BT.sfxQueue = [];
BT.sfx = function (name) { BT.sfxQueue.push(name); };

BT.onChange = null;
BT.emit = function () { if (typeof BT.onChange === 'function') BT.onChange(); };

BT.log = function (msg) {
  BT.state.log.push(msg);
  if (BT.state.log.length > 40) BT.state.log.shift();
};

// Hitungan kuota untuk HUD/auditor.
BT.counts = function () {
  return {
    forms: BT.FORMS.length,
    missions: BT.MISSIONS.length,
    skills: BT.SKILLS.length,
    enemies: BT.ENEMY_KINDS.length,
    terrain: Object.keys(BT.TERRAIN).length
  };
};
