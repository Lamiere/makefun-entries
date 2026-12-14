// Barisan Bambu — ai.js
// AI perampok kabut: sederhana tapi berfungsi. Mereka mengincar unit
// desa yang lemah atau sendirian, dan senang memukul anggota barisan
// untuk memecahnya. Bergerak memakai jalur biaya-terrain termurah.
'use strict';

// Skor sasaran: makin tinggi makin diincar.
BT.aiTargetScore = function (enemy, target) {
  var score = 100 - target.hp;                       // yang sekarat dulu
  if (!BT.inLine(target)) score += 18;               // sendirian = empuk
  if (BT.inLine(target)) score += 10;                // atau pecahkan barisan
  if (target.healer) score += 22;                    // tabib berbahaya
  if (target.buffer) score += 12;                    // penabuh moral
  score -= BT.dist(enemy.x, enemy.y, target.x, target.y) * 2;
  return score;
};

BT.aiChooseTarget = function (enemy) {
  var best = null, bestScore = -Infinity;
  BT.state.units.forEach(function (u) {
    if (!u.alive || u.side !== 'player') return;
    var s = BT.aiTargetScore(enemy, u);
    if (s > bestScore) { bestScore = s; best = u; }
  });
  return best;
};

// Musuh yang bisa diserang dari posisi sekarang, urut skor.
BT.aiAttackable = function (enemy) {
  return BT.state.units.filter(function (u) {
    return u.alive && u.side === 'player' && BT.inRange(enemy, u.x, u.y);
  }).sort(function (a, b) {
    return BT.aiTargetScore(enemy, b) - BT.aiTargetScore(enemy, a);
  });
};

// Gerakkan musuh mendekati sasaran sejauh anggaran geraknya,
// berhenti di petak kosong terakhir sebelum sasaran.
// Musuh yang terluka parah mundur selangkah ke arah baris belakang
// bila tidak ada sasaran yang bisa dipukul — kabut tidak bunuh diri.
BT.aiShouldRetreat = function (enemy) {
  return enemy.hp <= Math.ceil(enemy.maxHp * 0.25) &&
    BT.aiAttackable(enemy).length === 0;
};

BT.aiMoveToward = function (enemy, target) {
  var path = BT.pathToward(enemy, target.x, target.y);
  if (!path.length) return false;
  var budget = enemy.move;
  var dest = null;
  for (var i = 0; i < path.length; i++) {
    var step = path[i];
    if (step.x === target.x && step.y === target.y) break;
    var cost = BT.enterCost(enemy, step.x, step.y);
    if (!isFinite(cost) || cost > budget) break;
    if (BT.unitAt(step.x, step.y)) break;
    budget -= cost;
    dest = step;
    // Berhenti begitu sasaran masuk jangkauan serangan.
    var probe = { x: dest.x, y: dest.y };
    var d = BT.dist(probe.x, probe.y, target.x, target.y);
    if (d >= enemy.rangeMin && d <= enemy.rangeMax) break;
  }
  if (!dest) return false;
  enemy.x = dest.x; enemy.y = dest.y;
  enemy.moved = true;
  BT.state.lastEvent = { type: 'move', unitId: enemy.id, x: dest.x, y: dest.y };
  BT.sfx('move');
  return true;
};

// Satu giliran penuh satu musuh.
BT.aiTakeTurn = function (enemy) {
  if (!enemy.alive) return;
  var target = BT.aiChooseTarget(enemy);
  if (!target) return;
  if (BT.aiShouldRetreat(enemy) && enemy.y > 0 &&
      !BT.unitAt(enemy.x, enemy.y - 1) &&
      BT.terrainAt(enemy.x, enemy.y - 1).passable) {
    enemy.y -= 1;
    enemy.moved = true;
    enemy.acted = true;
    BT.log(enemy.name + ' mundur ke kabut.');
    return;
  }
  var attackable = BT.aiAttackable(enemy);
  if (!attackable.length) {
    BT.aiMoveToward(enemy, target);
    attackable = BT.aiAttackable(enemy);
  }
  if (attackable.length) {
    var victim = attackable[0];
    BT.resolveAttack(enemy, victim, null);
    if (victim.alive) BT.resolveCounter(victim, enemy);
  }
  enemy.acted = true;
};

// Fase musuh utuh, urut kecepatan (bar urutan giliran tetap masuk akal).
BT.aiPhase = function () {
  var enemies = BT.state.units
    .filter(function (u) { return u.alive && u.side === 'enemy'; })
    .sort(function (a, b) { return b.speed - a.speed; });
  enemies.forEach(function (enemy) {
    if (BT.state.screen !== 'battle') return;
    BT.aiTakeTurn(enemy);
    BT.checkEnd();
  });
};
