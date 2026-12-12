// Pasar Malam — pemain: posisi sel + posisi piksel halus untuk render.
window.PM = window.PM || {};

PM.Player = (function () {
  'use strict';

  var DELTAS = {
    up:    { dx: 0, dy: -1 },
    down:  { dx: 0, dy: 1 },
    left:  { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 }
  };

  function dirName(dx, dy) {
    if (dx > 0) return 'right';
    if (dx < 0) return 'left';
    if (dy > 0) return 'down';
    return 'up';
  }

  // px,py = posisi halus (dalam satuan sel) yang mengejar x,y —
  // renderer menggambar di px,py supaya gerak terasa meluncur.
  function create(x, y) {
    return {
      x: x, y: y,
      px: x, py: y,
      dir: 'down',
      moving: false,
      stepsTaken: 0
    };
  }

  function facingDelta(dir) {
    return DELTAS[dir] || DELTAS.down;
  }

  // Sel di depan pemain menurut arah hadap (untuk alat Tali).
  function frontCell(player) {
    var d = facingDelta(player.dir);
    return { x: player.x + d.dx, y: player.y + d.dy };
  }

  // Coba melangkah satu sel. Mengembalikan true bila berpindah.
  // Menabrak dinding: arah hadap tetap berubah (penting untuk Tali),
  // posisi tidak berubah. Gerbang terkunci tanpa kunci: tidak masuk.
  function tryStep(state, dx, dy) {
    var p = state.player;
    p.dir = dirName(dx, dy);
    var nx = p.x + dx, ny = p.y + dy;
    if (ny < 0 || ny >= state.h || nx < 0 || nx >= state.w) return false;
    if (state.grid[ny][nx] === 1) return false;
    var isExit = nx === state.info.exit.x && ny === state.info.exit.y;
    if (isExit && state.locked && !state.hasKey) {
      state.blockedByGate = true;
      return false;
    }
    p.x = nx;
    p.y = ny;
    p.moving = true;
    p.stepsTaken++;
    return true;
  }

  // Haluskan px,py menuju x,y; dipanggil tiap frame oleh tick/render.
  // speed = sel per detik.
  function smooth(player, dtMs, speed) {
    var maxMove = (speed || 9) * dtMs / 1000;
    var dx = player.x - player.px;
    var dy = player.y - player.py;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= maxMove || dist === 0) {
      player.px = player.x;
      player.py = player.y;
      player.moving = false;
    } else {
      player.px += dx / dist * maxMove;
      player.py += dy / dist * maxMove;
      player.moving = true;
    }
    return player.moving;
  }

  // Paksa posisi halus = posisi sel (demo mode & restart).
  function snap(player) {
    player.px = player.x;
    player.py = player.y;
    player.moving = false;
  }

  function isAtExit(state) {
    return state.player.x === state.info.exit.x &&
           state.player.y === state.info.exit.y;
  }

  // Jarak Chebyshev dua sel — dipakai radius ungkap & cahaya.
  function chebyshev(ax, ay, bx, by) {
    return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
  }

  return {
    create: create,
    snap: snap,
    isAtExit: isAtExit,
    chebyshev: chebyshev,
    tryStep: tryStep,
    facingDelta: facingDelta,
    frontCell: frontCell,
    dirName: dirName,
    smooth: smooth
  };
})();
