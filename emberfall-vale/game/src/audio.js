// Emberfall Vale — audio.js
// Guarded WebAudio bleeps: every call is safe when audio is unavailable.

const AudioSys = {
  ctx: null,
  unlocked: false,
  unlock() {
    try {
      if (!this.ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.unlocked = true;
    } catch (e) { /* audio unavailable: stay silent */ }
  },
  tone(freq, dur, type, vol, slideTo) {
    try {
      if (!this.ctx || !this.unlocked) return;
      const t0 = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(vol || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  },
};

function sfx(name) {
  try {
    switch (name) {
      case 'chop': AudioSys.tone(140, 0.09, 'square', 0.06, 90); break;
      case 'mine': AudioSys.tone(320, 0.08, 'square', 0.05, 180); break;
      case 'pickup': AudioSys.tone(620, 0.12, 'sine', 0.07, 940); break;
      case 'craft': AudioSys.tone(440, 0.1, 'triangle', 0.08, 660); setTimeout(() => AudioSys.tone(660, 0.12, 'triangle', 0.07, 880), 90); break;
      case 'cook': AudioSys.tone(300, 0.15, 'sine', 0.06, 520); break;
      case 'eat': AudioSys.tone(500, 0.1, 'sine', 0.06, 700); break;
      case 'hurt': AudioSys.tone(220, 0.2, 'sawtooth', 0.09, 90); break;
      case 'die': AudioSys.tone(160, 0.7, 'sawtooth', 0.09, 50); break;
      case 'growl': AudioSys.tone(90, 0.5, 'sawtooth', 0.06, 60); break;
      case 'howl': AudioSys.tone(420, 0.8, 'sine', 0.05, 640); break;
      case 'whine': AudioSys.tone(700, 0.25, 'sine', 0.05, 420); break;
      case 'wolfDown': AudioSys.tone(520, 0.15, 'triangle', 0.07, 260); break;
      case 'swing': AudioSys.tone(900, 0.07, 'sine', 0.04, 300); break;
      case 'click': AudioSys.tone(800, 0.05, 'square', 0.04); break;
      case 'denied': AudioSys.tone(180, 0.12, 'square', 0.05, 140); break;
      case 'trap': AudioSys.tone(500, 0.1, 'square', 0.06, 900); break;
      case 'achieve': AudioSys.tone(523, 0.12, 'triangle', 0.08); setTimeout(() => AudioSys.tone(784, 0.18, 'triangle', 0.08), 110); break;
      case 'start': AudioSys.tone(392, 0.12, 'triangle', 0.07, 523); break;
      case 'win': AudioSys.tone(523, 0.15, 'triangle', 0.08); setTimeout(() => AudioSys.tone(659, 0.15, 'triangle', 0.08), 130); setTimeout(() => AudioSys.tone(784, 0.25, 'triangle', 0.08), 260); break;
      default: break;
    }
  } catch (e) { /* never crash on sound */ }
}
