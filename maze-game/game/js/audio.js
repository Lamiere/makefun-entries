/* Pasar Malam — WebAudio synth sounds. No assets, no network. */
(function () {
  'use strict';
  var PM = (window.PM = window.PM || {});
  var ctx = null;
  var master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* ignore */ } }
      return ctx;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  /* One enveloped oscillator note. type/freq/dur in seconds, delay offset. */
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!PM.Audio.enabled) return;
    var ac = ensure();
    if (!ac || !master) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) { /* audio must never break the game */ }
  }

  /* Short filtered noise burst (footsteps, chalk, rope). */
  function noise(dur, vol, freq, delay) {
    if (!PM.Audio.enabled) return;
    var ac = ensure();
    if (!ac || !master) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var len = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ac.createBufferSource();
      src.buffer = buf;
      var filt = ac.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = freq || 900;
      var g = ac.createGain();
      g.gain.setValueAtTime(vol || 0.15, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(master);
      src.start(t0);
    } catch (e) { /* ignore */ }
  }

  var stepFlip = false;

  PM.Audio = {
    enabled: true,

    toggle: function () {
      PM.Audio.enabled = !PM.Audio.enabled;
      if (PM.Audio.enabled) { ensure(); tone(880, 0.09, 'sine', 0.15, 0); }
      return PM.Audio.enabled;
    },

    /* Call on first user gesture so the context is allowed to start. */
    unlock: function () { ensure(); },

    step: function () {
      stepFlip = !stepFlip;
      noise(0.07, 0.10, stepFlip ? 620 : 520, 0);
      tone(stepFlip ? 118 : 104, 0.06, 'sine', 0.05, 0, 70);
    },

    bump: function () {
      tone(82, 0.10, 'triangle', 0.16, 0, 55);
      noise(0.05, 0.06, 400, 0);
    },

    pickup: function () {
      tone(523.25, 0.10, 'triangle', 0.18, 0);
      tone(783.99, 0.14, 'triangle', 0.18, 0.07);
    },

    coin: function () {
      tone(1318.5, 0.08, 'square', 0.07, 0);
      tone(1760, 0.18, 'square', 0.07, 0.06);
      tone(2637, 0.10, 'sine', 0.05, 0.06);
    },

    key: function () {
      tone(1046.5, 0.09, 'triangle', 0.16, 0);
      tone(1318.5, 0.09, 'triangle', 0.16, 0.08);
      tone(1568, 0.16, 'triangle', 0.16, 0.16);
    },

    oil: function () {
      tone(392, 0.12, 'sine', 0.16, 0, 587.33);
      tone(587.33, 0.16, 'sine', 0.14, 0.10, 783.99);
      noise(0.18, 0.04, 1800, 0);
    },

    tool: function () {
      tone(659.25, 0.08, 'triangle', 0.15, 0);
      tone(987.77, 0.12, 'triangle', 0.13, 0.06);
    },

    chalk: function () { noise(0.16, 0.08, 2600, 0); },

    rope: function () {
      noise(0.22, 0.10, 700, 0);
      tone(196, 0.18, 'triangle', 0.10, 0.05, 147);
    },

    denied: function () {
      tone(220, 0.10, 'square', 0.06, 0);
      tone(185, 0.14, 'square', 0.06, 0.09);
    },

    /* Gamelan-ish pentatonic arpeggio (slendro flavour) + soft gong. */
    win: function () {
      var notes = [523.25, 587.33, 698.46, 783.99, 1046.5, 1174.66, 1396.91];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], 0.34, 'triangle', 0.16, i * 0.11);
        tone(notes[i] * 2, 0.18, 'sine', 0.05, i * 0.11);
      }
      tone(130.81, 1.1, 'sine', 0.20, 0.72);
      tone(196, 0.9, 'sine', 0.10, 0.72);
    },

    /* Lantern sputters and dies: descending slide + hiss. */
    dark: function () {
      tone(440, 0.9, 'sawtooth', 0.06, 0, 82);
      tone(220, 0.9, 'triangle', 0.12, 0, 55);
      noise(0.7, 0.05, 2400, 0.1);
    },

    lowOil: function () {
      tone(1174.66, 0.07, 'sine', 0.08, 0);
      tone(1174.66, 0.07, 'sine', 0.08, 0.13);
    },

    /* Warung kopi: warm two-note slurp-up; tukang jam: clock chime. */
    coffee: function () {
      tone(349.23, 0.14, 'sine', 0.15, 0, 523.25);
      tone(523.25, 0.20, 'sine', 0.13, 0.12, 698.46);
      noise(0.10, 0.03, 3000, 0.02);
    },

    clock: function () {
      tone(1567.98, 0.30, 'sine', 0.12, 0);
      tone(2093, 0.22, 'sine', 0.06, 0);
      tone(1567.98, 0.34, 'sine', 0.10, 0.28);
    },

    /* Compass ping that points the way out. */
    compass: function () {
      tone(880, 0.10, 'sine', 0.12, 0);
      tone(880, 0.10, 'sine', 0.09, 0.22);
      tone(1318.5, 0.16, 'sine', 0.10, 0.44);
    }
  };
})();
