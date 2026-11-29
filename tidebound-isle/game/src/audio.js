// Sound: every noise in Tidebound Isle is synthesised with the Web Audio API, so the game ships no
// audio files. The context starts asleep and wakes on the first click, as browsers require.

export class SoundBoard {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx !== null) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx === undefined) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.42;
    this.master.connect(this.ctx.destination);
  }

  get ready() {
    return this.ctx !== null && !this.muted;
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  tone(freq, dur, type = 'sine', gain = 0.3, slideTo = null, delay = 0) {
    if (!this.ready) return;
    const t0 = this.now() + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    // An exponential ramp rejects zero, so a silent tone is scheduled as a hair above it instead.
    const level = Math.max(0.0001, gain);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(level, t0 + Math.min(0.02, dur * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env);
    env.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain = 0.25, filterHz = 1200, type = 'lowpass', delay = 0) {
    if (!this.ready) return;
    const t0 = this.now() + delay;
    const frames = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterHz, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterHz * 0.25), t0 + dur);
    const env = this.ctx.createGain();
    env.gain.value = Math.max(0, gain);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(t0);
  }

  breakBlock(kind = 'stone') {
    if (kind === 'sand') {
      this.noise(0.13, 0.18, 900, 'bandpass');
      this.tone(220, 0.07, 'triangle', 0.1, 150);
    } else if (kind === 'wood') {
      this.tone(180, 0.11, 'triangle', 0.22, 120);
      this.noise(0.09, 0.12, 700);
    } else {
      this.noise(0.1, 0.2, 1600);
      this.tone(310, 0.06, 'square', 0.08, 180);
    }
  }

  placeBlock() {
    this.tone(150, 0.1, 'sine', 0.3, 96);
    this.noise(0.06, 0.1, 500);
  }

  step(water) {
    if (water) this.noise(0.09, 0.07, 700, 'bandpass');
    else this.noise(0.05, 0.05, 420);
  }

  pickup() {
    this.tone(920, 0.12, 'sine', 0.25, 1320);
    this.tone(1380, 0.16, 'triangle', 0.16, 1760, 0.06);
  }

  tideWarn() {
    this.tone(220, 0.5, 'sawtooth', 0.16, 330);
    this.tone(330, 0.5, 'sawtooth', 0.13, 220, 0.42);
    this.noise(0.7, 0.1, 300, 'lowpass', 0.1);
  }

  crumble() {
    this.noise(0.42, 0.16, 620, 'lowpass');
    this.tone(90, 0.3, 'sine', 0.12, 46);
  }

  tideFall() {
    this.tone(420, 0.8, 'sine', 0.14, 120);
    this.noise(0.9, 0.09, 1400, 'highpass');
    this.pickup();
  }

  hurt() {
    this.tone(280, 0.25, 'square', 0.16, 60);
    this.noise(0.3, 0.14, 800);
  }

  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.tone(f, 0.42, 'triangle', 0.2, f * 1.01, i * 0.13);
      this.tone(f / 2, 0.5, 'sine', 0.12, f / 2, i * 0.13);
    });
  }

  lose() {
    const notes = [392, 329.63, 261.63, 196];
    notes.forEach((f, i) => this.tone(f, 0.6, 'sawtooth', 0.12, f * 0.98, i * 0.22));
  }

  click() {
    this.tone(660, 0.06, 'square', 0.1, 880);
  }
}