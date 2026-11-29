// Particles: block crumbs, tide spray and sunstone sparkles. One THREE.Points cloud, recycled for
// every burst, so a bursting rim costs no allocations once it is warm.

const CAPACITY = 1200;

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.count = CAPACITY;
    this.positions = new Float32Array(CAPACITY * 3);
    this.colors = new Float32Array(CAPACITY * 3);
    this.vel = new Float32Array(CAPACITY * 3);
    this.life = new Float32Array(CAPACITY);
    this.ttl = new Float32Array(CAPACITY);
    this.base = new Float32Array(CAPACITY * 3);
    this.cursor = 0;
    // A burst marks the buffers dirty and the next update() uploads them once, so a frame that
    // spawns several bursts still costs one buffer upload, not one per burst.
    this.dirty = false;

    for (let i = 0; i < CAPACITY; i++) this.positions[i * 3 + 1] = -999;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    const material = new THREE.PointsMaterial({
      size: 0.17,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    scene.add(this.points);
  }

  spawnBurst(x, y, z, color, count = 12, speed = 3.2, upBias = 1.4) {
    const c = new THREE.Color(color);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % CAPACITY;
      const i3 = i * 3;
      this.positions[i3] = x + (Math.random() - 0.5) * 0.7;
      this.positions[i3 + 1] = y + Math.random() * 0.7;
      this.positions[i3 + 2] = z + (Math.random() - 0.5) * 0.7;
      const theta = Math.random() * Math.PI * 2;
      const r = Math.random() * speed;
      this.vel[i3] = Math.cos(theta) * r;
      this.vel[i3 + 1] = Math.random() * speed * upBias;
      this.vel[i3 + 2] = Math.sin(theta) * r;
      const tint = 0.65 + Math.random() * 0.5;
      this.base[i3] = c.r * tint;
      this.base[i3 + 1] = c.g * tint;
      this.base[i3 + 2] = c.b * tint;
      this.colors[i3] = this.base[i3];
      this.colors[i3 + 1] = this.base[i3 + 1];
      this.colors[i3 + 2] = this.base[i3 + 2];
      this.ttl[i] = 0.5 + Math.random() * 0.7;
      this.life[i] = this.ttl[i];
    }
    this.dirty = true;
  }

  /** A slow glitter that rises, for sunstones waiting on the sand. */
  spawnGlitter(x, y, z, color, count = 3) {
    const c = new THREE.Color(color);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % CAPACITY;
      const i3 = i * 3;
      this.positions[i3] = x + (Math.random() - 0.5) * 1.1;
      this.positions[i3 + 1] = y + Math.random() * 0.6;
      this.positions[i3 + 2] = z + (Math.random() - 0.5) * 1.1;
      this.vel[i3] = (Math.random() - 0.5) * 0.25;
      this.vel[i3 + 1] = 0.5 + Math.random() * 0.6;
      this.vel[i3 + 2] = (Math.random() - 0.5) * 0.25;
      this.base[i3] = c.r;
      this.base[i3 + 1] = c.g;
      this.base[i3 + 2] = c.b;
      this.colors[i3] = c.r;
      this.colors[i3 + 1] = c.g;
      this.colors[i3 + 2] = c.b;
      this.ttl[i] = 1.1 + Math.random() * 0.7;
      this.life[i] = this.ttl[i];
    }
    this.dirty = true;
  }

  update(dt) {
    let alive = 0;
    for (let i = 0; i < CAPACITY; i++) {
      if (this.life[i] <= 0) continue;
      alive++;
      const i3 = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.positions[i3 + 1] = -999;
        continue;
      }
      this.vel[i3 + 1] -= 9.5 * dt;
      this.positions[i3] += this.vel[i3] * dt;
      this.positions[i3 + 1] += this.vel[i3 + 1] * dt;
      this.positions[i3 + 2] += this.vel[i3 + 2] * dt;
      // Additive points fade by darkening their own colour toward the end of their life.
      const fade = 0.12 + Math.max(0, this.life[i] / this.ttl[i]) * 0.88;
      this.colors[i3] = this.base[i3] * fade;
      this.colors[i3 + 1] = this.base[i3 + 1] * fade;
      this.colors[i3 + 2] = this.base[i3 + 2] * fade;
    }
    if (alive > 0 || this.dirty) {
      this.points.geometry.attributes.position.needsUpdate = true;
      this.points.geometry.attributes.color.needsUpdate = true;
      this.dirty = false;
    }
  }
}