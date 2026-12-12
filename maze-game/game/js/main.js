// Pasar Malam — glue DOM: daftar level, input, loop, overlay, demo.
// Semua panggilan tampilan dijaga keberadaannya (urutan load aman).
window.PM = window.PM || {};

(function () {
  'use strict';

  var els = {};
  var lastStatus = null;
  var lastEventSeq = 0;
  var lastFrameAt = 0;
  var lastKeyMoveAt = 0;

  PM.state = null;
  PM.demoMode = null;

  function $(id) { return document.getElementById(id); }

  function audio(event) {
    if (!PM.Audio) return;
    var map = {
      step: 'step', coin: 'pickup', oil: 'pickup', coffee: 'pickup',
      clock: 'pickup', key: 'pickup', tool: 'tool', win: 'win',
      dark: 'dark', locked: 'locked', empty: 'empty'
    };
    var fn = map[event];
    if (fn && typeof PM.Audio[fn] === 'function') PM.Audio[fn]();
  }

  // --- Daftar level ---
  function buildLevelList() {
    if (!els.levels) return;
    els.levels.innerHTML = '';
    PM.LEVELS.forEach(function (level, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-btn district-' + PM.districtIndex(i);
      btn.dataset.level = String(i);
      btn.textContent = PM.levelLabel(i) + ' · ' + level.district;
      btn.title = level.district + ' — minyak ' + level.oil + ' detik' +
        (level.locked ? ', gerbang terkunci' : '');
      btn.addEventListener('click', function () { PM.startLevel(i); });
      els.levels.appendChild(btn);
    });
  }

  function markActiveLevel() {
    if (!els.levels || !PM.state) return;
    var buttons = els.levels.querySelectorAll('.level-btn');
    buttons.forEach(function (btn, i) {
      var active = i === PM.state.levelIdx;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  PM.startLevel = function (i) {
    if (i < 0) i = 0;
    if (i >= PM.LEVELS.length) i = PM.LEVELS.length - 1;
    PM.state = PM.Run.newRun(i);
    lastStatus = 'playing';
    lastEventSeq = PM.state.eventSeq;
    if (els.overlay) els.overlay.style.display = 'none';
    if (els.hudLevel) {
      var lv = PM.LEVELS[i];
      els.hudLevel.textContent =
        'Level ' + lv.n + ' · ' + lv.name + ' · ' + lv.district;
    }
    markActiveLevel();
    return PM.state;
  };

  PM.restart = function () {
    var idx = PM.state ? PM.state.levelIdx : 0;
    return PM.startLevel(idx);
  };

  // --- Overlay menang / gelap ---
  function showOverlay() {
    if (!els.overlay || !PM.state) return;
    var s = PM.Run.summary(PM.state);
    var html = '';
    if (PM.state.status === 'won') {
      var medal = PM.MEDALS[s.medal];
      var last = PM.state.levelIdx >= PM.LEVELS.length - 1;
      html =
        '<div class="card">' +
        '<h2>Sampai di Gerbang!</h2>' +
        '<div class="medal">' + medal.icon + '</div><p class="big">Medali ' + medal.label + '</p>' +
        '<p>' + s.name + ' · ' + s.district + '</p>' +
        '<p>Waktu ' + s.timeText + ' (par ' + s.parTime + ' dtk) · ' +
        'Langkah ' + s.steps + ' (par ' + s.parSteps + ')</p>' +
        '<p>Koin ' + s.coins + '/' + s.coinsTotal + '</p>' +
        '<button type="button" id="overlay-next">' +
        (last ? 'Main lagi dari awal' : 'Level berikut') + '</button>' +
        '<button type="button" id="overlay-retry">Ulangi level</button>' +
        '</div>';
    } else if (PM.state.status === 'dark') {
      html =
        '<div class="card">' +
        '<h2>Minyak Habis</h2>' +
        '<p>Lentera padam di ' + s.name + '. Pasar gelap gulita.</p>' +
        '<p>Langkah ' + s.steps + ' · Koin ' + s.coins + '/' + s.coinsTotal + '</p>' +
        '<p>Tips: mampir Lapak Minyak, sprint seperlunya.</p>' +
        '<button type="button" id="overlay-retry">Coba lagi</button>' +
        '</div>';
    } else {
      els.overlay.style.display = 'none';
      return;
    }
    els.overlay.innerHTML = html;
    els.overlay.style.display = 'flex';
    var next = $('overlay-next');
    if (next) next.addEventListener('click', overlayAdvance);
    var retry = $('overlay-retry');
    if (retry) retry.addEventListener('click', function () { PM.restart(); });
  }

  function overlayAdvance() {
    if (!PM.state) return;
    if (PM.state.status === 'won') {
      var nextIdx = PM.state.levelIdx + 1;
      PM.startLevel(nextIdx >= PM.LEVELS.length ? 0 : nextIdx);
    } else if (PM.state.status === 'dark') {
      PM.restart();
    }
  }

  // --- Input keyboard ---
  var MOVE_KEYS = {
    arrowup: [0, -1], w: [0, -1],
    arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0],
    arrowright: [1, 0], d: [1, 0]
  };

  function onKeyDown(e) {
    if (!PM.state) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'shift') { PM.state.sprint = true; return; }
    if (MOVE_KEYS[k] || k === ' ') e.preventDefault();

    if ((k === 'enter' || k === ' ') && PM.state.status !== 'playing') {
      overlayAdvance();
      return;
    }
    if (k === 'm') { PM.state.showMap = !PM.state.showMap; return; }
    if (k === 'r') { PM.restart(); return; }
    if (k >= '1' && k <= '5') {
      PM.Run.useTool(PM.state, Number(k) - 1);
      return;
    }
    var delta = MOVE_KEYS[k];
    if (delta && PM.state.status === 'playing') {
      // Batasi laju repeat keyboard supaya langkah terbaca.
      var now = Date.now();
      var minGap = PM.state.sprint ? 60 : 85;
      if (now - lastKeyMoveAt < minGap) return;
      lastKeyMoveAt = now;
      PM.Run.move(PM.state, delta[0], delta[1]);
    }
  }

  function onKeyUp(e) {
    if ((e.key || '').toLowerCase() === 'shift' && PM.state) {
      PM.state.sprint = false;
    }
  }

  // --- Klik canvas -> clickPath ---
  function onCanvasClick(e) {
    if (!PM.state || !els.canvas || PM.state.status !== 'playing') return;
    var rect = els.canvas.getBoundingClientRect();
    var px = (e.clientX - rect.left) * els.canvas.width / rect.width;
    var py = (e.clientY - rect.top) * els.canvas.height / rect.height;
    var cell = (PM.Render && PM.Render.cellSize) ||
               els.canvas.width / PM.state.w;
    var ox = (PM.Render && PM.Render.offsetX) || 0;
    var oy = (PM.Render && PM.Render.offsetY) || 0;
    var tx = Math.floor((px - ox) / cell);
    var ty = Math.floor((py - oy) / cell);
    PM.Run.clickPath(PM.state, tx, ty);
  }

  // --- Demo mode (screenshot stabil, auto-jalan sinkron saat load) ---
  function autoWalk(state, fraction) {
    var info = state.info;
    var path = PM.Maze.bfs(state.grid, info.start.x, info.start.y,
                           info.exit.x, info.exit.y);
    if (!path) return 0;
    var total = path.length - 1;
    var steps = Math.min(total, Math.round(total * fraction));
    for (var i = 1; i <= steps; i++) {
      var dx = path[i][0] - state.player.x;
      var dy = path[i][1] - state.player.y;
      if (!PM.Run.move(state, dx, dy)) break;
    }
    return state.steps;
  }

  function revealFraction(state, fraction) {
    var cells = [];
    for (var y = 0; y < state.h; y++) {
      for (var x = 0; x < state.w; x++) {
        cells.push({
          x: x, y: y,
          d: PM.Player.chebyshev(x, y, state.player.x, state.player.y)
        });
      }
    }
    cells.sort(function (a, b) { return a.d - b.d; });
    var target = Math.floor(cells.length * fraction);
    for (var i = 0; i < target; i++) {
      state.explored.add(cells[i].x + ',' + cells[i].y);
    }
  }

  function setupDemo(mode) {
    var state;
    if (mode === 'play') {
      state = PM.startLevel(4);
      autoWalk(state, 0.55);
      PM.Run.useTool(state, 1); // kapur
      PM.Run.useTool(state, 0); // kompas
      state.compassUntil = Date.now() + 3600000;
      state.elapsedMs = state.steps * 450;
      state.oilMs = state.oilMaxMs * 0.62;
      PM.Run.setMsg(state, 'Ikuti panah kompas ke Gerbang Keluar');
      state.msgUntil = Date.now() + 3600000;
    } else if (mode === 'big') {
      state = PM.startLevel(11);
      autoWalk(state, 0.35);
      PM.Run.useTool(state, 4); // lentera besar
      PM.Run.useTool(state, 0); // kompas
      state.compassUntil = Date.now() + 3600000;
      state.elapsedMs = state.steps * 450;
      state.oilMs = state.oilMaxMs * 0.7;
      PM.Run.setMsg(state, 'Gang Lentera — cari kunci sebelum gerbang');
      state.msgUntil = Date.now() + 3600000;
    } else if (mode === 'map') {
      state = PM.startLevel(7);
      autoWalk(state, 0.5);
      revealFraction(state, 0.7);
      state.showMap = true;
      state.elapsedMs = state.steps * 450;
      state.oilMs = state.oilMaxMs * 0.66;
      PM.Run.setMsg(state, 'Peta pasar — petak terang sudah dijelajahi');
      state.msgUntil = Date.now() + 3600000;
    } else if (mode === 'finish') {
      state = PM.startLevel(2);
      autoWalk(state, 1);
      // Waktu masuk akal untuk medali emas di layar akhir.
      state.elapsedMs = Math.round(state.info.parTime * 800);
      state.oilMs = state.oilMaxMs * 0.45;
    } else {
      return false;
    }
    state.pathQueue = [];
    state.demoFrozen = true;
    PM.Player.snap(state.player);
    lastStatus = null; // paksa overlay digambar ulang bila won
    return true;
  }

  // --- Loop utama ---
  function frame(now) {
    requestAnimationFrame(frame);
    if (!PM.state) return;
    var dt = lastFrameAt ? Math.min(100, now - lastFrameAt) : 16;
    lastFrameAt = now;

    PM.Run.tick(PM.state, dt);

    if (PM.state.eventSeq !== lastEventSeq) {
      lastEventSeq = PM.state.eventSeq;
      audio(PM.state.lastEvent);
    }
    if (PM.state.status !== lastStatus) {
      lastStatus = PM.state.status;
      showOverlay();
    }

    if (PM.Render && els.ctx) PM.Render.draw(els.ctx, PM.state);
    if (PM.Effects && els.ctx) {
      if (PM.Effects.update) PM.Effects.update(dt, PM.state);
      if (PM.Effects.draw) PM.Effects.draw(els.ctx, PM.state);
    }
    if (PM.Minimap && els.mctx) {
      PM.Minimap.draw(els.mctx, PM.state, PM.state.showMap);
    }
    if (PM.HUD && PM.HUD.update) PM.HUD.update(PM.state);
  }

  function init() {
    els.canvas = $('game');
    els.minimap = $('minimap');
    els.ctx = els.canvas ? els.canvas.getContext('2d') : null;
    els.mctx = els.minimap ? els.minimap.getContext('2d') : null;
    els.hudLevel = $('hud-level');
    els.hudTools = $('hud-tools');
    els.overlay = $('overlay');
    els.levels = $('levels');

    buildLevelList();

    var btnRestart = $('btn-restart');
    if (btnRestart) btnRestart.addEventListener('click', function () { PM.restart(); });
    var btnMap = $('btn-map');
    if (btnMap) btnMap.addEventListener('click', function () {
      if (PM.state) PM.state.showMap = !PM.state.showMap;
    });
    var btnSound = $('btn-sound');
    if (btnSound) btnSound.addEventListener('click', function () {
      if (PM.Audio && PM.Audio.toggle) PM.Audio.toggle();
      else if (PM.Audio) PM.Audio.muted = !PM.Audio.muted;
    });
    if (els.hudTools) {
      els.hudTools.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('[data-tool]') : null;
        if (t && PM.state) PM.Run.useTool(PM.state, Number(t.dataset.tool));
      });
    }
    if (els.canvas) {
      els.canvas.addEventListener('click', onCanvasClick);
      // Geser (swipe) di layar sentuh = satu langkah arah geseran;
      // ketuk singkat tetap jatuh ke handler klik (clickPath).
      var touchStart = null;
      els.canvas.addEventListener('touchstart', function (e) {
        var t = e.changedTouches[0];
        touchStart = { x: t.clientX, y: t.clientY };
      }, { passive: true });
      els.canvas.addEventListener('touchend', function (e) {
        if (!touchStart || !PM.state || PM.state.status !== 'playing') return;
        var t = e.changedTouches[0];
        var dx = t.clientX - touchStart.x;
        var dy = t.clientY - touchStart.y;
        touchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        e.preventDefault();
        if (Math.abs(dx) > Math.abs(dy)) {
          PM.Run.move(PM.state, dx > 0 ? 1 : -1, 0);
        } else {
          PM.Run.move(PM.state, 0, dy > 0 ? 1 : -1);
        }
      }, { passive: false });
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    var demo = null;
    try {
      demo = new URLSearchParams(window.location.search).get('demo');
    } catch (err) { demo = null; }
    PM.demoMode = demo;
    if (!demo || !setupDemo(demo)) {
      PM.startLevel(0); // langsung main level 1, cover = gameplay
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
