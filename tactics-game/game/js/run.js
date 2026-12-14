// Barisan Bambu — run.js
// Mesin keadaan permainan: mulai misi, pilih/gerak/serang, skill,
// akhir giliran, syarat menang/kalah, dan keadaan demo untuk screenshot.
'use strict';

BT.state = {
  screen: 'missions',
  mission: null,
  grid: null,
  units: [],
  turn: 1,
  phase: 'player',
  selectedId: null,
  cursor: { x: 0, y: 0 },
  moveTiles: [],
  attackTiles: [],
  preview: null,
  turnOrder: [],
  morale: { player: BT.FORMATION.moraleStart, enemy: BT.FORMATION.moraleStart },
  log: [],
  lastEvent: null,
  objectiveText: '',
  gold: 0,
  cleared: {}
};

var nextUid = 1;

// Pasukan desa baku: 8 unit dalam dua baris (barisan langsung terbentuk).
// Indeks form = jenis*3 + pangkat; campuran Terlatih/Veteran supaya
// misi awal bisa dimenangkan dan siluetnya beda-beda.
var SQUAD_FORMS = [2, 14, 25, 50, 73, 61, 122, 133];

BT.deploySquad = function (grid) {
  var units = [];
  var w = grid.w, h = grid.h;
  var startX = Math.max(0, Math.floor(w / 2) - 4);
  SQUAD_FORMS.forEach(function (formIdx, i) {
    var form = BT.FORMS[formIdx % BT.FORMS.length];
    var row = i < 4 ? h - 2 : h - 1;
    var x = startX + (i % 4) * 2;
    if (x >= w) x = w - 1 - (i % 4);
    units.push(BT.makeUnit(form, 'player', x, row, nextUid++));
  });
  return units;
};

BT.deployEnemies = function (mission, grid) {
  var units = [];
  var rand = BT.rng(mission.seed * 31 + 7);
  var w = grid.w;
  var placed = {};
  for (var i = 0; i < mission.enemyCount; i++) {
    // Jenis musuh naik tingkat mengikuti bab kampanye.
    var arch = Math.floor(rand() * 12);
    var tier = BT.clamp(mission.tierBonus + (rand() < 0.3 ? 1 : 0), 0, 2);
    if (mission.objective === 'boss' && i === 0) { arch = 10; tier = 2; }
    var kind = BT.ENEMY_KINDS[arch * 3 + tier];
    var x = 0, y = 0, tries = 0;
    do {
      x = Math.floor(rand() * w);
      y = Math.floor(rand() * 2);
      tries++;
    } while ((placed[BT.key(x, y)] || !BT.TERRAIN[grid.tiles[y * w + x]].passable) && tries < 40);
    placed[BT.key(x, y)] = true;
    units.push(BT.makeUnit(kind, 'enemy', x, y, nextUid++));
  }
  return units;
};

BT.refreshTurnOrder = function () {
  BT.state.turnOrder = BT.state.units
    .filter(function (u) { return u.alive; })
    .sort(function (a, b) { return b.speed - a.speed || a.id - b.id; })
    .map(function (u) { return u.id; });
};

BT.startMission = function (index) {
  var mission = BT.MISSIONS[BT.clamp(index, 0, BT.MISSIONS.length - 1)];
  nextUid = 1;
  BT.battleSeed = mission.seed * 1000 + 17;
  var grid = BT.buildGrid(mission);
  BT.state.mission = mission;
  BT.state.grid = grid;
  BT.state.units = BT.deploySquad(grid).concat(BT.deployEnemies(mission, grid));
  BT.state.turn = 1;
  BT.state.phase = 'player';
  BT.state.selectedId = null;
  BT.state.moveTiles = [];
  BT.state.attackTiles = [];
  BT.state.preview = null;
  BT.state.morale = { player: BT.FORMATION.moraleStart, enemy: BT.FORMATION.moraleStart };
  BT.state.log = [];
  BT.state.lastEvent = null;
  BT.state.objectiveText = mission.objectiveLabel +
    (mission.surviveTurns ? ' (' + mission.surviveTurns + ' giliran)' : '');
  BT.state.screen = 'battle';
  var first = BT.state.units.filter(function (u) { return u.side === 'player'; })[0];
  BT.state.cursor = { x: first.x, y: first.y };
  BT.refreshTurnOrder();
  BT.log(mission.chapter + ' — ' + mission.name);
  BT.log('Tujuan: ' + BT.state.objectiveText + '. Jaga barisanmu tetap rapat!');
  BT.sfx('turn');
  BT.emit();
};

