'use strict';
/* Audio — tiny WebAudio synth for hits, blocks and KOs.
   Everything is guarded: no sound is made until the player interacts,
   and a missing or suspended AudioContext never throws. */

const AudioSys = {
  ctx: null,
  master: null,

  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (e) { /* audio unavailable — the game stays silent */ }
  },

  tone(freq, dur, type, vol, slideTo) {
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* ignore */ }
  },

  noise(dur, vol, lowpass) {
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = lowpass || 1200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    } catch (e) { /* ignore */ }
  },

  hit()   { this.noise(0.09, 0.55, 900); this.tone(170, 0.1, 'square', 0.4, 60); },
  block() { this.tone(320, 0.06, 'triangle', 0.35, 240); this.noise(0.05, 0.25, 2400); },
  fire()  { this.noise(0.22, 0.3, 1800); this.tone(420, 0.18, 'sawtooth', 0.18, 900); },
  jump()  { this.tone(280, 0.08, 'sine', 0.15, 520); },
  ko()    { this.noise(0.5, 0.6, 500); this.tone(90, 0.5, 'sawtooth', 0.5, 30); },
  round() { this.tone(660, 0.12, 'square', 0.3); setTimeout(() => this.tone(880, 0.2, 'square', 0.3), 130); },
};
