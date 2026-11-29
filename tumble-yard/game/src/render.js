// Tumble Yard — renderer: Matter's canvas renderer plus yard dressing
// (gap warning stripes, labels) drawn after each frame.
import { Render, Events } from './matter-shim.js';
import { W, H, GAP, GROUND_TOP, BASKET, COLORS } from './config.js';

export function createRenderer(engine, canvas) {
  const render = Render.create({
    engine,
    canvas,
    options: {
      width: W,
      height: H,
      wireframes: false,
      background: COLORS.sky,
      showAngleIndicator: false,
      showCollisions: false,
    },
  });
  const ctx = render.context;
  // afterRender is an event on the renderer, not an options callback.
  Events.on(render, 'afterRender', () => drawDressing(ctx));
  return render;
}

function drawDressing(ctx) {
  // Hazard stripes over the pit so the gap reads at a glance.
  ctx.save();
  ctx.fillStyle = '#f9a825';
  const stripeW = 14;
  for (let x = GAP.x0; x < GAP.x1; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_TOP);
    ctx.lineTo(x + stripeW, GROUND_TOP);
    ctx.lineTo(x + stripeW - 8, GROUND_TOP + 16);
    ctx.lineTo(x - 8, GROUND_TOP + 16);
    ctx.closePath();
    ctx.fill();
  }
  // Labels for the three challenge spots.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('TOWER — knock it down!', 160, 300);
  ctx.fillText('BRIDGE THE GAP', (GAP.x0 + GAP.x1) / 2, GROUND_TOP - 92);
  ctx.fillText('BASKET', BASKET.cx, BASKET.bottomY - BASKET.wallH - 12);
  ctx.fillText('RAMP', 820, 560);
  ctx.restore();
}
