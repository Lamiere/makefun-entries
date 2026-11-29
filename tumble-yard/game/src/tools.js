// Tumble Yard — spawn tools: what each toolbar tool drops into the world.
import { Bodies, Body, Composite, Vector } from './matter-shim.js';
import { COLORS } from './config.js';

export function spawnBody(world, tool, x, y, opts = {}) {
  let body = null;
  switch (tool) {
    case 'ball':
      body = Bodies.circle(x, y, 20 + (opts.size || 0), {
        label: 'ball', restitution: 0.6, friction: 0.1, density: 0.002,
        render: { fillStyle: COLORS.ball },
      });
      break;
    case 'box':
      body = Bodies.rectangle(x, y, 44, 44, {
        label: 'box', friction: 0.5, render: { fillStyle: COLORS.box },
      });
      break;
    case 'plank': {
      const len = opts.length || 120;
      const angle = opts.angle || 0;
      body = Bodies.rectangle(x, y, len, 14, {
        label: 'plank', angle, friction: 0.4, density: 0.0015,
        render: { fillStyle: COLORS.plank },
      });
      break;
    }
    case 'wheel':
      body = Bodies.circle(x, y, 26, {
        label: 'wheel', friction: 0.05, restitution: 0.4, density: 0.001,
        render: { fillStyle: COLORS.wheel },
      });
      break;
    case 'bomb':
      body = Bodies.circle(x, y, 16, {
        label: 'bomb', friction: 0.4, restitution: 0.2, density: 0.001,
        render: { fillStyle: COLORS.bomb },
      });
      body.plugin = body.plugin || {};
      body.plugin.bornAt = Date.now();
      body.plugin.fuseMs = 1400;
      break;
    case 'pin':
      body = Bodies.circle(x, y, 9, {
        isStatic: true, label: 'pin', render: { fillStyle: COLORS.pin },
      });
      break;
    default:
      return null;
  }
  Composite.add(world, body);
  body.plugin = body.plugin || {};
  body.plugin.spawned = true;
  return body;
}

export function spawnCrate(world, x, y, vx = 0, crossing = false) {
  const crate = Bodies.rectangle(x, y, 40, 40, {
    label: 'crate', friction: 0.2, render: { fillStyle: COLORS.crate },
  });
  if (vx) Body.setVelocity(crate, { x: vx, y: 0 });
  crate.plugin = crate.plugin || {};
  crate.plugin.crossing = crossing; // only released crates can win the bridge challenge
  Composite.add(world, crate);
  return crate;
}

// A bomb goes off: radial impulse to everything nearby, then it is gone.
export function explode(world, bomb, audio) {
  const R = 260;
  const bodies = Composite.allBodies(world);
  for (const b of bodies) {
    if (b === bomb || b.isStatic) continue;
    const d = Vector.magnitude(Vector.sub(b.position, bomb.position));
    if (d < R && d > 1) {
      const dir = Vector.normalise(Vector.sub(b.position, bomb.position));
      const power = (1 - d / R) * 0.16;
      Body.applyForce(b, b.position, { x: dir.x * power * b.mass, y: dir.y * power * b.mass - 0.05 * b.mass });
    }
  }
  Composite.remove(world, bomb);
  if (audio) audio.pop();
}

// Bombs whose fuse ran out detonate on their own.
export function tickBombs(world, audio) {
  const now = Date.now();
  for (const b of Composite.allBodies(world)) {
    if (b.label === 'bomb' && b.plugin && now - b.plugin.bornAt > b.plugin.fuseMs) {
      explode(world, b, audio);
    }
  }
}

export function eraseAt(world, x, y) {
  const bodies = Composite.allBodies(world);
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.isStatic && (b.label === 'ground' || b.label === 'wall' || b.label === 'platform' || b.label === 'ramp' || b.label === 'basket' || b.label === 'pit')) continue;
    if (b.label === 'tower') continue; // the tower is the challenge; only Reset rebuilds it
    if (MatterContains(b, x, y)) {
      Composite.remove(world, b);
      return b;
    }
  }
  return null;
}

// Point-in-body test without pulling in Matter.Query (kept explicit and tiny).
function MatterContains(body, x, y) {
  if (body.circleRadius) {
    const dx = body.position.x - x, dy = body.position.y - y;
    return dx * dx + dy * dy <= body.circleRadius * body.circleRadius;
  }
  const verts = body.vertices;
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const xi = verts[i].x, yi = verts[i].y, xj = verts[j].x, yj = verts[j].y;
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
