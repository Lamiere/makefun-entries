/* Roda Copot — audio WebAudio synth: mesin mengikuti kecepatan, drift,
   boost, baut longgar, item, hitung mundur, finish, musik pasar malam.
   Aman tanpa interaksi (demo/screenshot): konteks dibuat malas dan hanya
   di-resume setelah gestur pertama; semua dibungkus try/catch. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};

  var ctx = null, master = null, noiseBuf = null;
  var engineOsc = null, engineOsc2 = null, engineGain = null, engineFilter = null;
  var driftSrc = null, driftGain = null;
  var gestured = false;
  var nextNoteAt = 0, noteIdx = 0;
  var lastCountdown = null;

  /* Tangga nada pentatonik ala gamelan pasar malam. */
  var SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
  var MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 1,
                0, 2, 4, 2, 3, 4, 5, 4, 2, 1, 0, 1, 2, 2, 0, -1];
  var BASS = [130.8, 98.0, 110.0, 98.0];

  function ensure() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      var len = ctx.sampleRate * 1.2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function resume() {
    gestured = true;
    if (!ensure()) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { /* abaikan */ }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', resume);
    document.addEventListener('keydown', resume);
    document.addEventListener('touchstart', resume);
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || ctx.state !== 'running') return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol || 0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain); gain.connect(master);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
    } catch (e) { /* abaikan */ }
  }

  function noise(dur, vol, filterFreq, type, delay) {
    if (!ctx || ctx.state !== 'running' || !noiseBuf) return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = type || 'bandpass';
      filter.frequency.value = filterFreq || 1200;
      filter.Q.value = 0.9;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter); filter.connect(gain); gain.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.05);
    } catch (e) { /* abaikan */ }
  }

  /* Baut longgar: denting logam + gemerincing. */
  function boltClank(big) {
    tone(big ? 1244 : 1568, 0.16, 'square', 0.10, big ? 620 : 980);
    tone(2093, 0.10, 'triangle', 0.08, 1400, 0.03);
    noise(0.14, 0.16, 3400, 'highpass');
    if (big) {
      noise(0.5, 0.30, 700, 'lowpass');
      tone(180, 0.45, 'sawtooth', 0.16, 60);
      tone(880, 0.3, 'square', 0.08, 220, 0.08);
    }
  }

  function handleEvent(ev) {
    if (!ev || !ev.type) return;
    switch (ev.type) {
      case 'crash':
        if (ev.isPlayer) { noise(0.22, 0.28, 500, 'lowpass'); boltClank(false); }
        else noise(0.12, 0.07, 600, 'lowpass');
        break;
      case 'wheel-off':
        boltClank(true);
        tone(523, 0.5, 'triangle', 0.14, 131, 0.05);
        break;
      case 'item':
        if (ev.isPlayer) { tone(784, 0.12, 'triangle', 0.18); tone(1175, 0.18, 'triangle', 0.18, null, 0.09); }
        break;
      case 'use-item':
        tone(440, 0.22, 'sawtooth', 0.10, 880);
        noise(0.18, 0.10, 1800, 'bandpass');
        break;
      case 'drift-boost':
        noise(0.4, 0.20, 900, 'bandpass');
        tone(330, 0.4, 'sawtooth', 0.10, 990);
        break;
      case 'lean-corner':
        if (ev.isPlayer) { tone(659, 0.14, 'triangle', 0.14); tone(988, 0.2, 'triangle', 0.14, null, 0.08); }
        break;
      case 'countdown':
        tone(440, 0.18, 'square', 0.16);
        break;
      case 'go':
        tone(880, 0.5, 'square', 0.20);
        tone(1320, 0.5, 'triangle', 0.14, null, 0.02);
        break;
      case 'spin':
        tone(700, 0.55, 'sine', 0.16, 140);
        noise(0.3, 0.12, 1400, 'bandpass');
        break;
      case 'shield-block':
        tone(1568, 0.2, 'triangle', 0.14, 2093);
        break;
      case 'magnet':
        tone(220, 0.4, 'sine', 0.16, 880);
        break;
      case 'swap':
        tone(880, 0.3, 'sine', 0.14, 440);
        tone(440, 0.3, 'sine', 0.14, 880, 0.12);
        break;
      case 'pit':
        if (ev.isPlayer) {
          tone(392, 0.2, 'triangle', 0.16);
          for (var i = 0; i < 6; i++) tone(1568, 0.07, 'square', 0.07, 1175, 0.25 + i * 0.32);
        }
        break;
      case 'pit-done':
        if (ev.isPlayer) {
          tone(523, 0.15, 'triangle', 0.18);
          tone(784, 0.15, 'triangle', 0.18, null, 0.12);
          tone(1047, 0.3, 'triangle', 0.20, null, 0.24);
        }
        break;
      case 'finish':
        if (ev.isPlayer) {
          [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) {
            tone(f, 0.34, 'triangle', 0.20, null, i * 0.16);
          });
          noise(0.7, 0.10, 5000, 'highpass', 0.1);
        }
        break;
      default:
        break;
    }
  }

  function ensureEngine() {
    if (engineOsc || !ctx) return;
    try {
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 700;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 70;
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'square';
      engineOsc2.frequency.value = 35;
      var g2 = ctx.createGain(); g2.gain.value = 0.5;
      engineOsc.connect(engineFilter);
      engineOsc2.connect(g2); g2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start(); engineOsc2.start();
      /* Drift screech: noise bandpass sempit. */
      driftSrc = ctx.createBufferSource();
      driftSrc.buffer = noiseBuf; driftSrc.loop = true;
      var df = ctx.createBiquadFilter();
      df.type = 'bandpass'; df.frequency.value = 2100; df.Q.value = 6;
      driftGain = ctx.createGain(); driftGain.gain.value = 0;
      driftSrc.connect(df); df.connect(driftGain); driftGain.connect(master);
      driftSrc.start();
    } catch (e) { /* abaikan */ }
  }

  function musicTick(screen) {
    if (!ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    if (nextNoteAt < now) nextNoteAt = now + 0.05;
    var stepDur = screen === 'race' ? 0.21 : 0.27;
    while (nextNoteAt < now + 0.35) {
      var idx = MELODY[noteIdx % MELODY.length];
      var delay = nextNoteAt - now;
      if (idx >= 0) {
        tone(SCALE[idx], 0.34, 'triangle', screen === 'race' ? 0.055 : 0.085, null, delay);
        tone(SCALE[idx] * 2, 0.16, 'sine', 0.022, null, delay);
      }
      if (noteIdx % 8 === 0) {
        tone(BASS[(noteIdx / 8) % BASS.length | 0], 1.1, 'sine', 0.09, null, delay);
      }
      if (noteIdx % 4 === 2) noise(0.05, 0.025, 6000, 'highpass', delay);
      noteIdx++;
      nextNoteAt += stepDur;
    }
  }

  /* Dipanggil main.js tiap frame; event = event balapan baru atau null. */
  function update(state, event) {
    try {
      if (!gestured) return;               /* demo/screenshot: diam, aman */
      if (!ensure()) return;
      if (ctx.state !== 'running') return;
      if (event) handleEvent(event);
      if (!state) return;
      ensureEngine();
      var race = state.race;
      var now = ctx.currentTime;
      if (engineGain) {
        var target = 0, freq = 70;
        if (race && (state.screen === 'race' || state.screen === 'grid' || state.screen === 'pit')) {
          var sp = Math.abs(race.player.speed || 0);
          freq = 62 + sp * 0.52 + (race.player.boostT > 0 ? 46 : 0);
          target = state.screen === 'pit' ? 0.015 : 0.045 + Math.min(0.05, sp / 5200);
          if (race.player.drifting) freq += 22;
          /* Mesin ikut miring: nada bergetar saat roda longgar parah. */
          freq += Math.sin(now * 31) * Math.abs(race.player.lean || 0) * 7;
        }
        engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
        engineOsc2.frequency.setTargetAtTime(freq * 0.5 + 2, now, 0.06);
        engineFilter.frequency.setTargetAtTime(500 + freq * 3.2, now, 0.08);
        engineGain.gain.setTargetAtTime(target, now, 0.09);
      }
      if (driftGain) {
        var drifting = race && race.player.drifting && Math.abs(race.player.speed) > 90;
        driftGain.gain.setTargetAtTime(drifting ? 0.055 : 0, now, 0.05);
      }
      musicTick(state.screen);
    } catch (e) { /* audio tidak boleh menjatuhkan permainan */ }
  }

  RC.Audio = {
    update: update,
    resume: resume,
    _state: function () { return ctx ? ctx.state : 'none'; }
  };
})();
