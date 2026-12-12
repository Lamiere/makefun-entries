// Pasar Malam — generator labirin deterministik + BFS.
// grid: array h baris x w kolom; 1 = dinding/lapak, 0 = jalan. w,h ganjil.
window.PM = window.PM || {};

PM.Maze = (function () {
  'use strict';

  // Hash string -> int 32-bit (FNV-1a), stabil antar-run.
  function hashSeed(str) {
    var h = 0x811c9dc5;
    str = String(str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  // RNG deterministik dari seed string (mulberry32).
  function rng(seedStr) {
    var a = hashSeed(seedStr) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Perfect maze via recursive backtracker iteratif di sel ganjil,
  // lalu buka ~8% dinding dalam tambahan supaya ada loop/jalan pintas.
  function generate(w, h, seedStr) {
    if (w % 2 === 0) w += 1;
    if (h % 2 === 0) h += 1;
    var rand = rng(seedStr);
    var grid = [];
    var x, y;
    for (y = 0; y < h; y++) {
      var row = [];
      for (x = 0; x < w; x++) row.push(1);
      grid.push(row);
    }

    // Backtracker: tumpukan sel ganjil yang sudah dikunjungi.
    var visited = {};
    var stack = [[1, 1]];
    grid[1][1] = 0;
    visited['1,1'] = true;
    var dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var cx = cur[0], cy = cur[1];
      var options = [];
      for (var i = 0; i < dirs.length; i++) {
        var nx = cx + dirs[i][0], ny = cy + dirs[i][1];
        if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && !visited[nx + ',' + ny]) {
          options.push([nx, ny]);
        }
      }
      if (!options.length) { stack.pop(); continue; }
      var next = options[Math.floor(rand() * options.length)];
      // Robohkan dinding di antara sel sekarang dan sel berikutnya.
      grid[(cy + next[1]) / 2][(cx + next[0]) / 2] = 0;
      grid[next[1]][next[0]] = 0;
      visited[next[0] + ',' + next[1]] = true;
      stack.push(next);
    }

    // Buka ~8% dinding dalam (bukan border) yang memisahkan dua jalan.
    var inner = [];
    for (y = 1; y < h - 1; y++) {
      for (x = 1; x < w - 1; x++) {
        if (grid[y][x] !== 1) continue;
        var horiz = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
        var vert = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
        if (horiz || vert) inner.push([x, y]);
      }
    }
    // Acak deterministik lalu buka 8% pertama.
    for (var j = inner.length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = inner[j]; inner[j] = inner[k]; inner[k] = tmp;
    }
    var openCount = Math.floor(inner.length * 0.08);
    for (var m = 0; m < openCount; m++) {
      grid[inner[m][1]][inner[m][0]] = 0;
    }
    return grid;
  }

  function inBounds(grid, x, y) {
    return y >= 0 && y < grid.length && x >= 0 && x < grid[0].length;
  }

  function isOpen(grid, x, y) {
    return inBounds(grid, x, y) && grid[y][x] === 0;
  }

  // Jarak BFS dari (sx,sy) ke semua sel; -1 = tak terjangkau/dinding.
  function dist(grid, sx, sy) {
    var h = grid.length, w = grid[0].length;
    var d = [];
    for (var y = 0; y < h; y++) {
      var row = [];
      for (var x = 0; x < w; x++) row.push(-1);
      d.push(row);
    }
    if (!isOpen(grid, sx, sy)) return d;
    var queue = [[sx, sy]];
    d[sy][sx] = 0;
    var head = 0;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < queue.length) {
      var cur = queue[head++];
      for (var i = 0; i < 4; i++) {
        var nx = cur[0] + dirs[i][0], ny = cur[1] + dirs[i][1];
        if (isOpen(grid, nx, ny) && d[ny][nx] === -1) {
          d[ny][nx] = d[cur[1]][cur[0]] + 1;
          queue.push([nx, ny]);
        }
      }
    }
    return d;
  }

  // Jalur terpendek BFS; array [x,y] termasuk start & target, atau null.
  function bfs(grid, sx, sy, tx, ty) {
    if (!isOpen(grid, sx, sy) || !isOpen(grid, tx, ty)) return null;
    if (sx === tx && sy === ty) return [[sx, sy]];
    var prev = {};
    var queue = [[sx, sy]];
    prev[sx + ',' + sy] = null;
    var head = 0;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < queue.length) {
      var cur = queue[head++];
      if (cur[0] === tx && cur[1] === ty) break;
      for (var i = 0; i < 4; i++) {
        var nx = cur[0] + dirs[i][0], ny = cur[1] + dirs[i][1];
        var key = nx + ',' + ny;
        if (isOpen(grid, nx, ny) && !(key in prev)) {
          prev[key] = cur;
          queue.push([nx, ny]);
        }
      }
    }
    if (!((tx + ',' + ty) in prev)) return null;
    var path = [];
    var node = [tx, ty];
    while (node) {
      path.push(node);
      node = prev[node[0] + ',' + node[1]];
    }
    path.reverse();
    return path;
  }

  // Jumlah sel jalan — dipakai audit kepadatan & penempatan landmark.
  function countOpen(grid) {
    var n = 0;
    for (var y = 0; y < grid.length; y++) {
      for (var x = 0; x < grid[0].length; x++) {
        if (grid[y][x] === 0) n++;
      }
    }
    return n;
  }

  // Sel jalan buntu (tepat satu tetangga jalan) — tempat enak
  // menyembunyikan koin/kunci supaya pemain mau menjelajah.
  function deadEnds(grid) {
    var out = [];
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var y = 1; y < grid.length - 1; y++) {
      for (var x = 1; x < grid[0].length - 1; x++) {
        if (grid[y][x] !== 0) continue;
        var open = 0;
        for (var i = 0; i < 4; i++) {
          if (isOpen(grid, x + dirs[i][0], y + dirs[i][1])) open++;
        }
        if (open === 1) out.push([x, y]);
      }
    }
    return out;
  }

  // Salinan dalam grid (run memakai salinan mutable).
  function clone(grid) {
    return grid.map(function (row) { return row.slice(); });
  }

  return {
    hashSeed: hashSeed,
    countOpen: countOpen,
    deadEnds: deadEnds,
    clone: clone,
    rng: rng,
    generate: generate,
    bfs: bfs,
    dist: dist,
    isOpen: isOpen,
    inBounds: inBounds
  };
})();
