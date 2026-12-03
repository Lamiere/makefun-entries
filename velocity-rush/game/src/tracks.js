// tracks.js — one job: turn a track's control points into a sampled closed
// spline (the racing line) and answer "where on the track is this point?".
import { clamp } from './config.js';

// Closed Catmull-Rom spline sample.
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export class Track {
  constructor(def, samples = 600) {
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.width = def.width;
    this.laps = def.laps;
    this.pts = def.pts.map(([x, y]) => ({ x, y }));
    const n = this.pts.length;
    const raw = [];
    for (let i = 0; i < n; i++) {
      const p0 = this.pts[(i - 1 + n) % n];
      const p1 = this.pts[i];
      const p2 = this.pts[(i + 1) % n];
      const p3 = this.pts[(i + 2) % n];
      const per = Math.max(8, Math.floor(samples / n));
      for (let k = 0; k < per; k++) raw.push(catmullRom(p0, p1, p2, p3, k / per));
    }
    // Cumulative distance + tangent per sample.
    this.samples = raw;
    this.count = raw.length;
    let dist = 0;
    for (let i = 0; i < this.count; i++) {
      const a = raw[i];
      const b = raw[(i + 1) % this.count];
      a.dist = dist;
      dist += Math.hypot(b.x - a.x, b.y - a.y);
      const c = raw[(i + 2) % this.count];
      a.tx = c.x - raw[(i - 1 + this.count) % this.count].x;
      a.ty = c.y - raw[(i - 1 + this.count) % this.count].y;
      const l = Math.hypot(a.tx, a.ty) || 1;
      a.tx /= l; a.ty /= l;
      a.nx = -a.ty; a.ny = a.tx; // left normal
    }
    this.length = dist;
    // Curvature ahead: used by AI target speed. Precompute turn per sample.
    for (let i = 0; i < this.count; i++) {
      const a = raw[i], b = raw[(i + 6) % this.count];
      this.samples[i].turn = Math.abs(Math.atan2(
        a.tx * b.ty - a.ty * b.tx, a.tx * b.tx + a.ty * b.ty));
    }
    // Boost pads, oil slicks, barriers, narrow gates as sample indices.
    this.boosts = def.boosts.map((f) => Math.floor(f * this.count));
    this.oils = def.oils.map((f) => Math.floor(f * this.count));
    this.barriers = def.barriers.map((f) => Math.floor(f * this.count));
    this.narrow = def.narrow.map((f) => Math.floor(f * this.count));
    // Start/finish is sample 0. Precompute decoration (trees/rocks/lights)
    // off-road, deterministic per track id.
    this.decor = this.buildDecor();
  }

  buildDecor() {
    let seed = 0;
    for (const ch of this.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    let a = seed || 7;
    const rnd = () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const out = [];
    for (let i = 0; i < 220; i++) {
      const s = this.samples[Math.floor(rnd() * this.count)];
      const side = rnd() > 0.5 ? 1 : -1;
      const off = this.width / 2 + 30 + rnd() * 260;
      out.push({
        x: s.x + s.nx * side * off,
        y: s.y + s.ny * side * off,
        r: 8 + rnd() * 16,
        kind: this.def.id === 'night' ? 'lamp' : this.def.id === 'snow' ? 'pine' : this.def.id === 'beach' ? 'palm' : this.def.id === 'desert' ? 'cactus' : 'tree',
      });
    }
    return out;
  }

  sampleAt(frac) {
    const i = ((Math.floor(frac * this.count) % this.count) + this.count) % this.count;
    return this.samples[i];
  }

  // Nearest sample index to (x,y), searching a window around hintIdx.
  // Returns { idx, dist } where dist is lateral distance from centreline.
  nearest(x, y, hintIdx) {
    const span = 24;
    let best = -1, bestD = Infinity;
    for (let k = -span; k <= span; k++) {
      const i = ((hintIdx + k) % this.count + this.count) % this.count;
      const s = this.samples[i];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
    // If the window lost the car (respawn/teleport), fall back to full scan.
    if (bestD > 400 * 400) {
      for (let i = 0; i < this.count; i++) {
        const s = this.samples[i];
        const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
        if (d < bestD) { bestD = d; best = i; }
      }
    }
    const s = this.samples[best];
    const lat = (x - s.x) * s.nx + (y - s.y) * s.ny;
    return { idx: best, lateral: lat, dist: Math.sqrt(bestD) };
  }

  // Road half-width at a sample (narrow gates pinch the road).
  halfWidthAt(idx) {
    for (const n of this.narrow) {
      let d = Math.abs(idx - n);
      d = Math.min(d, this.count - d);
      if (d < 14) return this.width * 0.34;
    }
    return this.width / 2;
  }

  // Progress along the lap (0..length) for a sample index.
  distAt(idx) { return this.samples[idx].dist; }
}
