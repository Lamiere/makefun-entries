'use strict';
/* Neon Drift Arcade — procedural WebAudio sound effects.
   One job: every sound the game makes, synthesized, guarded so a missing
   AudioContext can never crash the game. */
(function () {
  var ND = window.ND;

  var ctx = null;
  var muted = false;
  var unlocked = false;

  function ensureCtx() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    var c = ensureCtx();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.08, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur + 0.02);
    } catch (e) { /* audio is decoration; never break the game */ }
  }

  function noise(dur, vol) {
    if (muted) return;
    var c = ensureCtx();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      var len = Math.floor(c.sampleRate * dur);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource();
      var gain = c.createGain();
      gain.gain.value = vol || 0.12;
      src.buffer = buf;
      src.connect(gain);
      gain.connect(c.destination);
      src.start();
    } catch (e) { /* ignore */ }
  }

  ND.audio = {
    unlock: function () {
      if (unlocked) return;
      unlocked = true;
      ensureCtx();
    },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    shoot: function () { tone(880, 0.07, 'square', 0.045, 320); },
    enemyShoot: function () { tone(220, 0.12, 'sawtooth', 0.03, 110); },
    explode: function (big) {
      noise(big ? 0.4 : 0.18, big ? 0.2 : 0.1);
      tone(big ? 160 : 240, big ? 0.35 : 0.15, 'sawtooth', 0.09, 40);
    },
    hit: function () {
      noise(0.12, 0.14);
      tone(140, 0.2, 'sawtooth', 0.1, 50);
    },
    powerup: function () {
      tone(523, 0.09, 'sine', 0.09);
      setTimeout(function () { tone(784, 0.12, 'sine', 0.09); }, 70);
    },
    waveClear: function () {
      tone(392, 0.1, 'square', 0.07);
      setTimeout(function () { tone(523, 0.1, 'square', 0.07); }, 90);
      setTimeout(function () { tone(659, 0.16, 'square', 0.07); }, 180);
    },
    bossWarn: function () {
      tone(98, 0.4, 'sawtooth', 0.1, 65);
      setTimeout(function () { tone(98, 0.4, 'sawtooth', 0.1, 65); }, 420);
    },
    gameOver: function () {
      tone(330, 0.25, 'triangle', 0.1, 220);
      setTimeout(function () { tone(247, 0.25, 'triangle', 0.1, 165); }, 220);
      setTimeout(function () { tone(165, 0.5, 'triangle', 0.1, 82); }, 440);
    },
    achievement: function () {
      tone(1046, 0.1, 'sine', 0.08);
      setTimeout(function () { tone(1318, 0.18, 'sine', 0.08); }, 90);
    }
  };
})();
