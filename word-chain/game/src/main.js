// Entry point: wire modes + how-to-play, then start level 1 (or a ?shot= scene).
import { state, startLevel, dailyLevel } from './game.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
document.querySelectorAll('#modes button[data-mode]').forEach(b => {
  b.onclick = () => {
    const m = b.dataset.mode;
    if (m === 'daily') { startLevel(dailyLevel(), 'daily'); state.msg = 'Daily Word — one fresh chain today!'; state.msgKind = 'good'; }
    else startLevel(state.level, m);
    state.showHow = false; render();
  };
});
document.getElementById('howBtn').onclick = () => { state.showHow = true; render(); };
if (!applyShot()) { startLevel(0, 'classic'); render(); window.__shotReady = true; }
