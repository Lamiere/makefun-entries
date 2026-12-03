// audio.js — bunyi WebAudio, dijaga: tanpa gestur pengguna tidak ada suara,
// dan tidak pernah crash bila AudioContext diblokir.
let ctx = null;
let enabled = true;

function context() {
  if (!enabled) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    enabled = false;
    return null;
  }
}

export function beep(freq = 660, ms = 90, type = 'sine') {
  const c = context();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + ms / 1000);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + ms / 1000);
  } catch { /* abaikan */ }
}

export const sfx = {
  good() { beep(660, 90); setTimeout(() => beep(880, 120), 90); },
  bad() { beep(180, 160, 'square'); },
  win() { [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 140), i * 120)); },
  hint() { beep(440, 70, 'triangle'); },
};
