// Main: loop permainan, input keyboard/sentuh, wiring ke tampilan.
// Tampilan (builder kedua) menyediakan PUT.Render.draw(state, dt) dan
// opsional PUT.Audio.update(state, event). Tanpa tampilan pun mekanik
// tetap jalan (untuk uji node).
(function () {
  'use strict';
  var PUT = window.PUT;

  var keys = {};
  var touch = { pitch: 0, roll: 0, throttleDelta: 0, brake: false };

  function currentInput() {
    var pitch = 0, roll = 0, throttleDelta = 0;
    if (keys.ArrowUp || keys.KeyW) pitch -= 1;    // dorong = hidung turun
    if (keys.ArrowDown || keys.KeyS) pitch += 1;  // tarik = hidung naik
    if (keys.ArrowLeft || keys.KeyA) roll -= 1;
    if (keys.ArrowRight || keys.KeyD) roll += 1;
    if (keys.ShiftLeft || keys.ShiftRight) throttleDelta += 1;
    if (keys.ControlLeft || keys.ControlRight) throttleDelta -= 1;
    pitch += touch.pitch;
    roll += touch.roll;
    throttleDelta += touch.throttleDelta;
    return {
      pitch: Math.max(-1, Math.min(1, pitch)),
      roll: Math.max(-1, Math.min(1, roll)),
      throttleDelta: throttleDelta,
      brake: !!(keys.Space || touch.brake)
    };
  }

  function bindInput() {
    if (typeof window.addEventListener !== 'function') return;
    window.addEventListener('keydown', function (e) {
      keys[e.code] = true;
      var st = PUT.Run.state;
      if (e.code === 'Enter' && st.screen === 'menu') st.screen = 'missions';
      if (e.code === 'Escape') st.screen = 'menu';
      if (e.code === 'KeyM' && PUT.Audio && PUT.Audio.toggleMute) {
        PUT.Audio.toggleMute();
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']
          .indexOf(e.code) >= 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });

    // Tombol sentuh opsional dari tampilan: elemen [data-touch].
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      document.querySelectorAll('[data-touch]').forEach(function (el) {
        var name = el.getAttribute('data-touch');
        function set(on) {
          if (name === 'pitch-up') touch.pitch = on ? 1 : 0;
          if (name === 'pitch-down') touch.pitch = on ? -1 : 0;
          if (name === 'roll-left') touch.roll = on ? -1 : 0;
          if (name === 'roll-right') touch.roll = on ? 1 : 0;
          if (name === 'throttle-up') touch.throttleDelta = on ? 1 : 0;
          if (name === 'throttle-down') touch.throttleDelta = on ? -1 : 0;
          if (name === 'brake') touch.brake = on;
        }
        el.addEventListener('pointerdown', function (e) {
          e.preventDefault(); set(true);
        });
        el.addEventListener('pointerup', function () { set(false); });
        el.addEventListener('pointerleave', function () { set(false); });
      });
    }
  }

  function boot() {
    var params = new URLSearchParams(
      typeof location !== 'undefined' ? location.search : '');
    var demoName = params.get('demo');
    if (demoName) PUT.Run.demo(demoName);
    bindInput();

    var last = null;
    function frame(now) {
      if (last == null) last = now;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var event = PUT.Run.update(dt, currentInput());
      if (PUT.Render && PUT.Render.draw) {
        PUT.Render.draw(PUT.Run.state, dt);
      }
      if (PUT.Audio && PUT.Audio.update) {
        PUT.Audio.update(PUT.Run.state, event);
      }
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(frame);
      }
    }
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(frame);
    }
  }

  PUT.Main = { boot: boot, currentInput: currentInput };

  if (typeof document !== 'undefined' && document.readyState !== 'loading') {
    boot();
  } else if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', boot);
  }
})();
