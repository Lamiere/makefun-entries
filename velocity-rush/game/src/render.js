// render.js — one job: draw the world on the canvas (ground, road, cars,
// effects) and the minimap. Menus and HUD text live in DOM, updated by main.js.
import { clamp } from './config.js';

export class Renderer {
  constructor(canvas, minimap) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.mm = minimap;
    this.mctx = minimap ? minimap.getContext('2d') : null;
    this.camX = 0; this.camY = 0; this.zoom = 0.85;
    this.skids = []; // {x,y,heading,life}
    this.particles = []; // {x,y,vx,vy,life,color,size}
  }

  addSkid(x, y, heading) {
    this.skids.push({ x, y, heading, life: 1 });
    if (this.skids.length > 400) this.skids.shift();
  }

  addParticle(p) {
    this.particles.push(p);
    if (this.particles.length > 300) this.particles.shift();
  }

  // Camera follows the player with a smooth lerp; zoom set by scene.
  follow(x, y, zoom, dt) {
    this.zoom = zoom;
    const k = 1 - Math.exp(-5 * dt);
    this.camX += (x - this.camX) * k;
    this.camY += (y - this.camY) * k;
  }

  snapTo(x, y) { this.camX = x; this.camY = y; }

  drawWorld(track, cars, state) {
    const ctx = this.ctx;
    const W = this.cv.width, H = this.cv.height;
    const z = this.zoom;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    // Ground
    ctx.fillStyle = track.def.ground;
    ctx.fillRect(0, 0, W, H);
    const ox = W / 2 - this.camX * z, oy = H / 2 - this.camY * z;
    ctx.translate(ox, oy);
    ctx.scale(z, z);
    // Ground texture patches
    ctx.fillStyle = track.def.ground2;
    for (const d of track.decor) {
      if (d.kind === 'tree' || d.kind === 'pine' || d.kind === 'palm') continue;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    const n = track.count;
    const pts = track.samples;
    // Road body
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i <= n; i++) ctx.lineTo(pts[i % n].x, pts[i % n].y);
    ctx.closePath();
    ctx.strokeStyle = track.def.road;
    ctx.lineWidth = track.width;
    ctx.stroke();
    // Edge lines
    for (const side of [1, -1]) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const s = pts[i % n];
        const ex = s.x + s.nx * side * (track.width / 2 - 5);
        const ey = s.y + s.ny * side * (track.width / 2 - 5);
        if (i === 0) ctx.moveTo(ex, ey); else ctx.lineTo(ex, ey);
      }
      ctx.strokeStyle = track.def.edge;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    // Centre dashes
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 34]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i <= n; i++) ctx.lineTo(pts[i % n].x, pts[i % n].y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    // Narrow gates: red/white curb stripes on the road edge
    for (const gi of track.narrow) {
      const s = pts[gi];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(s.ty, s.tx));
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(-14, -track.width * 0.34, 28, 8);
      ctx.fillRect(-14, track.width * 0.34 - 8, 28, 8);
      ctx.restore();
    }
    // Boost pads: cyan chevrons across the road
    for (const bi of track.boosts) {
      const s = pts[bi];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(s.ty, s.tx));
      ctx.fillStyle = '#22d3ee';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 34 - 12, -track.width / 2 + 12);
        ctx.lineTo(k * 34 + 12, 0);
        ctx.lineTo(k * 34 - 12, track.width / 2 - 12);
        ctx.lineTo(k * 34 - 26, 0);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // Oil slicks: dark glossy blobs, offset from centreline
    for (const oi of track.oils) {
      const s = pts[oi];
      const lat = 40;
      ctx.save();
      ctx.translate(s.x + s.nx * lat, s.y + s.ny * lat);
      ctx.rotate(Math.atan2(s.ty, s.tx));
      ctx.fillStyle = 'rgba(10,10,14,0.85)';
      ctx.beginPath(); ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(120,80,220,0.35)';
      ctx.beginPath(); ctx.ellipse(-8, -4, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Barriers: red-white striped blocks on one side of the road
    for (const bari of track.barriers) {
      const s = pts[bari];
      ctx.save();
      ctx.translate(s.x + s.nx * 34, s.y + s.ny * 34);
      ctx.rotate(Math.atan2(s.ty, s.tx));
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = k % 2 ? '#f2f2f2' : '#e33f2e';
        ctx.fillRect(-30 + k * 20, -14, 20, 28);
      }
      ctx.restore();
    }
    // Start / finish: checkered band across the road at sample 0
    {
      const s = pts[0];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(s.ty, s.tx));
      const cell = 12;
      for (let r = -3; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
          ctx.fillRect(c * cell - cell, r * (track.width / 6), cell, track.width / 6);
        }
      }
      ctx.restore();
    }
    // Decor: trees / palms / cacti / lamps
    for (const d of track.decor) {
      if (d.kind === 'lamp') {
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath(); ctx.arc(d.x, d.y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,210,62,0.15)';
        ctx.beginPath(); ctx.arc(d.x, d.y, 26, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 'cactus') {
        ctx.fillStyle = '#2e7d32';
        ctx.fillRect(d.x - 4, d.y - d.r, 8, d.r * 2);
        ctx.fillRect(d.x - 12, d.y - d.r * 0.4, 8, 6);
        ctx.fillRect(d.x + 4, d.y - d.r * 0.7, 8, 6);
      } else {
        // tree: dark canopy + trunk
        ctx.fillStyle = '#1e4d24';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2f7a35';
        ctx.beginPath(); ctx.arc(d.x - d.r * 0.25, d.y - d.r * 0.25, d.r * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Skid marks (fade)
    for (const sk of this.skids) {
      ctx.save();
      ctx.translate(sk.x, sk.y);
      ctx.rotate(sk.heading);
      ctx.fillStyle = `rgba(15,15,18,${0.5 * sk.life})`;
      ctx.fillRect(-14, -8, 28, 4);
      ctx.fillRect(-14, 4, 28, 4);
      ctx.restore();
      sk.life -= 0.002;
    }
    this.skids = this.skids.filter((s) => s.life > 0);
    // Particles (exhaust / nitro flame / sparks)
    for (const p of this.particles) {
      ctx.globalAlpha = clamp(p.life, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life + 1, 0, Math.PI * 2); ctx.fill();
      p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.life -= 0.03;
    }
    ctx.globalAlpha = 1;
    this.particles = this.particles.filter((p) => p.life > 0);
    // Cars, sorted so lower cars draw over (simple y-sort not needed top-down;
    // draw AI first, player last so the player is always visible).
    const ordered = [...cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
    for (const car of ordered) this.drawCar(ctx, car);
    // Countdown / state banner handled in DOM.
    ctx.restore();
    // Night vignette for the city track
    if (track.def.sky === 'night') {
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
      g.addColorStop(0, 'rgba(0,0,20,0)');
      g.addColorStop(1, 'rgba(0,0,20,0.35)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.heading);
    const L = 40, Wd = 20;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 3, L / 2 + 2, Wd / 2 + 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: distinct silhouette per class via nose shape
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.moveTo(L / 2, 0);
    ctx.lineTo(L / 2 - 8, -Wd / 2);
    ctx.lineTo(-L / 2 + 6, -Wd / 2);
    ctx.lineTo(-L / 2, -Wd / 2 + 5);
    ctx.lineTo(-L / 2, Wd / 2 - 5);
    ctx.lineTo(-L / 2 + 6, Wd / 2);
    ctx.lineTo(L / 2 - 8, Wd / 2);
    ctx.closePath();
    ctx.fill();
    // Nose stripe + windshield + roof
    ctx.fillStyle = car.dark;
    ctx.fillRect(-2, -Wd / 2 + 3, 10, Wd - 6);
    ctx.fillStyle = 'rgba(20,30,50,0.9)';
    ctx.fillRect(2, -Wd / 2 + 4, 9, Wd - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-L / 2 + 8, -3, 6, 6);
    // Wheels
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[12, -Wd / 2 - 2], [12, Wd / 2 - 2], [-12, -Wd / 2 - 2], [-12, Wd / 2 - 2]]) {
      ctx.fillRect(wx - 5, wy - 2, 10, 4);
    }
    // Nitro flame
    if (car.nitroActive) {
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(-L / 2, -6);
      ctx.lineTo(-L / 2 - 18 - Math.random() * 10, 0);
      ctx.lineTo(-L / 2, 6);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Number + name tag above the car (readable at a glance)
    ctx.save();
    ctx.translate(car.x, car.y - 26);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const label = car.name;
    const w = ctx.measureText(label).width + 10;
    ctx.fillRect(-w / 2, -11, w, 16);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, 0, 2);
    ctx.restore();
    // Player arrow
    if (car.isPlayer) {
      ctx.save();
      ctx.translate(car.x, car.y - 40);
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(0, 8); ctx.lineTo(-8, -4); ctx.lineTo(8, -4);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  drawMinimap(track, cars) {
    if (!this.mctx) return;
    const m = this.mctx;
    const mw = this.mm.width, mh = this.mm.height;
    m.clearRect(0, 0, mw, mh);
    m.fillStyle = 'rgba(0,0,0,0.45)';
    m.fillRect(0, 0, mw, mh);
    const sx = mw / 3200, sy = mh / 2400;
    m.strokeStyle = track.def.road;
    m.lineWidth = 5;
    m.beginPath();
    track.samples.forEach((s, i) => {
      if (i === 0) m.moveTo(s.x * sx, s.y * sy); else m.lineTo(s.x * sx, s.y * sy);
    });
    m.closePath(); m.stroke();
    m.strokeStyle = '#fff';
    m.lineWidth = 1;
    m.stroke();
    for (const car of cars) {
      m.fillStyle = car.isPlayer ? '#ffd23e' : car.color;
      m.beginPath();
      m.arc(car.x * sx, car.y * sy, car.isPlayer ? 5 : 3.5, 0, Math.PI * 2);
      m.fill();
    }
  }
}
