// Gobble Escape — all canvas drawing. One function per screen/element.
// Everything is drawn with canvas shapes (no image files), so the game
// loads with zero network requests.

import { CONFIG as C } from "./config.js";
import { stageFor } from "./world.js";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = "left", weight = "700") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(10, 18);
  ctx.bezierCurveTo(0, 10, 0, 3, 5, 3);
  ctx.bezierCurveTo(8, 3, 10, 6, 10, 7);
  ctx.bezierCurveTo(10, 6, 12, 3, 15, 3);
  ctx.bezierCurveTo(20, 3, 20, 10, 10, 18);
  ctx.closePath();
  ctx.fillStyle = filled ? "#e0393e" : "rgba(255,255,255,0.35)";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// --- background -----------------------------------------------------------

function drawBackground(ctx, world) {
  const stage = stageFor(world.distance);
  const g = ctx.createLinearGradient(0, 0, 0, C.groundY);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, C.width, C.groundY);

  // Sun.
  ctx.fillStyle = "rgba(255, 244, 200, 0.95)";
  ctx.beginPath();
  ctx.arc(1120, 110, 52, 0, Math.PI * 2);
  ctx.fill();

  // Rolling hills (parallax: they drift with distance).
  ctx.fillStyle = stage.hill;
  const off = (world.distance * C.pxPerMetre * 0.25) % 640;
  for (let i = -1; i < 3; i++) {
    const x = i * 640 - off;
    ctx.beginPath();
    ctx.ellipse(x + 320, C.groundY + 30, 420, 130, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Ground.
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, C.groundY, C.width, 14);
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, C.groundY + 14, C.width, C.height - C.groundY - 14);

  // Ground texture: dashes scrolling with the run.
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  const dashOff = (world.distance * C.pxPerMetre) % 90;
  for (let x = -dashOff; x < C.width; x += 90) {
    ctx.fillRect(x, C.groundY + 34, 44, 5);
  }

  if (stage.name === "The Barn") drawBarnBeams(ctx);
  if (stage.name === "The Kitchen") drawKitchenTiles(ctx);
}

function drawBarnBeams(ctx) {
  ctx.fillStyle = "rgba(60, 30, 12, 0.55)";
  ctx.fillRect(0, 0, C.width, 26);
  ctx.fillRect(0, 120, C.width, 16);
  ctx.fillStyle = "rgba(255, 220, 150, 0.16)";
  for (let x = 120; x < C.width; x += 320) {
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 60, 26);
    ctx.lineTo(x + 130, 120);
    ctx.lineTo(x + 70, 120);
    ctx.closePath();
    ctx.fill();
  }
}

function drawKitchenTiles(ctx) {
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  for (let y = 40; y < C.groundY; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(C.width, y);
    ctx.stroke();
  }
  for (let x = 0; x < C.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, C.groundY);
    ctx.stroke();
  }
}

// --- actors ----------------------------------------------------------------

