// Pasar Malam — lima alat bantu. use() -> {ok, msg}; charge hanya
// dikurangi run.js bila ok=true, jadi kegagalan tidak membakar alat.
window.PM = window.PM || {};

PM.Tools = (function () {
  'use strict';

  function key(x, y) { return x + ',' + y; }

  // Ungkap explored dalam radius Chebyshev r di sekitar (cx,cy).
  function reveal(state, cx, cy, r) {
    var added = 0;
    for (var y = cy - r; y <= cy + r; y++) {
      for (var x = cx - r; x <= cx + r; x++) {
        if (x < 0 || y < 0 || x >= state.w || y >= state.h) continue;
        var k = key(x, y);
        if (!state.explored.has(k)) { state.explored.add(k); added++; }
      }
    }
    return added;
  }

  // 1 · Kompas: panah ke gerbang digambar renderer selama compassUntil.
  function useCompass(state, now) {
    state.compassUntil = now + PM.CONFIG.compassMs;
    return { ok: true, msg: 'Kompas berputar — ikuti panah ke gerbang' };
  }

  // 2 · Kapur: tandai posisi pemain + semua jalan tetangga, permanen.
  function useChalk(state) {
    var p = state.player;
    var dirs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    var marked = 0;
    for (var i = 0; i < dirs.length; i++) {
      var x = p.x + dirs[i][0], y = p.y + dirs[i][1];
      if (x < 0 || y < 0 || x >= state.w || y >= state.h) continue;
      if (state.grid[y][x] !== 0) continue;
      if (!state.chalk.has(key(x, y))) marked++;
      state.chalk.add(key(x, y));
    }
    return { ok: true, msg: 'Kapur menandai ' + marked + ' petak jalan' };
  }

  // 3 · Tali: buka dinding lapak di depan pemain (bukan border).
  function useRope(state) {
    var front = PM.Player.frontCell(state.player);
    var x = front.x, y = front.y;
    if (x <= 0 || y <= 0 || x >= state.w - 1 || y >= state.h - 1) {
      return { ok: false, msg: 'Tali gagal — itu dinding luar pasar' };
    }
    if (state.grid[y][x] !== 1) {
      return { ok: false, msg: 'Tali gagal — di depanmu sudah jalan' };
    }
    state.grid[y][x] = 0;
    state.ropeOpened.add(key(x, y));
    reveal(state, x, y, 1);
    return { ok: true, msg: 'Tali menarik lapak — jalan pintas terbuka' };
  }

  // 4 · Kunang-kunang: ungkap peta radius 6 di sekitar pemain.
  function useFireflies(state) {
    var added = reveal(state, state.player.x, state.player.y,
                       PM.CONFIG.fireflyRadius);
    return { ok: true, msg: 'Kunang-kunang mengungkap ' + added + ' petak' };
  }

  // 5 · Lentera Besar: radius cahaya +2 permanen untuk run ini.
  function useBigLantern(state) {
    state.radius += PM.CONFIG.bigLanternBonus;
    reveal(state, state.player.x, state.player.y, Math.ceil(state.radius));
    return { ok: true, msg: 'Lentera Besar menyala — cahaya melebar' };
  }

  var HANDLERS = [useCompass, useChalk, useRope, useFireflies, useBigLantern];

  function use(state, idx) {
    if (!state || state.status !== 'playing') {
      return { ok: false, msg: '' };
    }
    if (idx < 0 || idx >= HANDLERS.length) {
      return { ok: false, msg: '' };
    }
    return HANDLERS[idx](state, Date.now());
  }

  // Sudut panah kompas (radian, 0 = ke kanan) dari pemain ke gerbang,
  // atau null bila kompas tidak aktif. Renderer memakai ini.
  function compassAngle(state, now) {
    if (!state || now >= state.compassUntil) return null;
    var dx = state.info.exit.x - state.player.px;
    var dy = state.info.exit.y - state.player.py;
    return Math.atan2(dy, dx);
  }

  function compassActive(state, now) {
    return !!state && now < state.compassUntil;
  }

  return {
    use: use,
    reveal: reveal,
    compassAngle: compassAngle,
    compassActive: compassActive
  };
})();
