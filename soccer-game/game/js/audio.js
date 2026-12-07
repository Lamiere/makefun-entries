// audio.js — semua suara disintesis WebAudio, tanpa file audio.
// Aman bila audio belum diizinkan: AudioContext dibuat malas dan
// di-resume pada gesture pertama (keydown / pointerdown).
var _audioCtx = null;

function _audioEnsure() {
  try {
    if (!_audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      _audioCtx = new AC();
    }
    if (_audioCtx.state === 'suspended') _audioCtx.resume();
    return _audioCtx;
  } catch (e) {
    return null;
  }
}

function unlockAudio() {
  _audioEnsure();
}
window.addEventListener('keydown', unlockAudio);
window.addEventListener('pointerdown', unlockAudio);

function _audioTone(freq0, freq1, dur, type, vol, when) {
  var ctx = _audioEnsure();
  if (!ctx) return;
  try {
    var t0 = ctx.currentTime + (when || 0);
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq0, t0);
    if (freq1 && freq1 !== freq0) o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch (e) { /* suara gagal: game tetap jalan */ }
}

function _audioNoise(dur, vol, filterFreq, when) {
  var ctx = _audioEnsure();
  if (!ctx) return;
  try {
    var t0 = ctx.currentTime + (when || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var i;
    for (i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq || 1000;
    f.Q.value = 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, t0 + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  } catch (e) { /* suara gagal: game tetap jalan */ }
}

// Tendangan: bunyi "dup" rendah + sedikit noise.
function sfxKick() {
  _audioTone(150, 55, 0.09, 'sine', 0.35);
  _audioNoise(0.06, 0.12, 900);
}

// Peluit: satu tiupan pendek, atau tiga tiupan bila long=true (full-time).
function sfxWhistle(long) {
  if (long) {
    _audioTone(2300, 2300, 0.22, 'square', 0.10, 0);
    _audioTone(2300, 2300, 0.22, 'square', 0.10, 0.28);
    _audioTone(2300, 2300, 0.55, 'square', 0.12, 0.56);
  } else {
    _audioTone(2300, 2150, 0.35, 'square', 0.11);
  }
}

// Sorakan penonton: noise naik lalu turun ~1,4 detik.
function sfxCheer() {
  _audioNoise(1.4, 0.30, 1100);
  _audioNoise(1.0, 0.15, 2400, 0.1);
}

// Klik menu: blip pendek.
function sfxClick() {
  _audioTone(880, 880, 0.06, 'sine', 0.15);
}
