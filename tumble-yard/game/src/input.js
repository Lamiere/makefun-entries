// Tumble Yard — mouse input: tool placement, dragging, right-click erase.
import { Mouse, MouseConstraint, Composite, Events } from './matter-shim.js';
import { spawnBody, eraseAt, explode } from './tools.js';

export function createInput(engine, canvas, getTool, audio) {
  const mouse = Mouse.create(canvas);
  const mc = MouseConstraint.create({
    engine,
    mouse,
    constraint: { stiffness: 0.2, render: { visible: false } },
  });
  Composite.add(engine.world, mc);

  const state = { dragStart: null };
  let draggingBody = false;

  Events.on(mc, 'startdrag', () => { draggingBody = true; });
  Events.on(mc, 'enddrag', () => { draggingBody = false; });

  // Gate the grab: the MouseConstraint updates itself on engine beforeUpdate,
  // so we throttle its force here instead of overriding anything.
  // When a spawn tool is active the constraint goes limp and holds nothing.
  Events.on(engine, 'beforeUpdate', () => {
    const active = getTool() === 'hand';
    mc.constraint.stiffness = active ? 0.2 : 0;
    if (!active && mc.body) {
      mc.body = null;
      mc.constraint.bodyB = null;
      mc.constraint.pointB = null;
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('mousedown', (e) => {
    const tool = getTool();
    const p = toWorld(canvas, e);
    if (e.button === 2) {
      const hit = eraseAt(engine.world, p.x, p.y);
      if (hit && audio) audio.pop();
      return;
    }
    if (e.button !== 0) return;
    if (tool === 'hand') return; // MouseConstraint handles the grab
    if (tool === 'eraser') {
      const hit = eraseAt(engine.world, p.x, p.y);
      if (hit && audio) audio.pop();
      return;
    }
    if (tool === 'plank') {
      state.dragStart = p; // finish on mouseup: length + angle from the drag
      return;
    }
    if (tool === 'bomb') {
      // Clicking an existing bomb detonates it early.
      const bodies = Composite.allBodies(engine.world);
      for (const b of bodies) {
        if (b.label === 'bomb' && dist(b.position, p) < 24) {
          explode(engine.world, b, audio);
          return;
        }
      }
    }
    const body = spawnBody(engine.world, tool, p.x, p.y);
    if (body && audio) audio.pop();
  });

  canvas.addEventListener('mouseup', (e) => {
    const tool = getTool();
    const p = toWorld(canvas, e);
    if (tool === 'plank' && state.dragStart) {
      const s = state.dragStart;
      const dx = p.x - s.x, dy = p.y - s.y;
      const len = Math.max(40, Math.min(260, Math.hypot(dx, dy)));
      const angle = Math.atan2(dy, dx);
      const body = spawnBody(engine.world, 'plank', (s.x + p.x) / 2, (s.y + p.y) / 2, { length: len, angle });
      if (body && audio) audio.pop();
      state.dragStart = null;
    }
  });

  return { mouse, mouseConstraint: mc, isDraggingBody: () => draggingBody };
}

function toWorld(canvas, e) {
  const r = canvas.getBoundingClientRect();
  const scaleX = canvas.width / r.width;
  const scaleY = canvas.height / r.height;
  return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