function drawTurkey(ctx, world) {
  const t = world.turkey;
  const x = t.x;
  const y = t.y;
  const h = t.height;
  const w = C.turkeyWidth;
  const ducking = t.ducking;
  const flash = world.hitFlash > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (flash) ctx.globalAlpha = 0.45;

  // Tail feathers (fan).
  ctx.fillStyle = C.turkeyTail;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(x + 14, y + h * 0.55);
    ctx.rotate(i * 0.32 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-16, -26, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = C.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 0.55, w * 0.52, h * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = C.turkeyBelly;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.58, y + h * 0.62, w * 0.3, h * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = C.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.46, y + h * 0.5, w * 0.24, h * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  const hx = x + w * 0.86;
  const hy = ducking ? y + h * 0.42 : y + h * 0.14;
  ctx.fillStyle = C.turkeyHead;
  ctx.beginPath();
  ctx.arc(hx, hy, 17, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = C.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(hx + 12, hy - 2);
  ctx.lineTo(hx + 30, hy + 3);
  ctx.lineTo(hx + 12, hy + 8);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = C.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(hx + 14, hy + 12, 5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = "#1a1a1a";
  ctx.beginPath();
  ctx.arc(hx + 5, hy - 5, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(hx + 6, hy - 6, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // Legs: on the ground they run; in the air they tuck up under the body.
  const run = world.state === "playing" && t.onGround ? Math.sin(world.time * 22) * 9 : 0;
  ctx.strokeStyle = "#e8a33d";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (t.onGround) {
    ctx.moveTo(x + w * 0.42, y + h - 4);
    ctx.lineTo(x + w * 0.42 + run, C.groundY + 2);
    ctx.moveTo(x + w * 0.62, y + h - 4);
    ctx.lineTo(x + w * 0.62 - run, C.groundY + 2);
  } else {
    ctx.moveTo(x + w * 0.42, y + h - 4);
    ctx.lineTo(x + w * 0.42 + 8, y + h + 12);
    ctx.moveTo(x + w * 0.62, y + h - 4);
    ctx.lineTo(x + w * 0.62 + 10, y + h + 10);
  }
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function drawFarmer(ctx, world) {
  const x = world.farmerX;
  if (x < -160) return; // off-screen left: nothing to draw
  const y = C.groundY - 118;
  const close = world.farmerGap < 120;
  const bob = Math.abs(Math.sin(world.time * 14)) * 6;

  // Body: overalls.
  ctx.fillStyle = C.farmerOveralls;
  rr(ctx, x + 18, y + 52 - bob, 64, 66, 10);
  ctx.fill();
  // Shirt.
  ctx.fillStyle = C.farmerShirt;
  rr(ctx, x + 14, y + 44 - bob, 72, 34, 10);
  ctx.fill();
  // Arms pumping.
  ctx.strokeStyle = C.farmerShirt;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  const swing = Math.sin(world.time * 14) * 14;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 56 - bob);
  ctx.lineTo(x + 2, y + 78 - bob + swing);
  ctx.moveTo(x + 78, y + 56 - bob);
  ctx.lineTo(x + 98, y + 78 - bob - swing);
  ctx.stroke();
  // Head.
  ctx.fillStyle = C.farmerSkin;
  ctx.beginPath();
  ctx.arc(x + 50, y + 26 - bob, 22, 0, Math.PI * 2);
  ctx.fill();
  // Angry eyes + moustache.
  ctx.strokeStyle = "#2a1a10";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 36, y + 18 - bob);
  ctx.lineTo(x + 46, y + 22 - bob);
  ctx.moveTo(x + 64, y + 18 - bob);
  ctx.lineTo(x + 54, y + 22 - bob);
  ctx.stroke();
  ctx.fillStyle = "#4a2c14";
  ctx.beginPath();
  ctx.ellipse(x + 50, y + 36 - bob, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hat.
  ctx.fillStyle = C.farmerHat;
  ctx.beginPath();
  ctx.ellipse(x + 50, y + 8 - bob, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 30, y - 14 - bob, 40, 24);
  // Legs.
  ctx.strokeStyle = "#2f3a4a";
  ctx.lineWidth = 9;
  const leg = Math.sin(world.time * 14) * 16;
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 116 - bob);
  ctx.lineTo(x + 34 + leg, C.groundY + 2);
  ctx.moveTo(x + 66, y + 116 - bob);
  ctx.lineTo(x + 66 - leg, C.groundY + 2);
  ctx.stroke();

  if (close) {
    // A banner under the HUD, so it never overlaps the turkey.
    ctx.fillStyle = "rgba(224, 57, 62, 0.9)";
    rr(ctx, C.width / 2 - 190, 84, 380, 36, 18);
    ctx.fill();
    text(ctx, "HE'S RIGHT BEHIND YOU!", C.width / 2, 109, 19, "#fff", "center");
  }
}

// --- obstacles -------------------------------------------------------------

function drawObstacles(ctx, world) {
  for (const o of world.obstacles) {
    if (o.x + o.w < -50 || o.x > C.width + 50) continue;
    switch (o.kind) {
      case "fence": {
        ctx.fillStyle = "#8a5a33";
        ctx.fillRect(o.x, o.y, 8, o.h);
        ctx.fillRect(o.x + o.w - 8, o.y, 8, o.h);
        ctx.fillStyle = "#a06a3e";
        ctx.fillRect(o.x - 6, o.y + 18, o.w + 12, 10);
        ctx.fillRect(o.x - 6, o.y + 52, o.w + 12, 10);
        break;
      }
      case "hay": {
        ctx.fillStyle = "#d9a441";
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2, o.y + o.h, o.w / 2, o.h / 2, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = "#b57f22";
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(o.x + o.w / 2 + i * 12, o.y + o.h - 6);
          ctx.lineTo(o.x + o.w / 2 + i * 16, o.y + 8);
          ctx.stroke();
        }
        break;
      }
      case "beam": {
        ctx.fillStyle = "#6e4420";
        rr(ctx, o.x, o.y, o.w, o.h, 8);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(o.x + 6, o.y + 6, o.w - 12, 6);
        // Support posts.
        ctx.fillStyle = "#5d3a1a";
        ctx.fillRect(o.x + 4, o.y + o.h, 8, C.groundY - (o.y + o.h));
        ctx.fillRect(o.x + o.w - 12, o.y + o.h, 8, C.groundY - (o.y + o.h));
        text(ctx, "DUCK!", o.x + o.w / 2, o.y - 10, 18, "#fff", "center");
        break;
      }
      case "knife": {
        if (o.state === "warn") {
          // Telegraph: a pulsing shadow + warning where it will land.
          const pulse = 0.35 + 0.25 * Math.sin(world.time * 18);
          ctx.fillStyle = `rgba(220, 40, 40, ${pulse})`;
          ctx.beginPath();
          ctx.ellipse(o.x + o.w / 2, C.groundY - 4, 26, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          text(ctx, "!", o.x + o.w / 2, o.y + 90, 26, "#e0393e", "center");
        } else {
          drawKnife(ctx, o.x, o.y);
        }
        break;
      }
      case "oven": {
        ctx.fillStyle = C.ovenBody;
        rr(ctx, o.x, o.y, o.w, o.h, 12);
        ctx.fill();
        ctx.fillStyle = C.ovenDoor;
        rr(ctx, o.x + 16, o.y + 60, o.w - 32, 100, 8);
        ctx.fill();
        // Fire glow in the window.
        ctx.fillStyle = C.ovenFire;
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + 110, 34, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + 116, 18, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Control knobs + vent.
        ctx.fillStyle = "#cfd6de";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(o.x + 34 + i * 42, o.y + 26, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        text(ctx, "HOT!", o.x + o.w / 2, o.y - 12, 20, "#ffb347", "center");
        break;
      }
      default:
        break;
    }
  }
}

function drawKnife(ctx, x, y) {
  ctx.fillStyle = C.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.lineTo(x + 18, y);
  ctx.lineTo(x + 14, y + 62);
  ctx.lineTo(x + 8, y + 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.knifeHandle;
  rr(ctx, x + 2, y + 62, 18, 30, 5);
  ctx.fill();
}

function drawCorn(ctx, world) {
  for (const c of world.corn) {
    if (c.taken || c.x < -40 || c.x > C.width + 40) continue;
    const bobY = c.y + Math.sin(world.time * 6 + c.x * 0.05) * 4;
    ctx.fillStyle = C.cornYellow;
    ctx.beginPath();
    ctx.ellipse(c.x + 10, bobY + 12, 9, 15, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c98f1e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x + 4, bobY + 2);
    ctx.lineTo(c.x + 16, bobY + 22);
    ctx.moveTo(c.x + 16, bobY + 2);
    ctx.lineTo(c.x + 4, bobY + 22);
    ctx.stroke();
    ctx.fillStyle = C.cornGreen;
    ctx.beginPath();
    ctx.moveTo(c.x + 10, bobY - 2);
    ctx.lineTo(c.x + 2, bobY - 12);
    ctx.lineTo(c.x + 18, bobY - 12);
    ctx.closePath();
    ctx.fill();
  }
}

// --- HUD -------------------------------------------------------------------

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = "rgba(20, 14, 8, 0.55)";
  rr(ctx, 16, 14, 560, 54, 12);
  ctx.fill();
  text(ctx, `SCORE  ${world.score}`, 34, 50, 24, "#fff");
  text(ctx, `${Math.floor(world.distance)} m`, 300, 50, 24, "#ffd166");
  // Hearts.
  for (let i = 0; i < C.lives; i++) {
    heart(ctx, 470 + i * 34, 30, 24, i < world.lives);
  }
  // Stage + speed, right side.
  const stage = stageFor(world.distance);
  text(ctx, stage.name.toUpperCase(), C.width - 24, 38, 20, "#fff", "right");
  text(
    ctx,
    `speed ${Math.round(world.speed)} px/s`,
    C.width - 24,
    62,
    16,
    "rgba(255,255,255,0.8)",
    "right",
  );
  // Distance progress bar to the woods.
  const barW = 420;
  const barX = (C.width - barW) / 2;
  const barY = C.height - 34;
  ctx.fillStyle = "rgba(20, 14, 8, 0.55)";
  rr(ctx, barX - 10, barY - 8, barW + 20, 26, 13);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  rr(ctx, barX, barY, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = "#7dd069";
  const prog = Math.min(1, world.distance / C.winDistance);
  if (prog > 0) {
    rr(ctx, barX, barY, Math.max(10, barW * prog), 10, 5);
    ctx.fill();
  }
  text(ctx, "FARM", barX - 8, barY + 4, 13, "#fff", "right");
  text(ctx, "WOODS", barX + barW + 8, barY + 4, 13, "#fff");
  // Mute hint.
  text(ctx, "M mute", C.width - 24, C.height - 40, 14, "rgba(255,255,255,0.75)", "right");
}

// --- screens ---------------------------------------------------------------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(24, 14, 6, 0.72)";
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 209, 102, 0.7)";
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 18);
  ctx.stroke();
}

function drawTitle(ctx, world) {
  drawBackground(ctx, world);
  drawTurkey(ctx, { ...world, turkey: { ...world.turkey, x: 180, y: C.groundY - C.turkeyHeight } });
  panel(ctx, 380, 110, 520, 480);
  text(ctx, "GOBBLE", 640, 200, 64, "#ffd166", "center");
  text(ctx, "ESCAPE", 640, 268, 64, "#fff", "center");
  text(ctx, "A turkey. A farmer.", 640, 312, 19, "#ffe9b0", "center");
  text(ctx, "One thousand metres to the woods.", 640, 340, 19, "#ffe9b0", "center");
  text(ctx, "Jump: SPACE / W / Up / Click      Duck: S / Down", 640, 396, 18, "#fff", "center");
  text(ctx, "Dodge fences, beams, knives and the oven.", 640, 426, 18, "#fff", "center");
  text(ctx, "Grab corn. Don't let the farmer catch you.", 640, 456, 18, "#fff", "center");
  text(ctx, "PRESS SPACE OR CLICK TO START", 640, 504, 22, "#ffd166", "center");
  if (world.best > 0) text(ctx, `Best score: ${world.best}`, 640, 540, 17, "rgba(255,255,255,0.85)", "center");
  text(ctx, "Thanksgiving is coming. Run.", 640, 570, 15, "rgba(255,255,255,0.7)", "center");
}

function drawEnd(ctx, world, escaped) {
  drawBackground(ctx, world);
  const cx = C.width / 2;
  panel(ctx, cx - 300, 150, 600, 380);
  if (escaped) {
    text(ctx, "ESCAPED!", cx, 240, 58, "#7dd069", "center");
    text(ctx, "You made it to the woods.", cx, 292, 22, "#fff", "center");
    text(ctx, "The farmer is still looking for you.", cx, 324, 18, "#ffe9b0", "center");
  } else {
    text(ctx, "CAUGHT!", cx, 240, 58, "#e0393e", "center");
    text(ctx, "The farmer got you.", cx, 292, 22, "#fff", "center");
    text(ctx, "Thanksgiving dinner is served. (Not you. Next time.)", cx, 324, 18, "#ffe9b0", "center");
  }
  text(ctx, `Score  ${world.score}`, cx, 392, 26, "#ffd166", "center");
  text(ctx, `Distance  ${Math.floor(world.distance)} m of ${C.winDistance} m`, cx, 430, 20, "#fff", "center");
  text(ctx, "PRESS R OR CLICK TO RUN AGAIN", cx, 486, 20, "#ffd166", "center");
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, C.width, C.height);
  if (world.state === "title") {
    drawTitle(ctx, world);
    return;
  }
  if (world.state === "caught") {
    drawEnd(ctx, world, false);
    return;
  }
  if (world.state === "escaped") {
    drawEnd(ctx, world, true);
    return;
  }
  drawBackground(ctx, world);
  drawCorn(ctx, world);
  drawObstacles(ctx, world);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawHud(ctx, world);
}
