// Deterministic randomness: one seed drives the island, its trees, its crystals and every effect.
// mulberry32 is a tiny, fast 32-bit generator, and valueNoise2 gives smooth hills from it.

export function hashSeed(seed) {
  let h = seed >>> 0;
  h ^= 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  return (h ^ (h >>> 15)) >>> 0;
}

export function mulberry32(seed) {
  let a = hashSeed(seed);
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.next = mulberry32(this.seed);
  }
  float(min = 0, max = 1) {
    return min + this.next() * (max - min);
  }
  int(min, max) {
    return Math.floor(this.float(min, max + 1));
  }
  chance(p) {
    return this.next() < p;
  }
  pick(list) {
    if (list.length === 0) return undefined;
    return list[Math.floor(this.next() * list.length)];
  }
}

/**
 * Fractal value noise: octaves of makeNoise2 at doubling frequency and halving weight. Smoother,
 * more natural hills than one octave, and still purely a function of the seed.
 */
export function makeFbm2(seed, octaves = 3) {
  const noise = makeNoise2(seed);
  return function fbm(x, y) {
    let sum = 0;
    let amplitude = 1;
    let frequency = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += noise(x * frequency, y * frequency) * amplitude;
      norm += amplitude;
      amplitude *= 0.5;
      frequency *= 2.03;
    }
    return sum / norm;
  };
}

/** 2D value noise in [0,1], seeded by an integer lattice. */
export function makeNoise2(seed) {
  const rng = mulberry32(seed);
  const size = 256;
  const perm = new Uint8Array(size);
  for (let i = 0; i < size; i++) perm[i] = i;
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = perm[i];
    perm[i] = perm[j];
    perm[j] = t;
  }
  const lattice = new Float32Array(size * 2);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rng();

  const at = (x, y) => lattice[(perm[x & 255] + perm[y & 255]) & 511];

  return function noise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi);
    const b = at(xi + 1, yi);
    const c = at(xi, yi + 1);
    const d = at(xi + 1, yi + 1);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  };
}