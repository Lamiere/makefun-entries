// Bloomkeeper — rendering: draws the whole game on one canvas (HUD, tool
// bar, seed list, garden beds, calendar, shop, achievements, log, title
// screen and night). No images, no network: every plant is drawn code.
import {
  CANVAS_W, CANVAS_H, HUD_H, SIDE_W, RIGHT_W, COLS, ROWS, PLOT, GAP,
  GARDEN_X, GARDEN_Y, COLORS, TOOLS, SEASONS, SEASON_COLORS, SEASON_DAYS,
  SHOP_ITEMS, fmtClock, seasonOf, dayInSeason, clamp,
} from './config.js';
import { PLANTS, plantById, growthStage, STAGE_NAMES } from './plants.js';
import { ACHIEVEMENTS, levelProgress } from './economy.js';
import { pestOnPlot } from './pests.js';
import { countRipe, countWeeds } from './garden.js';

export const LAYOUT = {
  toolsX: 8, toolsY: 72, toolW: 184, toolH: 34, toolGap: 4,
  seedsY: 300, seedH: 46, seedGap: 4,
  rightX: 1000, rightW: 272,
  calY: 72, calCellW: 34, calCellH: 20,
  shopY: 250, achY: 470,
  logX: 212, logY: 560, logW: 778, logH: 232,
  endDayBtn: { x: 1120, y: 8, w: 110, h: 38 },
  shopBtn: { x: 1000, y: 8, w: 104, h: 38 },
  soundBtn: { x: 1240, y: 8, w: 32, h: 38 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN_X + col * (PLOT + GAP),
    y: GARDEN_Y + row * (PLOT + GAP),
    w: PLOT, h: PLOT,
  };
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, plant, stage, cx, cy, health, wilted) {
  const leafColor = wilted ? '#8a6d3b' : plant.leaf;
  const fruitColor = wilted ? '#a08050' : plant.fruit;
  if (stage === 0) {
    ctx.fillStyle = '#e8dcc0';
    for (const [dx, dy] of [[-10, 6], [0, 10], [10, 5]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem.
  ctx.strokeStyle = leafColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 26);
  ctx.lineTo(cx, cy + 26 - 14 * stage);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx - 4, cy + 14, 14, -0.7, leafColor);
    leaf(ctx, cx + 4, cy + 14, 14, 0.7, leafColor);
    return;
  }
  if (stage === 2) {
    leaf(ctx, cx - 8, cy + 8, 18, -0.9, leafColor);
    leaf(ctx, cx + 8, cy + 8, 18, 0.9, leafColor);
    leaf(ctx, cx, cy + 2, 20, 0, leafColor);
    return;
  }
  // Bush stages 3 and 4.
  const bushR = stage === 4 ? 30 : 26;
  ctx.fillStyle = leafColor;
  for (const [dx, dy, r] of [[-14, 6, 13], [14, 6, 13], [0, -6, 15], [-8, -12, 11], [9, -11, 11]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    ctx.fillStyle = fruitColor;
    const fruits = plant.id === 'pumpkin'
      ? [[0, 14, 13]]
      : plant.id === 'corn'
        ? [[-8, 0, 7], [8, 2, 7]]
        : [[-14, 8, 6], [12, 4, 6], [0, -12, 6], [4, 12, 5]];
    for (const [dx, dy, r] of fruits) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, cy + dy - 2, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fruitColor;
    }
    // Ripe glow ring.
    ctx.strokeStyle = 'rgba(255, 235, 120, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, bushR + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawWeed(ctx, cx, cy) {
  ctx.strokeStyle = '#2d5a27';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 7, cy + 24);
    ctx.quadraticCurveTo(cx + i * 9, cy - 4, cx + i * 12, cy - 14 - Math.abs(i) * 2);
    ctx.stroke();
  }
}

