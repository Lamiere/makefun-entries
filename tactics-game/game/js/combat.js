// Barisan Bambu — combat.js
// Mekanik inti BARISAN + preview damage/hit% + alasan meleset +
// penyelesaian serangan dan moral.
'use strict';

// Bonus perisai barisan: kawan hidup tepat di kiri/kanan pada baris y sama.
// Tiap tetangga memberi +def (pasif Dinding Rotan menambah).
BT.formationBonus = function (unit) {
  var neighbors = 0;
  [-1, 1].forEach(function (dx) {
    var u = BT.unitAt(unit.x + dx, unit.y);
    if (u && u.side === unit.side) neighbors++;
  });
  var per = BT.FORMATION.defPerNeighbor +
    (BT.passivePower(unit, 'Dinding Rotan') > 0 ? 1 : 0);
  return { neighbors: neighbors, def: neighbors * per };
};

// Panjang rentetan barisan yang memuat unit (1 = sendirian).
BT.lineLength = function (unit) {
  var len = 1;
  [-1, 1].forEach(function (dx) {
    var x = unit.x + dx;
    while (true) {
      var u = BT.unitAt(x, unit.y);
      if (!u || u.side !== unit.side) break;
      len++;
      x += dx;
    }
  });
  return len;
};

// Apakah unit sedang dalam barisan (punya tetangga sebaris)?
BT.inLine = function (unit) { return BT.formationBonus(unit).neighbors > 0; };

// Pertahanan efektif termasuk barisan dan pasif posisi.
BT.effectiveDef = function (unit) {
  var def = unit.def + BT.formationBonus(unit).def;
  var tile = BT.tileAt(unit.x, unit.y);
  if ((tile === 'jembatan' || tile === 'pematang') &&
      BT.passivePower(unit, 'Berdiri di Gerbang') > 0) def += 2;
  if (unit.buffDef) def += unit.buffDef;
  return def;
};

// Hitung peluang kena + daftar alasan (untuk preview dan feedback meleset).
BT.hitChance = function (attacker, defender, skill) {
  var notes = [];
  var hit = attacker.hit;
  var aTile = BT.terrainAt(attacker.x, attacker.y);
  var dTileKey = BT.tileAt(defender.x, defender.y);
  var dTile = BT.terrainAt(defender.x, defender.y);
  if (aTile && aTile.hitMod !== 0) {
    hit += aTile.hitMod;
    notes.push(BT.TERRAIN[BT.tileAt(attacker.x, attacker.y)].name +
      (aTile.hitMod > 0 ? ' +' : ' ') + aTile.hitMod + '% hit');
  }
  if (dTile && dTile.cover > 0) {
    var cover = dTile.cover;
    if (dTileKey === 'bambu' && BT.passivePower(defender, 'Senyap di Bambu') > 0) cover += 15;
    if (skill && skill.baseName === 'Hujan Anak Panah') {
      notes.push('Hujan Anak Panah menembus cover');
    } else {
      hit -= cover;
      notes.push('cover ' + BT.TERRAIN[dTileKey].name.toLowerCase() + ' -' + cover + '%');
    }
  }
  var morale = BT.state.morale[attacker.side];
  if (morale < BT.FORMATION.brokenBelow) {
    hit -= BT.FORMATION.brokenHitPenalty;
    notes.push('moral pecah -' + BT.FORMATION.brokenHitPenalty + '%');
  } else if (morale > BT.FORMATION.inspiredAbove) {
    hit += BT.FORMATION.inspiredHitBonus;
    notes.push('moral membara +' + BT.FORMATION.inspiredHitBonus + '%');
  }
  if (BT.passivePower(attacker, 'Mata Elang') > 0) {
    hit += 8; notes.push('Mata Elang +8%');
  }
  if (defender.buffCover) {
    hit -= defender.buffCover;
    notes.push('kabut penutup -' + defender.buffCover + '%');
  }
  return { hit: BT.clamp(Math.round(hit), 5, 99), notes: notes };
};

// Damage dasar sebelum variasi acak.
BT.baseDamage = function (attacker, defender, skill) {
  var atk = attacker.atk;
  if (BT.passivePower(attacker, 'Warisan Leluhur') > 0) atk += 2;
  if (skill) {
    atk += skill.power;
    if (skill.baseName === 'Tusukan Barisan') {
      atk += BT.formationBonus(attacker).neighbors * 2;
    }
    if (skill.baseName === 'Pecah Barisan' && BT.inLine(defender)) atk += 4;
    var dTile = BT.tileAt(defender.x, defender.y);
    if (skill.baseName === 'Jaga Jembatan' &&
        (dTile === 'jembatan' || dTile === 'sungai')) atk += 5;
  }
  return Math.max(BT.COMBAT.minDamage, atk - BT.effectiveDef(defender));
};

