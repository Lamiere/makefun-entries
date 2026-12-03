// physics.js — one job: the race world rules that are not inside a car:
// off-road detection, boost pads, oil slicks, barriers, lap counting,
// positions and car-to-car bumps.
import { clamp } from './config.js';

// Surface under a car: on-road grip vs off-road drag.
export function surfaceAt(track, car) {
  const near = track.nearest(car.x, car.y, car.sampleIdx);
  const half = track.halfWidthAt(near.idx);
  const offroad = Math.abs(near.lateral) > half;
  return { offroad, gripMul: offroad ? 0.55 : 1, near };
}

// Check boost pads / oil / barriers for one car this frame.
export function hazardsAt(track, car, state) {
  const idx = car.sampleIdx;
  const n = track.count;
  const nearIdx = (list, range) => {
    for (const b of list) {
      let d = Math.abs(idx - b);
      d = Math.min(d, n - d);
      if (d < range) return b;
    }
    return -1;
  };
  // Boost pad: centreline strip, only counts once per pass.
  const boostIdx = nearIdx(track.boosts, 6);
  if (boostIdx >= 0 && state.lastBoost !== boostIdx) {
    state.lastBoost = boostIdx;
    car.applyBoost();
    state.events.push({ type: 'boost', car });
  }
  // Oil slick: lateral offset matters — slicks sit off-centre.
  const oilIdx = nearIdx(track.oils, 5);
  if (oilIdx >= 0 && state.lastOil !== oilIdx) {
    state.lastOil = oilIdx;
    const s = track.samples[oilIdx];
    const lat = (car.x - s.x) * s.nx + (car.y - s.y) * s.ny;
    if (Math.abs(lat) < 55) {
      car.hitOil();
      state.events.push({ type: 'oil', car });
    }
  }
  // Barrier: blocks part of the road; hitting it bounces the car.
  const barIdx = nearIdx(track.barriers, 5);
  if (barIdx >= 0 && state.lastBarrier !== barIdx) {
    state.lastBarrier = barIdx;
    const s = track.samples[barIdx];
    const lat = (car.x - s.x) * s.nx + (car.y - s.y) * s.ny;
    if (lat > 10 && lat < track.width / 2 - 10) {
      car.hitBarrier();
      state.events.push({ type: 'barrier', car });
    }
  }
}

// Advance lap bookkeeping. Returns 'lap' | 'finish' | null.
export function updateLap(track, car, lapsTotal) {
  const prevIdx = car._prevIdx ?? car.sampleIdx;
  const n = track.count;
  // Crossed the start line forward: idx wrapped from high to low.
  if (prevIdx > n * 0.85 && car.sampleIdx < n * 0.15 && car.passedHalf) {
    car.lap++;
    car.lastLapMs = car.raceTime - (car._lapStartMs || 0);
    if (car.bestLapMs == null || car.lastLapMs < car.bestLapMs) car.bestLapMs = car.lastLapMs;
    car._lapStartMs = car.raceTime;
    car.passedHalf = false;
    car.offroadThisLap = false;
    car.lapStartPosition = car.position;
    if (car.lap > lapsTotal) {
      car.finished = true;
      car.finishMs = car.raceTime;
      return 'finish';
    }
    return 'lap';
  }
  if (car.sampleIdx > n * 0.5 && car.sampleIdx < n * 0.85) car.passedHalf = true;
  car._prevIdx = car.sampleIdx;
  return null;
}

// Recompute totalProgress + positions for the whole field.
export function updatePositions(track, cars) {
  for (const car of cars) {
    const near = track.nearest(car.x, car.y, car.sampleIdx);
    car.sampleIdx = near.idx;
    const lapDist = track.distAt(near.idx);
    car.totalProgress = (car.lap - 1) * track.length + lapDist;
    if (car.finished) car.totalProgress += 1e9; // finished cars stay ranked
  }
  // Finished cars rank by finish time, not by the +1e9 progress bonus.
  const sorted = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return (a.finishMs || 0) - (b.finishMs || 0);
    return b.totalProgress - a.totalProgress;
  });
  sorted.forEach((car, i) => { car.position = i + 1; });
  return sorted;
}

// Simple circle bumps between cars so the field can touch and shove.
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 34;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const swap = 0.5;
        const avx = a.vx, avy = a.vy;
        a.vx = a.vx * (1 - swap) + b.vx * swap;
        a.vy = a.vy * (1 - swap) + b.vy * swap;
        b.vx = b.vx * (1 - swap) + avx * swap;
        b.vy = b.vy * (1 - swap) + avy * swap;
      }
    }
  }
}
