// Wiring input: klik/sentuh hotspot, panah memutar jam, tombol hint.
// Tampilan menyediakan PUT.Render.draw(state, dt) dan PUT.Render.hitTest(x, y)
// yang mengembalikan aksi: {type:'clock', delta} | {type:'interact'} |
// {type:'keypad', code} | {type:'dial', value} | {type:'use'} |
// {type:'room', roomId} | {type:'hint'} | {type:'final'} | {type:'screen', screen}.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  function dispatch(action) {
    if (!action) return;
    var event = null;
    if (action.type === 'clock') {
      PUT.Run.turnClock(action.delta || 1);
      event = 'clock';
    } else if (action.type === 'room') {
      PUT.Run.startRoom(action.roomId);
      event = 'door';
    } else if (action.type === 'screen') {
      PUT.Run.state.screen = action.screen;
    } else if (action.type === 'hint') {
      var h = PUT.Run.hint();
      PUT.Run.state.message = h || 'Belum buntu. Putar jamnya, perhatikan ruangan.';
      event = h ? 'hint' : null;
    } else if (action.type === 'final') {
      var r = PUT.Run.tryFinalLock();
      event = r.open ? 'final-open' : 'lock-fail';
    } else {
      var res = PUT.Run.act(action);
      event = res.ok ? 'solve' : 'fail';
    }
    if (PUT.Audio && PUT.Audio.update) PUT.Audio.update(PUT.Run.state, event);
  }
  PUT.dispatch = dispatch;

  function boot() {
    var params = new URLSearchParams(window.location.search);
    var demoName = params.get('demo');
    if (demoName) PUT.Run.demo(demoName);

    var canvas = document.getElementById('game');
    if (canvas) {
      var onTap = function (clientX, clientY) {
        var rect = canvas.getBoundingClientRect();
        var x = (clientX - rect.left) * (canvas.width / rect.width);
        var y = (clientY - rect.top) * (canvas.height / rect.height);
        if (PUT.Render && PUT.Render.hitTest) dispatch(PUT.Render.hitTest(x, y));
      };
      canvas.addEventListener('click', function (e) { onTap(e.clientX, e.clientY); });
      canvas.addEventListener('touchstart', function (e) {
        if (e.touches.length) onTap(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }, { passive: false });
    }

    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') dispatch({ type: 'clock', delta: 1 });
      else if (e.key === 'ArrowLeft') dispatch({ type: 'clock', delta: -1 });
      else if (e.key === 'Enter' || e.key === ' ') dispatch({ type: 'interact' });
      else if (e.key === 'h' || e.key === 'H') dispatch({ type: 'hint' });
      else if ((e.key === 'm' || e.key === 'M') && PUT.Audio && PUT.Audio.toggleMute) {
        PUT.Audio.toggleMute();
      }
    });

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      PUT.Run.tick(dt);
      if (PUT.Render && PUT.Render.draw) PUT.Render.draw(PUT.Run.state, dt);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  PUT.Main = { boot: boot };
  if (typeof document !== 'undefined' && document.readyState !== 'loading') boot();
  else if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', boot);
  }
})();
