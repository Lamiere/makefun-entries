/* Dua Dermaga — boot, input, and the frame loop.
 * Mouse marks directly; the keyboard aim reticle mirrors the same hunt so
 * the game is fully playable without a pointer. Display hooks (Layout,
 * Render, Audio, Effects) are optional-guarded: mechanics run headless.
 */
(function (global) {
  'use strict';
  var DD = global.DD;

  function play(name) {
    if (DD.Audio && DD.Audio.play) DD.Audio.play(name);
  }

  DD.boot = function (canvas) {
    var ctx = canvas.getContext('2d');
    var run = DD.Run.create();
    var demo = null;
    try {
      demo = new URLSearchParams(global.location.search).get('demo');
    } catch (e) { demo = null; }
    if (demo) DD.Run.applyDemo(run, demo);

    var app = {
      run: run,
      hover: null,
      aim: { panel: 'left', x: DD.CONFIG.PANEL_W / 2, y: DD.CONFIG.PANEL_H / 2, visible: false },
      now: Date.now()
    };
    DD.app = app;

    function mark(panel, x, y) {
      if (run.screen !== 'hunt') return;
      var res = DD.Hunt.click(run.hunt, panel, x, y);
      if (res.result === 'hit') {
        play(run.hunt.status === 'win' ? 'win' : 'hit');
        if (DD.Effects && DD.Effects.onFind) DD.Effects.onFind(res.diff.x, res.diff.y, panel);
        if (run.hunt.status === 'win') DD.Run._record(run);
      } else if (res.result === 'miss') {
        play('miss');
        play('wave');
        if (DD.Effects && DD.Effects.onMiss) DD.Effects.onMiss(panel);
        if (run.hunt.status === 'lose') play('lose');
      }
    }

    function doHint() {
      if (run.screen === 'hunt' && DD.Hunt.hint(run.hunt)) play('hint');
    }

    function canvasPos(ev) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - rect.left) * (canvas.width / rect.width),
        y: (ev.clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    canvas.addEventListener('mousemove', function (ev) {
      var p = canvasPos(ev);
      app.hover = DD.Layout && DD.Layout.panelAt ? DD.Layout.panelAt(p.x, p.y) : null;
      if (DD.Layout && DD.Layout.sceneTileAt && run.screen === 'scenes') {
        var tile = DD.Layout.sceneTileAt(p.x, p.y);
        run.hoverScene = tile === null ? -1 : tile;
      }
    });

    canvas.addEventListener('click', function (ev) {
      var p = canvasPos(ev);
      play('click');
      if (run.screen === 'scenes') {
        var tile = DD.Layout && DD.Layout.sceneTileAt
          ? DD.Layout.sceneTileAt(p.x, p.y) : null;
        if (tile !== null && tile !== undefined) DD.Run.startScene(run, tile);
        return;
      }
      var button = DD.Layout && DD.Layout.buttonAt
        ? DD.Layout.buttonAt(p.x, p.y, run) : null;
      if (button === 'hint') { doHint(); return; }
      if (button === 'scenes') { DD.Run.toScenes(run); return; }
      if (button === 'restart') { DD.Run.restart(run); return; }
      if (button === 'next') { DD.Run.nextScene(run); return; }
      var hit = DD.Layout && DD.Layout.panelAt ? DD.Layout.panelAt(p.x, p.y) : null;
      if (hit) mark(hit.panel, hit.x, hit.y);
    });

    canvas.addEventListener('touchstart', function (ev) {
      var t = ev.changedTouches[0];
      canvas.dispatchEvent(new MouseEvent('click', {
        clientX: t.clientX, clientY: t.clientY, bubbles: true
      }));
      ev.preventDefault();
    }, { passive: false });

    global.addEventListener('keydown', function (ev) {
      var aim = app.aim;
      var step = ev.shiftKey ? 42 : 18;
      switch (ev.key) {
        case 'ArrowLeft': aim.x -= step; aim.visible = true; ev.preventDefault(); break;
        case 'ArrowRight': aim.x += step; aim.visible = true; ev.preventDefault(); break;
        case 'ArrowUp': aim.y -= step; aim.visible = true; ev.preventDefault(); break;
        case 'ArrowDown': aim.y += step; aim.visible = true; ev.preventDefault(); break;
        case 'Tab':
          aim.panel = aim.panel === 'left' ? 'right' : 'left';
          aim.visible = true; ev.preventDefault(); break;
        case 'Enter':
        case ' ':
          if (run.screen === 'hunt') mark(aim.panel, aim.x, aim.y);
          ev.preventDefault(); break;
        case 'h': case 'H': doHint(); break;
        case 's': case 'S':
          if (run.screen === 'hunt') DD.Run.toScenes(run);
          break;
        case 'Escape':
          if (run.screen === 'scenes') run.screen = 'hunt';
          break;
        case 'r': case 'R':
          if (run.screen === 'hunt') DD.Run.restart(run);
          break;
        case 'n': case 'N':
          if (run.screen === 'hunt' && run.hunt.status === 'win') DD.Run.nextScene(run);
          break;
      }
      aim.x = DD.clamp(aim.x, 8, DD.CONFIG.PANEL_W - 8);
      aim.y = DD.clamp(aim.y, 8, DD.CONFIG.PANEL_H - 8);
    });

    var last = performance.now();
    function frame(t) {
      var dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      app.now = Date.now();
      DD.Run.tick(run, dt);
      if (DD.Render && DD.Render.draw) DD.Render.draw(ctx, app);
      global.requestAnimationFrame(frame);
    }
    global.requestAnimationFrame(frame);
    return app;
  };

  if (typeof document !== 'undefined') {
    var start = function () {
      var canvas = document.getElementById('game');
      if (canvas) DD.boot(canvas);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
