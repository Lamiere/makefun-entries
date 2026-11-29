// The block atlas: every tile is drawn here, at 16x16 pixels, into one canvas. No image files and
// no network: the island's whole look is painted by this file at load time.

export const ATLAS = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WOOD_SIDE: 5,
  WOOD_TOP: 6,
  LEAVES: 7,
  WATER: 8,
  TIDEGLASS: 9,
  SUNSTONE: 10,
  BASALT: 11,
  ORE: 12,
};

export const TILE = 16;
const COLS = 5;
const ROWS = 3;

/** A deterministic little noise source so the atlas is identical on every load. */
function speck(seed) {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return ((a >>> 8) & 0xffff) / 65536;
  };
}

/** Run `painter` clipped to one tile's 16x16 square of the atlas. */
function paintTile(ctx, index, painter) {
  const ox = (index % COLS) * TILE;
  const oy = Math.floor(index / COLS) * TILE;
  ctx.save();
  ctx.translate(ox, oy);
  // Clear the tile first, so repainting an atlas never leaves the previous pass showing through.
  ctx.clearRect(0, 0, TILE, TILE);
  ctx.beginPath();
  ctx.rect(0, 0, TILE, TILE);
  ctx.clip();
  painter(ctx, speck(index * 7919 + 13));
  ctx.restore();
}

