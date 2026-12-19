// Pos Udara Terakhir — audio synth WebAudio: mesin, angin, stall, antar paket.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};

  var ctx = null, master = null;
  var engineOsc = null, engineGain = null, engineFilter = null;
  var windGain = null;
  var muted = false;
  var lastEventCount = 0, lastPhase = null, lastLanding = null;
  var stallBeepAt = 0;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);

      // Mesin: osilator gergaji + sub, disaring lowpass.
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      var sub = ctx.createOscillator();
      sub.type = 'square';
      sub.frequency.value = 31;
      var subGain = ctx.createGain();
      subGain.gain.value = 0.5;
      engineOsc.connect(engineFilter);
      sub.connect(subGain); subGain.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start(); sub.start();
      engineOsc._sub = sub;

      // Angin: noise putih disaring bandpass.
      var len = ctx.sampleRate * 2;
      var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      var noise = ctx.createBufferSource();
      noise.buffer = buffer; noise.loop = true;
      var band = ctx.createBiquadFilter();
      band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = 0.6;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      noise.connect(band); band.connect(windGain); windGain.connect(master);
      noise.start();
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function tone(freq, at, dur, type, vol) {
    if (!ctx || muted) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    var t0 = ctx.currentTime + at;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.16, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function thud(strength) {
    if (!ctx || muted) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.28);
    gain.gain.setValueAtTime(Math.min(0.5, 0.18 + strength * 0.3), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
    osc.connect(gain); gain.connect(master);
    osc.start(); osc.stop(ctx.currentTime + 0.36);
  }

  // Audio hanya mulai setelah gestur pengguna (kebijakan browser).
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', ensureContext);
    window.addEventListener('pointerdown', ensureContext);
    window.addEventListener('touchstart', ensureContext, { passive: true });
  }

  PUT.Audio = {
    toggleMute: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    isMuted: function () { return muted; },

    update: function (run, dt) {
      if (!ctx || !master) return;
      var phys = run.phys;
      var flying = run.screen === 'flight' && phys && !run.paused;
      var t = ctx.currentTime;
      if (flying) {
        var rpm = 52 + phys.throttle * 86 + phys.speedMs * 0.22;
        engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
        if (engineOsc._sub) engineOsc._sub.frequency.setTargetAtTime(rpm / 2, t, 0.08);
        engineFilter.frequency.setTargetAtTime(320 + phys.throttle * 900, t, 0.1);
        engineGain.gain.setTargetAtTime(phys.crashed ? 0 : 0.028 + phys.throttle * 0.075, t, 0.1);
        var wind = Math.min(0.11, phys.speedMs * 0.0016) * (phys.onGround ? 0.35 : 1);
        windGain.gain.setTargetAtTime(wind, t, 0.15);

        // Peringatan stall: bip pendek berulang.
        if (phys.stalling && run.time > stallBeepAt) {
          stallBeepAt = run.time + 0.42;
          tone(880, 0, 0.16, 'square', 0.07);
        }
        // Kejadian sortie: muat, antar, selesai, gagal.
        if (run.sortie) {
          if (run.sortie.events.length !== lastEventCount) {
            var ev = run.sortie.events[run.sortie.events.length - 1];
            lastEventCount = run.sortie.events.length;
            if (ev && ev.type === 'pickup') { tone(392, 0, 0.14, 'triangle', 0.14); tone(523, 0.11, 0.18, 'triangle', 0.14); }
            if (ev && ev.type === 'deliver') { tone(659, 0, 0.16, 'triangle', 0.16); tone(880, 0.12, 0.24, 'triangle', 0.16); }
            if (ev && ev.type === 'done') { tone(523, 0, 0.2, 'triangle', 0.16); tone(659, 0.14, 0.2, 'triangle', 0.16); tone(784, 0.28, 0.34, 'triangle', 0.18); }
            if (ev && (ev.type === 'crash' || ev.type === 'fuel')) thud(1);
          }
          if (run.sortie.phase !== lastPhase) lastPhase = run.sortie.phase;
        }
        // Sentuhan landing.
        if (phys.lastLanding && phys.lastLanding !== lastLanding) {
          lastLanding = phys.lastLanding;
          var q = phys.lastLanding.quality;
          thud(q === 'soft' ? 0.15 : q === 'firm' ? 0.4 : q === 'hard' ? 0.85 : 1);
          if (q === 'soft') tone(740, 0.05, 0.2, 'sine', 0.08);
        }
      } else {
        engineGain.gain.setTargetAtTime(0, t, 0.2);
        windGain.gain.setTargetAtTime(0, t, 0.2);
      }
    }
  };
})();
