// Emberfall Vale — main.js
// Game loop, input handling, day/night progression and test hooks.

let lastT = 0;
let framesRendered = 0;

function update(dt) {
  G.elapsed += dt;
  const p = G.player;

  if (G.mode === 'play') {
    // Day/night clock.
    if (!G.endlessNight) {
      const prev = G.time;
      G.time += (dt / CFG.DAY_LENGTH) * G.timeScale;
      if (G.time >= 1) {
        G.time -= 1;
        G.day++;
        G.nightSpawned = false;
        if (G.day >= 2) unlockAchievement('day1');
        if (G.day >= 3 && !G.won) {
          G.won = true;
          G.mode = 'won';
          addScore(300);
          sfx('win');
        }
      }
      // Night falls: wolves come out.
      if (prev < 0.5 && G.time >= 0.5 && !G.nightSpawned) {
        G.nightSpawned = true;
        spawnWolvesAtNight();
        G.objective = 'Malam tiba! Tetap di dekat campfire atau shelter.';
      }
    } else {
      // Endless night: trickle wolves in over time.
      G.trapTimer += dt;
      if (G.trapTimer > 25 && G.wolves.length < 3 + G.day) {
        G.trapTimer = 0;
        spawnWolvesAtNight();
      }
    }

    updatePlayer(dt);
    updateWolves(dt);
    updateRabbits(dt);
    updateTraps(dt);
    updateNodes(dt);

    // Campfire flames flicker.
    for (const s of G.structures) if (s.kind === 'campfire') s.flame = G.elapsed;
  } else {
    updateNodes(dt);
  }

  // Camera + win overlay dismissal.
  if (G.mode === 'won' && G.wonShown) { /* keep playing behind the overlay */ }
}

function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min((t - lastT) / 1000 || 0.016, 0.05);
  lastT = t;
  if (G.mode !== 'title' || true) update(dt);
  render();
  framesRendered++;
  if (framesRendered === 3 && window.__shotArmed) {
    window.__shotReady = true;
  }
}

function onKeyDown(e) {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  AudioSys.unlock();
  if (e.repeat) return;
  G.keys[e.code] = true;

  if (G.mode === 'title') {
    if (e.code === 'Enter') startGame('normal');
    return;
  }
  if (G.mode === 'dead' || G.mode === 'won') {
    if (e.code === 'KeyR') startGame(G.endlessNight ? 'endless' : 'normal');
    if (G.mode === 'won' && (e.code === 'Enter' || e.code === 'Escape')) { G.wonShown = true; G.mode = 'play'; }
    return;
  }
  if (G.craftOpen) {
    if (e.code === 'KeyQ' || e.code === 'Escape') { G.craftOpen = false; sfx('click'); return; }
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
    if (n >= 0 && n < RECIPES.length) doCraft(n);
    return;
  }
  switch (e.code) {
    case 'KeyE': tryInteract(); break;
    case 'KeyQ': G.craftOpen = true; sfx('click'); break;
    case 'KeyF': useSelectedSlot(); break;
    case 'KeyT': toggleTorch(); break;
    case 'Space':
      if (G.dodgeCd <= 0 && G.player) {
        const p = G.player;
        // Dodge in the direction currently held (not a stale stored vector).
        let dx = (G.keys['KeyD'] || G.keys['ArrowRight'] ? 1 : 0) - (G.keys['KeyA'] || G.keys['ArrowLeft'] ? 1 : 0);
        let dy = (G.keys['KeyS'] || G.keys['ArrowDown'] ? 1 : 0) - (G.keys['KeyW'] || G.keys['ArrowUp'] ? 1 : 0);
        if (dx === 0 && dy === 0) { dx = p.facing; dy = 0; }
        const l = Math.hypot(dx, dy) || 1;
        p.dvx = dx / l; p.dvy = dy / l;
        G.dodgeT = CFG.DODGE_TIME;
        G.dodgeCd = CFG.DODGE_CD;
        G.invulnT = Math.max(G.invulnT, 0.4);
        addParticles(p.x, p.y, 6, '#cfe3c2', 60);
        sfx('swing');
      }
      break;
    default: {
      const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
      if (n >= 0) { G.selected = n; sfx('click'); }
      break;
    }
  }
}

function onKeyUp(e) { G.keys[e.code] = false; }

function onMouseMove(e) {
  const r = canvas.getBoundingClientRect();
  const sx = (e.clientX - r.left) * (CFG.VIEW_W / r.width);
  const sy = (e.clientY - r.top) * (CFG.VIEW_H / r.height);
  G.mouse.x = sx; G.mouse.y = sy;
  G.mouse.wx = sx + G.camera.x;
  G.mouse.wy = sy + G.camera.y;
}

function onClick(e) {
  AudioSys.unlock();
  onMouseMove(e);
  const mx = G.mouse.x, my = G.mouse.y;
  if (G.mode === 'title' && G.titleButtons) {
    for (const b of G.titleButtons) {
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { startGame(b.mode); return; }
    }
    return;
  }
  if (G.mode === 'dead' || G.mode === 'won') return;
  if (G.craftOpen && G.craftRects) {
    for (const rc of G.craftRects) {
      if (mx >= rc.x && mx <= rc.x + rc.w && my >= rc.y && my <= rc.y + rc.h) { doCraft(rc.i); return; }
    }
    return;
  }
  if (G.mode === 'play') tryAttack(G.mouse.wx, G.mouse.wy);
}

function init() {
  // Attract-mode world behind the title screen.
  G.seed = 1;
  G.player = newPlayer(CFG.WORLD_W / 2, CFG.WORLD_H / 2 - 150);
  generateWorld(1);
  G.mode = 'title';
  G.time = 0.15;

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);

  const hasShot = applyShot();
  if (hasShot) window.__shotArmed = true;
  requestAnimationFrame(loop);
}

// ---- test / debug hooks (used by CDP tests and the shot scenes) ----------
window.__EV = {
  G, CFG,
  startGame,
  damagePlayer,
  debugGive(inv) { Object.assign(G.inv, inv); },
  debugSetTime(t) { G.time = t; },
  debugSpawnWolf(x, y) { return spawnWolf(x === undefined ? G.player.x + 100 : x, y === undefined ? G.player.y : y); },
  debugState() {
    return {
      mode: G.mode, day: G.day, time: G.time, hour: hourOfDay(),
      hp: G.player ? G.player.hp : null, hunger: G.player ? G.player.hunger : null,
      inv: { ...G.inv }, wolves: G.wolves.length,
      structures: G.structures.map((s) => s.kind),
      score: G.score, craftOpen: G.craftOpen, isNight: isNight(),
    };
  },
};

init();