// Preview lengkap sebelum menyerang — yang ditampilkan popup tampilan.
BT.previewAttack = function (attackerId, defenderId, skillId) {
  var attacker = BT.unitById(attackerId);
  var defender = BT.unitById(defenderId);
  if (!attacker || !defender) return null;
  var skill = (skillId !== undefined && skillId !== null) ? BT.skillById(skillId) : null;
  var hc = BT.hitChance(attacker, defender, skill);
  var base = BT.baseDamage(attacker, defender, skill);
  var crit = attacker.crit +
    (skill && skill.baseName === 'Racun Sumpit' ? 15 : 0) +
    (BT.passivePower(attacker, 'Mata Elang') > 0 ? 8 : 0);
  var notes = hc.notes.slice();
  var fb = BT.formationBonus(defender);
  if (fb.neighbors > 0) {
    notes.push('barisan musuh +' + fb.def + ' def (' + fb.neighbors + ' tetangga)');
  }
  var preview = {
    attackerId: attackerId, defenderId: defenderId,
    hit: hc.hit,
    dmgMin: Math.max(1, base - BT.COMBAT.variance),
    dmgMax: base + BT.COMBAT.variance,
    crit: BT.clamp(crit, 0, 80),
    critDamage: Math.round(base * BT.COMBAT.critMultiplier),
    defenderHp: defender.hp,
    lethal: base - BT.COMBAT.variance >= defender.hp,
    notes: notes,
    counter: null
  };
  // Serangan balasan bila pembela masih dalam jangkauannya sendiri.
  if (BT.inRange(defender, attacker.x, attacker.y) && !defender.healer) {
    var chc = BT.hitChance(defender, attacker, null);
    var cbase = BT.baseDamage(defender, attacker, null) +
      (BT.passivePower(defender, 'Serangan Balik') > 0 ? 3 : 0);
    preview.counter = {
      hit: chc.hit,
      dmgMin: Math.max(1, cbase - BT.COMBAT.variance),
      dmgMax: cbase + BT.COMBAT.variance
    };
  }
  return preview;
};

BT.adjustMorale = function (side, delta, reason) {
  var m = BT.state.morale;
  m[side] = BT.clamp(m[side] + delta, BT.FORMATION.moraleMin, BT.FORMATION.moraleMax);
  if (reason) BT.log(reason + ' (moral ' + (side === 'player' ? 'desa' : 'perampok') +
    ' ' + m[side] + ')');
};

// Selesaikan satu serangan. Mengembalikan ringkasan untuk log/efek.
// Alasan meleset diambil dari catatan hitChance terbesar.
BT.resolveAttack = function (attacker, defender, skill) {
  var preview = BT.previewAttack(attacker.id, defender.id, skill ? skill.id : null);
  var result = { hit: false, crit: false, damage: 0, killed: false, reason: '' };
  var roll = BT.roll() * 100;
  if (roll >= preview.hit) {
    // Alasan meleset = penalti terbesar, bukan bonus penyerang.
    var penalty = preview.notes.filter(function (n) { return n.indexOf('-') >= 0; })[0];
    result.reason = penalty || 'gerakan musuh menghindar';
    BT.state.lastEvent = { type: 'miss', attackerId: attacker.id, defenderId: defender.id, reason: result.reason };
    BT.log(attacker.name + ' meleset menyerang ' + defender.name + ' — ' + result.reason + '.');
    BT.sfx('miss');
    return result;
  }
  result.hit = true;
  var base = BT.baseDamage(attacker, defender, skill);
  var variance = Math.floor(BT.roll() * (BT.COMBAT.variance * 2 + 1)) - BT.COMBAT.variance;
  var damage = Math.max(1, base + variance);
  if (BT.roll() * 100 < preview.crit) {
    result.crit = true;
    damage = Math.round(damage * BT.COMBAT.critMultiplier);
  }
  result.damage = damage;
  var wasInLine = BT.inLine(defender);
  defender.hp -= damage;
  BT.log(attacker.name + (result.crit ? ' KRITIKAL ' : ' memukul ') +
    defender.name + ' -' + damage + ' HP' +
    (defender.hp > 0 ? ' (sisa ' + defender.hp + ')' : '') + '.');
  BT.sfx(result.crit ? 'crit' : 'hit');
  if (defender.hp <= 0) {
    defender.hp = 0;
    defender.alive = false;
    result.killed = true;
    BT.log(defender.name + ' tumbang!');
    BT.sfx('death');
    BT.adjustMorale(attacker.side, BT.FORMATION.moraleGainOnKill,
      'Kemenangan kecil menaikkan semangat');
    // Barisan yang kehilangan anggota: tetangga yang kini sendirian
    // membuat moral pihaknya turun.
    if (wasInLine) {
      BT.adjustMorale(defender.side, -BT.FORMATION.moraleLossOnBreak,
        'Barisan ' + (defender.side === 'player' ? 'desa' : 'perampok') + ' pecah');
    }
  }
  BT.state.lastEvent = {
    type: result.killed ? 'death' : (result.crit ? 'crit' : 'hit'),
    attackerId: attacker.id, defenderId: defender.id, damage: damage
  };
  return result;
};

// Serangan balasan pembela (tanpa rantai balasan berikutnya).
BT.resolveCounter = function (defender, attacker) {
  if (!defender.alive || defender.healer) return null;
  if (!BT.inRange(defender, attacker.x, attacker.y)) return null;
  BT.log(defender.name + ' membalas!');
  return BT.resolveAttack(defender, attacker, null);
};