function drawPest(ctx, kind, cx, cy) {
  if (kind === 'aphid') {
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx - 4, cy + 4); ctx.lineTo(cx - 8 * s, cy + 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 4, cy + 4); ctx.lineTo(cx + 8 * s, cy + 10); ctx.stroke();
    }
  } else if (kind === 'snail') {
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#a1887f';
    ctx.fillRect(cx - 12, cy + 4, 24, 5);
  } else if (kind === 'crow') {
    ctx.fillStyle = '#212121';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 10, cy - 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.moveTo(cx + 15, cy - 9);
    ctx.lineTo(cx + 23, cy - 6);
    ctx.lineTo(cx + 15, cy - 5);
    ctx.closePath();
    ctx.fill();
  }
}

function drawScarecrow(ctx, x, y) {
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x, y + 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 18, y - 20); ctx.lineTo(x + 18, y - 20); ctx.stroke();
  ctx.fillStyle = '#e07a3f';
  ctx.beginPath(); ctx.arc(x, y - 38, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c230';
  ctx.beginPath(); ctx.moveTo(x - 14, y - 42); ctx.lineTo(x + 14, y - 42); ctx.lineTo(x, y - 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(x - 16, y - 26, 32, 22);
}

function drawWateringCan(ctx, x, y) {
  ctx.fillStyle = '#3d8bfd';
  rr(ctx, x - 12, y - 8, 26, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#2b5ea7';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 12, y - 2); ctx.lineTo(x + 26, y - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 12, y - 4); ctx.quadraticCurveTo(x - 24, y - 10, x - 18, y - 18); ctx.stroke();
  ctx.fillStyle = '#7db8ff';
  for (const [dx, dy] of [[28, -6], [32, 0], [26, 4]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  // Grass background with a subtle checker of mown strips.
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = COLORS.grassDark;
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) ctx.fillRect(0, 54 + i * 95, CANVAS_W, 47);
  }
  drawHUD(ctx, state);
  drawSidebar(ctx, state);
  drawGarden(ctx, state);
  drawRightPanel(ctx, state);
  drawBottom(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.clockMin >= 20 * 60 || state.clockMin < 6 * 60 + 30) drawNight(ctx, state);
  if (state.title) drawTitle(ctx, state);
}

function drawHUD(ctx, state) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, HUD_H - 2, CANVAS_W, 2);
  text(ctx, 'Bloomkeeper', 16, 36, '700 28px Georgia, serif', COLORS.ink);
  text(ctx, `Coins ${state.coins}`, 250, 34, '700 20px system-ui, sans-serif', '#8a6d1f');
  text(ctx, `Day ${state.day} · ${seasonOf(state.day)} ${dayInSeason(state.day)}/${SEASON_DAYS}`, 420, 34, '700 20px system-ui, sans-serif', COLORS.ink);
  text(ctx, fmtClock(state.clockMin), 640, 34, '700 20px system-ui, sans-serif', COLORS.ink);
  text(ctx, `Level ${state.level}`, 740, 34, '700 18px system-ui, sans-serif', COLORS.accent);
  // XP bar.
  const xpFrac = levelProgress(state);
  ctx.fillStyle = '#e0d5bd';
  rr(ctx, 830, 20, 130, 14, 7);
  ctx.fill();
  ctx.fillStyle = COLORS.accent;
  rr(ctx, 830, 20, Math.max(14, 130 * xpFrac), 14, 7);
  ctx.fill();
  text(ctx, `${state.xp} XP`, 830, 52, '11px system-ui, sans-serif', COLORS.muted);
  // Buttons.
  const b = LAYOUT;
  ctx.fillStyle = COLORS.accent;
  rr(ctx, b.shopBtn.x, b.shopBtn.y, b.shopBtn.w, b.shopBtn.h, 8);
  ctx.fill();
  text(ctx, 'Shop (Q)', b.shopBtn.x + 52, b.shopBtn.y + 25, '700 16px system-ui, sans-serif', '#fff', 'center');
  ctx.fillStyle = COLORS.gold;
  rr(ctx, b.endDayBtn.x, b.endDayBtn.y, b.endDayBtn.w, b.endDayBtn.h, 8);
  ctx.fill();
  text(ctx, 'End Day (N)', b.endDayBtn.x + 55, b.endDayBtn.y + 25, '700 16px system-ui, sans-serif', '#2b2118', 'center');
  ctx.fillStyle = '#e0d5bd';
  rr(ctx, b.soundBtn.x, b.soundBtn.y, b.soundBtn.w, b.soundBtn.h, 8);
  ctx.fill();
  text(ctx, state.muted ? 'X' : 'S', b.soundBtn.x + 16, b.soundBtn.y + 25, '700 16px system-ui, sans-serif', COLORS.ink, 'center');
}

