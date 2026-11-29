// Gobble Escape — the game loop, state machine and ?shot= scene wiring.
// A fixed timestep keeps the simulation identical at any frame rate.

import { CONFIG as C } from "./config.js";
import { World } from "./world.js";
import { Input } from "./input.js";
import { Sound } from "./audio.js";
import { render } from "./render.js";
import { buildShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = C.width;
canvas.height = C.height;

const world = new World(20261129);
const input = new Input(canvas);
const sound = new Sound();
input.onFirstGesture = () => sound.unlock();

window.__shotReady = false;

const params = new URLSearchParams(location.search);
const shotName = params.get("shot");
let shotMode = false;
if (shotName) {
  shotMode = buildShot(world, shotName);
  if (shotMode) {
    // In shot mode the world is frozen on its scene: no simulation, just
    // one rendered frame, so the screenshot is deterministic.
    render(ctx, world);
    window.__shotReady = true;
  }
}

function playEventSounds() {
  for (const ev of world.drainEvents()) {
    if (ev === "jump") sound.jump();
    else if (ev === "corn") sound.corn();
    else if (ev === "hit") sound.hit();
    else if (ev === "caught") sound.caught();
    else if (ev === "escaped") sound.escaped();
  }
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
let rafId = 0;

function frame(now) {
  rafId = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (input.consumeMute()) {
    const muted = sound.toggleMute();
    document.getElementById("mute").textContent = muted ? "Unmute (M)" : "Mute (M)";
  }

  if (world.state === "title") {
    if (input.consumeJumpAsRestart()) {
      sound.click();
      world.start();
      input.clearQueues();
    }
  } else if (world.state === "playing") {
    acc += dt;
    while (acc >= STEP) {
      world.update(STEP, input);
      acc -= STEP;
      if (world.state !== "playing") break;
    }
    playEventSounds();
  } else {
    // caught or escaped: any jump tap / R restarts.
    if (input.consumeJumpAsRestart()) {
      sound.click();
      world.best = Math.max(world.best, world.score);
      world.start();
      input.clearQueues();
    }
  }

  render(ctx, world);
  window.__shotReady = true;
}

if (!shotMode) {
  // Keep the best score across runs in this session.
  const origStart = world.start.bind(world);
  world.start = () => {
    world.best = Math.max(world.best, world.score);
    origStart();
  };
  rafId = requestAnimationFrame(frame);
}

// Mute button (also M key).
document.getElementById("mute").addEventListener("click", () => {
  sound.unlock();
  const muted = sound.toggleMute();
  document.getElementById("mute").textContent = muted ? "Unmute (M)" : "Mute (M)";
});

// Expose a tiny handle for scripted play-tests (CDP).
window.__gobble = { world, input, sound };
