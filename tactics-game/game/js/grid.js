// Barisan Bambu — grid.js
// Geometri papan: petak, jangkauan gerak (Dijkstra biaya terrain),
// jangkauan serangan, dan pencarian jalur untuk AI.
'use strict';

BT.tileAt = function (x, y) {
  var g = BT.state.grid;
  if (!g || x < 0 || y < 0 || x >= g.w || y >= g.h) return null;
  return g.tiles[y * g.w + x];
};

BT.terrainAt = function (x, y) {
  var t = BT.tileAt(x, y);
  return t ? BT.TERRAIN[t] : null;
};

// Petak tetangga empat arah yang masih di dalam papan.
BT.neighbors4 = function (x, y) {
  var g = BT.state.grid;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(function (d) { return { x: x + d[0], y: y + d[1] }; })
    .filter(function (p) { return p.x >= 0 && p.y >= 0 && p.x < g.w && p.y < g.h; });
};

BT.unitAt = function (x, y) {
  var found = null;
  BT.state.units.forEach(function (u) {
    if (u.alive && u.x === x && u.y === y) found = u;
  });
  return found;
};

BT.unitById = function (id) {
  var found = null;
  BT.state.units.forEach(function (u) { if (u.id === id) found = u; });
  return found;
};

// Biaya masuk petak untuk unit (pasif Langkah Pematang meringankan pematang).
BT.enterCost = function (unit, x, y) {
  var t = BT.terrainAt(x, y);
  if (!t || !t.passable) return Infinity;
  var cost = t.moveCost;
  var tile = BT.tileAt(x, y);
  if ((tile === 'pematang' || tile === 'jembatan') &&
      BT.passivePower(unit, 'Langkah Pematang') > 0) {
    cost = Math.max(1, cost - 0); // sudah 1; pasif memberi +move di moveRange
  }
  return cost;
};

// Semua petak yang bisa dicapai unit dalam satu giliran gerak.
// Petak berisi kawan boleh dilewati tapi tidak boleh berhenti;
// petak berisi musuh tidak bisa dilewati.
BT.moveRange = function (unit) {
  var g = BT.state.grid;
  var budget = unit.move + (BT.passivePower(unit, 'Langkah Pematang') > 0 ? 1 : 0);
  var dist = {};
  var prev = {};
  var startKey = BT.key(unit.x, unit.y);
  dist[startKey] = 0;
  var queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (queue.length) {
    // Ambil biaya terkecil (papan kecil, antrean sederhana cukup).
    var bi = 0;
    for (var i = 1; i < queue.length; i++) if (queue[i].cost < queue[bi].cost) bi = i;
    var cur = queue.splice(bi, 1)[0];
    if (cur.cost > dist[BT.key(cur.x, cur.y)]) continue;
    for (var d = 0; d < 4; d++) {
      var nx = cur.x + dirs[d][0], ny = cur.y + dirs[d][1];
      if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) continue;
      var occ = BT.unitAt(nx, ny);
      if (occ && occ.side !== unit.side) continue;
      var step = BT.enterCost(unit, nx, ny);
      if (!isFinite(step)) continue;
      var nc = cur.cost + step;
      var k = BT.key(nx, ny);
      if (nc <= budget && (dist[k] === undefined || nc < dist[k])) {
        dist[k] = nc;
        prev[k] = BT.key(cur.x, cur.y);
        queue.push({ x: nx, y: ny, cost: nc });
      }
    }
  }
  var tiles = [];
  Object.keys(dist).forEach(function (k) {
    var parts = k.split(',');
    var x = +parts[0], y = +parts[1];
    if (x === unit.x && y === unit.y) return;
    if (BT.unitAt(x, y)) return; // tidak berhenti di petak terisi
    tiles.push({ x: x, y: y, cost: dist[k] });
  });
  return { tiles: tiles, dist: dist, prev: prev };
};

// Petak dalam jangkauan serangan unit dari posisinya sekarang
// (teras tinggi dan pasif Tombak Panjang menambah jangkauan maksimum).
BT.effectiveRangeMax = function (unit) {
  var max = unit.rangeMax;
  var t = BT.terrainAt(unit.x, unit.y);
  if (t) max += t.rangeMod;
  if (BT.passivePower(unit, 'Tombak Panjang') > 0 &&
      BT.formationBonus(unit).neighbors > 0) max += 1;
  return max;
};

BT.attackTiles = function (unit) {
  var g = BT.state.grid;
  var max = BT.effectiveRangeMax(unit);
  var tiles = [];
  for (var y = 0; y < g.h; y++) {
    for (var x = 0; x < g.w; x++) {
      var d = BT.dist(unit.x, unit.y, x, y);
      if (d >= unit.rangeMin && d <= max) tiles.push({ x: x, y: y });
    }
  }
  return tiles;
};

BT.inRange = function (unit, tx, ty) {
  var d = BT.dist(unit.x, unit.y, tx, ty);
  return d >= unit.rangeMin && d <= BT.effectiveRangeMax(unit);
};

// Jalur terpendek (untuk AI mendekati sasaran): daftar petak langkah.
// Mengabaikan batas move; biaya terrain tetap dihitung.
BT.pathToward = function (unit, tx, ty) {
  var g = BT.state.grid;
  var dist = {}, prev = {};
  var startKey = BT.key(unit.x, unit.y);
  dist[startKey] = 0;
  var queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var goalKey = null;
  while (queue.length) {
    var bi = 0;
    for (var i = 1; i < queue.length; i++) if (queue[i].cost < queue[bi].cost) bi = i;
    var cur = queue.splice(bi, 1)[0];
    var ck = BT.key(cur.x, cur.y);
    if (cur.cost > dist[ck]) continue;
    if (cur.x === tx && cur.y === ty) { goalKey = ck; break; }
    for (var d = 0; d < 4; d++) {
      var nx = cur.x + dirs[d][0], ny = cur.y + dirs[d][1];
      if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) continue;
      var occ = BT.unitAt(nx, ny);
      if (occ && occ.id !== unit.id && !(nx === tx && ny === ty)) continue;
      var step = BT.enterCost(unit, nx, ny);
      if (!isFinite(step)) continue;
      var nc = cur.cost + step;
      var k = BT.key(nx, ny);
      if (dist[k] === undefined || nc < dist[k]) {
        dist[k] = nc; prev[k] = ck;
        queue.push({ x: nx, y: ny, cost: nc });
      }
    }
  }
  if (!goalKey) return [];
  var path = [];
  var k2 = goalKey;
  while (k2 && k2 !== startKey) {
    var p = k2.split(',');
    path.unshift({ x: +p[0], y: +p[1] });
    k2 = prev[k2];
  }
  return path;
};
