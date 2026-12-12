// Mercusuar Terakhir II — synthesized audio. No samples, no network.
(function () {
  'use strict';
  var MT2 = window.MT2 = window.MT2 || {};
  var ctx = null;
  var master = null;

  function ensure() {
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = MT2.Audio.muted ? 0 : 0.42;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    var ac = ensure();
    if (!ac || MT2.Audio.muted) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e) { /* audio is decoration; never break the game */ }
  }

  function noise(dur, vol, filterFreq, delay) {
    var ac = ensure();
    if (!ac || MT2.Audio.muted) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var len = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buffer = ac.createBuffer(1, len, ac.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ac.createBufferSource();
      src.buffer = buffer;
      var filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 900;
      var gain = ac.createGain();
      gain.gain.setValueAtTime(vol || 0.18, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
    } catch (e) { /* ignore */ }
  }

  var RECIPES = {
    click: function () { tone(660, 0.07, 'triangle', 0.12, 520); },
    draw: function () { noise(0.16, 0.10, 2600); tone(420, 0.12, 'sine', 0.05, 640, 0.02); },
    hit: function () { noise(0.18, 0.28, 700); tone(150, 0.22, 'sawtooth', 0.16, 55); },
    block: function () { tone(240, 0.16, 'square', 0.10, 180); noise(0.10, 0.10, 1800); },
    light: function () {
      tone(784, 0.34, 'sine', 0.14);
      tone(1175, 0.42, 'sine', 0.10, null, 0.07);
      tone(1568, 0.5, 'triangle', 0.06, null, 0.14);
    },
    fog: function () { noise(0.7, 0.14, 420); tone(98, 0.7, 'sine', 0.10, 73); },
    coin: function () { tone(988, 0.10, 'square', 0.08); tone(1319, 0.22, 'square', 0.08, null, 0.08); },
    heal: function () {
      tone(523, 0.3, 'sine', 0.12);
      tone(659, 0.34, 'sine', 0.12, null, 0.11);
      tone(784, 0.44, 'sine', 0.12, null, 0.22);
    },
    win: function () {
      var notes = [523, 659, 784, 1047];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.55, 'triangle', 0.16, null, i * 0.14);
      tone(1568, 0.9, 'sine', 0.08, null, 0.58);
    },
    lose: function () {
      var notes = [392, 330, 262, 196];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.65, 'triangle', 0.16, notes[i] * 0.94, i * 0.2);
      noise(1.1, 0.08, 300, 0.1);
    }
  };

  MT2.Audio = {
    muted: false,
    ensure: ensure,
    play: function (name) {
      if (MT2.Audio.muted) return;
      var recipe = RECIPES[name] || RECIPES.click;
      try { recipe(); } catch (e) { /* ignore */ }
    },
    toggleMute: function () {
      MT2.Audio.muted = !MT2.Audio.muted;
      try {
        if (master) master.gain.value = MT2.Audio.muted ? 0 : 0.42;
      } catch (e) { /* ignore */ }
      return MT2.Audio.muted;
    },
    // Lets the game state stay the single source of truth for mute.
    setMuted: function (value) {
      MT2.Audio.muted = !!value;
      try {
        if (master) master.gain.value = MT2.Audio.muted ? 0 : 0.42;
      } catch (e) { /* ignore */ }
      return MT2.Audio.muted;
    }
  };
})();
