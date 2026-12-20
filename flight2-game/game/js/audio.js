// Audio Punggung Angin: synth WebAudio — mesin mengikuti throttle,
// angin mengikuti kecepatan, variometer berbip naik saat ridge lift
// (makin tinggi makin kuat), bip stall, chime antar/selesai.
// Mulai hanya setelah gestur pengguna; tombol M membisukan.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util;

  var ctx = null, master = null, engineOsc = null, engineSub = null,
      engineGain = null, windSrc = null, windGain = null, windFilter = null;
  var muted = false, varioTimer = 0, stallTimer = 0;

  function ensure() {
    if (ctx || typeof window === 'undefined' ||
        typeof window.AudioContext !== 'function') return false;
    try {
      ctx = new window.AudioContext();
    } catch (e) { return false; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineSub = ctx.createOscillator();
    engineSub.type = 'triangle';
    var engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 720;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter);
    engineSub.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start(); engineSub.start();

    // Angin: noise putih terfilter bandpass.
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    windSrc = ctx.createBufferSource();
    windSrc.buffer = buf; windSrc.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 600;
    windFilter.Q.value = 0.7;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    return true;
  }

  function beep(freq, dur, type, vol, when) {
    if (!ctx) return;
    var t0 = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.16, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function chime(kind) {
    if (!ctx) return;
    if (kind === 'ring') { beep(880, 0.16, 'sine', 0.18); beep(1318, 0.22, 'sine', 0.16, 0.1); }
    else if (kind === 'delivered') {
      beep(659, 0.18, 'triangle', 0.2);
      beep(880, 0.18, 'triangle', 0.2, 0.13);
      beep(1174, 0.3, 'triangle', 0.2, 0.26);
    } else if (kind === 'failed') {
      beep(220, 0.4, 'sawtooth', 0.12);
      beep(165, 0.55, 'sawtooth', 0.12, 0.18);
    } else if (kind === 'hard-landing') {
      beep(90, 0.28, 'sine', 0.34);
    }
  }

  function update(state, event) {
    if (event) chime(event);
    if (!ctx || !state.plane) return;
    var s = state.plane;
    var flying = state.screen === 'flying';
    var rpm = flying && !s.crashed && !s.engineOut
      ? 42 + s.throttle * 88 : 0;
    engineOsc.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.08);
    engineSub.frequency.setTargetAtTime(rpm / 2, ctx.currentTime, 0.08);
    engineGain.gain.setTargetAtTime(
      flying && rpm ? 0.05 + s.throttle * 0.11 : 0, ctx.currentTime, 0.1);
    windGain.gain.setTargetAtTime(
      flying ? U.clamp(s.speedMs / 70, 0, 1) * 0.14 : 0,
      ctx.currentTime, 0.15);
    windFilter.frequency.setTargetAtTime(
      380 + s.speedMs * 14, ctx.currentTime, 0.2);

    // Variometer: bip naik saat lift, nada mengikuti kekuatan lift.
    var dt = 1 / 60;
    var lift = (s.liftMs || 0) - (s.sinkMs || 0);
    if (flying && s.airborne && lift > 0.4) {
      varioTimer -= dt;
      if (varioTimer <= 0) {
        beep(620 + lift * 95, 0.11, 'sine', 0.13);
        varioTimer = Math.max(0.16, 0.62 - lift * 0.07);
      }
    } else if (flying && s.airborne && lift < -1.6) {
      varioTimer -= dt;
      if (varioTimer <= 0) {
        beep(300 + lift * 22, 0.2, 'sine', 0.09);
        varioTimer = 0.55;
      }
    }
    if (flying && s.stalled) {
      stallTimer -= dt;
      if (stallTimer <= 0) {
        beep(1180, 0.13, 'square', 0.07);
        stallTimer = 0.42;
      }
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    var unlock = function () {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  PUT.Audio = { update: update, toggleMute: toggleMute };
})();