BT.toMissions = function () {
  BT.state.screen = 'missions';
  BT.state.selectedId = null;
  BT.emit();
};

BT.toRoster = function () {
  BT.state.screen = 'roster';
  BT.emit();
};

BT.selectUnit = function (id) {
  var unit = BT.unitById(id);
  if (!unit || !unit.alive || unit.side !== 'player' ||
      BT.state.phase !== 'player' || unit.acted) {
    BT.sfx('deny');
    return false;
  }
  BT.state.selectedId = id;
  BT.state.cursor = { x: unit.x, y: unit.y };
  BT.state.moveTiles = unit.moved ? [] : BT.moveRange(unit).tiles;
  BT.state.attackTiles = BT.attackTiles(unit);
  BT.updatePreview();
  BT.sfx('select');
  BT.emit();
  return true;
};

BT.clearSelection = function () {
  BT.state.selectedId = null;
  BT.state.moveTiles = [];
  BT.state.attackTiles = [];
  BT.state.preview = null;
};

BT.moveSelectedTo = function (x, y) {
  var unit = BT.unitById(BT.state.selectedId);
  if (!unit || unit.moved) return false;
  var ok = BT.state.moveTiles.some(function (t) { return t.x === x && t.y === y; });
  if (!ok) { BT.sfx('deny'); return false; }
  var wasInLine = BT.inLine(unit);
  unit.x = x; unit.y = y;
  unit.moved = true;
  BT.state.cursor = { x: x, y: y };
  BT.state.moveTiles = [];
  BT.state.attackTiles = BT.attackTiles(unit);
  BT.state.lastEvent = { type: 'move', unitId: unit.id, x: x, y: y };
  BT.log(unit.name + ' bergerak ke ' + BT.TERRAIN[BT.tileAt(x, y)].name + '.');
  if (wasInLine && !BT.inLine(unit)) {
    BT.log(unit.name + ' meninggalkan barisan — perisai bersama hilang.');
  }
  BT.sfx('move');
  BT.updatePreview();
  BT.emit();
  return true;
};

BT.finishUnit = function (unit) {
  unit.acted = true;
  unit.moved = true;
  BT.clearSelection();
  BT.refreshTurnOrder();
};

BT.attackTarget = function (targetId) {
  var unit = BT.unitById(BT.state.selectedId);
  var target = BT.unitById(targetId);
  if (!unit || !target || target.side !== 'enemy' || !target.alive) return false;
  if (!BT.inRange(unit, target.x, target.y)) { BT.sfx('deny'); return false; }
  BT.resolveAttack(unit, target, null);
  if (target.alive && unit.alive) BT.resolveCounter(target, unit);
  BT.finishUnit(unit);
  BT.checkEnd();
  BT.emit();
  return true;
};

