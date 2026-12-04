// Tiny WebAudio beeps, guarded so a missing audio device never breaks play.
let ctx = null;
export function beep(freq = 660, dur = 0.09) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* audio unavailable: play silently */ }
}
export const good = () => { beep(660); setTimeout(() => beep(880), 90); };
export const bad = () => beep(180, 0.15);
export const win = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.12), i * 110)); };
