/* Bagan Terakhir — audio.js
   Efek suara WebAudio synth: cast, splash, bite, reel, snap, land, coin, dawn.
   AudioContext dibuat malas saat pertama dipanggil; semua kegagalan ditelan. */
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};
  var ctx = null;
  var master = null;
  var ambienceOn = false;

  function ensure() {
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(freq0, freq1, dur, type, vol, delay) {
    var c = ensure(); if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq0, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
    } catch (e) { /* diam saja */ }
  }

  function noise(dur, filterFreq, vol, delay, sweepTo) {
    var c = ensure(); if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var len = Math.max(1, Math.floor(c.sampleRate * dur));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource();
      src.buffer = buf;
      var f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 0.9;
      f.frequency.setValueAtTime(filterFreq, t0);
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(vol || 0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0);
    } catch (e) { /* diam saja */ }
  }

  var sounds = {
    cast: function () {           /* desis tali meluncur */
      noise(0.45, 900, 0.16, 0, 2600);
      tone(620, 1180, 0.4, 'sine', 0.05);
    },
    splash: function () {         /* byur */
      noise(0.5, 700, 0.34, 0, 240);
      noise(0.28, 1800, 0.14, 0.05, 700);
      tone(210, 90, 0.3, 'sine', 0.12);
    },
    bite: function () {           /* ketukan dua kali */
      tone(880, 660, 0.09, 'triangle', 0.22);
      tone(990, 740, 0.11, 'triangle', 0.26, 0.13);
      noise(0.12, 1400, 0.1, 0.02, 600);
    },
    reel: function () {           /* klik-klik gulungan */
      for (var i = 0; i < 5; i++) tone(1500 + i * 90, 1100, 0.035, 'square', 0.045, i * 0.055);
      noise(0.3, 2400, 0.05, 0, 1600);
    },
    snap: function () {           /* tali putus */
      noise(0.1, 3200, 0.4, 0, 500);
      tone(1400, 180, 0.28, 'sawtooth', 0.14, 0.02);
    },
    land: function () {           /* ikan naik + nada senang */
      noise(0.4, 800, 0.28, 0, 300);
      tone(523, 523, 0.14, 'triangle', 0.18, 0.08);
      tone(659, 659, 0.14, 'triangle', 0.18, 0.22);
      tone(784, 784, 0.3, 'triangle', 0.22, 0.36);
    },
    coin: function () {           /* koin berdenting */
      tone(1568, 1568, 0.1, 'sine', 0.2);
      tone(2093, 2093, 0.34, 'sine', 0.2, 0.09);
    },
    dawn: function () {           /* fajar: akor lembut + burung jauh */
      tone(392, 392, 1.4, 'sine', 0.12);
      tone(494, 494, 1.4, 'sine', 0.1, 0.15);
      tone(587, 587, 1.6, 'sine', 0.1, 0.3);
      tone(1180, 1560, 0.16, 'sine', 0.06, 0.7);
      tone(1320, 1760, 0.16, 'sine', 0.05, 1.0);
    },
    nibble: function () {         /* sentilan kecil sebelum gigitan */
      tone(1040, 880, 0.06, 'triangle', 0.1);
      noise(0.08, 1600, 0.05, 0.01, 800);
    },
    click: function () { tone(700, 520, 0.06, 'triangle', 0.12); },
    hook: function () {          /* kail menyentak: sentilan keras */ 
      tone(880, 1320, 0.09, 'triangle', 0.16);
      noise(0.1, 2200, 0.08, 0.01, 900);
    },
    run: function () {           /* ikan melawan: derit tali tegang */
      tone(320, 240, 0.18, 'sawtooth', 0.05);
      noise(0.16, 900, 0.05, 0, 500);
    },
    move: function () { tone(520, 640, 0.05, 'triangle', 0.08); },
    buy: function () {           /* beli gear/umpan: denting naik */
      tone(990, 990, 0.07, 'sine', 0.12);
      tone(1480, 1480, 0.1, 'sine', 0.1, 0.07);
    },
    deny: function () { tone(220, 180, 0.14, 'square', 0.06); }
  };

  BT.sfx = function (name) {
    try {
      if (sounds[name]) sounds[name]();
    } catch (e) { /* audio tidak boleh menjatuhkan game */ }
  };

  /* ombak pelan: noise loop lewat lowpass dengan LFO */
  BT.startAmbience = function () {
    var c = ensure();
    if (!c || ambienceOn) return;
    try {
      ambienceOn = true;
      var len = c.sampleRate * 4;
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;   /* pink-ish */
        data[i] = last * 3.2;
      }
      var src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 420;
      var g = c.createGain();
      g.gain.value = 0.05;
      var lfo = c.createOscillator();
      lfo.frequency.value = 0.09;
      var lfoGain = c.createGain();
      lfoGain.gain.value = 0.028;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      src.connect(f); f.connect(g); g.connect(master);
      src.start();
      lfo.start();
    } catch (e) { ambienceOn = false; }
  };
})();
