/* Dua Dermaga — panels: layout geometry, backdrop, 48 big shapes, tide. */
(function (global) {
  'use strict';
  var DD = global.DD = global.DD || {};
  var C = DD.CONFIG;

  var L = {
    W: 1280, H: 900,
    headerH: 104,
    panelY: 112,
    leftX: 36,
    rightX: 684,
    footerY: 764
  };
  L.panelRect = function (panel) {
    return { x: panel === 'left' ? L.leftX : L.rightX, y: L.panelY, w: C.PANEL_W, h: C.PANEL_H };
  };
  L.toCanvas = function (panel, x, y) {
    var r = L.panelRect(panel);
    return { x: r.x + x, y: r.y + y };
  };
  L.panelAt = function (cx, cy) {
    var sides = ['left', 'right'];
    for (var i = 0; i < 2; i++) {
      var r = L.panelRect(sides[i]);
      if (cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h) {
        return { panel: sides[i], x: cx - r.x, y: cy - r.y };
      }
    }
    return null;
  };
  // Footer buttons (right side), shared by hud drawing + hit test.
  L.BUTTONS = [
    { id: 'hint', label: 'Hint', x: 872, y: 806, w: 92, h: 40 },
    { id: 'scenes', label: 'Scenes', x: 972, y: 806, w: 92, h: 40 },
    { id: 'restart', label: 'Restart', x: 1072, y: 806, w: 92, h: 40 },
    { id: 'next', label: 'Next', x: 1172, y: 806, w: 72, h: 40 }
  ];
  L.buttonAt = function (cx, cy, run) {
    if (!run || run.screen !== 'hunt') return null;
    for (var i = 0; i < L.BUTTONS.length; i++) {
      var b = L.BUTTONS[i];
      if (cx >= b.x && cx < b.x + b.w && cy >= b.y && cy < b.y + b.h) {
        if (b.id === 'next' && run.hunt.status !== 'win') return null;
        if (b.id === 'hint' && run.hunt.hintsLeft <= 0) return null;
        return b.id;
      }
    }
    return null;
  };
  // Scene picker: 12 setting rows x 12 tier columns.
  L.GRID = { x: 196, y: 150, tileW: 82, tileH: 46, gapX: 6, gapY: 6 };
  L.sceneTileRect = function (index) {
    var row = Math.floor(index / 12), col = index % 12;
    return {
      x: L.GRID.x + col * (L.GRID.tileW + L.GRID.gapX),
      y: L.GRID.y + row * (L.GRID.tileH + L.GRID.gapY),
      w: L.GRID.tileW, h: L.GRID.tileH
    };
  };
  L.sceneTileAt = function (cx, cy) {
    for (var i = 0; i < 144; i++) {
      var r = L.sceneTileRect(i);
      if (cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h) return i;
    }
    return null;
  };
  DD.Layout = L;

  function hsl(h, s, l, a) {
    return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
  }

  /* ---------- backdrop: identical on both panels ---------- */
  function drawBackdrop(ctx, scene, state) {
    var setting = DD.SETTINGS[scene.setting];
    var sun = state.sun;
    var top = hsl(setting.sky[0], 62, 16 + sun * 22);
    var mid = hsl(setting.sky[1], 78, 30 + sun * 26);
    var g = ctx.createLinearGradient(0, 0, 0, C.PANEL_H);
    g.addColorStop(0, top);
    g.addColorStop(0.55, mid);
    g.addColorStop(0.76, hsl(38, 85, 46 + sun * 18));
    g.addColorStop(1, hsl(setting.water, 55, 24));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, C.PANEL_W, C.PANEL_H);

    // stars fade as the sun rises
    var rng = DD.rng(scene.seed ^ 0x51ab);
    ctx.fillStyle = 'rgba(255,244,214,' + (0.75 * (1 - sun)).toFixed(3) + ')';
    for (var i = 0; i < 46; i++) {
      var sx = rng() * C.PANEL_W, sy = rng() * 250;
      ctx.fillRect(sx, sy, 2, 2);
    }
    // sun disc rising = the timer you can feel
    var sunX = scene.backdrop.sunX;
    var sunY = 470 - sun * (470 - C.SUN_TOP);
    var glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
    glow.addColorStop(0, 'hsla(44,100%,72%,0.85)');
    glow.addColorStop(1, 'hsla(44,100%,60%,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = hsl(46, 100, 74);
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hsl(40, 100, 62);
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();

    // far shore: hills + rooftops + masts (seeded, same both panels)
    var r2 = DD.rng(scene.seed ^ 0x9e37);
    ctx.fillStyle = hsl(setting.sky[0], 38, 20 + sun * 10);
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (var hx = 0; hx <= C.PANEL_W; hx += 56) {
      ctx.lineTo(hx, 402 + Math.sin(hx / 90 + scene.seed % 7) * 26 + r2() * 10);
    }
    ctx.lineTo(C.PANEL_W, 470); ctx.closePath(); ctx.fill();
    ctx.fillStyle = hsl(setting.sky[0], 30, 14 + sun * 8);
    for (var b = 0; b < 9; b++) {
      var bx = 18 + b * 62 + r2() * 18, bh = 34 + r2() * 44;
      ctx.fillRect(bx, 470 - bh, 40, bh);
      ctx.beginPath();
      ctx.moveTo(bx - 4, 470 - bh); ctx.lineTo(bx + 20, 470 - bh - 18); ctx.lineTo(bx + 44, 470 - bh);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'hsla(44,95%,66%,' + (0.85 - sun * 0.5).toFixed(3) + ')';
      ctx.fillRect(bx + 8, 470 - bh + 12, 7, 9);
      ctx.fillRect(bx + 24, 470 - bh + 12, 7, 9);
      ctx.fillStyle = hsl(setting.sky[0], 30, 14 + sun * 8);
    }
    // string lights across the harbour
    ctx.strokeStyle = 'rgba(20,16,10,0.55)';
    ctx.lineWidth = 2;
    for (var s = 0; s < 2; s++) {
      var y0 = 128 + s * 54;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.quadraticCurveTo(C.PANEL_W / 2, y0 + 52, C.PANEL_W, y0 - 8);
      ctx.stroke();
      for (var bulb = 0; bulb <= 14; bulb++) {
        var t = bulb / 14;
        var px = t * C.PANEL_W;
        var py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + 52) + t * t * (y0 - 8);
        ctx.fillStyle = 'hsla(' + (38 + (bulb % 3) * 14) + ',95%,' + (66 - sun * 14) + '%,0.95)';
        ctx.beginPath(); ctx.arc(px, py + 5, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // deck band
    ctx.fillStyle = hsl(26, 42, 24 + sun * 8);
    ctx.fillRect(0, 470, C.PANEL_W, 66);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (var px2 = 0; px2 < C.PANEL_W; px2 += 46) {
      ctx.beginPath(); ctx.moveTo(px2, 470); ctx.lineTo(px2 - 12, 536); ctx.stroke();
    }
    ctx.fillStyle = hsl(26, 48, 32 + sun * 8);
    ctx.fillRect(0, 470, C.PANEL_W, 7);
  }

  /* ---------- 48 big shapes ---------- */
  // Drawn in local space: origin centre, w/h = item size.
  function shapePath(ctx, shape, w, h, item) {
    var hw = w / 2, hh = h / 2;
    ctx.beginPath();
    switch (shape) {
      case 'sailboat': case 'market-boat': case 'ferry': case 'tugboat':
      case 'rowboat': case 'canoe': case 'raft':
        ctx.moveTo(-hw, hh * 0.25); ctx.lineTo(hw, hh * 0.25);
        ctx.lineTo(hw * 0.72, hh); ctx.lineTo(-hw * 0.72, hh); ctx.closePath();
        break;
      case 'hut': case 'kiosk': case 'warehouse': case 'hill-house':
        ctx.rect(-hw * 0.8, -hh * 0.1, w * 0.8, h * 0.6);
        break;
      case 'lighthouse-tower': case 'watchtower': case 'chimney':
      case 'lantern-post': case 'pier-post': case 'anchor-post':
      case 'mast': case 'signpost': case 'water-tank':
        ctx.rect(-hw * 0.34, -hh, w * 0.34, h);
        break;
      case 'palm': case 'windmill':
        ctx.rect(-hw * 0.09, -hh * 0.2, w * 0.09, h * 0.7);
        break;
      case 'umbrella': case 'tiled-roof':
        ctx.moveTo(-hw, hh * 0.3);
        ctx.quadraticCurveTo(0, -hh * 1.15, hw, hh * 0.3);
        ctx.quadraticCurveTo(hw * 0.5, hh * 0.05, 0, hh * 0.3);
        ctx.quadraticCurveTo(-hw * 0.5, hh * 0.05, -hw, hh * 0.3);
        ctx.closePath();
        break;
      case 'cloud': case 'balloon': case 'sky-lantern': case 'buoy':
      case 'net-float': case 'salt-sack':
        ctx.ellipse(0, 0, hw * 0.92, hh * 0.8, 0, 0, Math.PI * 2);
        break;
      case 'gull': case 'crane-bird': case 'kite':
        ctx.moveTo(-hw, 0);
        ctx.quadraticCurveTo(-hw * 0.4, -hh, 0, -hh * 0.25);
        ctx.quadraticCurveTo(hw * 0.4, -hh, hw, 0);
        ctx.quadraticCurveTo(hw * 0.4, hh * 0.45, 0, hh * 0.2);
        ctx.quadraticCurveTo(-hw * 0.4, hh * 0.45, -hw, 0);
        ctx.closePath();
        break;
      case 'bridge-arch':
        ctx.moveTo(-hw, hh);
        ctx.quadraticCurveTo(0, -hh * 1.3, hw, hh);
        ctx.lineTo(hw * 0.72, hh);
        ctx.quadraticCurveTo(0, -hh * 0.55, -hw * 0.72, hh);
        ctx.closePath();
        break;
      case 'harbour-crane':
        ctx.rect(-hw * 0.85, -hh, w * 0.16, h);
        break;
      case 'flag': case 'pennant':
        ctx.moveTo(-hw * 0.7, -hh);
        ctx.lineTo(hw, -hh * 0.55);
        ctx.lineTo(-hw * 0.7, -hh * 0.1);
        ctx.closePath();
        break;
      case 'bicycle': case 'cart':
        ctx.rect(-hw * 0.85, -hh * 0.55, w * 0.85, h * 0.5);
        break;
      default: // crates, barrels, baskets, racks, traps, pots, scales, stools
        ctx.rect(-hw * 0.82, -hh * 0.82, w * 0.82, h * 0.82);
        break;
    }
  }

  function shapeDetail(ctx, shape, w, h, item) {
    var hw = w / 2, hh = h / 2;
    var acc = hsl(item.accentHue, 72, 52);
    var dark = hsl(item.hue, 45, 24);
    ctx.lineWidth = Math.max(2, w * 0.045);
    ctx.strokeStyle = dark;
    if (shape === 'sailboat' || shape === 'market-boat' || shape === 'ferry') {
      ctx.beginPath(); ctx.moveTo(0, hh * 0.25); ctx.lineTo(0, -hh); ctx.stroke();
      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.moveTo(2, -hh); ctx.lineTo(hw * 0.78, hh * 0.18); ctx.lineTo(2, hh * 0.18);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = hsl(item.hue, 65, 72);
      ctx.beginPath();
      ctx.moveTo(-2, -hh * 0.82); ctx.lineTo(-hw * 0.6, hh * 0.18); ctx.lineTo(-2, hh * 0.18);
      ctx.closePath(); ctx.fill();
    } else if (shape === 'tugboat' || shape === 'ferry') {
      ctx.fillStyle = acc;
      ctx.fillRect(-hw * 0.45, -hh * 0.55, w * 0.45, h * 0.4);
      ctx.fillStyle = dark;
      ctx.fillRect(hw * 0.08, -hh, w * 0.14, h * 0.45);
    } else if (shape === 'hut' || shape === 'kiosk' || shape === 'warehouse' || shape === 'hill-house') {
      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.moveTo(-hw, -hh * 0.08); ctx.lineTo(0, -hh); ctx.lineTo(hw, -hh * 0.08);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(item.face * hw * 0.28 - w * 0.09, hh * 0.02, w * 0.18, h * 0.48);
      ctx.fillStyle = 'hsla(44,95%,68%,0.95)';
      ctx.fillRect(-item.face * hw * 0.55, hh * 0.08, w * 0.16, h * 0.18);
    } else if (shape === 'lighthouse-tower' || shape === 'watchtower') {
      ctx.fillStyle = acc;
      ctx.fillRect(-hw * 0.34, -hh * 0.45, w * 0.34, h * 0.2);
      ctx.fillRect(-hw * 0.34, hh * 0.15, w * 0.34, h * 0.2);
      ctx.fillStyle = 'hsla(46,100%,72%,0.95)';
      ctx.beginPath(); ctx.arc(0, -hh * 0.88, w * 0.16, 0, Math.PI * 2); ctx.fill();
    } else if (shape === 'lantern-post' || shape === 'sky-lantern') {
      ctx.fillStyle = 'hsla(42,100%,70%,0.98)';
      ctx.beginPath(); ctx.arc(0, -hh * 0.72, w * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = acc;
      ctx.beginPath(); ctx.arc(0, -hh * 0.72, w * 0.3, 0, Math.PI * 2); ctx.stroke();
    } else if (shape === 'palm') {
      ctx.strokeStyle = hsl(130, 45, 34);
      ctx.lineWidth = Math.max(3, w * 0.07);
      for (var f = 0; f < 6; f++) {
        var a = -Math.PI * 0.92 + f * (Math.PI * 0.85 / 5);
        ctx.beginPath();
        ctx.moveTo(0, -hh * 0.25);
        ctx.quadraticCurveTo(Math.cos(a) * hw * 0.8, -hh * 0.25 + Math.sin(a) * hh * 0.8,
          Math.cos(a) * hw * 1.05, -hh * 0.25 + Math.sin(a) * hh * 0.8 + hh * 0.34);
        ctx.stroke();
      }
    } else if (shape === 'windmill') {
      ctx.strokeStyle = acc;
      ctx.lineWidth = Math.max(3, w * 0.08);
      for (var bl = 0; bl < 4; bl++) {
        var ba = bl * Math.PI / 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(0, -hh * 0.45);
        ctx.lineTo(Math.cos(ba) * hw * 0.95, -hh * 0.45 + Math.sin(ba) * hh * 0.55);
        ctx.stroke();
      }
    } else if (shape === 'harbour-crane') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(3, w * 0.09);
      ctx.beginPath();
      ctx.moveTo(-hw * 0.77, -hh); ctx.lineTo(hw, -hh * 0.72);
      ctx.moveTo(hw * 0.62, -hh * 0.79); ctx.lineTo(hw * 0.62, hh * 0.1);
      ctx.stroke();
      ctx.fillStyle = acc;
      ctx.fillRect(hw * 0.45, hh * 0.1, w * 0.34, h * 0.3);
    } else if (shape === 'bicycle' || shape === 'cart') {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(-hw * 0.55, hh * 0.62, w * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hw * 0.55, hh * 0.62, w * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(-hw * 0.6, -hh * 0.95, w * 0.6, h * 0.42);
    } else if (shape === 'flag' || shape === 'pennant' || shape === 'signpost' || shape === 'mast') {
      ctx.strokeStyle = dark;
      ctx.beginPath(); ctx.moveTo(-hw * 0.7, hh); ctx.lineTo(-hw * 0.7, -hh); ctx.stroke();
    } else if (shape === 'umbrella') {
      ctx.strokeStyle = dark;
      ctx.beginPath(); ctx.moveTo(0, hh * 0.3); ctx.lineTo(0, hh); ctx.stroke();
    } else if (shape === 'gull' || shape === 'crane-bird') {
      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.moveTo(item.face * hw * 0.55, -hh * 0.3);
      ctx.lineTo(item.face * hw * 1.05, -hh * 0.08);
      ctx.lineTo(item.face * hw * 0.5, hh * 0.02);
      ctx.closePath(); ctx.fill();
    } else if (shape === 'crate-stack' || shape === 'fish-basket' || shape === 'barrel' ||
               shape === 'crab-trap' || shape === 'drying-rack' || shape === 'net-rack') {
      ctx.strokeStyle = acc;
      ctx.lineWidth = Math.max(2, w * 0.04);
      for (var sl = -1; sl <= 1; sl++) {
        ctx.beginPath();
        ctx.moveTo(-hw * 0.82, sl * hh * 0.42);
        ctx.lineTo(hw * 0.82, sl * hh * 0.42);
        ctx.stroke();
      }
    }
  }

  /* Fair-difference layers on every item: cast shadow, pattern weave,
     pip count, label tag, facing eye. */
  function itemLayers(ctx, item) {
    var w = item.w, h = item.h, hw = w / 2, hh = h / 2;
    // pattern weave band (4 weaves)
    ctx.save();
    shapePath(ctx, item.shape, w, h, item);
    ctx.clip();
    ctx.fillStyle = hsl(item.accentHue, 68, 46, 0.55);
    var bandY = hh * 0.28, bandH = h * 0.2;
    if (item.pattern === 0) {
      ctx.fillRect(-hw, bandY, w, bandH);
    } else if (item.pattern === 1) {
      for (var x = -hw; x < hw; x += 14) ctx.fillRect(x, bandY, 7, bandH);
    } else if (item.pattern === 2) {
      for (var d = 0; d < 7; d++) {
        ctx.beginPath();
        ctx.arc(-hw + (d + 0.5) * (w / 7), bandY + bandH / 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      for (var z = 0; z <= 6; z++) {
        var zx = -hw + z * (w / 6);
        var zy = bandY + (z % 2 ? bandH : 0);
        if (z === 0) ctx.moveTo(zx, zy); else ctx.lineTo(zx, zy);
      }
      ctx.lineTo(hw, bandY + bandH); ctx.lineTo(-hw, bandY + bandH);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // pip count marks
    ctx.fillStyle = 'rgba(255,248,230,0.95)';
    for (var p = 0; p < item.pips; p++) {
      ctx.beginPath();
      ctx.arc(-hw + 12 + p * 13, -hh + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // label tag (never mirrored: drawn after flip is undone by caller flag)
    if (item.label) {
      ctx.save();
      if (item.flip) ctx.scale(-1, 1);
      ctx.font = 'bold 15px system-ui, sans-serif';
      var tw = ctx.measureText(item.label).width + 12;
      ctx.fillStyle = 'rgba(24,20,14,0.88)';
      ctx.fillRect(hw - tw - 2, hh - 24, tw, 21);
      ctx.fillStyle = 'hsl(44,90%,76%)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(item.label, hw - tw / 2 - 2, hh - 13);
      ctx.restore();
    }
    // facing eye
    ctx.fillStyle = 'rgba(20,16,12,0.9)';
    ctx.beginPath();
    ctx.arc(item.face * hw * 0.42, -hh * 0.28, Math.max(3, w * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(item.face * hw * 0.42 + 1.5, -hh * 0.28 - 1.5, Math.max(1.2, w * 0.018), 0, Math.PI * 2);
    ctx.fill();
  }

  function drawItem(ctx, item, state) {
    if (item.hidden) return;
    var y = item.y;
    if (item.row === 'water') y -= state.tide * C.FLOAT_RISE;
    // cast shadow first (direction is a difference kind)
    if (item.shadow !== 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,14,20,0.34)';
      ctx.beginPath();
      ctx.ellipse(item.x + item.shadow * item.w * 0.42, y + item.h / 2 + 6,
        item.w * 0.52, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(item.x, y);
    if (item.rot) ctx.rotate(item.rot * Math.PI / 180);
    if (item.flip) ctx.scale(-1, 1);
    shapePath(ctx, item.shape, item.w, item.h, item);
    ctx.fillStyle = hsl(item.hue, 58, 46);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hsl(item.hue, 48, 22);
    ctx.stroke();
    shapeDetail(ctx, item.shape, item.w, item.h, item);
    itemLayers(ctx, item);
    ctx.restore();
  }

  /* ---------- one panel ---------- */
  function drawPanel(ctx, run, side, app) {
    var state = run.hunt;
    var scene = state.scene;
    var rect = L.panelRect(side);
    var shake = DD.Effects ? DD.Effects.shakeOffset(side, app.now) : 0;
    ctx.save();
    ctx.translate(rect.x + shake, rect.y);
    ctx.beginPath(); ctx.rect(0, 0, C.PANEL_W, C.PANEL_H); ctx.clip();

    drawBackdrop(ctx, scene, state);

    var items = DD.panelItems(state, side).slice();
    var rowOrder = { sky: 0, back: 1, deck: 2, water: 3 };
    items.sort(function (a, b) { return (rowOrder[a.row] - rowOrder[b.row]) || (a.y - b.y); });
    for (var i = 0; i < items.length; i++) drawItem(ctx, items[i], state);

    // rising tide: translucent water over the bottom rows, identical both panels
    var setting = DD.SETTINGS[scene.setting];
    var waterY = C.WATER_Y - state.tide * C.TIDE_RISE;
    var waveAmp = 3;
    if (state.waveAt && app.now - state.waveAt < C.WAVE_SECONDS * 1000) waveAmp = 11;
    ctx.fillStyle = hsl(setting.water, 62, 34, 0.52);
    ctx.beginPath();
    ctx.moveTo(0, C.PANEL_H);
    ctx.lineTo(0, waterY);
    for (var wx = 0; wx <= C.PANEL_W; wx += 28) {
      ctx.lineTo(wx, waterY + Math.sin(wx / 34 + app.now / 420) * waveAmp);
    }
    ctx.lineTo(C.PANEL_W, C.PANEL_H);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'hsla(190,85%,82%,0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (var wx2 = 0; wx2 <= C.PANEL_W; wx2 += 14) {
      var wy = waterY + Math.sin(wx2 / 34 + app.now / 420) * waveAmp;
      if (wx2 === 0) ctx.moveTo(wx2, wy); else ctx.lineTo(wx2, wy);
    }
    ctx.stroke();
    // tide gauge ticks on the inner edge
    ctx.fillStyle = 'rgba(255,248,230,0.85)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = side === 'left' ? 'right' : 'left';
    ctx.fillText('TIDE ' + Math.round(state.tide * 100) + '%',
      side === 'left' ? C.PANEL_W - 10 : 10, waterY - 10);

    // found markers on both panels
    for (var d = 0; d < state.diffs.length; d++) {
      if (!state.found[d]) continue;
      var diff = state.diffs[d];
      ctx.save();
      ctx.strokeStyle = 'hsl(46,100%,64%)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(diff.x, diff.y, diff.r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(24,20,10,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(diff.x, diff.y, diff.r + 4, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'hsl(46,100%,70%)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(diff.x - diff.r * 0.42, diff.y);
      ctx.lineTo(diff.x - diff.r * 0.12, diff.y + diff.r * 0.36);
      ctx.lineTo(diff.x + diff.r * 0.48, diff.y - diff.r * 0.4);
      ctx.stroke();
      ctx.restore();
    }
    // hint: shrinking dashed area circle, both panels
    if (state.hint) {
      var hr = DD.Hunt.hintRadius(state, app.now);
      if (hr > 0) {
        ctx.save();
        ctx.strokeStyle = 'hsla(160,90%,70%,0.95)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 9]);
        ctx.beginPath(); ctx.arc(state.hint.x, state.hint.y, hr, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    // hover ring + keyboard aim
    if (app.hover && app.hover.panel === side) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(app.hover.x, app.hover.y, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (app.aim && app.aim.visible && app.aim.panel === side) {
      ctx.save();
      ctx.strokeStyle = 'hsl(46,100%,70%)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(app.aim.x, app.aim.y, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(app.aim.x - 42, app.aim.y); ctx.lineTo(app.aim.x - 18, app.aim.y);
      ctx.moveTo(app.aim.x + 18, app.aim.y); ctx.lineTo(app.aim.x + 42, app.aim.y);
      ctx.moveTo(app.aim.x, app.aim.y - 42); ctx.lineTo(app.aim.x, app.aim.y - 18);
      ctx.moveTo(app.aim.x, app.aim.y + 18); ctx.lineTo(app.aim.x, app.aim.y + 42);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // frame + tab
    ctx.save();
    ctx.strokeStyle = 'hsl(36,55%,58%)';
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x, rect.y, C.PANEL_W, C.PANEL_H);
    ctx.fillStyle = 'hsl(28,45%,20%)';
    var tabW = 150;
    ctx.fillRect(rect.x + 14, rect.y - 1, tabW, 26);
    ctx.fillStyle = 'hsl(44,90%,78%)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(side === 'left' ? 'DERMAGA KIRI' : 'DERMAGA KANAN',
      rect.x + 14 + tabW / 2, rect.y + 13);
    ctx.restore();
  }

  DD.Panels = { drawPanel: drawPanel, hsl: hsl };
})(typeof window !== 'undefined' ? window : globalThis);
