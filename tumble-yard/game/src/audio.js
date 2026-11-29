// Tumble Yard — tiny guarded WebAudio synth: thuds on impacts, pops on spawns.
// Everything is wrapped so a missing/blocked AudioContext can never break the game.
export function createAudio() {
  let ctx = null;
  let enabled = true;
  const api = {
    unlock() {
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx && ctx.state === 'suspended') void ctx.resume();
      } catch (err) {
        enabled = false;
      }
    },
    thud(volume) {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, t);
        osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
        gain.gain.setValueAtTime(Math.min(0.5, volume), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      } catch (err) { /* audio is decoration, never fatal */ }
    },
    pop() {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.11);
      } catch (err) { /* audio is decoration, never fatal */ }
    },
  };
  // First gesture unlocks audio (browsers block it before then).
  window.addEventListener('pointerdown', () => api.unlock(), { once: false });
  return api;
}
