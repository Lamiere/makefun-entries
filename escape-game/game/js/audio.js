// Suara Losmen Melati, semua synth: detik jam, radio kresek + nada kode,
// klik kunci berbobot, bisik hantu, pintu terakhir terbuka.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});
  var ctx = null, master = null, muted = false, lastTick = 0;

  function ensure() {
    if (ctx || typeof window === 'undefined' || !window.AudioContext) return;
    try {
      ctx = new window.AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(master);
    o.start(); o.stop(ctx.currentTime + dur);
  }

  function noise(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 1200;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  PUT.Audio = {
    toggleMute: function () { muted = !muted; return muted; },
    update: function (state, event) {
      ensure();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      // Detik jam dinding, sekali per detik nyata.
      var now = performance.now();
      if (now - lastTick > 1000) {
        lastTick = now;
        tone(1900, 0.03, 'square', 0.035);
      }
      if (!event) return;
      if (event === 'clock') {            // roda gigi jam diputar
        noise(0.22, 0.16, 700);
        tone(320, 0.18, 'triangle', 0.12, 180);
        var rs = PUT.Run.roomState();
        if (rs.radioOn) {                 // radio menemukan siarannya
          noise(0.5, 0.12, 2400);
          rs.radioCode.split('').forEach(function (d, i) {
            setTimeout(function () { tone(520 + Number(d) * 60, 0.16, 'sine', 0.16); }, 260 + i * 190);
          });
        }
        if (rs.ghostHere) {               // bisik tamu hantu
          noise(0.9, 0.07, 900);
          tone(660, 0.8, 'sine', 0.05, 440);
        }
      } else if (event === 'solve') {     // klik kunci berbobot
        tone(210, 0.12, 'square', 0.18, 120);
        setTimeout(function () { tone(880, 0.22, 'triangle', 0.16); }, 110);
        setTimeout(function () { tone(1320, 0.3, 'triangle', 0.12); }, 230);
      } else if (event === 'fail' || event === 'lock-fail') {
        tone(140, 0.28, 'sawtooth', 0.12, 90);
        noise(0.15, 0.08, 500);
      } else if (event === 'door') {
        noise(0.4, 0.10, 400);
        tone(180, 0.4, 'triangle', 0.10, 120);
      } else if (event === 'hint') {
        tone(1046, 0.18, 'sine', 0.12);
        setTimeout(function () { tone(1568, 0.24, 'sine', 0.10); }, 140);
      } else if (event === 'final-open') { // pintu losmen terbuka, fajar
        [523, 659, 784, 1046].forEach(function (f, i) {
          setTimeout(function () { tone(f, 0.7, 'triangle', 0.16); }, i * 220);
        });
        noise(1.2, 0.05, 600);
      }
    }
  };
})();
