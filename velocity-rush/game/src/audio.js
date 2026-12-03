// audio.js — one job: all sound through guarded WebAudio (oscillator engine,
// beeps, thuds). Never crashes when audio is unavailable or blocked.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.muted = false;
    this.started = false;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch (e) {
      return false;
    }
  }

  resume() {
    if (!this.ensure()) return;
    try {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (e) { /* audio unavailable: stay silent */ }
  }

  beep(freq, dur = 0.12, type = 'square', vol = 0.15) {
    if (this.muted || !this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur);
    } catch (e) { /* ignore */ }
  }

  countdownBeep(final) {
    this.beep(final ? 880 : 440, final ? 0.4 : 0.15, 'square', 0.18);
  }

  lapBeep() { this.beep(660, 0.12); setTimeout(() => this.beep(990, 0.18), 120); }

  crashThud() {
    if (this.muted || !this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const len = this.ctx.sampleRate * 0.15;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      g.gain.value = 0.25;
      src.connect(g); g.connect(this.ctx.destination);
      src.start(t);
    } catch (e) { /* ignore */ }
  }

  boostWhoosh() { this.beep(300, 0.25, 'sawtooth', 0.1); }

  startEngine() {
    if (this.started || !this.ensure()) return;
    try {
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 60;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 500;
      this.engineOsc.connect(filter); filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.started = true;
    } catch (e) { /* ignore */ }
  }

  setEngine(speedFrac, nitro) {
    if (!this.started || !this.engineOsc) return;
    try {
      const f = 55 + speedFrac * 160 + (nitro ? 60 : 0);
      this.engineOsc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
      this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.03 + speedFrac * 0.04, this.ctx.currentTime, 0.1);
    } catch (e) { /* ignore */ }
  }

  stopEngine() {
    if (!this.started) return;
    try {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    } catch (e) { /* ignore */ }
  }

  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.beep(f, 0.25, 'triangle', 0.2), i * 140));
  }
}
