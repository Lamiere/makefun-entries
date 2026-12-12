// Mercusuar Terakhir II — bootstrap, input, dan game loop.
// Modul tampilan (audio/effects/cards-ui/render/ui) dimuat sebelum file ini
// dan dipanggil secara defensif supaya mekanik tetap jalan tanpanya.
var MT2 = window.MT2 || (window.MT2 = {});

(function () {
  var canvas = null;
  var ctx = null;
  var state = null;
  var viewingMap = false;
  var screenBeforeMap = null;
  var lastTime = 0;

  function publish() {
    window.__MT2_STATE = state;
  }

  function newGame(seed) {
    state = MT2.Run.newRun(seed || (Date.now() % 1000000000));
    viewingMap = false;
    publish();
    return state;
  }

  function dispatch(action) {
    if (!action || !action.type) return state;
    switch (action.type) {
      case 'start':
        if (state.screen === 'title') {
          state.screen = 'map';
          state.message = 'Act 1 — The Docks. Choose a node.';
        }
        break;
      case 'restart':
        newGame(action.seed);
        state.screen = 'map';
        break;
      case 'playCard':
        MT2.Combat.playCard(state, action.idx);
        break;
      case 'endTurn':
        MT2.Combat.endTurn(state);
        break;
      case 'chooseNode':
        if (!viewingMap) MT2.Run.enterNode(state, action.id);
        break;
      case 'chooseReward':
        MT2.Run.chooseReward(state, action.idx);
        break;
      case 'buy':
        MT2.Run.buyShop(state, action.kind, action.idx);
        break;
      case 'rest':
        MT2.Run.restChoice(state, action.choice);
        break;
      case 'event':
        MT2.Run.eventChoice(state, action.idx);
        break;
      case 'continue':
        if (state.screen === 'title') dispatch({ type: 'start' });
        else if (state.screen === 'reward') MT2.Run.chooseReward(state, -1);
        else if (state.screen === 'shop' || state.screen === 'event') MT2.Run.backToMap(state);
        else if (state.screen === 'rest') MT2.Run.restChoice(state, 'leave');
        else if (state.screen === 'victory' || state.screen === 'defeat') {
          newGame();
          state.screen = 'title';
        }
        break;
      case 'toggleMap':
        if (viewingMap) {
          state.screen = screenBeforeMap || 'combat';
          viewingMap = false;
        } else if (state.screen !== 'map' && state.screen !== 'title') {
          screenBeforeMap = state.screen;
          state.screen = 'map';
          viewingMap = true;
        }
        break;
      case 'target': {
        var enemy = state.enemies[action.idx];
        if (enemy && enemy.hp > 0) state.targetIdx = action.idx;
        break;
      }
      case 'mute':
        state.muted = !state.muted;
        if (typeof MT2.Audio !== 'undefined' && MT2.Audio && MT2.Audio.setMuted) {
          try { MT2.Audio.setMuted(state.muted); } catch (e) { /* opsional */ }
        }
        break;
    }
    publish();
    return state;
  }

  function cycleTarget(dir) {
    var alive = [];
    state.enemies.forEach(function (e, i) { if (e.hp > 0) alive.push(i); });
    if (!alive.length) return;
    var pos = alive.indexOf(state.targetIdx);
    pos = pos < 0 ? 0 : (pos + dir + alive.length) % alive.length;
    state.targetIdx = alive[pos];
    publish();
  }

  function onKey(ev) {
    var key = ev.key;
    if (key >= '1' && key <= '9') {
      var idx = parseInt(key, 10) - 1;
      if (state.screen === 'combat') dispatch({ type: 'playCard', idx: idx });
      else if (state.screen === 'reward' && idx < 3) dispatch({ type: 'chooseReward', idx: idx });
      return;
    }
    switch (key.toLowerCase()) {
      case 'e':
      case 'enter':
      case ' ':
        ev.preventDefault();
        if (state.screen === 'combat') dispatch({ type: 'endTurn' });
        else dispatch({ type: 'continue' });
        break;
      case 'm':
        dispatch({ type: 'toggleMap' });
        break;
      case 'r':
        dispatch({ type: 'restart' });
        break;
      case 'tab':
        ev.preventDefault();
        cycleTarget(ev.shiftKey ? -1 : 1);
        break;
      case 'q':
        cycleTarget(-1);
        break;
      case 'w':
        cycleTarget(1);
        break;
    }
  }

  function toGameCoords(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (MT2.CONFIG.W / rect.width),
      y: (ev.clientY - rect.top) * (MT2.CONFIG.H / rect.height)
    };
  }

  function loop(nowMs) {
    var now = nowMs / 1000;
    var dt = Math.min(0.05, now - lastTime || 0.016);
    lastTime = now;
    if (typeof MT2.FX !== 'undefined' && MT2.FX && MT2.FX.update) {
      try { MT2.FX.update(dt); } catch (e) { /* opsional */ }
    }
    if (ctx && typeof MT2.Render !== 'undefined' && MT2.Render && MT2.Render.draw) {
      MT2.Render.draw(ctx, state, now);
    }
    publish();
    requestAnimationFrame(loop);
  }

  function boot() {
    canvas = document.getElementById('game');
    if (canvas) {
      canvas.width = MT2.CONFIG.W;
      canvas.height = MT2.CONFIG.H;
      ctx = canvas.getContext('2d');
      canvas.addEventListener('click', function (ev) {
        var pos = toGameCoords(ev);
        if (typeof MT2.UI !== 'undefined' && MT2.UI && MT2.UI.handleClick) {
          MT2.UI.handleClick(pos.x, pos.y, state, MT2.Game);
        }
        publish();
      });
      canvas.addEventListener('mousemove', function (ev) {
        if (typeof MT2.UI !== 'undefined' && MT2.UI) {
          MT2.UI.hover = toGameCoords(ev);
        }
      });
    }
    document.addEventListener('keydown', onKey);

    var demo = null;
    try {
      demo = new URLSearchParams(window.location.search).get('demo');
    } catch (e) { demo = null; }

    if (demo && ['combat', 'boss', 'map', 'victory'].indexOf(demo) >= 0) {
      state = MT2.Run.demoState(demo);
    } else {
      state = MT2.Run.newRun(Date.now() % 1000000000);
      state.screen = 'title';
      state.message = 'The fog is climbing. Keep the last light burning.';
    }
    publish();
    requestAnimationFrame(loop);
  }

  MT2.Game = {
    get state() { return state; },
    get viewingMap() { return viewingMap; },
    dispatch: dispatch,
    newGame: function (seed) { newGame(seed); state.screen = 'map'; publish(); return state; },
    restart: function () { return dispatch({ type: 'restart' }); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
