// Pos Udara Terakhir — bootstrap canvas, input keyboard/sentuh, loop utama.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};
  window.__PUT = PUT;

  var canvas = null, ctx = null;
  var keys = {};
  var virtual = { pitch: 0, roll: 0, throttleDelta: 0, brake: false };
  var drag = null;
  var lastTs = 0;

  function resize() {
    if (!canvas) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function currentInput() {
    var input = { pitch: 0, roll: 0, throttleDelta: 0, brake: false };
    if (keys.ArrowUp || keys.KeyW) input.pitch += 1;
    if (keys.ArrowDown || keys.KeyS) input.pitch -= 1;
    if (keys.ArrowLeft || keys.KeyA) input.roll -= 1;
    if (keys.ArrowRight || keys.KeyD) input.roll += 1;
    if (keys.ShiftLeft || keys.ShiftRight || keys.Equal || keys.NumpadAdd) input.throttleDelta += 0.55;
    if (keys.ControlLeft || keys.ControlRight || keys.Minus || keys.NumpadSubtract) input.throttleDelta -= 0.55;
    if (keys.Space) input.brake = true;
    input.pitch += virtual.pitch;
    input.roll += virtual.roll;
    input.throttleDelta += virtual.throttleDelta;
    if (virtual.brake) input.brake = true;
    if (drag) {
      input.roll += Math.max(-1, Math.min(1, drag.dx / 90));
      input.pitch += Math.max(-1, Math.min(1, -drag.dy / 90));
    }
    input.pitch = Math.max(-1, Math.min(1, input.pitch));
    input.roll = Math.max(-1, Math.min(1, input.roll));
    return input;
  }

  function selectedMission() {
    var list = PUT.MISSIONS.filter(function (m) { return m.archIndex === PUT.Run.archFilter; });
    return list[Math.max(0, Math.min(list.length - 1, PUT.Run.missionIndex))] || PUT.MISSIONS[0];
  }

  function onKeyDown(e) {
    keys[e.code] = true;
    var run = PUT.Run;
    var code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) >= 0) e.preventDefault();
    if (code === 'KeyM' && PUT.Audio && PUT.Audio.toggleMute) PUT.Audio.toggleMute();
    if (code === 'KeyP' && run.screen === 'flight') run.paused = !run.paused;

    if (run.screen === 'menu') {
      if (code === 'Enter' || code === 'Space') run.screen = 'missions';
      if (code === 'KeyH') run.screen = 'hangar';
      if (code === 'KeyG') run.screen = 'achievements';
    } else if (run.screen === 'missions') {
      if (code === 'ArrowDown' || code === 'KeyS') run.missionIndex = Math.min(11, run.missionIndex + 1);
      if (code === 'ArrowUp' || code === 'KeyW') run.missionIndex = Math.max(0, run.missionIndex - 1);
      if (code === 'ArrowRight' || code === 'KeyD') { run.archFilter = (run.archFilter + 1) % 8; run.missionIndex = 0; }
      if (code === 'ArrowLeft' || code === 'KeyA') { run.archFilter = (run.archFilter + 7) % 8; run.missionIndex = 0; }
      if (/^Digit[1-8]$/.test(code)) { run.archFilter = Number(code.slice(5)) - 1; run.missionIndex = 0; }
      if (code === 'Enter') {
        run.mission = selectedMission();
        run.screen = 'hangar';
      }
      if (code === 'Escape') run.screen = 'menu';
      run.mission = selectedMission();
    } else if (run.screen === 'hangar') {
      if (code === 'ArrowRight' || code === 'KeyD') run.planeIndex = Math.min(PUT.PLANES.length - 1, run.planeIndex + 1);
      if (code === 'ArrowLeft' || code === 'KeyA') run.planeIndex = Math.max(0, run.planeIndex - 1);
      if (code === 'Enter') {
        var plane = PUT.PLANES[run.planeIndex];
        var unlocked = run.progress && run.progress.unlockedPlanes.indexOf(plane.id) >= 0;
        if (unlocked) run.startMission((run.mission || PUT.MISSIONS[0]).id, plane.id);
        else run.say(plane.name + ' terbuka setelah ' + plane.unlockMissions + ' misi selesai.', 4);
      }
      if (code === 'Escape') run.screen = 'missions';
    } else if (run.screen === 'flight') {
      if (code === 'Escape') { run.screen = 'menu'; run.paused = false; }
    } else if (run.screen === 'result' || run.screen === 'achievements') {
      if (code === 'Enter' || code === 'Escape' || code === 'Space') run.screen = 'missions';
    }
  }

  function bindTouchButtons() {
    // Tombol DOM dari index.html (btn-*) bila ada.
    var map = {
      'btn-up': ['pitch', 1], 'btn-down': ['pitch', -1],
      'btn-left': ['roll', -1], 'btn-right': ['roll', 1],
      'btn-throttle-up': ['throttleDelta', 0.55],
      'btn-throttle-down': ['throttleDelta', -0.55],
      'btn-brake': ['brake', true]
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var field = map[id][0], value = map[id][1];
      var on = function (e) { e.preventDefault(); virtual[field] = value; };
      var off = function (e) { e.preventDefault(); virtual[field] = field === 'brake' ? false : 0; };
      el.addEventListener('touchstart', on, { passive: false });
      el.addEventListener('mousedown', on);
      el.addEventListener('touchend', off, { passive: false });
      el.addEventListener('mouseup', off);
      el.addEventListener('mouseleave', off);
    });
    var pauseBtn = document.getElementById('btn-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', function () { PUT.Run.paused = !PUT.Run.paused; });
    var confirmBtn = document.getElementById('btn-confirm');
    if (confirmBtn) confirmBtn.addEventListener('click', function () {
      onKeyDown({ code: 'Enter', preventDefault: function () {} });
    });
  }

  function fallbackDraw(w, h) {
    // Bila file tampilan belum ada, game tetap tidak error.
    ctx.fillStyle = '#87b5c9';
    ctx.fillRect(0, 0, w, h * 0.62);
    ctx.fillStyle = '#1d5c73';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#17301f';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(PUT.CONFIG.title, w / 2, 70);
    ctx.font = '18px Georgia, serif';
    var run = PUT.Run;
    var lines = ['Layar: ' + run.screen, run.message || 'Enter untuk memilih misi'];
    if (run.phys) {
      lines.push('Alt ' + Math.round(run.phys.altM) + ' m · ' +
        Math.round(run.phys.speedMs * 3.6) + ' km/j · heading ' + Math.round(run.phys.headingDeg) + '° · muatan ' +
        Math.round(run.phys.cargoKg) + ' kg');
    }
    lines.forEach(function (line, i) { ctx.fillText(line, w / 2, 120 + i * 28); });
  }

  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000 || 0.016));
    lastTs = ts;
    var run = PUT.Run;
    // Demo screenshot: keadaan dibekukan halus (fisika tetap jalan pelan, tanpa input).
    run.update(run.demoName ? Math.min(dt, 0.016) : dt, run.demoName ? { pitch: 0, roll: 0, throttleDelta: 0, brake: false } : currentInput());
    var w = window.innerWidth, h = window.innerHeight;
    if (PUT.Render && typeof PUT.Render.draw === 'function') {
      PUT.Render.draw(ctx, w, h, run);
    } else {
      fallbackDraw(w, h);
    }
    if (PUT.HUD && typeof PUT.HUD.draw === 'function') PUT.HUD.draw(ctx, w, h, run);
    if (PUT.Audio && typeof PUT.Audio.update === 'function') PUT.Audio.update(run, dt);
  }

  function boot() {
    canvas = document.getElementById('game');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'game';
      document.body.appendChild(canvas);
    }
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    canvas.addEventListener('touchstart', function (e) {
      var t = e.touches[0];
      drag = { x0: t.clientX, y0: t.clientY, dx: 0, dy: 0 };
    }, { passive: true });
    canvas.addEventListener('touchmove', function (e) {
      if (!drag) return;
      var t = e.touches[0];
      drag.dx = t.clientX - drag.x0;
      drag.dy = t.clientY - drag.y0;
    }, { passive: true });
    canvas.addEventListener('touchend', function () { drag = null; });
    canvas.addEventListener('mousedown', function (e) { drag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }; });
    canvas.addEventListener('mousemove', function (e) {
      if (!drag) return;
      drag.dx = e.clientX - drag.x0;
      drag.dy = e.clientY - drag.y0;
    });
    canvas.addEventListener('mouseup', function () { drag = null; });
    bindTouchButtons();
    PUT.Run.init();
    var params = new URLSearchParams(window.location.search);
    var demo = params.get('demo');
    if (demo) PUT.Run.demo(demo);
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
