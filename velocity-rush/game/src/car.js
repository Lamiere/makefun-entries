// car.js — one job: one car's arcade physics (accelerate, steer, drift,
// off-road, nitro, spin). No rendering, no AI decisions here.
import { clamp, angleDiff } from './config.js';

export class Car {
  constructor(opts) {
    this.name = opts.name;
    this.color = opts.color;
    this.dark = opts.dark || '#222';
    this.number = opts.number || 1;
    this.isPlayer = !!opts.isPlayer;
    // Base handling from class + upgrades.
    this.topSpeed = opts.topSpeed;
    this.accel = opts.accel;
    this.grip = opts.grip;
    this.steerRate = opts.steer;
    this.nitroMax = opts.nitro;
    this.x = 0; this.y = 0; this.heading = 0;
    this.vx = 0; this.vy = 0;
    this.speed = 0;
    this.nitro = this.nitroMax; // seconds of nitro available
    this.nitroActive = false;
    this.spin = 0; // seconds of oil-spin remaining
    this.offroad = false;
    this.driftTime = 0;
    this.skid = 0; // 0..1 skid intensity for render/audio
    this.boostTimer = 0;
    // Race state
    this.sampleIdx = 0;
    this.lap = 1;
    this.totalProgress = 0;
    this.passedHalf = false;
    this.raceTime = 0;
    this.lastLapMs = null;
    this.bestLapMs = null;
    this.finished = false;
    this.finishMs = null;
    this.position = 1;
    this.lastLapStartProgress = 0;
    this.placesGainedThisLap = 0;
    this.lapStartPosition = 1;
    this.offroadThisLap = false;
    this.crashed = 0;
  }

  placeAt(x, y, heading) {
    this.x = x; this.y = y; this.heading = heading;
    this.vx = 0; this.vy = 0; this.speed = 0;
  }

  // input: { throttle 0..1, brake 0..1, steer -1..1, nitro bool }
  // surface: { gripMul, offroad } ; dt seconds.
  step(input, surface, dt) {
    if (this.finished) { // coast after finishing
      input = { throttle: 0.3, brake: 0, steer: 0, nitro: false };
    }
    if (this.spin > 0) {
      this.spin -= dt;
      this.heading += 5.5 * dt * (this.spin > 0 ? 1 : 0);
      input = { throttle: 0, brake: 0, steer: 0, nitro: false };
    }
    const fx = Math.cos(this.heading), fy = Math.sin(this.heading);
    // Forward speed along heading.
    let fwd = this.vx * fx + this.vy * fy;
    let lat = this.vx * (-fy) + this.vy * fx;
    // Steering: rate scales with speed, less at very low speed.
    const steerAuthority = clamp(Math.abs(fwd) / 140, 0, 1);
    const steerInput = clamp(input.steer, -1, 1);
    this.heading += steerInput * this.steerRate * steerAuthority * dt * (fwd < 0 ? -1 : 1);
    const nfx = Math.cos(this.heading), nfy = Math.sin(this.heading);
    // Recompute after heading change.
    fwd = this.vx * nfx + this.vy * nfy;
    lat = this.vx * (-nfy) + this.vy * nfx;
    // Nitro
    this.nitroActive = false;
    let maxSpeed = this.topSpeed * surface.gripMul;
    if (input.nitro && this.nitro > 0 && fwd > 60) {
      this.nitro -= dt;
      this.nitroActive = true;
      maxSpeed *= 1.45;
    } else if (!input.nitro) {
      this.nitro = Math.min(this.nitroMax, this.nitro + dt * 0.25);
    }
    if (this.boostTimer > 0) {
      this.boostTimer -= dt;
      maxSpeed *= 1.35;
    }
    // Longitudinal force.
    if (input.throttle > 0) fwd += this.accel * input.throttle * dt * (surface.offroad ? 0.45 : 1);
    if (input.brake > 0) fwd -= this.accel * 1.6 * input.brake * dt;
    // Drag + rolling resistance; off-road drags much harder.
    const drag = surface.offroad ? 1.9 : 0.55;
    fwd -= fwd * drag * dt;
    if (Math.abs(fwd) < 4 && input.throttle === 0) fwd = 0;
    fwd = clamp(fwd, -this.topSpeed * 0.35, maxSpeed);
    // Lateral grip: damp sideways velocity. Low grip = drift.
    const gripK = this.grip * (surface.offroad ? 0.45 : 1);
    const latDamp = Math.exp(-(3 + gripK * 9) * dt);
    lat *= latDamp;
    // Drift detection: significant lateral slide at speed.
    const sliding = Math.abs(lat) > 55 && Math.abs(fwd) > 180;
    this.skid = sliding ? 1 : Math.max(0, this.skid - dt * 3);
    if (sliding) this.driftTime += dt;
    // Recompose velocity.
    this.vx = nfx * fwd + (-nfy) * lat;
    this.vy = nfy * fwd + (nfx) * lat;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.speed = Math.hypot(this.vx, this.vy);
    this.offroad = surface.offroad;
    if (surface.offroad) this.offroadThisLap = true;
  }

  // km/h readout for the HUD (1 px ~ 0.25 m at this scale).
  kmh() { return Math.round(this.speed * 0.9); }

  hitOil() {
    if (this.spin <= 0) { this.spin = 0.9; this.crashed++; }
  }

  hitBarrier() {
    // Bounce back along velocity, lose speed.
    this.vx *= -0.35; this.vy *= -0.35;
    this.speed *= 0.4;
    this.crashed++;
  }

  applyBoost() { this.boostTimer = 1.1; }
}