function drawSidebar(ctx, state) {
  const { toolsX, toolsY, toolW, toolH, toolGap, seedsY, seedH, seedGap } = LAYOUT;
  text(ctx, 'TOOLS — click, or keys 1–5', toolsX, toolsY - 6, '700 12px system-ui, sans-serif', '#fff');
  TOOLS.forEach((t, i) => {
    const y = toolsY + i * (toolH + toolGap);
    const sel = state.selectedTool === t.id;
    ctx.fillStyle = sel ? '#fff' : 'rgba(255,255,255,0.85)';
    rr(ctx, toolsX, y, toolW, toolH, 8);
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 3;
      rr(ctx, toolsX, y, toolW, toolH, 8);
      ctx.stroke();
    }
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(toolsX + 18, y + 17, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${t.key} · ${t.name}`, toolsX + 32, y + 22, '700 14px system-ui, sans-serif', COLORS.ink);
  });
  text(ctx, 'SEEDS — click to plant', toolsX, seedsY - 6, '700 12px system-ui, sans-serif', '#fff');
  PLANTS.forEach((p, i) => {
    const y = seedsY + i * (seedH + seedGap);
    const locked = state.level < p.unlockLevel;
    const sel = state.selectedSeed === p.id;
    ctx.fillStyle = locked ? 'rgba(253,246,227,0.55)' : sel ? '#fff' : 'rgba(253,246,227,0.92)';
    rr(ctx, toolsX, y, toolW, seedH, 8);
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 3;
      rr(ctx, toolsX, y, toolW, seedH, 8);
      ctx.stroke();
    }
    ctx.fillStyle = p.fruit;
    ctx.beginPath();
    ctx.arc(toolsX + 16, y + 16, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, locked ? `${p.name} · Lv${p.unlockLevel}` : p.name, toolsX + 30, y + 20, '700 14px system-ui, sans-serif', locked ? COLORS.muted : COLORS.ink);
    text(ctx, `${p.growDays}d · ${p.seedPrice}c seed · sells ${p.sellPrice}c`, toolsX + 30, y + 37, '12px system-ui, sans-serif', COLORS.muted);
    text(ctx, `x${state.seeds[p.id] || 0}`, toolsX + toolW - 10, y + 20, '700 14px system-ui, sans-serif', COLORS.ink, 'right');
  });
  // Watering can in hand indicator.
  text(ctx, state.selectedTool === 'water' ? 'Watering can in hand' : '', toolsX, seedsY + PLANTS.length * (seedH + seedGap) + 16, '12px system-ui, sans-serif', '#fff');
}

function drawGarden(ctx, state) {
  // Fence around the beds.
  ctx.fillStyle = '#8d6e63';
  rr(ctx, GARDEN_X - 10, GARDEN_Y - 10, COLS * (PLOT + GAP) - GAP + 20, ROWS * (PLOT + GAP) - GAP + 20, 12);
  ctx.fill();
  state.plots.forEach((p, i) => {
    const r = plotRect(i);
    const hover = state.hover === i;
    ctx.fillStyle = p.watered ? COLORS.soilWet : COLORS.soil;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (p.tilled) {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + f * 22);
        ctx.lineTo(r.x + r.w - 8, r.y + f * 22);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.arc(r.x + 20, r.y + 22, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r.x + 68, r.y + 66, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    if (p.crop) {
      const plant = plantById(p.crop);
      const wilted = p.health < 40;
      drawPlant(ctx, plant, growthStage(p.progress), cx, cy + 6, p.health, wilted);
      if (p.health <= 0) {
        text(ctx, 'DEAD', cx, r.y + 20, '700 13px system-ui, sans-serif', '#ff8a80', 'center');
      } else if (p.progress >= 1) {
        text(ctx, 'RIPE!', cx, r.y + 18, '700 13px system-ui, sans-serif', '#ffe978', 'center');
      }
      // Health bar for hurt crops.
      if (p.health < 100 && p.health > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(r.x + 10, r.y + r.h - 10, r.w - 20, 5);
        ctx.fillStyle = p.health < 40 ? COLORS.danger : COLORS.gold;
        ctx.fillRect(r.x + 10, r.y + r.h - 10, (r.w - 20) * (p.health / 100), 5);
      }
    }
    if (p.weed) drawWeed(ctx, cx, cy + 6);
    if (p.watered) {
      ctx.fillStyle = '#7db8ff';
      for (const [dx, dy] of [[-28, -28], [28, -26], [0, -30]]) {
        ctx.beginPath();
        ctx.arc(r.x + 46 + dx, r.y + 46 + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const pest = pestOnPlot(state.pests, i);
    if (pest) drawPest(ctx, pest.kind, cx + 26, cy - 24);
    if (hover) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
  });
  if (state.upgrades.scarecrow) drawScarecrow(ctx, GARDEN_X - 4, GARDEN_Y + 40);
  if (state.upgrades.sprinkler) {
    ctx.fillStyle = '#9e9e9e';
    ctx.beginPath();
    ctx.arc(GARDEN_X + COLS * (PLOT + GAP) - GAP + 2, GARDEN_Y + 30, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRightPanel(ctx, state) {
  const x = LAYOUT.rightX;
  const w = LAYOUT.rightW;
  // Season calendar: 28 days, 7 per season.
  text(ctx, 'SEASON CALENDAR', x, LAYOUT.calY - 6, '700 12px system-ui, sans-serif', '#fff');
  ctx.fillStyle = COLORS.panel;
  rr(ctx, x, LAYOUT.calY, w, 118, 10);
  ctx.fill();
  for (let s = 0; s < 4; s++) {
    const sx = x + 10 + s * 66;
    text(ctx, SEASONS[s].slice(0, 3), sx + 28, LAYOUT.calY + 16, '700 11px system-ui, sans-serif', SEASON_COLORS[SEASONS[s]], 'center');
    for (let d = 0; d < SEASON_DAYS; d++) {
      const day = s * SEASON_DAYS + d + 1;
      const cx = sx + (d % 4) * 15;
      const cy = LAYOUT.calY + 24 + Math.floor(d / 4) * 16;
      const isToday = day === state.day;
      ctx.fillStyle = isToday ? COLORS.gold : (day < state.day ? '#b8ab8d' : '#e8dfc8');
      ctx.beginPath();
      ctx.arc(cx + 7, cy + 5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
  text(ctx, `Year 1 · Day ${state.day} of 28`, x + 10, LAYOUT.calY + 108, '12px system-ui, sans-serif', COLORS.muted);
  // Weather + harvest inventory.
  const wy = 210;
  text(ctx, `Weather: ${state.weather} — ${state.weather === 'Rainy' ? 'rain waters the beds' : state.weather === 'Cloudy' ? 'slow sun, steady growth' : 'sunny, water daily'}`, x, wy, '12px system-ui, sans-serif', '#fff');
  text(ctx, 'HARVEST BASKET', x, wy + 22, '700 12px system-ui, sans-serif', '#fff');
  ctx.fillStyle = COLORS.panel;
  rr(ctx, x, wy + 30, w, 92, 10);
  ctx.fill();
  const items = PLANTS.filter((p) => (state.harvest[p.id] || 0) > 0);
  if (items.length === 0) {
    text(ctx, 'Empty — harvest ripe crops (Basket, key 5).', x + 10, wy + 58, '12px system-ui, sans-serif', COLORS.muted);
  } else {
    items.slice(0, 4).forEach((p, i) => {
      text(ctx, `${p.name} x${state.harvest[p.id]}`, x + 10, wy + 56 + i * 18, '13px system-ui, sans-serif', COLORS.ink);
      text(ctx, `${p.sellPrice}c each`, x + w - 10, wy + 56 + i * 18, '13px system-ui, sans-serif', COLORS.muted, 'right');
    });
  }
  // Achievements.
  const ay = 350;
  text(ctx, `ACHIEVEMENTS ${Object.keys(state.achievements).length}/${ACHIEVEMENTS.length}`, x, ay, '700 12px system-ui, sans-serif', '#fff');
  ctx.fillStyle = COLORS.panel;
  rr(ctx, x, ay + 8, w, 190, 10);
  ctx.fill();
  ACHIEVEMENTS.forEach((a, i) => {
    const got = !!state.achievements[a.id];
    text(ctx, got ? '✓' : '·', x + 12, ay + 30 + i * 22, '700 14px system-ui, sans-serif', got ? COLORS.accent : COLORS.muted);
    text(ctx, a.name, x + 30, ay + 30 + i * 22, '13px system-ui, sans-serif', got ? COLORS.ink : COLORS.muted);
  });
  // Upgrades owned.
  const uy = 566;
  const owned = Object.keys(SHOP_ITEMS).filter((k) => state.upgrades[k]);
  text(ctx, owned.length ? `Upgrades: ${owned.map((k) => SHOP_ITEMS[k].name).join(', ')}` : 'Upgrades: none yet — visit the Shop.', x, uy, '12px system-ui, sans-serif', '#fff');
  text(ctx, `Ripe now: ${countRipe(state.plots)} · Weeds: ${countWeeds(state.plots)} · Pests: ${state.pests.length}`, x, uy + 20, '12px system-ui, sans-serif', '#fff');
}

function drawBottom(ctx, state) {
  const { logX, logY, logW, logH } = LAYOUT;
  ctx.fillStyle = COLORS.panel;
  rr(ctx, logX, logY, logW, logH, 10);
  ctx.fill();
  text(ctx, 'GARDEN LOG', logX + 14, logY + 24, '700 13px system-ui, sans-serif', COLORS.ink);
  const lines = state.log.slice(-7);
  lines.forEach((l, i) => {
    text(ctx, l, logX + 14, logY + 48 + i * 20, '13px system-ui, sans-serif', COLORS.muted);
  });
  const y = logY + logH - 52;
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(logX + 14, y, logW - 28, 1);
  const nextUnlock = PLANTS.find((p) => state.level < p.unlockLevel);
  text(ctx, nextUnlock
    ? `Next unlock: ${nextUnlock.name} at level ${nextUnlock.unlockLevel} — keep planting and selling.`
    : 'All crops unlocked — master gardener!', logX + 14, y + 22, '700 13px system-ui, sans-serif', COLORS.accent);
  text(ctx, `Harvested ${state.stats.harvested} · Earned ${state.stats.earned}c · Pests shooed ${state.stats.pestsShooed} · Weeds pulled ${state.stats.weedsPulled}`, logX + 14, y + 44, '12px system-ui, sans-serif', COLORS.muted);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 20, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 560;
  const h = 600;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = COLORS.panel;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  text(ctx, 'Seed & Supply Shop', x + 24, y + 40, '700 26px Georgia, serif', COLORS.ink);
  text(ctx, `Your coins: ${state.coins}`, x + w - 24, y + 40, '700 18px system-ui, sans-serif', '#8a6d1f', 'right');
  let yy = y + 70;
  PLANTS.forEach((p) => {
    const locked = state.level < p.unlockLevel;
    text(ctx, `${p.name} — ${p.blurb}`, x + 24, yy + 16, '14px system-ui, sans-serif', locked ? COLORS.muted : COLORS.ink);
    text(ctx, locked ? `Lv${p.unlockLevel}` : `${p.seedPrice}c · own x${state.seeds[p.id] || 0}`, x + w - 130, yy + 16, '13px system-ui, sans-serif', COLORS.muted, 'right');
    if (!locked) {
      ctx.fillStyle = COLORS.accent;
      rr(ctx, x + w - 118, yy + 24, 96, 26, 6);
      ctx.fill();
      text(ctx, `Buy 1`, x + w - 70, yy + 42, '700 13px system-ui, sans-serif', '#fff', 'center');
    }
    yy += 40;
  });
  yy += 8;
  text(ctx, 'Upgrades', x + 24, yy + 16, '700 16px Georgia, serif', COLORS.ink);
  yy += 30;
  for (const key of Object.keys(SHOP_ITEMS)) {
    const item = SHOP_ITEMS[key];
    const owned = state.upgrades[key];
    text(ctx, `${item.name} — ${item.desc}`, x + 24, yy + 16, '14px system-ui, sans-serif', owned ? COLORS.muted : COLORS.ink);
    if (!owned) {
      ctx.fillStyle = COLORS.gold;
      rr(ctx, x + w - 118, yy - 2, 96, 26, 6);
      ctx.fill();
      text(ctx, `${item.price}c`, x + w - 70, yy + 16, '700 13px system-ui, sans-serif', '#2b2118', 'center');
    } else {
      text(ctx, 'Owned', x + w - 70, yy + 16, '700 13px system-ui, sans-serif', COLORS.accent, 'center');
    }
    yy += 34;
  }
  yy += 10;
  ctx.fillStyle = COLORS.accent;
  rr(ctx, x + 24, yy, 200, 34, 8);
  ctx.fill();
  text(ctx, 'Sell All Harvest', x + 124, yy + 23, '700 15px system-ui, sans-serif', '#fff', 'center');
  ctx.fillStyle = '#e0d5bd';
  rr(ctx, x + w - 124, yy, 100, 34, 8);
  ctx.fill();
  text(ctx, 'Close (Q)', x + w - 74, yy + 23, '700 15px system-ui, sans-serif', COLORS.ink, 'center');
}

function drawNight(ctx, state) {
  ctx.fillStyle = COLORS.night;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#f2e6b8';
  ctx.beginPath();
  ctx.arc(1180, 90, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9c98a';
  ctx.beginPath();
  ctx.arc(1172, 84, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1188, 96, 4, 0, Math.PI * 2);
  ctx.fill();
  // Fireflies, deterministic positions from the day number.
  for (let i = 0; i < 14; i++) {
    const fx = 240 + ((i * 137 + state.day * 53) % 720);
    const fy = 120 + ((i * 89 + state.day * 31) % 380);
    ctx.fillStyle = `rgba(220, 255, 120, ${0.4 + 0.4 * Math.sin(i * 2.1 + state.clockMin / 30)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'Night — the garden rests. Press N to start a new day.', 640, 780, '700 15px system-ui, sans-serif', '#fff', 'center');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20, 40, 24, 0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, 'Bloomkeeper', 640, 220, '700 84px Georgia, serif', '#fdf6e3', 'center');
  text(ctx, 'A garden that pays you back — plant, water, chase pests, harvest, sell.', 640, 270, '20px system-ui, sans-serif', '#e8dfc8', 'center');
  text(ctx, '8 crops · 4 seasons · weeds, aphids, snails and crows · shop, levels, achievements', 640, 302, '16px system-ui, sans-serif', '#c9b68a', 'center');
  ctx.fillStyle = COLORS.gold;
  rr(ctx, 490, 340, 300, 56, 12);
  ctx.fill();
  text(ctx, 'Click to start gardening', 640, 376, '700 20px system-ui, sans-serif', '#2b2118', 'center');
  text(ctx, 'Mouse: click beds to till, plant, water and harvest · Keys 1–5 tools · Q shop · N end day', 640, 440, '15px system-ui, sans-serif', '#e8dfc8', 'center');
  text(ctx, 'Water every day or crops stop growing. Two dry days and they wilt. Ripeness pays —', 640, 470, '15px system-ui, sans-serif', '#e8dfc8', 'center');
  text(ctx, 'but crows steal ripe fruit if no scarecrow watches the beds.', 640, 494, '15px system-ui, sans-serif', '#e8dfc8', 'center');
}

// --- Hit testing: returns an action object or null. ---
export function hitTest(state, x, y) {
  const b = LAYOUT;
  if (x >= b.shopBtn.x && x <= b.shopBtn.x + b.shopBtn.w && y >= b.shopBtn.y && y <= b.shopBtn.y + b.shopBtn.h) {
    return { kind: 'toggleShop' };
  }
  if (x >= b.endDayBtn.x && x <= b.endDayBtn.x + b.endDayBtn.w && y >= b.endDayBtn.y && y <= b.endDayBtn.y + b.endDayBtn.h) {
    return { kind: 'endDay' };
  }
  if (x >= b.soundBtn.x && x <= b.soundBtn.x + b.soundBtn.w && y >= b.soundBtn.y && y <= b.soundBtn.y + b.soundBtn.h) {
    return { kind: 'toggleSound' };
  }
  if (state.shopOpen) return hitShop(state, x, y);
  if (state.title) return { kind: 'start' };
  // Tools.
  for (let i = 0; i < TOOLS.length; i++) {
    const ty = b.toolsY + i * (b.toolH + b.toolGap);
    if (x >= b.toolsX && x <= b.toolsX + b.toolW && y >= ty && y <= ty + b.toolH) {
      return { kind: 'tool', tool: TOOLS[i].id };
    }
  }
  // Seeds.
  for (let i = 0; i < PLANTS.length; i++) {
    const sy = b.seedsY + i * (b.seedH + b.seedGap);
    if (x >= b.toolsX && x <= b.toolsX + b.toolW && y >= sy && y <= sy + b.seedH) {
      return { kind: 'seed', plant: PLANTS[i].id };
    }
  }
  // Garden plots.
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return { kind: 'plot', index: i };
    }
  }
  return null;
}

function hitShop(state, x, y) {
  const w = 560;
  const h = 600;
  const sx = (CANVAS_W - w) / 2;
  const sy = (CANVAS_H - h) / 2;
  let yy = sy + 70;
  for (const p of PLANTS) {
    if (state.level >= p.unlockLevel && x >= sx + w - 118 && x <= sx + w - 22 && y >= yy + 24 && y <= yy + 50) {
      return { kind: 'buySeed', plant: p.id };
    }
    yy += 40;
  }
  yy += 8 + 30;
  for (const key of Object.keys(SHOP_ITEMS)) {
    if (!state.upgrades[key] && x >= sx + w - 118 && x <= sx + w - 22 && y >= yy - 2 && y <= yy + 24) {
      return { kind: 'buyUpgrade', item: key };
    }
    yy += 34;
  }
  yy += 10;
  if (x >= sx + 24 && x <= sx + 224 && y >= yy && y <= yy + 34) return { kind: 'sellAll' };
  if (x >= sx + w - 124 && x <= sx + w - 24 && y >= yy && y <= yy + 34) return { kind: 'toggleShop' };
  return { kind: 'shopBackground' };
}
