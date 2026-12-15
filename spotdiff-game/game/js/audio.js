// Dua Pasar — WebAudio synth. Every sound the mechanics call is defined
// here: click, hit, miss, hint, win (plus lose for the lamp going out).
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});
  var ctx = null;
  var master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      return ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch (e) {
      return null; // audio is decoration; never break the hunt for it
    }
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    return ctx;
  }

  // One oscillator note with a soft envelope. type: sine/triangle/square.
  function tone(freq, start, dur, type, vol, slideTo) {
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime + (start || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.5, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Short filtered noise puff for the crack widening / a wrong click.
  function noise(start, dur, vol, lowpass) {
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime + (start || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buffer = c.createBuffer(1, len, c.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource();
    src.buffer = buffer;
    var filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 900;
    var gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.4, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  DP.Audio = {
    click: function () { tone(660, 0, 0.07, 'triangle', 0.25); },
    hit: function () {
      // A found difference: two bright notes, like a stall bell.
      tone(880, 0, 0.16, 'sine', 0.5);
      tone(1318, 0.07, 0.22, 'sine', 0.45);
      tone(1760, 0.14, 0.18, 'triangle', 0.2);
    },
    miss: function () {
      // The crack widens: low thud plus grit.
      tone(140, 0, 0.22, 'sine', 0.6, 70);
      noise(0, 0.18, 0.35, 700);
    },
    hint: function () {
      // A narrowing shimmer that slides upward as the circle closes.
      tone(520, 0, 0.35, 'sine', 0.3, 1040);
      tone(1560, 0.18, 0.2, 'triangle', 0.15);
    },
    win: function () {
      // The markets reunite: a small gamelan-ish arpeggio.
      var notes = [523, 659, 784, 1046, 1318];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], i * 0.11, 0.4, 'triangle', 0.4);
        tone(notes[i] * 2, i * 0.11, 0.2, 'sine', 0.12);
      }
    },
    lose: function () {
      tone(392, 0, 0.5, 'sine', 0.4, 196);
      noise(0.05, 0.4, 0.15, 400);
    }
  };
})();
