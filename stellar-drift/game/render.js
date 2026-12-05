// STELLAR DRIFT — canvas rendering.
// Draws the starfield, star systems, planets, ship, slingshot trail,
// hazards and the minimap. No network, no external assets: everything
// is drawn with plain Canvas 2D shapes.
import { PLANETS, STAR_SYSTEMS, HAZARDS } from './data.js';

const WORLD_W = 1200;
const WORLD_H = 1000;

// Deterministic starfield: fixed stars spread over the world so the
// background is stable no matter where the camera sits.
const STARS = [];
(function seedStars() {
  let s = 20261205;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 720; i++) {
    STARS.push({
      x: rnd() * WORLD_W,
      y: rnd() * WORLD_H,
      r: 0.9 + rnd() * 2.2,
      a: 0.55 + rnd() * 0.45,
    });
  }
})();

// Ship trail kept on the render side: a fading line that makes the
// slingshot curve visible on screen.
const trail = [];

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function planetPos(p) {
  return { x: p.x ?? 0, y: p.y ?? 0, r: p.r ?? p.radius ?? 26 };
}

function systemPos(s) {
  return { x: s.x ?? 0, y: s.y ?? 0 };
}

export function drawScene(canvas, ctx, state, camera) {
  const W = canvas.width;
  const H = canvas.height;
  const ship = state.ship || {};
  const sx = ship.x ?? 0;
  const sy = ship.y ?? 0;
  const zoom = camera.zoom || 1;

  // --- background: biru gelap, terang supaya terbaca di screenshot kecil ---
  ctx.save();
  ctx.fillStyle = '#0b1428';
  ctx.fillRect(0, 0, W, H);

  // Starfield, parallax 0.35 so it drifts slower than the world.
  const camX = camera.x ?? sx;
  const camY = camera.y ?? sy;
  for (const st of STARS) {
    const px = (((st.x - camX * 0.35) % WORLD_W) + WORLD_W) % WORLD_W;
    const py = (((st.y - camY * 0.35) % WORLD_H) + WORLD_H) % WORLD_H;
    const vx = px - WORLD_W / 2;
    const vy = py - WORLD_H / 2;
    if (vx < -W / 2 - 20 || vx > W / 2 + 20 || vy < -H / 2 - 20 || vy > H / 2 + 20) continue;
    ctx.globalAlpha = st.a;
    ctx.fillStyle = '#dfe7f2';
    ctx.fillRect(W / 2 + vx, H / 2 + vy, st.r, st.r);
  }
  ctx.globalAlpha = 1;

  // --- world transform: camera centred on the ship ---
  ctx.translate(W / 2 - camX * zoom, H / 2 - camY * zoom);
  ctx.scale(zoom, zoom);

  // --- star systems ---
  for (const sys of STAR_SYSTEMS || []) {
    const p = systemPos(sys);
    ctx.fillStyle = '#f2a33c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,163,60,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    // flare cross
    ctx.strokeStyle = 'rgba(242,163,60,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x - 34, p.y); ctx.lineTo(p.x + 34, p.y);
    ctx.moveTo(p.x, p.y - 34); ctx.lineTo(p.x, p.y + 34);
    ctx.stroke();
    ctx.fillStyle = '#e8ecf1';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sys.name || 'System', p.x, p.y - 30);
  }

  // --- hazard zones: each hazard haunts one system (data has no positions) ---
  const HAZARD_SPOTS = { solar: 'phoenix', asteroid: 'draco', pirates: 'vega' };
  for (const hz of HAZARDS || []) {
    const anchor = (STAR_SYSTEMS || []).find((s) => s.id === HAZARD_SPOTS[hz.id]);
    const hx = anchor ? anchor.x : 0;
    const hy = anchor ? anchor.y : 0;
    if (hz.id === 'solar') {
      ctx.strokeStyle = 'rgba(224,93,77,0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(hx, hy, 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#e05d4d';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOLAR STORM', hx, hy - 100);
    } else if (hz.id === 'asteroid') {
      ctx.fillStyle = '#8b98a9';
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const rr = 120 + hash2(i, 7) * 40;
        ctx.beginPath();
        ctx.arc(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr, 3 + hash2(i, 3) * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#93a1b5';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ASTEROID BELT', hx, hy - 175);
    } else {
      // pirates: red raider triangles on patrol
      ctx.fillStyle = '#e05d4d';
      for (let i = 0; i < 3; i++) {
        const px = hx + (i - 1) * 70;
        const py = hy + Math.sin(i * 2.1) * 30;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 2 + i * 0.4);
        ctx.beginPath();
        ctx.moveTo(0, -12); ctx.lineTo(9, 10); ctx.lineTo(-9, 10); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PIRATES', hx, hy - 60);
    }
  }

  // --- planets ---
  const discovered = new Set(state.discovered || []);
  for (const p of PLANETS || []) {
    const pos = planetPos(p);
    // halo lembut: tiap planet terbaca sekilas, bahkan di thumbnail
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = p.color || '#5fb8a6';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, pos.r * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // body
    ctx.fillStyle = p.color || '#5fb8a6';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, pos.r, 0, Math.PI * 2);
    ctx.fill();
    // ring for ringed worlds
    if (p.ring) {
      ctx.strokeStyle = 'rgba(232,236,241,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, pos.r * 1.7, pos.r * 0.5, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // dark side shading: simple offset crescent
    ctx.fillStyle = 'rgba(5,8,18,0.15)';
    ctx.beginPath();
    ctx.arc(pos.x + pos.r * 0.25, pos.y - pos.r * 0.15, pos.r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    // discovered marker
    if (discovered.has(p.id)) {
      ctx.strokeStyle = '#7fc96b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pos.r + 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    // name label, readable at a glance
    ctx.fillStyle = '#e8ecf1';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name || 'Planet', pos.x, pos.y + pos.r + 18);
    const firstRes = (p.resources && p.resources[0]) || null;
    if (firstRes) {
      ctx.fillStyle = '#f2a33c';
      ctx.font = '12px sans-serif';
      ctx.fillText(firstRes.type.toUpperCase(), pos.x, pos.y + pos.r + 34);
    }
  }

  // --- slingshot target marker ---
  const tx = ship.targetX;
  const ty = ship.targetY;
  if (typeof tx === 'number' && typeof ty === 'number') {
    ctx.strokeStyle = '#f2a33c';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(tx, ty, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 18, ty); ctx.lineTo(tx + 18, ty);
    ctx.moveTo(tx, ty - 18); ctx.lineTo(tx, ty + 18);
    ctx.stroke();
    // slingshot guide arc: predicted gravity bend toward the target,
    // so the risk/reward of a close pass reads at a glance
    const mx = (sx + tx) / 2;
    const my = (sy + ty) / 2;
    const dx = tx - sx;
    const dy = ty - sy;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const bend = Math.min(90, len * 0.25);
    const cxp = mx + (-dy / len) * bend;
    const cyp = my + (dx / len) * bend;
    ctx.strokeStyle = 'rgba(242,163,60,0.9)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cxp, cyp, tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f2a33c';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLINGSHOT — CLOSER = MORE FUEL, MORE RISK', cxp, cyp - 12);
  }

  // --- ship trail (slingshot curve) ---
  trail.push({ x: sx, y: sy });
  if (trail.length > 70) trail.shift();
  if (trail.length > 2) {
    for (let i = 1; i < trail.length; i++) {
      ctx.strokeStyle = `rgba(242,163,60,${(i / trail.length) * 0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
  }

  // --- boss ship on the final leg ---
  if ((state.leg || 1) >= 7 && !state.bossDefeated) {
    const bx = (state.bossX ?? (camX + 420));
    const by = (state.bossY ?? (camY - 260));
    ctx.fillStyle = '#e05d4d';
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -46); ctx.lineTo(30, 34); ctx.lineTo(12, 22); ctx.lineTo(-12, 22); ctx.lineTo(-30, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#e05d4d';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE WARDEN — FINAL ENCOUNTER', bx, by - 60);
  }

  // --- the ship ---
  const ang = ship.angle ?? 0;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ang);
  // engine flame when the ship is thrusting
  if (ship.thrusting) {
    ctx.fillStyle = '#f2a33c';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-26 - Math.random() * 10, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8ecf1';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2a33c';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // --- screen-space warnings (no world transform) ---
  const hull = ship.hull ?? 100;
  const fuel = ship.fuel ?? 100;
  const oxygen = ship.oxygen ?? 100;
  if (hull < 30 || fuel < 20 || oxygen < 25) {
    ctx.strokeStyle = 'rgba(224,93,77,0.85)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.fillStyle = '#e05d4d';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    const msg = hull < 30 ? 'HULL CRITICAL' : fuel < 20 ? 'FUEL LOW' : 'OXYGEN LOW';
    ctx.fillText(msg, W / 2, 34);
  }
}

export function drawMinimap(canvas, ctx, state) {
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = '#0b1428';
  ctx.fillRect(0, 0, W, H);

  const scaleX = W / WORLD_W;
  const scaleY = H / WORLD_H;
  const scale = Math.min(scaleX, scaleY);
  const ox = (W - WORLD_W * scale) / 2;
  const oy = (H - WORLD_H * scale) / 2;

  const discovered = new Set(state.discovered || []);
  for (const sys of STAR_SYSTEMS || []) {
    const p = systemPos(sys);
    ctx.fillStyle = '#f2a33c';
    ctx.beginPath();
    ctx.arc(ox + p.x * scale, oy + p.y * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of PLANETS || []) {
    const pos = planetPos(p);
    ctx.fillStyle = discovered.has(p.id) ? '#7fc96b' : '#5f7288';
    ctx.beginPath();
    ctx.arc(ox + pos.x * scale, oy + pos.y * scale, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // ship marker
  const ship = state.ship || {};
  const sx = ox + (ship.x ?? 0) * scale;
  const sy = oy + (ship.y ?? 0) * scale;
  ctx.fillStyle = '#f2a33c';
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle ?? 0);
  ctx.beginPath();
  ctx.moveTo(6, 0); ctx.lineTo(-4, 4); ctx.lineTo(-4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // current system ring
  const cur = (STAR_SYSTEMS || []).find((s) => s.id === state.currentSystem);
  if (cur) {
    const p = systemPos(cur);
    ctx.strokeStyle = '#e8ecf1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ox + p.x * scale, oy + p.y * scale, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}
