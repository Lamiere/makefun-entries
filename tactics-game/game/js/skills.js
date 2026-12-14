// Barisan Bambu — skills.js
// 96 skill: 24 dasar x 4 tingkat (I-IV). Skill aktif dipakai lewat
// BT.useSkill; skill pasif mengubah angka di combat.js.
'use strict';

// kind: 'strike' serangan bertenaga, 'heal' sembuh kawan, 'buff' moral/def,
// 'passive' selalu aktif. power = bonus damage/sembuh per tingkat dasar.
var SKILL_BASES = [
  { name: 'Tusukan Barisan', kind: 'strike', power: 4, range: 2, cooldown: 2, desc: 'Tusukan dari balik perisai tetangga; +damage per tetangga sebaris.' },
  { name: 'Perisai Bersama', kind: 'buff', power: 3, range: 1, cooldown: 3, desc: 'Tetangga sebaris +pertahanan satu giliran.' },
  { name: 'Hujan Anak Panah', kind: 'strike', power: 3, range: 4, cooldown: 3, desc: 'Tembakan melengkung menembus cover bambu.' },
  { name: 'Racun Sumpit', kind: 'strike', power: 5, range: 3, cooldown: 2, desc: 'Jarum beracun; crit lebih sering.' },
  { name: 'Tebasan Pendekar', kind: 'strike', power: 6, range: 1, cooldown: 2, desc: 'Satu tebasan penuh tenaga.' },
  { name: 'Langkah Pematang', kind: 'passive', power: 1, range: 0, cooldown: 0, desc: 'Bergerak +1 di pematang dan jembatan.' },
  { name: 'Ramuan Daun Sirih', kind: 'heal', power: 10, range: 2, cooldown: 2, desc: 'Menyembuhkan kawan di dekat barisan.' },
  { name: 'Mantra Petir Sawah', kind: 'strike', power: 7, range: 3, cooldown: 3, desc: 'Petir menyambar dari awan rendah.' },
  { name: 'Cangkul Berani', kind: 'strike', power: 4, range: 1, cooldown: 1, desc: 'Ayunan cangkul petani yang marah.' },
  { name: 'Tembakan Penentu', kind: 'strike', power: 8, range: 4, cooldown: 4, desc: 'Satu tembakan, satu sasaran.' },
  { name: 'Berdiri di Gerbang', kind: 'passive', power: 2, range: 0, cooldown: 0, desc: '+pertahanan saat di jembatan atau pematang.' },
  { name: 'Irama Kentongan', kind: 'buff', power: 8, range: 2, cooldown: 3, desc: 'Moral pasukan naik; barisan tidak goyah.' },
  { name: 'Tombak Panjang', kind: 'passive', power: 1, range: 0, cooldown: 0, desc: 'Jangkauan serangan +1 saat sebaris dengan kawan.' },
  { name: 'Dinding Rotan', kind: 'passive', power: 2, range: 0, cooldown: 0, desc: 'Bonus perisai barisan +1 per tetangga.' },
  { name: 'Bidik Teras', kind: 'passive', power: 10, range: 0, cooldown: 0, desc: '+hit saat menembak dari teras tinggi.' },
  { name: 'Senyap di Bambu', kind: 'passive', power: 15, range: 0, cooldown: 0, desc: 'Cover bambu lebih kuat untuk unit ini.' },
  { name: 'Serangan Balik', kind: 'passive', power: 3, range: 0, cooldown: 0, desc: 'Serangan balasan +damage.' },
  { name: 'Napas Panjang', kind: 'heal', power: 6, range: 0, cooldown: 3, desc: 'Menyembuhkan diri sendiri.' },
  { name: 'Kabut Penutup', kind: 'buff', power: 15, range: 2, cooldown: 4, desc: 'Kawan di sekitar lebih sulit dikenai.' },
  { name: 'Pecah Barisan', kind: 'strike', power: 5, range: 1, cooldown: 3, desc: 'Damage bonus ke musuh yang sebaris; moral mereka turun.' },
  { name: 'Jaga Jembatan', kind: 'strike', power: 5, range: 1, cooldown: 2, desc: 'Bonus besar melawan musuh di sungai/jembatan.' },
  { name: 'Semangat Panen', kind: 'buff', power: 5, range: 2, cooldown: 4, desc: 'Kawan pulih sedikit dan moral naik.' },
  { name: 'Mata Elang', kind: 'passive', power: 8, range: 0, cooldown: 0, desc: '+hit dan +crit permanen.' },
  { name: 'Warisan Leluhur', kind: 'passive', power: 2, range: 0, cooldown: 0, desc: '+serangan dan +pertahanan permanen.' }
];
var SKILL_TIERS = ['I', 'II', 'III', 'IV'];

BT.SKILLS = [];
(function buildSkills() {
  var id = 0;
  SKILL_BASES.forEach(function (base) {
    SKILL_TIERS.forEach(function (tier, ti) {
      BT.SKILLS.push({
        id: id++,
        name: base.name + ' ' + tier,
        baseName: base.name,
        tier: ti + 1,
        kind: base.kind,
        power: base.power + ti * Math.max(1, Math.round(base.power / 2)),
        range: base.range,
        cooldown: Math.max(0, base.cooldown - (ti === 3 ? 1 : 0)),
        desc: base.desc
      });
    });
  });
})();

BT.skillById = function (id) { return BT.SKILLS[id] || null; };

// Skill aktif milik unit yang siap dipakai (cooldown habis).
BT.readySkills = function (unit) {
  return (unit.skills || []).map(BT.skillById).filter(function (sk) {
    return sk && sk.kind !== 'passive' && !(unit.cooldowns[sk.id] > 0);
  });
};

// Jumlah bonus pasif tertentu dari skill yang dimiliki unit.
// match: potongan nama dasar, mis. 'Dinding Rotan'.
BT.passivePower = function (unit, baseName) {
  var total = 0;
  (unit.skills || []).forEach(function (sid) {
    var sk = BT.SKILLS[sid];
    if (sk && sk.kind === 'passive' && sk.baseName === baseName) total += sk.power;
  });
  return total;
};
