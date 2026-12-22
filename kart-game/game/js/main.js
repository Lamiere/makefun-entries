/* Roda Copot — wiring keyboard/sentuh + loop utama.
   Render dan audio milik modul tampilan; di sini hanya input dan waktu.
   Kontrol: panah/WASD setir+gas, Shift drift, Space/E item, P pit,
   Enter mulai/lanjut, Esc menu, 1-4 cuaca, C piala, K karier. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var input = { up: false, down: false, left: false, right: false,
                drift: false, item: false, pit: false };
  RC.Main = { input: input, started: false };
  if (typeof document === 'undefined') return;

  var keys = {};
  var lastEventId = 0;

  function refreshInput() {
    input.up = !!(keys.ArrowUp || keys.KeyW || touch.up);
    input.down = !!(keys.ArrowDown || keys.KeyS || touch.down);
    input.left = !!(keys.ArrowLeft || keys.KeyA || touch.left);
    input.right = !!(keys.ArrowRight || keys.KeyD || touch.right);
    input.drift = !!(keys.ShiftLeft || keys.ShiftRight || touch.drift);
    input.item = !!(keys.Space || keys.KeyE || touch.item);
    input.pit = !!(keys.KeyP || touch.pit);
  }

  function confirm() {
    var s = RC.Run.state;
    if (s.screen === 'menu') RC.Run.startRace();
    else if (s.screen === 'cups') RC.Run.startCup();
    else if (s.screen === 'finish') RC.Run.nextRace();
    else if (s.screen === 'grid' && s.race) s.race.countdown = Math.min(s.race.countdown, 0.05);
  }

  document.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) {
      e.preventDefault();
    }
    if (e.repeat) { keys[e.code] = true; refreshInput(); return; }
    keys[e.code] = true;
    refreshInput();
    var s = RC.Run.state;
    if (e.code === 'Enter') confirm();
    else if (e.code === 'Escape') RC.Run.toMenu();
    else if (s.screen === 'menu' || s.screen === 'cups') {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        if (s.screen === 'cups') RC.Run.selectCup(s.selectedCup - 1);
        else RC.Run.selectKart(s.selectedKart - 1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        if (s.screen === 'cups') RC.Run.selectCup(s.selectedCup + 1);
        else RC.Run.selectKart(s.selectedKart + 1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        RC.Run.selectTrack(s.selectedTrack - 1);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        RC.Run.selectTrack(s.selectedTrack + 1);
      } else if (e.code === 'KeyC') RC.Run.toCups();
      else if (e.code === 'KeyK') RC.Run.startCareer(s.careerIndex);
      else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code) >= 0) {
        RC.Run.selectWeather(parseInt(e.code.slice(-1), 10) - 1);
      }
    }
  });
  document.addEventListener('keyup', function (e) {
    keys[e.code] = false;
    refreshInput();
  });

  /* Sentuh: tombol layar dari render (RC.Render.hitTest) bila ada,
     kalau tidak zona sentuh tetap di tepi bawah kanvas. */
  var touch = { up: false, down: false, left: false, right: false,
                drift: false, item: false, pit: false };
  var pointers = {};
  function zoneFor(x, y) {
    var W = RC.Config.W, H = RC.Config.H;
    if (y < H * 0.62) return null;
    if (x < W * 0.16) return 'left';
    if (x < W * 0.32) return 'right';
    if (x > W * 0.86) return 'up';
    if (x > W * 0.72) return 'down';
    if (x > W * 0.58) return 'item';
    if (x > W * 0.44) return 'drift';
    return 'pit';
  }
  function canvasPoint(e) {
    var canvas = document.querySelector('canvas');
    if (!canvas) return { x: e.clientX, y: e.clientY };
    var r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width * RC.Config.W,
      y: (e.clientY - r.top) / r.height * RC.Config.H
    };
  }
  function applyAction(action) {
    if (!action) return false;
    var name = typeof action === 'string' ? action : action.type;
    var s = RC.Run.state;
    if (name === 'start' || name === 'confirm' || name === 'next') confirm();
    else if (name === 'cups') RC.Run.toCups();
    else if (name === 'menu') RC.Run.toMenu();
    else if (name === 'career') RC.Run.startCareer(s.careerIndex);
    else if (name === 'kart-prev') RC.Run.selectKart(s.selectedKart - 1);
    else if (name === 'kart-next') RC.Run.selectKart(s.selectedKart + 1);
    else if (name === 'track-prev') RC.Run.selectTrack(s.selectedTrack - 1);
    else if (name === 'track-next') RC.Run.selectTrack(s.selectedTrack + 1);
    else if (name === 'cup-prev') RC.Run.selectCup(s.selectedCup - 1);
    else if (name === 'cup-next') RC.Run.selectCup(s.selectedCup + 1);
    else if (typeof action === 'object' && action.index != null) {
      if (name === 'kart') RC.Run.selectKart(action.index);
      else if (name === 'track') RC.Run.selectTrack(action.index);
      else if (name === 'cup') { RC.Run.selectCup(action.index); RC.Run.startCup(); }
      else if (name === 'weather') RC.Run.selectWeather(action.index);
      else return false;
    } else return false;
    return true;
  }
  document.addEventListener('pointerdown', function (e) {
    var p = canvasPoint(e);
    if (RC.Render && RC.Render.hitTest) {
      var action = RC.Render.hitTest(p.x, p.y, RC.Run.state);
      if (applyAction(action)) return;
    }
    var s = RC.Run.state;
    if (s.screen === 'menu' || s.screen === 'cups' || s.screen === 'finish') {
      confirm();
      return;
    }
    var zone = zoneFor(p.x, p.y);
    if (zone) { pointers[e.pointerId] = zone; touch[zone] = true; refreshInput(); }
  });
  function releasePointer(e) {
    var zone = pointers[e.pointerId];
    if (zone) { touch[zone] = false; delete pointers[e.pointerId]; refreshInput(); }
  }
  document.addEventListener('pointerup', releasePointer);
  document.addEventListener('pointercancel', releasePointer);

  /* Demo untuk screenshot: ?demo=lean|grid|cups|pit */
  var demo = null;
  try {
    demo = new URLSearchParams(window.location.search).get('demo');
  } catch (err) { demo = null; }
  if (demo) RC.Run.demo(demo);

  var last = null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (last == null) { last = now; return; }
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    refreshInput();
    RC.Run.update(dt, input);
    var state = RC.Run.state;
    if (RC.Audio && RC.Audio.update) {
      if (state.race) {
        state.race.events.forEach(function (ev) {
          if (ev.id > lastEventId) RC.Audio.update(state, ev);
        });
        if (state.race.events.length) {
          lastEventId = Math.max(lastEventId,
            state.race.events[state.race.events.length - 1].id);
        }
      } else {
        RC.Audio.update(state, null);
      }
    }
    if (RC.Render && RC.Render.draw) RC.Render.draw(state, dt);
  }
  RC.Main.start = function () {
    if (RC.Main.started) return;
    RC.Main.started = true;
    requestAnimationFrame(frame);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', RC.Main.start);
  } else {
    RC.Main.start();
  }
})();
