// Bloomkeeper — sound: tiny WebAudio bleeps, fully guarded so the game
// never crashes when audio is unavailable or blocked.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch (e) {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (e) {
    // Sound is decoration; never let it break the game.
  }
}

export const sfx = {
  plant() { tone(420, 0.12, 'sine', 0.12); tone(640, 0.1, 'sine', 0.08, 0.06); },
  water() { tone(300, 0.18, 'sine', 0.07); tone(240, 0.2, 'sine', 0.06, 0.08); },
  harvest() { tone(660, 0.1, 'triangle', 0.12); tone(880, 0.14, 'triangle', 0.12, 0.07); },
  coin() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.16, 'square', 0.05, 0.07); },
  error() { tone(180, 0.15, 'sawtooth', 0.05); },
  shoo() { tone(520, 0.08, 'square', 0.06); tone(760, 0.1, 'square', 0.06, 0.05); },
  levelup() {
    tone(523, 0.12, 'triangle', 0.12);
    tone(659, 0.12, 'triangle', 0.12, 0.1);
    tone(784, 0.22, 'triangle', 0.12, 0.2);
  },
  day() { tone(392, 0.15, 'sine', 0.08); tone(523, 0.2, 'sine', 0.08, 0.12); },
};
