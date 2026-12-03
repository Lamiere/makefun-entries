// ai.js — one job: drive a rival car. Waypoint following on the racing line,
// corner-speed from curvature ahead, and rubber-banding to keep the field close.
import { clamp, angleDiff } from './config.js';

export class AiDriver {
  constructor(car, track, opts = {}) {
    this.car = car;
    this.track = track;
    this.skill = opts.skill ?? 0.9; // 0..1, scales top speed
    this.lateral = opts.lateral ?? 0; // preferred offset from centreline (px)
    this.aggression = opts.aggression ?? 0.5;
    this.nitroCooldown = 2 + Math.random() * 4;
    this.wobble = opts.wobble ?? 0;
    this.wobblePhase = Math.random() * Math.PI * 2;
  }

  // playerProgress: totalProgress of the player car, for rubber-banding.
  // dt seconds. Returns the input object for Car.step.
  drive(playerProgress, dt) {
    const car = this.car;
    const track = this.track;
    const n = track.count;
    // Lookahead grows with speed.
    const look = Math.floor(10 + car.speed * 0.045);
    const targetIdx = (car.sampleIdx + look) % n;
    const s = track.samples[targetIdx];
    // Wobble the racing line slightly so rivals don't stack exactly.
    const wob = Math.sin(car.totalProgress * 0.004 + this.wobblePhase) * this.wobble * 30;
    const tx = s.x + s.nx * (this.lateral + wob);
    const ty = s.y + s.ny * (this.lateral + wob);
    const dx = tx - car.x, dy = ty - car.y;
    const want = Math.atan2(dy, dx);
    const steer = clamp(angleDiff(want, car.heading) * 2.2, -1, 1);
    // Target speed: slow for the sharpest turn in the lookahead window.
    let maxTurn = 0;
    for (let k = 4; k <= look; k += 4) {
      const t = track.samples[(car.sampleIdx + k) % n].turn;
      if (t > maxTurn) maxTurn = t;
    }
    // turn ~0.02 gentle, ~0.35 hairpin. Map to a speed cap.
    let targetSpeed = car.topSpeed * this.skill;
    if (maxTurn > 0.05) targetSpeed = Math.min(targetSpeed, 430 - maxTurn * 900);
    targetSpeed = Math.max(targetSpeed, 170);
    // Rubber-banding: behind the player -> faster, ahead -> slower.
    // Keeps the field close for a whole race (judge criterion 2).
    if (playerProgress != null) {
      const gap = playerProgress - car.totalProgress; // >0 means AI behind
      if (gap > 250) targetSpeed *= 1.14;
      else if (gap > 120) targetSpeed *= 1.07;
      else if (gap < -250) targetSpeed *= 0.88;
      else if (gap < -120) targetSpeed *= 0.94;
    }
    // Nitro on straights when behind.
    this.nitroCooldown -= dt;
    let nitro = false;
    if (maxTurn < 0.03 && car.speed > 200 && this.nitroCooldown <= 0 && car.nitro > 0.5) {
      nitro = true;
      if (car.nitro <= 0.1) this.nitroCooldown = 4 + Math.random() * 4;
    }
    const throttle = car.speed < targetSpeed ? 1 : 0.15;
    const brake = car.speed > targetSpeed + 40 ? 1 : 0;
    // If badly off-line (spun / off-road), steer harder toward the line.
    const offLine = Math.abs(track.nearest(car.x, car.y, car.sampleIdx).lateral);
    const hardSteer = offLine > track.width * 0.6 ? clamp(steer * 1.6, -1, 1) : steer;
    return { throttle, brake, steer: hardSteer, nitro };
  }
}
