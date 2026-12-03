// shots.js — one job: deterministic screenshot scenes (?shot=menu|race|finish
// &seed=N). Each scene sets the game up identically for a given seed and
// raises window.__shotReady once the first frames are painted.
import { seededRandom } from './config.js';

export function parseShot() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  const seed = Number(q.get('seed') || '7');
  if (!shot) return null;
  return { shot, seed, track: q.get('track') || null, mode: q.get('mode') || 'quick' };
}

// Build a mid-race scene: lap 2, player 4th, field spread, HUD complete.
export function setupRaceShot(game, seed) {
  const rnd = seededRandom(seed);
  const track = game.track;
  const cars = game.cars;
  const n = track.count;
  // Spread the field along lap 2: player (cars[0]) sits 4th, chasing the pack.
  const order = [0.515, 0.62, 0.585, 0.55, 0.48, 0.44];
  cars.forEach((car, i) => {
    const frac = order[i];
    const idx = Math.floor(frac * n);
    const s = track.samples[idx];
    const lat = (i % 2 ? 1 : -1) * (18 + rnd() * 30);
    const x = s.x + s.nx * lat;
    const y = s.y + s.ny * lat;
    const heading = Math.atan2(s.ty, s.tx);
    car.placeAt(x, y, heading);
    car.sampleIdx = idx;
    car.lap = 2;
    car.passedHalf = true;
    car.raceTime = 95000 + i * 1400;
    car._lapStartMs = 48000;
    car.lastLapMs = 47000 + Math.floor(rnd() * 3000);
    car.bestLapMs = car.lastLapMs;
    car.speed = 300 + rnd() * 60;
    const sp = car.speed;
    car.vx = Math.cos(heading) * sp;
    car.vy = Math.sin(heading) * sp;
    car.nitro = 1.2 + rnd() * 1.5;
  });
  // Player is index 0 in game.cars but 4th in the spread above.
  game.state = 'racing';
  game.countdown = 0;
  game.zoom = 0.55;
  game.renderer.snapTo(game.player.x, game.player.y);
  game.hudVisible = true;
}

// Build the finish / podium scene with a completed race.
export function setupFinishShot(game, seed) {
  const rnd = seededRandom(seed);
  const track = game.track;
  const cars = game.cars;
  const n = track.count;
  const results = [0.0, 0.35, 0.9, 1.8, 2.6, 4.1]; // seconds behind winner
  cars.forEach((car, i) => {
    const idx = Math.floor(0.02 * n) + i * 3;
    const s = track.samples[idx];
    const lat = (i % 2 ? 1 : -1) * 26;
    car.placeAt(s.x + s.nx * lat, s.y + s.ny * lat, Math.atan2(s.ty, s.tx));
    car.sampleIdx = idx;
    car.lap = track.laps + 1;
    car.finished = true;
    car.finishMs = 142000 + results[i] * 1000;
    car.raceTime = car.finishMs;
    car.bestLapMs = 44000 + Math.floor(rnd() * 4000);
    car.speed = 0; car.vx = 0; car.vy = 0;
  });
  // Player wins the shot race. Populate + show the podium panel like a
  // real finish (showFinish sorts by finishMs and fills the results).
  game.zoom = 0.5;
  game.renderer.snapTo(game.player.x, game.player.y);
  game.showFinish();
}

export function markShotReady() {
  window.__shotReady = true;
}