// Skill aktif: strike ke musuh, heal/buff ke kawan (atau diri).
BT.useSkill = function (skillId, targetId) {
  var unit = BT.unitById(BT.state.selectedId);
  var skill = BT.skillById(skillId);
  if (!unit || !skill || skill.kind === 'passive') return false;
  if ((unit.cooldowns[skillId] || 0) > 0) { BT.sfx('deny'); return false; }
  var target = targetId ? BT.unitById(targetId) : unit;
  if (!target || !target.alive) return false;
  if (BT.dist(unit.x, unit.y, target.x, target.y) > Math.max(1, skill.range)) {
    BT.sfx('deny'); return false;
  }
  BT.sfx('skill');
  if (skill.kind === 'strike') {
    if (target.side !== 'enemy') return false;
    BT.resolveAttack(unit, target, skill);
    if (target.alive && unit.alive) BT.resolveCounter(target, unit);
  } else if (skill.kind === 'heal') {
    var healed = Math.min(skill.power, target.maxHp - target.hp);
    target.hp += healed;
    BT.log(unit.name + ' memakai ' + skill.name + ': ' + target.name +
      ' pulih ' + healed + ' HP.');
    BT.state.lastEvent = { type: 'heal', unitId: target.id, amount: healed };
    BT.sfx('heal');
  } else if (skill.kind === 'buff') {
    if (skill.baseName === 'Perisai Bersama') {
      BT.state.units.forEach(function (u) {
        if (u.alive && u.side === 'player' && BT.dist(unit.x, unit.y, u.x, u.y) <= 1) {
          u.buffDef = (u.buffDef || 0) + skill.power;
        }
      });
      BT.log(unit.name + ' mengangkat ' + skill.name + ' untuk barisan.');
    } else if (skill.baseName === 'Kabut Penutup') {
      BT.state.units.forEach(function (u) {
        if (u.alive && u.side === 'player' && BT.dist(unit.x, unit.y, u.x, u.y) <= skill.range) {
          u.buffCover = skill.power;
        }
      });
      BT.log(unit.name + ' menebar ' + skill.name + '.');
    } else {
      BT.adjustMorale('player', skill.power, unit.name + ' memakai ' + skill.name);
      if (skill.baseName === 'Semangat Panen') {
        BT.state.units.forEach(function (u) {
          if (u.alive && u.side === 'player') u.hp = Math.min(u.maxHp, u.hp + 3);
        });
      }
    }
    BT.state.lastEvent = { type: 'buff', unitId: unit.id };
  }
  unit.cooldowns[skillId] = skill.cooldown;
  BT.finishUnit(unit);
  BT.checkEnd();
  BT.emit();
  return true;
};

BT.endTurn = function () {
  if (BT.state.screen !== 'battle' || BT.state.phase !== 'player') return;
  BT.clearSelection();
  BT.state.phase = 'enemy';
  BT.log('— Giliran perampok kabut —');
  BT.sfx('turn');
  BT.emit();
  BT.aiPhase();
  if (BT.state.screen !== 'battle') { BT.emit(); return; }
  // Awal giliran pemain berikutnya: reset bendera, cooldown, buff sesaat.
  BT.state.turn++;
  BT.state.phase = 'player';
  BT.state.units.forEach(function (u) {
    u.moved = false; u.acted = false;
    u.buffDef = 0; u.buffCover = 0;
    Object.keys(u.cooldowns).forEach(function (k) {
      if (u.cooldowns[k] > 0) u.cooldowns[k]--;
    });
    // Gubuk menyembuhkan penghuninya sedikit.
    if (u.alive && BT.tileAt(u.x, u.y) === 'gubuk') {
      u.hp = Math.min(u.maxHp, u.hp + 4);
    }
  });
  BT.refreshTurnOrder();
  BT.log('— Giliran ' + BT.state.turn + ': pasukan desa —');
  BT.checkEnd();
  BT.sfx('turn');
  BT.emit();
};

BT.nextUnit = function () {
  var ready = BT.state.units.filter(function (u) {
    return u.alive && u.side === 'player' && !u.acted;
  });
  if (!ready.length) { BT.sfx('deny'); return false; }
  var idx = 0;
  ready.forEach(function (u, i) { if (u.id === BT.state.selectedId) idx = i + 1; });
  return BT.selectUnit(ready[idx % ready.length].id);
};

BT.cursorMove = function (dx, dy) {
  var g = BT.state.grid;
  if (!g) return;
  BT.state.cursor.x = BT.clamp(BT.state.cursor.x + dx, 0, g.w - 1);
  BT.state.cursor.y = BT.clamp(BT.state.cursor.y + dy, 0, g.h - 1);
  BT.updatePreview();
  BT.emit();
};

// Preview mengikuti musuh di bawah kursor bila unit terpilih bisa menyerang.
BT.updatePreview = function () {
  BT.state.preview = null;
  var unit = BT.unitById(BT.state.selectedId);
  if (!unit) return;
  var target = BT.unitAt(BT.state.cursor.x, BT.state.cursor.y);
  if (target && target.side === 'enemy' && BT.inRange(unit, target.x, target.y)) {
    BT.state.preview = BT.previewAttack(unit.id, target.id);
  }
};

