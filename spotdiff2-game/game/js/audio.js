/* Dua Dermaga — audio: WebAudio synth, no assets. */
(function (global) {
  'use strict';
  var DD = global.DD = global.DD || {};
  var ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    var ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended' && ac.resume) ac.resume();
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain, delay) {
    var ac = ensure();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var g = ac.createGain(); g.gain.setValueAtTime(gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    src.connect(f); f.connect(g); g.connect(ac.destination);
    src.start(t0);
  }

  var SOUNDS = {
    click: function () { tone(660, 0.07, 'triangle', 0.08); },
    hit: function () { tone(880, 0.16, 'sine', 0.14); tone(1318, 0.22, 'sine', 0.11, null, 0.07); noise(0.25, 0.05, 0.02); },
    miss: function () { tone(196, 0.25, 'sawtooth', 0.06, 130); },
    hint: function () { tone(1046, 0.18, 'sine', 0.09, 1568); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.12, null, i * 0.13); }); noise(0.7, 0.04, 0.1); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, 0.32, 'triangle', 0.1, null, i * 0.16); }); },
    wave: function () { noise(0.8, 0.12); tone(110, 0.7, 'sine', 0.07, 70); noise(0.5, 0.06, 0.25); }
  };

  DD.Audio = {
    play: function (name) {
      var fn = SOUNDS[name];
      if (fn) { try { fn(); } catch (e) { /* silent */ } }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
