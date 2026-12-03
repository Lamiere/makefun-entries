'use strict';
/* Main — game state machine, loop, and test hooks. */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const G = {
  state: 'title',           // title | intro | fight | roundEnd | matchEnd
  mode: 'cpu',              // 'cpu' or '2p'
  menuIndex: 0,
  menuRects: [{}, {}],
  round: 1,
  timer: CFG.ROUND_TIME * 60,
  frame: 0,
  f1: new Fighter('ember', 430, 1),
  f2: new Fighter('frost', 850, -1),
  projectiles: [],
  particles: [],
  banner: '',
  bannerSub: '',
  roundEndT: 0,
  fightFlash: 0,
  winner: null,
  rng: Math.random,
  frozen: false,
  shot: null,
  fx: {
    hit(x, y, color) { FX.burst(G.particles, x, y, color, 16, 4); },
    block(x, y) { FX.burst(G.particles, x, y, '#cfe8ff', 8, 2.5); },
    cast(x, y, color) { FX.burst(G.particles, x, y, color, 12, 3); },
    trail(p) { G.particles.push({ x: p.x - p.vx * 1.2, y: p.y + (Math.random() - 0.5) * 8, vx: -p.vx * 0.1, vy: 0, life: 10, max: 10, color: FIGHTER_DEFS[p.kind].glow, r: 3 }); },
  },
};

function newMatch(mode) {
  G.mode = mode;
  G.f1.rounds = 0;
  G.f2.rounds = 0;
  G.round = 1;
  G.winner = null;
  startRound();
}

function startRound() {
  G.f1.reset(430, 1);
  G.f2.reset(850, -1);
  G.projectiles = [];
  G.particles = [];
  G.timer = CFG.ROUND_TIME * 60;
  G.state = 'intro';
  G.introT = CFG.INTRO_FRAMES;
  G.banner = '';
}

function endRound(winner, reason) {
  G.state = 'roundEnd';
  G.roundEndT = CFG.ROUND_END_FRAMES;
  G.banner = reason === 'timeout' ? 'TIME UP!' : 'K.O.!';
  G.bannerSub = winner
    ? winner.def.name + ' takes round ' + G.round
    : 'Draw — the round is replayed';
  if (winner) {
    winner.rounds++;
    winner.winPose = true;
    if (winner.rounds >= CFG.ROUNDS_TO_WIN) {
      G.winner = winner;
    }
  }
  if (reason !== 'timeout') AudioSys.ko();
}

function step() {
  G.frame++;
  G.particles = FX.update(G.particles);

  if (G.state === 'title') {
    if (Input.edge.ArrowUp || Input.edge.KeyW) G.menuIndex = 0;
    if (Input.edge.ArrowDown || Input.edge.KeyS) G.menuIndex = 1;
    if (Input.confirmPressed()) {
      AudioSys.round();
      newMatch(G.menuIndex === 0 ? 'cpu' : '2p');
    }
    return;
  }

  if (G.state === 'intro') {
    G.introT--;
    if (G.introT <= 0) { G.state = 'fight'; G.fightFlash = 45; AudioSys.round(); }
    return;
  }

  if (G.state === 'fight') {
    if (G.fightFlash > 0) G.fightFlash--;
    G.timer--;
    const inp1 = Input.player(1);
    const inp2 = G.mode === 'cpu' ? aiInput(G.f2, G.f1, G.rng) : Input.player(2);
    G.f1.update(inp1, G.f2);
    G.f2.update(inp2, G.f1);
    Combat.resolve(G.f1, G.f2, G);

    if (G.f1.ko || G.f2.ko) {
      endRound(G.f1.ko ? G.f2 : G.f1, 'ko');
    } else if (G.timer <= 0) {
      G.timer = 0;
      if (G.f1.hp === G.f2.hp) endRound(null, 'timeout');
      else endRound(G.f1.hp > G.f2.hp ? G.f1 : G.f2, 'timeout');
    }
    return;
  }

  if (G.state === 'roundEnd') {
    G.roundEndT--;
    if (G.roundEndT <= 0) {
      if (G.winner) G.state = 'matchEnd';
      else { G.round++; startRound(); }
    }
    return;
  }

  if (G.state === 'matchEnd') {
    if (Input.rematchPressed()) newMatch(G.mode);
    return;
  }
}

function frame() {
  if (!G.frozen) step();
  Render.draw(ctx, G);
  Input.endFrame();
  if (!window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

canvas.addEventListener('click', (e) => {
  AudioSys.ensure();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (CFG.W / r.width);
  const y = (e.clientY - r.top) * (CFG.H / r.height);
  if (G.state === 'title') {
    for (let i = 0; i < 2; i++) {
      const b = G.menuRects[i];
      if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        G.menuIndex = i;
        newMatch(i === 0 ? 'cpu' : '2p');
        return;
      }
    }
  } else if (G.state === 'matchEnd') {
    newMatch(G.mode);
  }
});

Input.init();
applyShot(G);
window.__ember = {
  game: G,
  startCPU() { newMatch('cpu'); },
  start2P() { newMatch('2p'); },
  state() {
    return {
      state: G.state, mode: G.mode, round: G.round,
      timer: Math.ceil(G.timer / 60),
      p1: { hp: G.f1.hp, meter: Math.round(G.f1.meter), x: Math.round(G.f1.x), y: Math.round(G.f1.y), rounds: G.f1.rounds, ko: G.f1.ko, state: G.f1.state },
      p2: { hp: G.f2.hp, meter: Math.round(G.f2.meter), x: Math.round(G.f2.x), y: Math.round(G.f2.y), rounds: G.f2.rounds, ko: G.f2.ko, state: G.f2.state },
      projectiles: G.projectiles.length,
    };
  },
};
requestAnimationFrame(frame);
