// Gobble Escape — WebAudio sounds, all generated in code (no audio files).
// Every call is guarded so the game never breaks when audio is unavailable
// (headless browsers, no speakers, autoplay blocks).

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._unlocked = false;
  }

  // Call from the first user gesture (key/click). Safe to call repeatedly.
  unlock() {
    if (this._unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._unlocked = true;
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    } catch (e) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short tone: frequency sweep from f0 to f1 over `dur` seconds.
  _tone(f0, f1, dur, type, vol, delay = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, f0), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {
      // Audio is decoration; never let it break the game.
    }
  }

  jump() {
    this._tone(420, 760, 0.14, "sine", 0.16);
  }

  corn() {
    this._tone(880, 1320, 0.09, "triangle", 0.14);
  }

  hit() {
    this._tone(220, 70, 0.22, "sawtooth", 0.2);
  }

  click() {
    this._tone(660, 660, 0.05, "square", 0.08);
  }

  caught() {
    // Sad slide-whistle down.
    this._tone(720, 180, 0.7, "sine", 0.18);
    this._tone(520, 130, 0.7, "triangle", 0.1, 0.08);
  }

  escaped() {
    // Happy little arpeggio.
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this._tone(f, f, 0.16, "triangle", 0.15, i * 0.09));
  }
}
