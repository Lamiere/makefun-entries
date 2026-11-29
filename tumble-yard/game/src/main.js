// Tumble Yard — entry point: wires engine, renderer, input, audio, HUD and shots.
import { Engine, Events, Render, Composite, Body } from './matter-shim.js';
import { W, H, TOOLS, CHALLENGE_DEFS } from './config.js';
import { createWorld, buildArena, removeOffscreen } from './physics.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createChallenges, tickChallenges, releaseCrates, addPoints } from './challenges.js';
import { tickBombs } from './tools.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || 'start';
const seed = parseInt(params.get('seed') || '7', 10);

const canvas = document.getElementById('game');
const audio = createAudio();
const { engine, world } = createWorld();
let tower = worldTower();
function worldTower() {
  return Composite.allBodies(world).filter((b) => b.label === 'tower');
}

const render = createRenderer(engine, canvas);
const challenges = createChallenges();

// ---- HUD: toolbar, score, stars, challenge cards ----
let tool = 'hand';
const toolbar = document.getElementById('toolbar');
for (const t of TOOLS) {
  const btn = document.createElement('button');
  btn.className = 'tool' + (t.id === tool ? ' active' : '');
  btn.textContent = t.label;
  btn.title = t.hint;
  btn.dataset.tool = t.id;
  btn.addEventListener('click', () => {
    tool = t.id;
    toolbar.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    document.getElementById('hint').textContent = t.hint;
  });
  toolbar.appendChild(btn);
}

const scoreEl = document.getElementById('score');
const starsEl = document.getElementById('stars');
const msgEl = document.getElementById('msg');
const challengeEls = {};
const challengeList = document.getElementById('challenges');
for (const c of CHALLENGE_DEFS) {
  const li = document.createElement('li');
  li.id = 'ch-' + c.id;
  li.innerHTML = `<span class="mark">○</span><span><b>${c.name}</b><br><small>${c.desc}</small></span>`;
  challengeList.appendChild(li);
  challengeEls[c.id] = li;
}

function refreshHud() {
  scoreEl.textContent = `Score ${challenges.score}`;
  starsEl.textContent = '★'.repeat(challenges.stars) + '☆'.repeat(3 - challenges.stars);
  for (const c of CHALLENGE_DEFS) {
    const done = challenges.done[c.id];
    challengeEls[c.id].classList.toggle('done', done);
    challengeEls[c.id].querySelector('.mark').textContent = done ? '★' : '○';
  }
  if (challenges.message) {
    msgEl.textContent = challenges.message;
    msgEl.classList.add('show');
  }
}

document.getElementById('btn-reset').addEventListener('click', () => {
  Composite.clear(world, false, true);
  buildArena(world);
  Composite.add(world, input.mouseConstraint); // clear() also drops the grab constraint
  tower = worldTower();
  const fresh = createChallenges();
  Object.assign(challenges, fresh);
  challenges.message = 'Yard reset — fresh tower, fresh car.';
  refreshHud();
});
document.getElementById('btn-clear').addEventListener('click', () => {
  for (const b of Composite.allBodies(world)) {
    if (b.plugin && b.plugin.spawned) Composite.remove(world, b);
  }
  challenges.message = 'Cleared your pieces — the yard stays.';
  refreshHud();
});
document.getElementById('btn-crates').addEventListener('click', () => {
  releaseCrates(world, challenges);
  refreshHud();
});
document.getElementById('btn-sound').addEventListener('click', (e) => {
  audio.unlock();
  e.target.textContent = e.target.textContent.includes('🔊') ? '🔇 Sound off' : '🔊 Sound on';
});

// ---- Input (kept so Reset can re-attach the grab constraint) ----
const input = createInput(engine, canvas, () => tool, audio);

// ---- Collision sounds + per-tick game logic ----
let lastThud = 0;
Events.on(engine, 'collisionStart', (e) => {
  const now = performance.now();
  if (now - lastThud < 70) return;
  for (const pair of e.pairs) {
    const rel = Math.hypot(
      pair.bodyA.velocity.x - pair.bodyB.velocity.x,
      pair.bodyA.velocity.y - pair.bodyB.velocity.y,
    );
    if (rel > 2.5) {
      audio.thud(Math.min(0.4, rel * 0.05));
      lastThud = now;
      break;
    }
  }
});

Events.on(engine, 'afterUpdate', () => {
  tickBombs(world, audio);
  tickChallenges(world, challenges, tower);
  removeOffscreen(world);
  refreshHud();
});

// ---- Run: fixed-step engine on rAF, renderer alongside ----
Render.run(render);
let last = performance.now();
let acc = 0;
function frame(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    Engine.update(engine, 1000 / 60);
    acc -= 1000 / 60;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- Screenshot scene ----
const readyMs = applyShot(shot, seed, world, engine, challenges);
refreshHud();
window.__shotReady = false;
window.__game = { engine, world, challenges, get tool() { return tool; } };
setTimeout(() => { window.__shotReady = true; }, readyMs);
