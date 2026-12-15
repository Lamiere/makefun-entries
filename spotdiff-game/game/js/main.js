// Dua Pasar — bootstrap, input and the frame loop. No drawing here:
// the display layer owns DP.Render / DP.Layout / DP.Audio / DP.Effects,
// and every call into it is guarded so mechanics run stand-alone.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});

  function call(obj, name) {
    if (obj && typeof obj[name] === 'function') {
      return obj[name].apply(obj, Array.prototype.slice.call(arguments, 2));
    }
    return undefined;
  }

  DP.App = {
    state: null,
    screen: 'hunt',
    hover: null,
    mouse: { x: 0, y: 0 },
    demo: null,
    started: false
  };

  function setState(state) {
    DP.App.state = state;
    DP.App.screen = state.screen || 'hunt';
    return state;
  }
  DP.startScene = function (index) {
    call(DP.Audio, 'click');
    return setState(DP.createHunt(index));
  };
  DP.showScenes = function () {
    var s = DP.App.state || DP.createHunt(0);
    s.screen = 'scenes';
    return setState(s);
  };

  function onWinRecorded(state) {
    if (state._recorded) return;
    state._recorded = true;
    DP.Run.recordWin(state.sceneIndex, DP.starsFor(state), state.score);
    call(DP.Audio, 'win');
  }

  function applyClick(panel, x, y) {
    var state = DP.App.state;
    var res = DP.huntClick(state, panel, x, y);
    if (res.result === 'hit') {
      call(DP.Audio, 'hit');
      call(DP.Effects, 'burst', panel, x, y);
      if (state.status === 'win') onWinRecorded(state);
    } else if (res.result === 'miss') {
      call(DP.Audio, 'miss');
      call(DP.Effects, 'shake');
    } else if (res.result === 'already') {
      call(DP.Audio, 'click');
    }
    DP.App.screen = state.screen;
    return res;
  }

  function useHint() {
    var hint = DP.huntHint(DP.App.state);
    if (hint) call(DP.Audio, 'hint');
    return hint;
  }

  function handleButton(name) {
    var state = DP.App.state;
    if (name === 'hint') useHint();
    else if (name === 'scenes') DP.showScenes();
    else if (name === 'restart') DP.startScene(state.sceneIndex);
    else if (name === 'next') DP.startScene((state.sceneIndex + 1) % DP.CONFIG.SCENE_COUNT);
  }

  function canvasPos(canvas, ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (canvas.width / rect.width),
      y: (ev.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  DP.boot = function () {
    if (DP.App.started) return DP.App;
    DP.App.started = true;
    DP.Run.load();

    var params = new URLSearchParams(window.location.search);
    var demo = params.get('demo');
    if (demo && ['hunt', 'scenes', 'hard', 'win'].indexOf(demo) >= 0) {
      DP.App.demo = demo;
      setState(DP.demoState(demo));
    } else if (params.get('scene') !== null) {
      setState(DP.createHunt(parseInt(params.get('scene'), 10) || 0));
    } else {
      setState(DP.createHunt(0));
    }

    var canvas = document.getElementById('game');
    if (!canvas || !canvas.getContext) return DP.App;
    var ctx = canvas.getContext('2d');

    canvas.addEventListener('pointermove', function (ev) {
      var p = canvasPos(canvas, ev);
      DP.App.mouse = p;
      DP.App.hover = call(DP.Layout, 'panelAt', p.x, p.y) || null;
      if (DP.App.hover && DP.App.state) DP.App.state.aim = DP.App.hover;
    });
    canvas.addEventListener('pointerdown', function (ev) {
      var p = canvasPos(canvas, ev);
      var state = DP.App.state;
      var button = call(DP.Layout, 'buttonAt', p.x, p.y);
      if (button) { handleButton(button); return; }
      if (state.screen === 'scenes') {
        var idx = call(DP.Layout, 'sceneTileAt', p.x, p.y);
        if (typeof idx === 'number' && idx >= 0) DP.startScene(idx);
        return;
      }
      var at = call(DP.Layout, 'panelAt', p.x, p.y);
      if (at) applyClick(at.panel, at.x, at.y);
    });

    window.addEventListener('keydown', function (ev) {
      var state = DP.App.state;
      if (!state) return;
      var aim = state.aim || (state.aim = { panel: 0, x: 280, y: 280 });
      var step = ev.shiftKey ? 28 : 12;
      var k = ev.key;
      if (k.indexOf('Arrow') === 0 || k === 'Tab') state.aimActive = true; // show keyboard reticle
      if (k === 'ArrowLeft') aim.x = DP.clamp(aim.x - step, 0, DP.CONFIG.PANEL_W);
      else if (k === 'ArrowRight') aim.x = DP.clamp(aim.x + step, 0, DP.CONFIG.PANEL_W);
      else if (k === 'ArrowUp') aim.y = DP.clamp(aim.y - step, 0, DP.CONFIG.PANEL_H);
      else if (k === 'ArrowDown') aim.y = DP.clamp(aim.y + step, 0, DP.CONFIG.PANEL_H);
      else if (k === 'Tab') { aim.panel = aim.panel === 0 ? 1 : 0; ev.preventDefault(); }
      else if (k === 'Enter' || k === ' ') {
        if (state.screen === 'hunt') applyClick(aim.panel, aim.x, aim.y);
        ev.preventDefault();
      }
      else if (k === 'h' || k === 'H') useHint();
      else if (k === 'Escape' || k === 's' || k === 'S') DP.showScenes();
      else if (k === 'r' || k === 'R') DP.startScene(state.sceneIndex);
      else if ((k === 'n' || k === 'N') && state.status === 'win') handleButton('next');
      else return;
      DP.App.screen = state.screen;
    });

    var last = null;
    function frame(now) {
      if (last === null) last = now;
      var dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // Demo states freeze the oil (freezeTimer) but effects still animate.
      if (DP.App.state && DP.App.state.screen === 'hunt') DP.huntTick(DP.App.state, dt);
      call(DP.Effects, 'tick', dt);
      if (DP.Render && typeof DP.Render.draw === 'function') DP.Render.draw(ctx, DP.App);
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
    return DP.App;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', DP.boot);
  } else {
    DP.boot();
  }
})();