function noiseFill(ctx, rand, base, spread, alpha = 1) {
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const t = (rand() - 0.5) * spread;
      const shade = Math.max(0, Math.min(255, Math.round(base + t)));
      ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function mix(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

function blotches(ctx, rand, count, color, minSize, maxSize) {
  for (let i = 0; i < count; i++) {
    const w = Math.floor(minSize + rand() * (maxSize - minSize + 1));
    const h = Math.floor(minSize + rand() * (maxSize - minSize + 1));
    const x = Math.floor(rand() * (TILE - w));
    const y = Math.floor(rand() * (TILE - h));
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
}

function drawStatics(ctx, index) {
  if (index === ATLAS.GRASS_TOP) {
    ctx.fillStyle = '#4b9a3f';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(31);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = rand() > 0.55 ? '#5cb84c' : '#3d8234';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  } else if (index === ATLAS.GRASS_SIDE) {
    ctx.fillStyle = '#7a5334';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(47);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#8a5f3c' : '#684527';
      ctx.fillRect(Math.floor(rand() * 16), 3 + Math.floor(rand() * 13), 1, 1);
    }
    ctx.fillStyle = '#4b9a3f';
    ctx.fillRect(0, 0, TILE, 3);
    for (let x = 0; x < TILE; x++) {
      const drip = rand() > 0.62 ? 1 : 0;
      ctx.fillStyle = drip ? '#3d8234' : '#4b9a3f';
      ctx.fillRect(x, 3, 1, drip);
    }
  } else if (index === ATLAS.DIRT) {
    ctx.fillStyle = '#7a5334';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(53);
    blotches(ctx, rand, 26, '#684527', 1, 2);
    blotches(ctx, rand, 14, '#8f6440', 1, 2);
  } else if (index === ATLAS.STONE) {
    ctx.fillStyle = '#8b93a1';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(61);
    blotches(ctx, rand, 22, '#7a828f', 1, 3);
    blotches(ctx, rand, 12, '#9aa3b0', 1, 2);
    ctx.fillStyle = '#6d7480';
    ctx.fillRect(4, 9, 4, 1);
    ctx.fillRect(10, 4, 1, 4);
  } else if (index === ATLAS.SAND) {
    ctx.fillStyle = '#e8d69b';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(71);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#f3e4b2' : '#d6c184';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  } else if (index === ATLAS.WOOD_SIDE) {
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(83);
    for (let x = 0; x < TILE; x++) {
      if (x % 4 === 0) {
        ctx.fillStyle = '#523620';
        ctx.fillRect(x, 0, 1, TILE);
      } else if (rand() > 0.6) {
        ctx.fillStyle = '#7d5836';
        ctx.fillRect(x, Math.floor(rand() * 8), 1, 4 + Math.floor(rand() * 6));
      }
    }
  } else if (index === ATLAS.WOOD_TOP) {
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(0, 0, TILE, TILE);
    ctx.strokeStyle = '#6b4a2c';
    ctx.lineWidth = 1;
    for (let r = 2; r <= 7; r += 2) {
      ctx.beginPath();
      ctx.arc(8, 8, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#523620';
    ctx.fillRect(7, 7, 2, 2);
  } else if (index === ATLAS.LEAVES) {
    ctx.fillStyle = '#2f6b34';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(97);
    for (let i = 0; i < 90; i++) {
      const c = rand();
      ctx.fillStyle = c > 0.72 ? '#3f8a45' : c > 0.42 ? '#275a2c' : '#347739';
      const s = c > 0.94 ? 2 : 1;
      ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 15), s, s);
    }
    ctx.fillStyle = '#1f4a24';
    ctx.fillRect(2, 11, 2, 2);
    ctx.fillRect(12, 3, 2, 1);
  } else if (index === ATLAS.WATER) {
    ctx.fillStyle = '#2f88b8';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(101);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = '#4aa6d6';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 2 + Math.floor(rand() * 3), 1);
    }
  } else if (index === ATLAS.TIDEGLASS) {
    ctx.fillStyle = '#3f9aa6';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(107);
    for (let i = 0; i < 10; i++) {
      const x = Math.floor(rand() * 13);
      const y = Math.floor(rand() * 13);
      const s = 3 + Math.floor(rand() * 2);
      ctx.fillStyle = rand() > 0.5 ? '#7ff3e0' : '#a9fff0';
      ctx.beginPath();
      ctx.moveTo(x, y + s);
      ctx.lineTo(x + s * 0.5, y);
      ctx.lineTo(x + s, y + s * 0.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(200,255,250,0.75)';
    ctx.fillRect(2, 2, 3, 1);
    ctx.fillRect(11, 12, 2, 1);
  } else if (index === ATLAS.SUNSTONE) {
    ctx.fillStyle = '#b8862e';
    ctx.fillRect(0, 0, TILE, TILE);
    ctx.fillStyle = '#e6af45';
    ctx.fillRect(1, 1, 14, 14);
    const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
    g.addColorStop(0, '#fff6c6');
    g.addColorStop(0.5, '#ffd166');
    g.addColorStop(1, '#d99a20');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(8, 8, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8d8';
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = 'rgba(120,70,10,0.5)';
    ctx.fillRect(3, 12, 10, 1);
  } else if (index === ATLAS.BASALT) {
    ctx.fillStyle = '#3c4152';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(113);
    blotches(ctx, rand, 20, '#2e3342', 1, 3);
    blotches(ctx, rand, 10, '#4c5266', 1, 2);
    ctx.fillStyle = '#232838';
    ctx.fillRect(0, 6, 16, 1);
  } else if (index === ATLAS.ORE) {
    ctx.fillStyle = '#8b93a1';
    ctx.fillRect(0, 0, TILE, TILE);
    const rand = speck(127);
    blotches(ctx, rand, 18, '#7a828f', 1, 3);
    for (let i = 0; i < 5; i++) {
      const x = 1 + Math.floor(rand() * 12);
      const y = 1 + Math.floor(rand() * 12);
      ctx.fillStyle = '#6ee6d2';
      ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#b6fff4';
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** Build the atlas as a canvas, tile index = row-major in a COLS x ROWS grid. */
export function buildAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = COLS * TILE;
  canvas.height = ROWS * TILE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (const index of Object.values(ATLAS)) {
    paintTile(ctx, index, (tileCtx) => drawStatics(tileCtx, index));
  }
  return canvas;
}

/** Draw one tile into a small square canvas, for the hotbar's block icons. */
export function tileCanvas(atlas, tile, px = 42) {
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const ox = (tile % COLS) * TILE;
  const oy = Math.floor(tile / COLS) * TILE;
  ctx.drawImage(atlas, ox, oy, TILE, TILE, 0, 0, px, px);
  // A soft inner shadow so the icons read as blocks, not flat squares.
  const g = ctx.createLinearGradient(0, 0, 0, px);
  g.addColorStop(0, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, px, px);
  return canvas;
}

export { COLS as ATLAS_COLS, ROWS as ATLAS_ROWS, mix as mixColor };