// Enter/klik: pilih kawan, gerak ke petak, atau serang musuh di kursor.
BT.confirmCursor = function () {
  if (BT.state.screen !== 'battle' || BT.state.phase !== 'player') return;
  var c = BT.state.cursor;
  var occupant = BT.unitAt(c.x, c.y);
  var selected = BT.unitById(BT.state.selectedId);
  if (selected && occupant && occupant.side === 'enemy') {
    BT.attackTarget(occupant.id);
    return;
  }
  if (occupant && occupant.side === 'player' && !occupant.acted) {
    BT.selectUnit(occupant.id);
    return;
  }
  if (selected && !selected.moved) {
    if (BT.moveSelectedTo(c.x, c.y)) return;
  }
  BT.sfx('deny');
};

BT.cancel = function () {
  BT.clearSelection();
  BT.emit();
};

// Syarat akhir: rout/boss = semua musuh (atau boss) tumbang;
// defend = bertahan sejumlah giliran; kalah = semua unit desa tumbang.
BT.checkEnd = function () {
  if (BT.state.screen !== 'battle') return;
  var playersAlive = BT.state.units.some(function (u) { return u.alive && u.side === 'player'; });
  var enemiesAlive = BT.state.units.some(function (u) { return u.alive && u.side === 'enemy'; });
  var mission = BT.state.mission;
  if (!playersAlive) {
    BT.state.screen = 'defeat';
    BT.state.lastEvent = { type: 'lose' };
    BT.log('Barisan desa runtuh. Kabut mengambil sawah malam ini.');
    BT.sfx('lose');
    return;
  }
  var won = false;
  if (mission.objective === 'defend') {
    won = BT.state.turn > mission.surviveTurns || !enemiesAlive;
  } else {
    won = !enemiesAlive;
  }
  if (won) {
    BT.state.screen = 'victory';
    BT.state.gold += mission.reward;
    BT.state.cleared[mission.index] = true;
    BT.state.lastEvent = { type: 'win', reward: mission.reward };
    BT.log('Kemenangan! Desa aman, hadiah ' + mission.reward + ' gabah.');
    BT.sfx('win');
  }
};

// Keadaan demo untuk screenshot (juri melihat game sungguhan).
BT.demo = function (name) {
  if (name === 'missions') { BT.toMissions(); return; }
  if (name === 'roster') { BT.toRoster(); return; }
  if (name === 'victory') {
    BT.startMission(6);
    BT.state.units.forEach(function (u) {
      if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    });
    BT.checkEnd();
    BT.emit();
    return;
  }
  // battle: tengah pertempuran — pasukan sudah maju membentuk barisan,
  // satu unit terpilih dengan overlay + preview ke musuh terdekat.
  BT.startMission(BT.DEMO_MISSION);
  var players = BT.state.units.filter(function (u) { return u.side === 'player'; });
  var enemies = BT.state.units.filter(function (u) { return u.side === 'enemy'; });
  var g = BT.state.grid;
  var midY = Math.floor(g.h / 2) + 1;
  players.forEach(function (u, i) {
    u.x = Math.max(0, Math.floor(g.w / 2) - 4 + i);
    u.y = midY;
    if (BT.tileAt(u.x, u.y) === 'sungai') u.y = midY + 1;
  });
  enemies.forEach(function (u, i) {
    u.x = Math.max(0, Math.floor(g.w / 2) - 3 + i);
    u.y = Math.max(0, midY - 3);
    if (BT.tileAt(u.x, u.y) === 'sungai') u.y = Math.max(0, midY - 4);
  });
  // Sedikit luka supaya terlihat pertempuran sudah berjalan.
  if (players[1]) players[1].hp = Math.max(1, players[1].hp - 7);
  if (enemies[0]) enemies[0].hp = Math.max(1, enemies[0].hp - 9);
  BT.state.turn = 3;
  BT.refreshTurnOrder();
  var spear = players[0];
  BT.selectUnit(spear.id);
  var nearest = enemies.filter(function (u) { return u.alive; })
    .sort(function (a, b) {
      return BT.dist(spear.x, spear.y, a.x, a.y) - BT.dist(spear.x, spear.y, b.x, b.y);
    })[0];
  if (nearest) {
    // Pindahkan musuh terdekat ke dalam jangkauan tombak untuk preview.
    nearest.x = spear.x; nearest.y = Math.max(0, spear.y - 2);
    BT.state.cursor = { x: nearest.x, y: nearest.y };
    BT.state.attackTiles = BT.attackTiles(spear);
    BT.updatePreview();
  }
  BT.log('Barisan bambu menahan kabut di pematang.');
  BT.emit();
};
