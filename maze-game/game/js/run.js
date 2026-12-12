// Pasar Malam — state satu run: penempatan lapak, tick, gerak,
// pickup, alat, medali. Renderer/HUD hanya membaca state ini.
window.PM = window.PM || {};

PM.Run = (function () {
  'use strict';

  function key(x, y) { return x + ',' + y; }

  function setMsg(state, msg) {
    state.msg = msg;
    state.msgUntil = Date.now() + PM.CONFIG.toastMs;
  }

  function revealAround(state) {
    PM.Tools.reveal(state, state.player.x, state.player.y,
                    Math.ceil(state.radius));
  }

  // --- Penempatan landmark deterministik ---
  // rng dari seed+'-stalls'; sel jalan, bukan start/exit, jarak BFS
  // dari start >= 4, tersebar (jarak Manhattan antar-lapak dijaga).
  function placeLandmarks(state) {
    var info = state.info;
    var level = info.level;
    var rand = PM.Maze.rng(level.seed + '-stalls');
    var distMap = PM.Maze.dist(state.grid, info.start.x, info.start.y);
    var big = level.w >= 25;

    var candidates = [];
    for (var y = 1; y < state.h - 1; y++) {
      for (var x = 1; x < state.w - 1; x++) {
        if (state.grid[y][x] !== 0) continue;
        if (x === info.start.x && y === info.start.y) continue;
        if (x === info.exit.x && y === info.exit.y) continue;
        if (distMap[y][x] < 4) continue;
        candidates.push({ x: x, y: y, d: distMap[y][x] });
      }
    }
    // Acak deterministik (Fisher-Yates dengan rng seed).
    for (var i = candidates.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = candidates[i]; candidates[i] = candidates[j]; candidates[j] = tmp;
    }

    var placed = [];
    function farEnough(c, minSep) {
      for (var k = 0; k < placed.length; k++) {
        var md = Math.abs(c.x - placed[k].x) + Math.abs(c.y - placed[k].y);
        if (md < minSep) return false;
      }
      return true;
    }
    function place(type, count, filter, pool) {
      var source = pool || candidates;
      var done = 0;
      var seps = [3, 2, 0];
      for (var s = 0; s < seps.length && done < count; s++) {
        for (var c = 0; c < source.length && done < count; c++) {
          var cand = source[c];
          if (state.landmarks.has(key(cand.x, cand.y))) continue;
          if (filter && !filter(cand)) continue;
          if (!farEnough(cand, seps[s])) continue;
          state.landmarks.set(key(cand.x, cand.y),
            { type: type, x: cand.x, y: cand.y, taken: false });
          placed.push(cand);
          done++;
        }
      }
      return done;
    }

    // Kunci dulu: paruh awal jalur (< 60% shortest) supaya adil.
    if (level.locked) {
      var limit = info.shortest * 0.6;
      var got = place('key', 1, function (c) { return c.d < limit; });
      if (!got) place('key', 1, null);
    }
    place('oil', big ? 3 : 2, null);
    place('coffee', 1, null);
    place('clock', 1, null);
    // Koin lebih suka jalan buntu: hadiah untuk yang mau menjelajah.
    var dead = {};
    PM.Maze.deadEnds(state.grid).forEach(function (c) { dead[key(c[0], c[1])] = true; });
    var coinPool = candidates.slice().sort(function (a, b) {
      var da = dead[key(a.x, a.y)] ? 0 : 1;
      var db = dead[key(b.x, b.y)] ? 0 : 1;
      return da - db;
    });
    state.coinsTotal = place('coin', big ? 8 : 6, null, coinPool);

    // Gerbang selalu di exit.
    state.landmarks.set(key(info.exit.x, info.exit.y),
      { type: 'gate', x: info.exit.x, y: info.exit.y, taken: false });
  }

  function newRun(levelIdx) {
    var info = PM.levelInfo(levelIdx);
    var level = info.level;
    var now = Date.now();
    var state = {
      levelIdx: levelIdx,
      info: info,
      grid: PM.Maze.clone(info.grid),
      w: level.w,
      h: level.h,
      player: PM.Player.create(info.start.x, info.start.y),
      landmarks: new Map(),
      coins: 0,
      coinsTotal: 0,
      steps: 0,
      elapsedMs: 0,
      oilMs: level.oil * 1000,
      oilMaxMs: level.oil * 1000,
      radius: PM.CONFIG.startRadius,
      explored: new Set(),
      chalk: new Set(),
      ropeOpened: new Set(),
      charges: level.toolCharges.slice(),
      hasKey: false,
      locked: level.locked,
      frozenUntil: 0,
      compassUntil: 0,
      status: 'playing',
      msg: '',
      msgUntil: 0,
      pathQueue: [],
      lastMoveAt: now,
      startedAt: now,
      sprint: false,
      showMap: false,
      demoFrozen: false,
      blockedByGate: false,
      lastEvent: '',
      eventSeq: 0,
      _stepAcc: 0
    };
    placeLandmarks(state);
    revealAround(state);
    return state;
  }

  function emit(state, event) {
    state.lastEvent = event;
    state.eventSeq++;
  }

  // Pickup landmark di sel tujuan pemain.
  function pickup(state) {
    var lm = state.landmarks.get(key(state.player.x, state.player.y));
    if (!lm || lm.taken || lm.type === 'gate') return;
    lm.taken = true;
    if (lm.type === 'coin') {
      state.coins++;
      emit(state, 'coin');
      setMsg(state, 'Koin terkumpul ' + state.coins + '/' + state.coinsTotal);
    } else if (lm.type === 'oil') {
      state.oilMs = state.oilMaxMs;
      emit(state, 'oil');
      setMsg(state, 'Lapak Minyak — lentera terisi penuh');
    } else if (lm.type === 'coffee') {
      state.elapsedMs = Math.max(0, state.elapsedMs - PM.CONFIG.coffeeBonusMs);
      emit(state, 'coffee');
      setMsg(state, 'Warung Kopi — waktu tercatat −10 detik');
    } else if (lm.type === 'clock') {
      state.frozenUntil = Date.now() + PM.CONFIG.clockFreezeMs;
      emit(state, 'clock');
      setMsg(state, 'Tukang Jam — timer & minyak beku 10 detik');
    } else if (lm.type === 'key') {
      state.hasKey = true;
      emit(state, 'key');
      setMsg(state, 'Kunci Gerbang didapat — menuju gerbang keluar');
    }
  }

  // Satu langkah nyata (manual atau dari antrian klik).
  function stepOnce(state, dx, dy) {
    state.blockedByGate = false;
    var moved = PM.Player.tryStep(state, dx, dy);
    if (!moved) {
      if (state.blockedByGate) {
        setMsg(state, 'Gerbang terkunci — cari kunci di lapak penjaga');
        emit(state, 'locked');
      }
      return false;
    }
    state.steps++;
    state.lastMoveAt = Date.now();
    emit(state, 'step');
    pickup(state);
    revealAround(state);
    if (PM.Player.isAtExit(state)) {
      // tryStep sudah menolak gerbang terkunci tanpa kunci,
      // jadi sampai di exit berarti menang.
      state.status = 'won';
      state.pathQueue = [];
      emit(state, 'win');
      setMsg(state, 'Sampai di Gerbang Keluar!');
    }
    return true;
  }

  // Gerak manual: membatalkan antrian klik.
  function move(state, dx, dy) {
    if (!state || state.status !== 'playing') return false;
    state.pathQueue = [];
    return stepOnce(state, dx, dy);
  }

  // Klik sel tujuan: BFS, antrian = jalur tanpa sel sekarang.
  function clickPath(state, tx, ty) {
    if (!state || state.status !== 'playing') return false;
    if (tx < 0 || ty < 0 || tx >= state.w || ty >= state.h) return false;
    var target = { x: tx, y: ty };
    if (state.grid[ty][tx] === 1) {
      // Klik dinding/lapak: tuju jalan tetangga terdekat dari pemain.
      var distMap = PM.Maze.dist(state.grid, state.player.x, state.player.y);
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      var best = null, bestD = Infinity;
      for (var i = 0; i < 4; i++) {
        var nx = tx + dirs[i][0], ny = ty + dirs[i][1];
        if (nx < 0 || ny < 0 || nx >= state.w || ny >= state.h) continue;
        if (state.grid[ny][nx] !== 0) continue;
        if (distMap[ny][nx] >= 0 && distMap[ny][nx] < bestD) {
          bestD = distMap[ny][nx];
          best = { x: nx, y: ny };
        }
      }
      if (!best) return false;
      target = best;
    }
    var path = PM.Maze.bfs(state.grid, state.player.x, state.player.y,
                           target.x, target.y);
    if (!path || path.length < 2) return false;
    state.pathQueue = path.slice(1);
    // Langkah pertama langsung pada tick berikutnya.
    state._stepAcc = PM.CONFIG.stepMs;
    return true;
  }

  function useTool(state, idx) {
    if (!state || state.status !== 'playing') return { ok: false, msg: '' };
    var def = PM.TOOL_DEFS[idx];
    if (!def) return { ok: false, msg: '' };
    if (state.charges[idx] <= 0) {
      setMsg(state, def.name + ' habis');
      emit(state, 'empty');
      return { ok: false, msg: state.msg };
    }
    var result = PM.Tools.use(state, idx);
    if (result.ok) {
      state.charges[idx]--;
      emit(state, 'tool');
    }
    if (result.msg) setMsg(state, result.msg);
    return result;
  }

  function tick(state, dtMs) {
    if (!state) return;
    var now = Date.now();
    // Posisi halus selalu dikejar, juga sesudah menang/gelap.
    PM.Player.smooth(state.player, dtMs, state.sprint ? 13 : 9);
    if (state.status !== 'playing') return;

    var frozen = now < state.frozenUntil;
    if (!frozen && !state.demoFrozen) {
      state.elapsedMs += dtMs;
      var factor = state.sprint ? PM.CONFIG.sprintOilFactor : 1;
      state.oilMs -= dtMs * factor;
      if (state.oilMs <= 0) {
        state.oilMs = 0;
        state.status = 'dark';
        state.pathQueue = [];
        emit(state, 'dark');
        setMsg(state, 'Minyak habis — pasar gelap gulita');
        return;
      }
    }

    // Antrian klik: satu langkah tiap stepMs (sprint lebih cepat).
    if (state.pathQueue.length) {
      state._stepAcc += dtMs;
      var interval = state.sprint ? PM.CONFIG.sprintStepMs : PM.CONFIG.stepMs;
      while (state._stepAcc >= interval && state.pathQueue.length &&
             state.status === 'playing') {
        state._stepAcc -= interval;
        var next = state.pathQueue[0];
        var dx = next[0] - state.player.x;
        var dy = next[1] - state.player.y;
        if (Math.abs(dx) + Math.abs(dy) !== 1) {
          // Antrian basi (mis. tali membuka jalan lain): hitung ulang.
          var last = state.pathQueue[state.pathQueue.length - 1];
          state.pathQueue = [];
          clickPath(state, last[0], last[1]);
          break;
        }
        var moved = stepOnce(state, dx, dy);
        if (moved) {
          state.pathQueue.shift();
        } else {
          state.pathQueue = [];
          break;
        }
      }
    }
    revealAround(state);
  }

  function medal(state) {
    if (!state || state.status !== 'won') return null;
    var info = state.info;
    var emas = PM.MEDALS.emas, perak = PM.MEDALS.perak;
    if (state.steps <= info.parSteps * emas.stepFactor &&
        state.elapsedMs <= info.parTime * 1000 * emas.timeFactor) {
      return 'emas';
    }
    if (state.steps <= info.parSteps * perak.stepFactor &&
        state.elapsedMs <= info.parTime * 1000 * perak.timeFactor) {
      return 'perak';
    }
    return 'perunggu';
  }

  // Ringkasan akhir run untuk overlay & HUD.
  function summary(state) {
    var info = state.info;
    return {
      level: info.level.n,
      name: info.level.name,
      district: info.level.district,
      status: state.status,
      timeMs: state.elapsedMs,
      timeText: PM.formatTime(state.elapsedMs),
      steps: state.steps,
      parSteps: info.parSteps,
      parTime: info.parTime,
      coins: state.coins,
      coinsTotal: state.coinsTotal,
      oilFraction: state.oilMaxMs ? state.oilMs / state.oilMaxMs : 0,
      medal: medal(state),
      exploredCount: state.explored.size,
      chalkCount: state.chalk.size
    };
  }

  return {
    newRun: newRun,
    summary: summary,
    tick: tick,
    move: move,
    clickPath: clickPath,
    useTool: useTool,
    medal: medal,
    setMsg: setMsg,
    revealAround: revealAround
  };
})();
