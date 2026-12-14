// Barisan Bambu — audio.js
// Suara synth WebAudio. Mekanik mengantre nama di BT.sfxQueue;
// render mengurasnya tiap frame lewat BT.audio.drain().
// Semua nama yang diminta mekanik terdefinisi di sini:
// select, move, hit, miss, crit, death, heal, buff, skill,
// turn, win, lose, deny.
'use strict';

BT.audio = (function () {
  var ctx = null;
  var master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  // Satu nada: gelombang + selubung gain turun.
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.5, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  // Desis noise untuk ayunan/pukulan.
  function noise(dur, vol, filterFreq, delay) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = filterFreq || 1200; f.Q.value = 0.8;
    var g = ctx.createGain(); g.gain.value = vol || 0.4;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  var SOUNDS = {
    select: function () { tone(660, 0.07, 'triangle', 0.35); tone(880, 0.06, 'triangle', 0.25, null, 0.04); },
    move:   function () { noise(0.12, 0.18, 500); tone(220, 0.1, 'sine', 0.18, 180); },
    hit:    function () { noise(0.1, 0.5, 900); tone(160, 0.14, 'square', 0.3, 80); },
    miss:   function () { noise(0.16, 0.3, 2400); },
    crit:   function () { noise(0.14, 0.6, 700); tone(220, 0.22, 'sawtooth', 0.4, 60); tone(1320, 0.12, 'triangle', 0.3, null, 0.02); },
    death:  function () { tone(320, 0.45, 'sawtooth', 0.35, 55); noise(0.3, 0.25, 400, 0.05); },
    heal:   function () { tone(523, 0.16, 'sine', 0.35); tone(659, 0.16, 'sine', 0.35, null, 0.1); tone(784, 0.24, 'sine', 0.35, null, 0.2); },
    buff:   function () { tone(392, 0.14, 'triangle', 0.4); tone(587, 0.2, 'triangle', 0.4, null, 0.09); },
    skill:  function () { tone(440, 0.18, 'triangle', 0.4, 880); noise(0.18, 0.2, 1800, 0.03); },
    turn:   function () { tone(294, 0.14, 'triangle', 0.4); tone(440, 0.18, 'triangle', 0.4, null, 0.12); },
    win:    function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.45, null, i * 0.14); }); },
    lose:   function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.4, null, i * 0.16); }); },
    deny:   function () { tone(185, 0.12, 'square', 0.25); tone(185, 0.12, 'square', 0.25, null, 0.15); }
  };

  return {
    play: function (name) {
      var fn = SOUNDS[name];
      if (fn) { try { fn(); } catch (e) { /* audio tidak boleh menjatuhkan game */ } }
    },
    drain: function () {
      // Batasi 4 suara per frame supaya fase musuh tidak jadi dinding bunyi.
      var played = 0;
      while (BT.sfxQueue.length && played < 4) { this.play(BT.sfxQueue.shift()); played++; }
      if (BT.sfxQueue.length > 8) BT.sfxQueue.length = 0;
    },
    names: function () { return Object.keys(SOUNDS); }
  };
})();

// Browser butuh gestur pengguna sebelum audio bunyi; bangunkan saat itu.
document.addEventListener('pointerdown', function () { BT.audio.play('select'); }, { once: true });
document.addEventListener('keydown', function () { /* konteks dibuat malas di play() */ }, { once: true });
