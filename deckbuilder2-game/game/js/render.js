// Mercusuar Terakhir II — all canvas rendering.
// Dense by design: the combat screen is the cover, so intent numbers,
// card names, light/fog meters and relic names must read at thumbnail size.
(function () {
  'use strict';
  var MT2 = window.MT2 = window.MT2 || {};
  MT2.UI = MT2.UI || { zones: [], hover: { x: -1, y: -1 } };

  var W = 1280;
  var H = 900;
  var INK = '#eaf6f1';
  var MUTED = '#9fc4ba';
  var AMBER = '#ffd94d';
  var AMBER2 = '#ffb03d';
  var CORAL = '#ff7a59';
  var PANEL = 'rgba(10,34,44,0.88)';
  var PANEL_LINE = 'rgba(159,196,186,0.45)';
  var ACT_NAMES = ['The Drowned Shore', 'The Glass Reef', 'The Fog Heart'];
  var lastT = null;

  // Deterministic stars so the sky does not shimmer between frames.
  var STARS = [];
  (function () {
    var seed = 1234567;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var i = 0; i < 150; i++) {
      STARS.push({ x: rnd() * W, y: rnd() * 430, r: 0.7 + rnd() * 1.7, p: rnd() * 6.28 });
    }
  })();

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function panel(ctx, x, y, w, h, fill) {
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = fill || PANEL;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PANEL_LINE;
    ctx.stroke();
  }

  function text(ctx, str, x, y, size, color, align, weight, font) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + (font || 'system-ui, sans-serif');
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(str), x, y);
  }

  function truncate(ctx, str, maxWidth) {
    str = String(str == null ? '' : str);
    if (ctx.measureText(str).width <= maxWidth) return str;
    while (str.length > 1 && ctx.measureText(str + '…').width > maxWidth) str = str.slice(0, -1);
    return str + '…';
  }

  function wrap(ctx, str, maxWidth, maxLines) {
    if (MT2.CardsUI && MT2.CardsUI.wrapLines) return MT2.CardsUI.wrapLines(ctx, str, maxWidth, maxLines);
    return [String(str || '')];
  }

  function zone(x, y, w, h, action, label) {
    MT2.UI.zones.push({ x: x, y: y, w: w, h: h, action: action, label: label || '' });
  }

  function isHover(x, y, w, h) {
    var hv = MT2.UI.hover || { x: -1, y: -1 };
    return hv.x >= x && hv.x <= x + w && hv.y >= y && hv.y <= y + h;
  }

  function button(ctx, x, y, w, h, label, action, opts) {
    opts = opts || {};
    var hover = isHover(x, y, w, h) && !opts.disabled;
    rr(ctx, x, y + 4, w, h, 12);
    ctx.fillStyle = 'rgba(2,10,14,0.5)';
    ctx.fill();
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = opts.disabled ? '#33505a' : (hover ? '#ffe27a' : (opts.fill || AMBER));
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = opts.disabled ? '#4a6a72' : '#8a5a12';
    ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 24,
      opts.disabled ? '#8fb0a8' : '#2a1c05', 'center', 800);
    if (!opts.disabled) zone(x, y, w, h, action, label);
    return hover;
  }

  function ghostButton(ctx, x, y, w, h, label, action, size) {
    var hover = isHover(x, y, w, h);
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = hover ? 'rgba(255,217,77,0.22)' : 'rgba(18,48,58,0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hover ? AMBER : PANEL_LINE;
    ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, size || 17, hover ? AMBER : INK, 'center', 700);
    zone(x, y, w, h, action, label);
  }

  function cardById(id) {
    if (MT2.cardById) {
      var found = MT2.cardById(id);
      if (found) return found;
    }
    var cards = MT2.CARDS || [];
    for (var i = 0; i < cards.length; i++) if (cards[i].id === id) return cards[i];
    return { id: id, name: String(id), cost: 0, suit: 'Cahaya', rarity: 'common', kind: 'skill', text: '' };
  }

  function relicById(id) {
    var relics = MT2.RELICS || [];
    if (Array.isArray(relics)) {
      for (var i = 0; i < relics.length; i++) if (relics[i].id === id) return relics[i];
    } else if (relics[id]) return relics[id];
    return { id: id, name: String(id), icon: '◆', text: '' };
  }

  function actName(state) {
    var cfg = MT2.CONFIG || {};
    var idx = Math.max(0, (state.act || 1) - 1);
    if (Array.isArray(cfg.acts) && cfg.acts[idx]) {
      var a = cfg.acts[idx];
      return typeof a === 'string' ? a : (a.name || ACT_NAMES[idx] || '');
    }
    if (Array.isArray(cfg.actNames) && cfg.actNames[idx]) return cfg.actNames[idx];
    return ACT_NAMES[idx] || 'The Fog';
  }

  function lightMax() {
    var cfg = MT2.CONFIG || {};
    return cfg.lightMax || 10;
  }

  // ---------- backdrop: night sea, lighthouse, sweeping beam, fog ----------
  function drawBackdrop(ctx, t, dim) {
    ctx.fillStyle = '#0b1d24';
    ctx.fillRect(0, 0, W, H);
    // Sky bands (flat colour steps, no gradient wash).
    ctx.fillStyle = '#0e2733';
    ctx.fillRect(0, 0, W, 300);
    ctx.fillStyle = '#12303a';
    ctx.fillRect(0, 300, W, 170);
    // Stars + moon.
    for (var i = 0; i < STARS.length; i++) {
      var s = STARS[i];
      ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.p));
      ctx.fillStyle = '#eaf6f1';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4e7c8';
    ctx.beginPath();
    ctx.arc(1168, 104, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0e2733';
    ctx.beginPath();
    ctx.arc(1152, 92, 30, 0, Math.PI * 2);
    ctx.fill();
    // Sea.
    ctx.fillStyle = '#0a2e3a';
    ctx.fillRect(0, 470, W, H - 470);
    ctx.strokeStyle = 'rgba(127,199,189,0.35)';
    ctx.lineWidth = 2;
    for (var row = 0; row < 7; row++) {
      var wy = 492 + row * 34;
      ctx.beginPath();
      for (var wx = -20; wx <= W + 20; wx += 26) {
        var yy = wy + Math.sin(wx * 0.02 + t * 1.4 + row * 1.7) * 3.5;
        if (wx === -20) ctx.moveTo(wx, yy); else ctx.lineTo(wx, yy);
      }
      ctx.stroke();
    }
    // Rocky shore the fight stands on.
    ctx.fillStyle = '#16323c';
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.lineTo(180, 596);
    ctx.lineTo(520, 616);
    ctx.lineTo(900, 600);
    ctx.lineTo(1280, 632);
    ctx.lineTo(1280, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d4250';
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.lineTo(180, 596);
    ctx.lineTo(520, 616);
    ctx.lineTo(900, 600);
    ctx.lineTo(1280, 632);
    ctx.lineTo(1280, 652);
    ctx.lineTo(0, 662);
    ctx.closePath();
    ctx.fill();

    drawLighthouse(ctx, t);
    drawFog(ctx, t, 0.16, 430);
    drawFog(ctx, t * 0.7 + 40, 0.22, 585);
    if (dim) {
      ctx.fillStyle = 'rgba(5,16,22,' + dim + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawLighthouse(ctx, t) {
    var baseX = 104;
    var baseY = 618;
    var topY = 196;
    // Sweeping beam first, so the tower sits in front of it.
    var sweep = Math.sin(t * 0.45) * 0.30;
    var lampX = baseX;
    var lampY = topY + 26;
    ctx.save();
    ctx.translate(lampX, lampY);
    ctx.rotate(-0.10 + sweep);
    ctx.fillStyle = 'rgba(255,217,77,0.13)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(1050, -128);
    ctx.lineTo(1050, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.10)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(1050, -62);
    ctx.lineTo(1050, 44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Rocks.
    ctx.fillStyle = '#102a35';
    ctx.beginPath();
    ctx.moveTo(baseX - 92, baseY + 22);
    ctx.lineTo(baseX - 44, baseY - 30);
    ctx.lineTo(baseX + 30, baseY - 18);
    ctx.lineTo(baseX + 88, baseY + 22);
    ctx.closePath();
    ctx.fill();
    // Striped tower, tapering upward.
    var stripes = ['#f4e7c8', '#d84f35', '#f4e7c8', '#d84f35', '#f4e7c8'];
    var towerH = baseY - (topY + 58);
    for (var i = 0; i < stripes.length; i++) {
      var y0 = topY + 58 + (towerH / stripes.length) * i;
      var y1 = topY + 58 + (towerH / stripes.length) * (i + 1);
      var w0 = 30 + (i / stripes.length) * 20;
      var w1 = 30 + ((i + 1) / stripes.length) * 20;
      ctx.fillStyle = stripes[i];
      ctx.beginPath();
      ctx.moveTo(baseX - w0, y0);
      ctx.lineTo(baseX + w0, y0);
      ctx.lineTo(baseX + w1, y1);
      ctx.lineTo(baseX - w1, y1);
      ctx.closePath();
      ctx.fill();
    }
    // Gallery + lamp room + roof.
    ctx.fillStyle = '#22333a';
    ctx.fillRect(baseX - 42, topY + 44, 84, 14);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(baseX - 24, topY + 8, 48, 38);
    ctx.strokeStyle = '#22333a';
    ctx.lineWidth = 4;
    ctx.strokeRect(baseX - 24, topY + 8, 48, 38);
    ctx.beginPath();
    ctx.moveTo(baseX, topY + 8);
    ctx.lineTo(baseX, topY + 46);
    ctx.stroke();
    ctx.fillStyle = '#d84f35';
    ctx.beginPath();
    ctx.moveTo(baseX - 34, topY + 10);
    ctx.lineTo(baseX, topY - 30);
    ctx.lineTo(baseX + 34, topY + 10);
    ctx.closePath();
    ctx.fill();
    // Small amber glow around the lamp (the one radial glow we allow).
    var glow = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 92);
    glow.addColorStop(0, 'rgba(255,217,77,0.55)');
    glow.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lampX, lampY, 92, 0, Math.PI * 2);
    ctx.fill();
    // Door + window.
    ctx.fillStyle = '#22333a';
    rr(ctx, baseX - 13, baseY - 52, 26, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(baseX - 7, topY + 150, 14, 20);
  }

  function drawFog(ctx, t, alpha, baseY) {
    ctx.save();
    ctx.fillStyle = 'rgba(159,196,186,' + alpha + ')';
    for (var i = 0; i < 6; i++) {
      var fx = ((i * 280 + t * 26) % (W + 420)) - 210;
      var fy = baseY + Math.sin(t * 0.5 + i * 2.1) * 14;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 190, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(fx + 90, fy + 18, 150, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------- shared chrome ----------
  function drawTopBar(ctx, state) {
    var p = state.player || {};
    ctx.fillStyle = 'rgba(7,24,32,0.94)';
    ctx.fillRect(0, 0, W, 54);
    ctx.fillStyle = AMBER2;
    ctx.fillRect(0, 54, W, 3);
    text(ctx, 'ACT ' + (state.act || 1) + ' · ' + actName(state), 18, 28, 21, INK, 'left', 800, 'Georgia, serif');
    var hpColor = p.hp <= (p.maxHp || 1) * 0.3 ? '#ff8a7a' : '#ff9d9d';
    text(ctx, '♥ ' + (p.hp || 0) + '/' + (p.maxHp || 0), 430, 28, 22, hpColor, 'left', 800);
    text(ctx, '🪙 ' + (p.gold || 0), 566, 28, 22, AMBER, 'left', 800);
    text(ctx, '🂠 Deck ' + ((state.deck || []).length), 672, 28, 20, INK, 'left', 700);
    if (state.screen === 'combat') {
      text(ctx, 'TURN ' + (state.turn || 1), 828, 28, 20, MUTED, 'left', 800);
    }
    ghostButton(ctx, 1046, 9, 104, 37, '🗺 Map', { type: 'toggleMap' }, 17);
    ghostButton(ctx, 1160, 9, 104, 37, state.muted ? '🔇 Muted' : '🔊 Sound', { type: 'mute' }, 16);
  }

  function drawMessage(ctx, state) {
    if (!state.message) return;
    ctx.font = '700 20px system-ui, sans-serif';
    var w = Math.min(860, ctx.measureText(state.message).width + 56);
    panel(ctx, (W - w) / 2, 68, w, 42, 'rgba(58,38,8,0.92)');
    text(ctx, truncate(ctx, state.message, w - 36), W / 2, 90, 20, '#ffe9a8', 'center', 700);
  }

  function hpBar(ctx, x, y, w, hp, maxHp, h) {
    h = h || 26;
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = 'rgba(4,18,24,0.85)';
    ctx.fill();
    var frac = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
    if (frac > 0) {
      rr(ctx, x + 2, y + 2, Math.max(10, (w - 4) * frac), h - 4, 6);
      ctx.fillStyle = frac > 0.5 ? '#57c785' : (frac > 0.25 ? AMBER2 : '#ff5a47');
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(234,246,241,0.55)';
    rr(ctx, x, y, w, h, 8);
    ctx.stroke();
    text(ctx, hp + ' / ' + maxHp, x + w / 2, y + h / 2 + 1, h >= 26 ? 18 : 15, '#ffffff', 'center', 800);
  }

  function badge(ctx, x, y, label, fill, ink) {
    ctx.font = '800 16px system-ui, sans-serif';
    var w = ctx.measureText(label).width + 22;
    rr(ctx, x, y, w, 30, 15);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(4,18,24,0.6)';
    ctx.stroke();
    text(ctx, label, x + w / 2, y + 16, 16, ink || '#10222b', 'center', 800);
    return w;
  }

  // Prism Eye lowers the next-intent reveal threshold to Light 2; the
  // combat module owns that rule, render only mirrors it for labels.
  function revealThreshold(state) {
    var relics = (state && state.relics) || [];
    if (relics.indexOf('prism-eye') >= 0) return 2;
    return (MT2.CONFIG && MT2.CONFIG.lightRevealAt) || 3;
  }

  function intentRevealed(state) {
    if (MT2.Combat && typeof MT2.Combat.intentRevealed === 'function') {
      return !!MT2.Combat.intentRevealed(state);
    }
    return (((state || {}).player || {}).light || 0) >= 3;
  }

  function drawRelicStrip(ctx, state, x, y, w) {
    var relics = state.relics || [];
    if (!relics.length) {
      panel(ctx, x, y, w, 40, 'rgba(10,34,44,0.82)');
      text(ctx, 'No relics yet — elites and shops guard them', x + w / 2, y + 21, 15, MUTED, 'center', 600);
      return;
    }
    // Names must read whole: widen the strip (centred, clamped to the
    // canvas) as relics accumulate instead of ellipsising them, and
    // split into two rows once a single row would get cramped.
    var rows = relics.length > 10 ? 2 : 1;
    var perRow = Math.ceil(relics.length / rows);
    var effW = Math.min(1180, Math.max(w, perRow * 132));
    var effX = Math.max(24, Math.min(W - 24 - effW, x + w / 2 - effW / 2));
    panel(ctx, effX, y, effW, 40, 'rgba(10,34,44,0.82)');
    var slotW = effW / perRow;
    for (var i = 0; i < relics.length; i++) {
      var relic = relicById(relics[i]);
      var col = i % perRow;
      var row = Math.floor(i / perRow);
      var cx = effX + slotW * col + slotW / 2;
      var cy = rows === 1 ? y + 21 : y + 12 + row * 17;
      var label = (relic.icon || '◆') + ' ' + relic.name;
      // Shrink this chip's font until the full name fits its slot.
      var size = rows === 2 ? 13 : (relics.length <= 5 ? 16 : 14);
      ctx.font = '700 ' + size + 'px system-ui, sans-serif';
      while (size > 10.5 && ctx.measureText(label).width > slotW - 12) {
        size -= 0.5;
        ctx.font = '700 ' + size + 'px system-ui, sans-serif';
      }
      text(ctx, label, cx, cy, size, '#ffe9a8', 'center', 700);
      if (col > 0) {
        ctx.fillStyle = 'rgba(159,196,186,0.3)';
        ctx.fillRect(effX + slotW * col, y + (rows === 1 ? 8 : 5), 1.5, rows === 1 ? 24 : 30);
      }
    }
  }

  // ---------- figures ----------
  function drawKeeper(ctx, cx, baseY, t, block) {
    var bob = Math.sin(t * 2) * 3;
    var top = baseY - 196 + bob;
    ctx.save();
    // Lantern glow in the raised hand.
    var lx = cx + 62;
    var ly = top + 92;
    var glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 86);
    glow.addColorStop(0, 'rgba(255,217,77,0.6)');
    glow.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 86, 0, Math.PI * 2);
    ctx.fill();
    // Coat.
    ctx.fillStyle = '#1d5a66';
    ctx.beginPath();
    ctx.moveTo(cx - 34, top + 62);
    ctx.lineTo(cx + 34, top + 62);
    ctx.lineTo(cx + 48, baseY);
    ctx.lineTo(cx - 48, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#174550';
    ctx.beginPath();
    ctx.moveTo(cx, top + 62);
    ctx.lineTo(cx + 34, top + 62);
    ctx.lineTo(cx + 48, baseY);
    ctx.lineTo(cx, baseY);
    ctx.closePath();
    ctx.fill();
    // Belt + buttons.
    ctx.fillStyle = '#8a5a12';
    ctx.fillRect(cx - 42, top + 128, 84, 12);
    ctx.fillStyle = AMBER;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, top + 82 + i * 20, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Arms: one raised with the lantern, one at the side.
    ctx.strokeStyle = '#1d5a66';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 30, top + 76);
    ctx.lineTo(lx - 4, ly - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 30, top + 76);
    ctx.lineTo(cx - 54, top + 138);
    ctx.stroke();
    // Head, beard, hat, scarf.
    ctx.fillStyle = '#e8b98d';
    ctx.beginPath();
    ctx.arc(cx, top + 36, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath();
    ctx.moveTo(cx - 22, top + 44);
    ctx.lineTo(cx + 22, top + 44);
    ctx.lineTo(cx, top + 88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#22333a';
    ctx.beginPath();
    ctx.arc(cx - 9, top + 32, 3.4, 0, Math.PI * 2);
    ctx.arc(cx + 9, top + 32, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d84f35';
    ctx.fillRect(cx - 40, top + 12, 80, 10);
    ctx.fillRect(cx - 25, top - 16, 50, 30);
    ctx.fillStyle = CORAL;
    rr(ctx, cx - 30, top + 56, 60, 15, 7);
    ctx.fill();
    // Lantern.
    ctx.strokeStyle = '#22333a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 30);
    ctx.lineTo(lx, ly - 16);
    ctx.stroke();
    rr(ctx, lx - 15, ly - 16, 30, 38, 6);
    ctx.fillStyle = '#ffd94d';
    ctx.fill();
    ctx.strokeStyle = '#22333a';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx, ly - 16);
    ctx.lineTo(lx, ly + 22);
    ctx.stroke();
    // Block shield arc.
    if (block > 0) {
      ctx.strokeStyle = 'rgba(127,199,189,0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, top + 104, 84, -1.15, 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  function eyes(ctx, x1, x2, y, r, color) {
    ctx.fillStyle = color || '#ffd94d';
    ctx.beginPath();
    ctx.arc(x1, y, r, 0, Math.PI * 2);
    ctx.arc(x2, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10222b';
    ctx.beginPath();
    ctx.arc(x1, y, r * 0.45, 0, Math.PI * 2);
    ctx.arc(x2, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawEnemyFigure(ctx, enemy, cx, baseY, s, t, idx) {
    var shape = enemy.shape || 'wraith';
    var hue = enemy.hue == null ? 190 : enemy.hue;
    var body = 'hsl(' + hue + ',42%,34%)';
    var dark = 'hsl(' + hue + ',48%,22%)';
    var light = 'hsl(' + hue + ',45%,52%)';
    var bob = Math.sin(t * 2.2 + idx * 1.9) * 5;
    ctx.save();
    ctx.translate(cx, baseY + bob);
    ctx.scale(s, s);
    ctx.lineCap = 'round';

    if (shape === 'crab') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 11;
      for (var leg = 0; leg < 3; leg++) {
        ctx.beginPath();
        ctx.moveTo(-52, -38 + leg * 16);
        ctx.lineTo(-102, -16 + leg * 22);
        ctx.lineTo(-112, 2 + leg * 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(52, -38 + leg * 16);
        ctx.lineTo(102, -16 + leg * 22);
        ctx.lineTo(112, 2 + leg * 6);
        ctx.stroke();
      }
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, -58, 82, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(0, -76, 58, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      // Claws.
      [-1, 1].forEach(function (dir) {
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(dir * 104, -104, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0b1d24';
        ctx.beginPath();
        ctx.moveTo(dir * 104, -104);
        ctx.lineTo(dir * 140, -128);
        ctx.lineTo(dir * 132, -92);
        ctx.closePath();
        ctx.fill();
      });
      ctx.strokeStyle = dark;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-18, -104);
      ctx.lineTo(-24, -138);
      ctx.moveTo(18, -104);
      ctx.lineTo(24, -138);
      ctx.stroke();
      eyes(ctx, -24, 24, -142, 10, '#ffe27a');
    } else if (shape === 'eel') {
      ctx.strokeStyle = body;
      ctx.lineWidth = 40;
      ctx.beginPath();
      ctx.moveTo(-96, -14);
      ctx.bezierCurveTo(-40, -96, 44, -6, 34, -88);
      ctx.bezierCurveTo(28, -140, 66, -168, 92, -158);
      ctx.stroke();
      ctx.strokeStyle = light;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-84, -30);
      ctx.bezierCurveTo(-34, -92, 36, -22, 30, -84);
      ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(100, -154, 34, 24, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4e7c8';
      for (var tooth = 0; tooth < 4; tooth++) {
        ctx.beginPath();
        var tx = 96 + tooth * 11;
        ctx.moveTo(tx, -140);
        ctx.lineTo(tx + 5, -124);
        ctx.lineTo(tx + 10, -140);
        ctx.closePath();
        ctx.fill();
      }
      eyes(ctx, 88, 112, -164, 7, '#ff8a7a');
    } else if (shape === 'moth') {
      [-1, 1].forEach(function (dir) {
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.ellipse(dir * 74, -118, 74, 42, dir * -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.ellipse(dir * 62, -62, 56, 32, dir * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.arc(dir * 88, -126, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10222b';
        ctx.beginPath();
        ctx.arc(dir * 88, -126, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(0, -96, 30, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-10, -166);
      ctx.quadraticCurveTo(-44, -204, -66, -196);
      ctx.moveTo(10, -166);
      ctx.quadraticCurveTo(44, -204, 66, -196);
      ctx.stroke();
      eyes(ctx, -13, 13, -148, 8, '#ffe27a');
    } else if (shape === 'brute') {
      ctx.fillStyle = dark;
      ctx.fillRect(-58, -58, 40, 58);
      ctx.fillRect(18, -58, 40, 58);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-78, -196);
      ctx.lineTo(78, -196);
      ctx.lineTo(58, -44);
      ctx.lineTo(-58, -44);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(0, -104, 44, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = body;
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(-72, -182);
      ctx.lineTo(-108, -84);
      ctx.moveTo(72, -182);
      ctx.lineTo(108, -84);
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(-110, -74, 24, 0, Math.PI * 2);
      ctx.arc(110, -74, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, -222, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4e7c8';
      [-1, 1].forEach(function (dir) {
        ctx.beginPath();
        ctx.moveTo(dir * 30, -246);
        ctx.lineTo(dir * 66, -282);
        ctx.lineTo(dir * 46, -228);
        ctx.closePath();
        ctx.fill();
      });
      eyes(ctx, -14, 14, -228, 7, '#ff8a7a');
      ctx.strokeStyle = '#10222b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-16, -202);
      ctx.lineTo(16, -202);
      ctx.stroke();
    } else if (shape === 'serpent') {
      ctx.strokeStyle = body;
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.ellipse(0, -26, 92, 30, 0, Math.PI * 0.05, Math.PI * 1.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -58, 66, 26, 0, Math.PI * 1.02, Math.PI * 2.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(38, -66);
      ctx.bezierCurveTo(76, -118, 40, -158, 74, -196);
      ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(88, -202, 36, 24, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff5a47';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(120, -196);
      ctx.lineTo(146, -190);
      ctx.moveTo(146, -190);
      ctx.lineTo(156, -202);
      ctx.moveTo(146, -190);
      ctx.lineTo(158, -182);
      ctx.stroke();
      eyes(ctx, 76, 100, -210, 7, '#ffe27a');
    } else if (shape === 'keeper') {
      // The drowned mirror of the keeper: dark coat, cold lantern.
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-36, -168);
      ctx.lineTo(36, -168);
      ctx.lineTo(54, 0);
      ctx.lineTo(-54, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(32, -150);
      ctx.lineTo(72, -104);
      ctx.moveTo(-32, -150);
      ctx.lineTo(-58, -84);
      ctx.stroke();
      ctx.fillStyle = 'hsl(' + hue + ',30%,68%)';
      ctx.beginPath();
      ctx.arc(0, -196, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#10222b';
      ctx.fillRect(-42, -226, 84, 10);
      ctx.fillRect(-26, -254, 52, 30);
      eyes(ctx, -11, 11, -198, 6, '#9fe8ff');
      rr(ctx, 58, -118, 30, 40, 6);
      ctx.fillStyle = '#9fe8ff';
      ctx.fill();
      ctx.strokeStyle = '#10222b';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (shape === 'gull') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-16, -44);
      ctx.lineTo(-16, 0);
      ctx.moveTo(18, -44);
      ctx.lineTo(18, 0);
      ctx.stroke();
      [-1, 1].forEach(function (dir) {
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.ellipse(dir * 82, -128, 82, 26, dir * -0.42, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, -92, 58, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4e7c8';
      ctx.beginPath();
      ctx.ellipse(0, -76, 36, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(34, -152, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = AMBER2;
      ctx.beginPath();
      ctx.moveTo(58, -158);
      ctx.lineTo(104, -146);
      ctx.lineTo(58, -136);
      ctx.closePath();
      ctx.fill();
      eyes(ctx, 26, 46, -160, 6.5, '#ff8a7a');
    } else if (shape === 'jelly') {
      ctx.strokeStyle = light;
      ctx.lineWidth = 9;
      for (var tent = -3; tent <= 3; tent++) {
        ctx.beginPath();
        var tx0 = tent * 24;
        ctx.moveTo(tx0, -104);
        ctx.bezierCurveTo(tx0 - 20, -70, tx0 + 20, -44, tx0 + Math.sin(t * 3 + tent) * 12, -4);
        ctx.stroke();
      }
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, -104, 86, Math.PI, 0);
      ctx.quadraticCurveTo(44, -82, 0, -92);
      ctx.quadraticCurveTo(-44, -82, -86, -104);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(-30, -148, 34, 20, -0.5, 0, Math.PI * 2);
      ctx.fill();
      eyes(ctx, -24, 24, -128, 9, '#ffe27a');
    } else if (shape === 'hound') {
      ctx.fillStyle = dark;
      ctx.fillRect(-72, -66, 22, 66);
      ctx.fillRect(-30, -66, 22, 66);
      ctx.fillRect(34, -66, 22, 66);
      ctx.fillRect(72, -66, 22, 66);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, -104, 104, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = body;
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(-98, -126);
      ctx.quadraticCurveTo(-142, -168, -128, -206);
      ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(102, -152, 46, 34, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(140, -134, 28, 17, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      [-1, 1].forEach(function (dir) {
        ctx.beginPath();
        ctx.moveTo(78 + dir * 22, -178);
        ctx.lineTo(92 + dir * 30, -226);
        ctx.lineTo(112 + dir * 22, -176);
        ctx.closePath();
        ctx.fill();
      });
      ctx.fillStyle = '#f4e7c8';
      for (var fang = 0; fang < 3; fang++) {
        ctx.beginPath();
        var fx = 128 + fang * 13;
        ctx.moveTo(fx, -122);
        ctx.lineTo(fx + 5, -104);
        ctx.lineTo(fx + 10, -122);
        ctx.closePath();
        ctx.fill();
      }
      eyes(ctx, 88, 116, -162, 7.5, '#ff8a7a');
    } else {
      // Wraith (default): hooded fog-cloak with a hollow face.
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(0, -238);
      ctx.bezierCurveTo(64, -226, 82, -150, 74, -60);
      ctx.lineTo(58, -18);
      ctx.lineTo(34, -46);
      ctx.lineTo(12, -12);
      ctx.lineTo(-12, -46);
      ctx.lineTo(-36, -14);
      ctx.lineTo(-58, -48);
      ctx.lineTo(-74, -60);
      ctx.bezierCurveTo(-82, -150, -64, -226, 0, -238);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(0, -178, 38, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      eyes(ctx, -15, 15, -186, 7.5, '#9fe8ff');
      ctx.strokeStyle = 'rgba(159,232,255,0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -148, 10, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = body;
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(-58, -140);
      ctx.quadraticCurveTo(-104, -104, -112, -62);
      ctx.moveTo(58, -140);
      ctx.quadraticCurveTo(104, -104, 112, -62);
      ctx.stroke();
    }
    ctx.restore();
  }

  function intentIcon(kind) {
    var k = String(kind || '').toLowerCase();
    if (k.indexOf('attack') >= 0 || k === 'hit' || k === 'damage') return '⚔';
    if (k.indexOf('defend') >= 0 || k.indexOf('block') >= 0 || k.indexOf('shield') >= 0) return '🛡';
    if (k.indexOf('buff') >= 0 || k.indexOf('strength') >= 0 || k.indexOf('grow') >= 0) return '✦';
    if (k.indexOf('debuff') >= 0 || k.indexOf('fog') >= 0 || k.indexOf('curse') >= 0) return '☁';
    if (k.indexOf('heal') >= 0) return '♥';
    if (k.indexOf('summon') >= 0) return '✚';
    return '◆';
  }

  function intentColor(kind) {
    var k = String(kind || '').toLowerCase();
    if (k.indexOf('attack') >= 0 || k === 'hit') return '#ff5a47';
    if (k.indexOf('defend') >= 0 || k.indexOf('block') >= 0) return '#7fc7bd';
    if (k.indexOf('buff') >= 0) return AMBER2;
    if (k.indexOf('heal') >= 0) return '#57c785';
    return '#c9b8e8';
  }

  function drawIntent(ctx, enemy, cx, cy, state) {
    var intent = enemy.intent || {};
    var label = intentIcon(intent.kind) + ' ' + (intent.value == null ? '' : intent.value);
    ctx.font = '800 34px system-ui, sans-serif';
    var w = Math.max(96, ctx.measureText(label).width + 40);
    var x = cx - w / 2;
    var y = cy - 27;
    rr(ctx, x, y + 4, w, 54, 16);
    ctx.fillStyle = 'rgba(2,10,14,0.55)';
    ctx.fill();
    rr(ctx, x, y, w, 54, 16);
    ctx.fillStyle = 'rgba(10,34,44,0.94)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = intentColor(intent.kind);
    ctx.stroke();
    text(ctx, label, cx, cy + 2, 34, intentColor(intent.kind), 'center', 800);
    // Small tail pointing at the foe.
    ctx.fillStyle = 'rgba(10,34,44,0.94)';
    ctx.beginPath();
    ctx.moveTo(cx - 11, y + 52);
    ctx.lineTo(cx + 11, y + 52);
    ctx.lineTo(cx, y + 70);
    ctx.closePath();
    ctx.fill();
    if (intent.label) {
      text(ctx, intent.label, cx, cy + 44, 14, MUTED, 'center', 600);
    }
    // Next intent is the Light payoff: visible once Light reaches the
    // reveal threshold (3, or 2 with the Prism Eye relic).
    if (enemy.nextIntent && intentRevealed(state)) {
      var next = enemy.nextIntent;
      var nextLabel = 'next: ' + intentIcon(next.kind) + ' ' + (next.value == null ? '' : next.value);
      ctx.font = '700 16px system-ui, sans-serif';
      var nw = ctx.measureText(nextLabel).width + 26;
      rr(ctx, cx - nw / 2, cy - 66, nw, 30, 15);
      ctx.fillStyle = 'rgba(58,38,8,0.92)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = AMBER;
      ctx.stroke();
      text(ctx, nextLabel, cx, cy - 50, 16, '#ffe9a8', 'center', 700);
    }
  }

  // ---------- combat ----------
  function drawCombat(ctx, state, t) {
    drawBackdrop(ctx, t, 0);
    drawTopBar(ctx, state);
    drawMessage(ctx, state);
    var p = state.player || {};
    // Keep each foe's ORIGINAL index in state.enemies: targetIdx and the
    // 'target' dispatch use unfiltered indices, so the ring and click
    // zones must too, even after a foe has died.
    var enemies = [];
    (state.enemies || []).forEach(function (e, idx) {
      if (e && e.hp > 0) enemies.push({ enemy: e, idx: idx });
    });

    // Keeper, left foreground.
    var keeperX = 268;
    var groundY = 532;
    ctx.fillStyle = 'rgba(2,10,14,0.45)';
    ctx.beginPath();
    ctx.ellipse(keeperX, groundY + 6, 86, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    drawKeeper(ctx, keeperX, groundY, t, p.block || 0);
    text(ctx, 'THE KEEPER', keeperX, 296, 19, INK, 'center', 800, 'Georgia, serif');
    hpBar(ctx, keeperX - 96, 542, 192, p.hp || 0, p.maxHp || 1, 27);
    var kx = keeperX - 96;
    if (p.block > 0) kx += badge(ctx, kx, 574, '🛡 ' + p.block, '#7fc7bd') + 8;
    if (p.strength > 0) badge(ctx, kx, 574, '✦ STR ' + p.strength, AMBER2);

    // Enemies, centre-right.
    var centers = enemies.length <= 1 ? [836] :
      enemies.length === 2 ? [648, 980] : [552, 820, 1088];
    enemies.forEach(function (entry, i) {
      var enemy = entry.enemy;
      var cx = centers[i] || 820;
      var scale = enemy.boss ? 1.18 : (enemies.length === 3 ? 0.92 : 1.02);
      ctx.fillStyle = 'rgba(2,10,14,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 6, 104 * scale, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEnemyFigure(ctx, enemy, cx, groundY, scale, t, i);
      if (enemy.boss) {
        text(ctx, '👑 BOSS', cx, 116, 20, AMBER, 'center', 800);
      }
      drawIntent(ctx, enemy, cx, 196, state);
      text(ctx, enemy.name || 'Foe', cx, 282, enemy.boss ? 25 : 22, '#ffffff', 'center', 800, 'Georgia, serif');
      hpBar(ctx, cx - 104, 542, 208, enemy.hp || 0, enemy.maxHp || 1, 27);
      var bx = cx - 104;
      if (enemy.block > 0) bx += badge(ctx, bx, 574, '🛡 ' + enemy.block, '#7fc7bd') + 6;
      if (enemy.strength > 0) bx += badge(ctx, bx, 574, '✦ ' + enemy.strength, AMBER2) + 6;
      if (enemy.weak > 0) bx += badge(ctx, bx, 574, '▼ weak ' + enemy.weak, '#c9b8e8') + 6;
      if (enemy.vuln > 0) badge(ctx, bx, 574, '◎ vuln ' + enemy.vuln, CORAL);
      // Target ring + label, drawn last so nothing covers them: the ring
      // sits at the foe's feet just above the HP bar (which used to hide
      // both), with a solid ▼ TARGET pill above the ring.
      if (state.targetIdx === entry.idx) {
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -t * 26;
        ctx.beginPath();
        ctx.ellipse(cx, groundY - 4, 118 * scale, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '800 14px system-ui, sans-serif';
        var pillW = ctx.measureText('▼ TARGET').width + 26;
        rr(ctx, cx - pillW / 2, groundY - 46, pillW, 25, 12);
        ctx.fillStyle = 'rgba(58,38,8,0.95)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = AMBER;
        ctx.stroke();
        text(ctx, '▼ TARGET', cx, groundY - 33, 14, AMBER, 'center', 800);
      }
      zone(cx - 120, 250, 240, 350, { type: 'target', idx: entry.idx }, 'Target ' + (enemy.name || 'foe'));
    });
    if (!enemies.length) {
      text(ctx, 'The fog retreats…', 820, 400, 34, AMBER, 'center', 700, 'Georgia, serif');
    }

    drawRelicStrip(ctx, state, 300, 608, 680);
    drawCombatHud(ctx, state, t);
  }

  function drawCombatHud(ctx, state, t) {
    var p = state.player || {};
    var maxLight = lightMax();

    // Left wing: Light, Fog, Energy, Arus.
    panel(ctx, 14, 646, 246, 240);
    text(ctx, '☀ LIGHT ' + (p.light || 0) + '/' + maxLight, 30, 672, 21, AMBER, 'left', 800);
    var revealAt = revealThreshold(state);
    for (var i = 0; i < maxLight; i++) {
      var segX = 30 + i * 21.4;
      rr(ctx, segX, 688, 17, 22, 4);
      ctx.fillStyle = i < (p.light || 0) ? (i >= revealAt ? AMBER : AMBER2) : 'rgba(159,196,186,0.22)';
      ctx.fill();
      if (i === revealAt - 1) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    text(ctx, '≥' + revealAt + ' reveals next intent' + (revealAt < 3 ? ' · Prism Eye' : ''),
      30, 726, 14, MUTED, 'left', 600);
    var fog = p.fog || 0;
    text(ctx, '☁ FOG ' + fog, 30, 754, 21, fog >= 5 ? '#ff8a7a' : '#c9d8d2', 'left', 800);
    for (var f = 0; f < Math.min(10, fog); f++) {
      ctx.fillStyle = fog >= 5 ? 'rgba(255,90,71,0.75)' : 'rgba(201,216,210,0.6)';
      ctx.beginPath();
      ctx.ellipse(150 + f * 11, 754, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Energy orbs.
    var maxEnergy = Math.max(3, p.maxEnergy || 3);
    text(ctx, 'ENERGY', 30, 792, 16, MUTED, 'left', 800);
    for (var e = 0; e < Math.min(6, maxEnergy); e++) {
      var ox = 122 + e * 40;
      ctx.beginPath();
      ctx.arc(ox, 792, 16, 0, Math.PI * 2);
      ctx.fillStyle = e < (p.energy || 0) ? AMBER : 'rgba(159,196,186,0.2)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = e < (p.energy || 0) ? '#8a5a12' : PANEL_LINE;
      ctx.stroke();
      if (e < (p.energy || 0)) text(ctx, '◆', ox, 793, 15, '#2a1c05', 'center', 800);
    }
    // Arus combo.
    var combo = state.combo || {};
    if (combo.count >= 2) {
      var suitColor = MT2.CardsUI ? MT2.CardsUI.suitColor(combo.suit) : AMBER;
      rr(ctx, 26, 820, 222, 52, 12);
      ctx.fillStyle = 'rgba(58,38,8,0.92)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = suitColor;
      ctx.stroke();
      text(ctx, 'ARUS ×' + combo.count + ' · ' + (combo.suit || ''), 137, 847, 25, AMBER, 'center', 800);
    } else {
      text(ctx, 'ARUS — chain one suit', 30, 838, 16, MUTED, 'left', 700);
      if (combo.best >= 2) text(ctx, 'best ×' + combo.best, 30, 862, 14, MUTED, 'left', 600);
    }

    // Right wing: End Turn, piles, log.
    panel(ctx, 1020, 646, 246, 240);
    button(ctx, 1036, 660, 214, 62, 'END TURN ▸', { type: 'endTurn' }, { size: 27 });
    var piles = [
      ['Draw', (state.drawPile || []).length, '🂠'],
      ['Discard', (state.discardPile || []).length, '♻'],
      ['Exhaust', (state.exhaustPile || []).length, '✕']
    ];
    piles.forEach(function (pile, idx) {
      var px = 1036 + idx * 73;
      rr(ctx, px, 734, 66, 56, 10);
      ctx.fillStyle = 'rgba(18,48,58,0.95)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = PANEL_LINE;
      ctx.stroke();
      text(ctx, pile[2] + ' ' + pile[1], px + 33, 754, 21, INK, 'center', 800);
      text(ctx, pile[0], px + 33, 778, 12, MUTED, 'center', 700);
    });
    // Wrap log entries onto a second line instead of ellipsising them
    // mid-word; keep the last six visual lines that fit the panel.
    var log = (state.log || []).slice(-4);
    ctx.font = '600 12px system-ui, sans-serif';
    var visual = [];
    log.forEach(function (line, idx) {
      var words = String(line).split(/\s+/);
      var cur = '';
      words.forEach(function (word) {
        var trial = cur ? cur + ' ' + word : word;
        if (cur && ctx.measureText(trial).width > 214) {
          visual.push({ text: cur, last: idx === log.length - 1 });
          cur = word;
        } else {
          cur = trial;
        }
      });
      if (cur) visual.push({ text: cur, last: idx === log.length - 1 });
    });
    visual.slice(-6).forEach(function (line, idx) {
      text(ctx, line.text, 1036, 804 + idx * 15.5, 12,
        line.last ? INK : MUTED, 'left', 600);
    });

    // Hand.
    var hand = state.hand || [];
    var slots = MT2.CardsUI ? MT2.CardsUI.layout(hand.length) : [];
    var hoverIdx = -1;
    for (var hi = slots.length - 1; hi >= 0; hi--) {
      if (isHover(slots[hi].x, slots[hi].y - 30, slots[hi].w, slots[hi].h + 30)) { hoverIdx = hi; break; }
    }
    hand.forEach(function (id, idx) {
      var card = cardById(id);
      var slot = slots[idx];
      if (!slot || !MT2.CardsUI) return;
      MT2.CardsUI.drawCard(ctx, card, slot.x, slot.y, slot.w, slot.h, {
        hover: idx === hoverIdx,
        affordable: (card.cost || 0) <= (p.energy || 0),
        index: idx
      });
      zone(slot.x, slot.y, slot.w, slot.h, { type: 'playCard', idx: idx }, 'Play ' + card.name);
    });
    void t;
  }

  // ---------- title ----------
  function drawTitle(ctx, state, t) {
    drawBackdrop(ctx, t, 0.18);
    text(ctx, 'THE LAST LIGHTHOUSE', 690, 150, 66, '#ffffff', 'center', 800, 'Georgia, serif');
    text(ctx, 'Mercusuar Terakhir II', 690, 212, 40, AMBER, 'center', 700, 'Georgia, serif');
    text(ctx, '84 cards  •  20 foes  •  15 relics  •  3 acts', 690, 262, 26, INK, 'center', 800);
    text(ctx, 'Keep the lamp lit. The fog is climbing the rocks.', 690, 302, 20, MUTED, 'center', 600);

    // Suit legend.
    var suits = [
      ['Api', 'fire & fury'], ['Cahaya', 'light & sight'],
      ['Badai', 'storm & guard'], ['Kaca', 'glass & trickery']
    ];
    suits.forEach(function (suit, i) {
      var x = 372 + i * 162;
      var color = MT2.CardsUI ? MT2.CardsUI.suitColor(suit[0]) : AMBER;
      rr(ctx, x, 336, 150, 74, 12);
      ctx.fillStyle = 'rgba(10,34,44,0.9)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(x, 336, 150, 12);
      text(ctx, suit[0], x + 75, 368, 23, '#ffffff', 'center', 800, 'Georgia, serif');
      text(ctx, suit[1], x + 75, 394, 14, MUTED, 'center', 600);
    });
    text(ctx, 'Chain cards of one suit to build ARUS — every link hits harder.', 690, 438, 18, '#ffe9a8', 'center', 700);

    panel(ctx, 372, 466, 636, 168);
    var lines = [
      '⚔  Play cards with energy. Click a foe to target it.',
      '☀  Raise LIGHT to 3+ and the lamp reveals each foe’s NEXT intent.',
      '☁  FOG empowers the dark — burn it off before it swallows the light.',
      '🗺  Climb 3 acts of branching paths. Elites guard relics. Bosses wait above.'
    ];
    lines.forEach(function (line, i) {
      text(ctx, line, 402, 500 + i * 36, 18, INK, 'left', 600);
    });

    button(ctx, 540, 668, 300, 76, '▶  LIGHT THE LAMP', { type: 'start' }, { size: 27 });
    text(ctx, 'Keys 1–5 play · E end turn · M map · R restart', 690, 782, 16, MUTED, 'center', 600);
    ghostButton(ctx, 1160, 16, 104, 37, state.muted ? '🔇 Muted' : '🔊 Sound', { type: 'mute' }, 16);
  }

  // ---------- map ----------
  var NODE_STYLE = {
    combat: ['⚔', '#d84f35', 'Combat'],
    elite: ['★', '#ffb03d', 'Elite'],
    event: ['?', '#c9b8e8', 'Event'],
    shop: ['🪙', '#57c785', 'Shop'],
    rest: ['♥', '#ff9d9d', 'Rest'],
    boss: ['☠', '#ff5a47', 'Boss'],
    treasure: ['◆', '#ffd94d', 'Treasure']
  };

  function nodePos(node, panelBox, nodes) {
    // Accept normalised 0..1 coordinates, raw canvas pixels, or row/col only.
    var x = node.x;
    var y = node.y;
    if (x == null || y == null) {
      var maxRow = 1;
      var maxCol = 1;
      nodes.forEach(function (n) {
        maxRow = Math.max(maxRow, n.row || 0);
        maxCol = Math.max(maxCol, n.col || 0);
      });
      x = maxCol ? (node.col || 0) / maxCol : 0.5;
      y = maxRow ? 1 - (node.row || 0) / maxRow : 0.5;
    }
    if (x <= 1.5 && y <= 1.5) {
      return {
        x: panelBox.x + 70 + x * (panelBox.w - 140),
        y: panelBox.y + 56 + y * (panelBox.h - 112)
      };
    }
    // Map data uses canvas pixels spanning x 240–1040, y 150–760; stretch
    // that extent across the panel so rows clear each other and the three
    // columns use the full width instead of huddling in the middle.
    return {
      x: panelBox.x + 90 + ((x - 240) / 800) * (panelBox.w - 180),
      y: panelBox.y + 52 + ((y - 150) / 610) * (panelBox.h - 104)
    };
  }

  function drawMap(ctx, state, t) {
    drawBackdrop(ctx, t, 0.42);
    drawTopBar(ctx, state);
    // No message banner here: the act title below carries the same words
    // and the banner would sit exactly on top of it.
    var map = state.map || {};
    var nodes = map.nodes || [];
    text(ctx, 'Act ' + (map.act || state.act || 1) + ' — ' + actName(state), W / 2, 92, 34, '#ffffff', 'center', 800, 'Georgia, serif');
    var visited = nodes.filter(function (n) { return n.visited; }).length;
    text(ctx, nodes.length + ' nodes · ' + visited + ' visited · choose a glowing path', W / 2, 126, 17, MUTED, 'center', 600);

    var box = { x: 120, y: 148, w: 1040, h: 612 };
    panel(ctx, box.x, box.y, box.w, box.h, 'rgba(8,28,38,0.92)');
    var byId = {};
    nodes.forEach(function (n) { byId[n.id] = n; });

    // Links first.
    nodes.forEach(function (node) {
      var from = nodePos(node, box, nodes);
      (node.links || []).forEach(function (linkId) {
        var target = byId[linkId];
        if (!target) return;
        var to = nodePos(target, box, nodes);
        ctx.strokeStyle = node.visited && target.visited
          ? 'rgba(255,217,77,0.75)' : 'rgba(159,196,186,0.38)';
        ctx.lineWidth = node.visited && target.visited ? 4 : 2.5;
        ctx.setLineDash(node.visited && target.visited ? [] : [7, 7]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    });

    nodes.forEach(function (node) {
      var pos = nodePos(node, box, nodes);
      var style = NODE_STYLE[node.type] || NODE_STYLE.combat;
      var isCurrent = map.currentId != null && node.id === map.currentId;
      var r = node.type === 'boss' ? 36 : 27;
      if (node.available && !node.visited) {
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 4);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 9 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fillStyle = node.visited ? '#33505a' : style[1];
      ctx.fill();
      ctx.lineWidth = isCurrent ? 5 : 3;
      ctx.strokeStyle = isCurrent ? '#ffffff' : 'rgba(4,18,24,0.7)';
      ctx.stroke();
      text(ctx, node.visited ? '✓' : style[0], pos.x, pos.y + 1, node.type === 'boss' ? 32 : 25,
        node.visited ? MUTED : '#10222b', 'center', 800);
      if (isCurrent) text(ctx, 'YOU', pos.x, pos.y - r - 16, 14, '#ffffff', 'center', 800);
      if (node.type === 'boss') text(ctx, 'BOSS', pos.x, pos.y + r + 17, 15, '#ff8a7a', 'center', 800);
      if (node.available && !node.visited) {
        zone(pos.x - r - 8, pos.y - r - 8, (r + 8) * 2, (r + 8) * 2,
          { type: 'chooseNode', id: node.id }, style[2]);
      }
    });

    // Legend.
    var legend = ['combat', 'elite', 'event', 'shop', 'rest', 'boss'];
    legend.forEach(function (type, i) {
      var style = NODE_STYLE[type];
      var x = 300 + i * 122;
      ctx.beginPath();
      ctx.arc(x, 800, 17, 0, Math.PI * 2);
      ctx.fillStyle = style[1];
      ctx.fill();
      text(ctx, style[0], x, 801, 17, '#10222b', 'center', 800);
      text(ctx, style[2], x + 26, 801, 16, INK, 'left', 700);
    });
    drawRelicStrip(ctx, state, 300, 834, 680);
    var anyAvailable = nodes.some(function (n) { return n.available && !n.visited; });
    if (!anyAvailable && nodes.length) {
      button(ctx, 540, 392, 200, 58, 'CONTINUE ▸', { type: 'continue' }, { size: 22 });
    }
  }

  // ---------- reward / shop / rest / event ----------
  function drawReward(ctx, state, t) {
    drawBackdrop(ctx, t, 0.35);
    drawTopBar(ctx, state);
    drawMessage(ctx, state);
    var reward = state.reward || { cards: [] };
    text(ctx, '✦ VICTORY ✦', W / 2, 118, 48, AMBER, 'center', 800, 'Georgia, serif');
    text(ctx, 'Choose a card for your deck', W / 2, 164, 24, INK, 'center', 700);
    var chips = [];
    if (reward.gold) chips.push('🪙 +' + reward.gold + ' gold');
    if (reward.relicId) {
      var relic = relicById(reward.relicId);
      chips.push((relic.icon || '◆') + ' Relic: ' + relic.name);
    }
    chips.push('🂠 Deck ' + ((state.deck || []).length));
    text(ctx, chips.join('    ·    '), W / 2, 204, 20, '#ffe9a8', 'center', 700);

    var cards = reward.cards || [];
    var cw = 196;
    var ch = 271;
    var gap = 34;
    var startX = (W - (cw * cards.length + gap * Math.max(0, cards.length - 1))) / 2;
    cards.forEach(function (id, i) {
      var x = startX + i * (cw + gap);
      var y = 246;
      var hover = isHover(x, y - 30, cw, ch + 30);
      if (MT2.CardsUI) {
        MT2.CardsUI.drawCard(ctx, cardById(id), x, y, cw, ch, { hover: hover, affordable: true });
      }
      zone(x, y, cw, ch, { type: 'chooseReward', idx: i }, 'Take ' + cardById(id).name);
    });
    if (!cards.length) {
      button(ctx, 540, 420, 200, 62, 'CONTINUE ▸', { type: 'continue' }, { size: 23 });
    } else {
      ghostButton(ctx, 565, 566, 150, 50, 'Skip card', { type: 'chooseReward', idx: -1 }, 19);
    }
    drawRelicStrip(ctx, state, 300, 660, 680);
    var stats = state.stats || {};
    text(ctx, 'Foes beaten ' + (stats.combatsWon || 0) + ' · Elites ' + (stats.elitesWon || 0) +
      ' · Cards played ' + (stats.cardsPlayed || 0), W / 2, 740, 18, MUTED, 'center', 600);
  }

  function priceTag(ctx, x, y, price, sold, affordable) {
    var label = sold ? 'SOLD' : '🪙 ' + price;
    ctx.font = '800 19px system-ui, sans-serif';
    var w = ctx.measureText(label).width + 30;
    rr(ctx, x - w / 2, y, w, 36, 18);
    ctx.fillStyle = sold ? '#33505a' : (affordable ? AMBER : '#5a1f1a');
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(4,18,24,0.6)';
    ctx.stroke();
    text(ctx, label, x, y + 19, 19, sold ? MUTED : (affordable ? '#2a1c05' : '#ff8a7a'), 'center', 800);
  }

  function drawShop(ctx, state, t) {
    drawBackdrop(ctx, t, 0.38);
    drawTopBar(ctx, state);
    drawMessage(ctx, state);
    var shop = state.shop || { cards: [], relics: [] };
    var gold = (state.player || {}).gold || 0;
    text(ctx, '🪙 THE WRECK-MERCHANT', W / 2, 104, 40, '#ffffff', 'center', 800, 'Georgia, serif');
    text(ctx, 'Salvaged from the fog. No refunds. You carry ' + gold + ' gold.', W / 2, 142, 18, MUTED, 'center', 600);

    var cards = shop.cards || [];
    var cw = 168;
    var ch = 232;
    var gap = 18;
    var startX = (W - (cw * cards.length + gap * Math.max(0, cards.length - 1))) / 2;
    cards.forEach(function (entry, i) {
      var x = startX + i * (cw + gap);
      var y = 168;
      var hover = !entry.sold && isHover(x, y - 30, cw, ch + 30);
      if (MT2.CardsUI) {
        MT2.CardsUI.drawCard(ctx, cardById(entry.id), x, y, cw, ch,
          { hover: hover, affordable: !entry.sold && gold >= entry.price });
      }
      if (entry.sold) {
        rr(ctx, x, y, cw, ch, 14);
        ctx.fillStyle = 'rgba(8,20,26,0.45)';
        ctx.fill();
      }
      priceTag(ctx, x + cw / 2, y + ch + 10, entry.price, entry.sold, gold >= entry.price);
      if (!entry.sold) zone(x, y, cw, ch + 48, { type: 'buy', kind: 'card', idx: i }, 'Buy card');
    });

    // Relics + heal row.
    var rowY = 500;
    (shop.relics || []).forEach(function (entry, i) {
      var relic = relicById(entry.id);
      var x = 250 + i * 330;
      panel(ctx, x, rowY, 310, 118, entry.sold ? 'rgba(20,40,50,0.85)' : PANEL);
      text(ctx, (relic.icon || '◆') + ' ' + relic.name, x + 155, rowY + 30, 22, '#ffe9a8', 'center', 800);
      ctx.font = '600 15px system-ui, sans-serif';
      wrap(ctx, relic.text || '', 278, 2).forEach(function (line, li) {
        text(ctx, line, x + 155, rowY + 60 + li * 20, 15, MUTED, 'center', 600);
      });
      priceTag(ctx, x + 155, rowY + 126, entry.price, entry.sold, gold >= entry.price);
      if (!entry.sold) zone(x, rowY, 310, 162, { type: 'buy', kind: 'relic', idx: i }, 'Buy ' + relic.name);
    });
    var healX = 910;
    panel(ctx, healX, rowY, 250, 118);
    text(ctx, '♥ Patch Up', healX + 125, rowY + 30, 22, '#ff9d9d', 'center', 800);
    text(ctx, 'Restore HP now', healX + 125, rowY + 62, 15, MUTED, 'center', 600);
    text(ctx, '♥ ' + ((state.player || {}).hp || 0) + '/' + ((state.player || {}).maxHp || 0),
      healX + 125, rowY + 90, 17, INK, 'center', 700);
    if (shop.healPrice != null) {
      priceTag(ctx, healX + 125, rowY + 126, shop.healPrice, false, gold >= shop.healPrice);
      zone(healX, rowY, 250, 162, { type: 'buy', kind: 'heal', idx: 0 }, 'Buy heal');
    }
    button(ctx, 540, 736, 200, 58, 'LEAVE ▸', { type: 'continue' }, { size: 23 });
    drawRelicStrip(ctx, state, 300, 824, 680);
  }

  function drawRest(ctx, state, t) {
    drawBackdrop(ctx, t, 0.3);
    drawTopBar(ctx, state);
    drawMessage(ctx, state);
    var p = state.player || {};
    text(ctx, '🔥 A QUIET LANDING', W / 2, 140, 44, '#ffffff', 'center', 800, 'Georgia, serif');
    text(ctx, 'The lamp burns low and steady. Breathe.', W / 2, 188, 20, MUTED, 'center', 600);
    text(ctx, '♥ ' + (p.hp || 0) + ' / ' + (p.maxHp || 0) + ' HP', W / 2, 240, 30,
      p.hp <= (p.maxHp || 1) * 0.35 ? '#ff8a7a' : '#ff9d9d', 'center', 800);
    hpBar(ctx, W / 2 - 220, 268, 440, p.hp || 0, p.maxHp || 1, 30);

    var choices = [
      { choice: 'heal', icon: '♥', title: 'REST', desc: 'Sleep by the lamp and restore HP.' },
      { choice: 'upgrade', icon: '★', title: 'TEND THE LAMP', desc: 'Upgrade a card in your deck.' }
    ];
    choices.forEach(function (c, i) {
      var x = 300 + i * 360;
      var y = 350;
      var hover = isHover(x, y, 320, 210);
      panel(ctx, x, y, 320, 210, hover ? 'rgba(58,38,8,0.92)' : PANEL);
      text(ctx, c.icon, x + 160, y + 58, 52, c.choice === 'heal' ? '#ff9d9d' : AMBER, 'center', 800);
      text(ctx, c.title, x + 160, y + 118, 27, '#ffffff', 'center', 800, 'Georgia, serif');
      ctx.font = '600 17px system-ui, sans-serif';
      wrap(ctx, c.desc, 272, 2).forEach(function (line, li) {
        text(ctx, line, x + 160, y + 152 + li * 23, 17, MUTED, 'center', 600);
      });
      zone(x, y, 320, 210, { type: 'rest', choice: c.choice }, c.title);
    });
    ghostButton(ctx, 565, 612, 150, 50, 'Leave ▸', { type: 'rest', choice: 'leave' }, 19);
    drawRelicStrip(ctx, state, 300, 710, 680);
  }

  function drawEvent(ctx, state, t) {
    drawBackdrop(ctx, t, 0.42);
    drawTopBar(ctx, state);
    drawMessage(ctx, state);
    var ev = state.event || { title: 'Something in the Fog', text: '', choices: [] };
    panel(ctx, 240, 110, 800, 640);
    text(ctx, ev.title || 'Something in the Fog', W / 2, 168, 38, AMBER, 'center', 800, 'Georgia, serif');
    ctx.font = '600 20px system-ui, sans-serif';
    var lines = wrap(ctx, ev.text || '', 700, 6);
    lines.forEach(function (line, i) {
      text(ctx, line, W / 2, 222 + i * 29, 20, INK, 'center', 600);
    });
    var choices = ev.choices || [];
    var startY = 222 + lines.length * 29 + 34;
    choices.forEach(function (choice, i) {
      var y = startY + i * 96;
      var hover = isHover(320, y, 640, 82);
      rr(ctx, 320, y, 640, 82, 14);
      ctx.fillStyle = hover ? 'rgba(58,38,8,0.95)' : 'rgba(18,48,58,0.95)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = hover ? AMBER : PANEL_LINE;
      ctx.stroke();
      text(ctx, (i + 1) + '.  ' + (choice.label || 'Choose'), 348, y + 28, 22, '#ffffff', 'left', 800);
      if (choice.desc) {
        ctx.font = '600 16px system-ui, sans-serif';
        text(ctx, truncate(ctx, choice.desc, 590), 348, y + 58, 16, MUTED, 'left', 600);
      }
      zone(320, y, 640, 82, { type: 'event', idx: i }, choice.label || 'Event choice');
    });
    if (!choices.length) {
      button(ctx, 540, startY, 200, 58, 'CONTINUE ▸', { type: 'continue' }, { size: 23 });
    }
  }

  // ---------- victory / defeat ----------
  function drawEnd(ctx, state, t, won) {
    drawBackdrop(ctx, t, won ? 0.12 : 0.55);
    var stats = state.stats || {};
    text(ctx, won ? '☀ THE LAMP STILL BURNS' : '☁ THE FOG TAKES THE LIGHT',
      W / 2, 128, 52, won ? AMBER : '#c9d8d2', 'center', 800, 'Georgia, serif');
    text(ctx, won
      ? 'Dawn breaks over the reef. Ships find their way home because of you.'
      : 'The beam gutters out — but another keeper will climb these stairs.',
      W / 2, 182, 20, INK, 'center', 600);
    text(ctx, 'Reached Act ' + (state.act || 1) + ' · ' + actName(state), W / 2, 220, 19, MUTED, 'center', 700);

    var cells = [
      ['⚔ Foes beaten', stats.combatsWon || 0],
      ['★ Elites beaten', stats.elitesWon || 0],
      ['🂠 Cards played', stats.cardsPlayed || 0],
      ['💥 Damage dealt', stats.damageDealt || 0],
      ['⏳ Turns taken', stats.turnsTotal || 0],
      ['🪙 Gold earned', stats.goldEarned || 0]
    ];
    cells.forEach(function (cell, i) {
      var x = 268 + (i % 3) * 256;
      var y = 262 + Math.floor(i / 3) * 128;
      panel(ctx, x, y, 236, 108);
      text(ctx, String(cell[1]), x + 118, y + 40, 42, '#ffffff', 'center', 800);
      text(ctx, cell[0], x + 118, y + 80, 16, MUTED, 'center', 700);
    });

    text(ctx, 'Deck: ' + ((state.deck || []).length) + ' cards · Relics: ' + ((state.relics || []).length) + ' of 15',
      W / 2, 548, 20, '#ffe9a8', 'center', 700);
    drawRelicStrip(ctx, state, 200, 578, 880);
    button(ctx, 490, 656, 300, 72, '↻  PLAY AGAIN', { type: 'restart' }, { size: 27 });
    text(ctx, '84 cards · 20 foes · 15 relics · 3 acts — a new fog every run', W / 2, 772, 16, MUTED, 'center', 600);
    ghostButton(ctx, 1160, 16, 104, 37, state.muted ? '🔇 Muted' : '🔊 Sound', { type: 'mute' }, 16);
  }

  // ---------- entry point ----------
  MT2.Render = {
    draw: function (ctx, state, t) {
      if (!ctx) return;
      state = state || { screen: 'title' };
      if (t == null) t = 0;
      if (t > 10000) t = t / 1000;
      MT2.UI.zones = [];
      if (MT2.FX && lastT != null) MT2.FX.update(Math.min(0.05, Math.max(0, t - lastT)));
      lastT = t;

      ctx.save();
      if (MT2.FX && MT2.FX.offset) {
        var off = MT2.FX.offset();
        ctx.translate(off.x, off.y);
      }
      switch (state.screen) {
        case 'combat': drawCombat(ctx, state, t); break;
        case 'map': drawMap(ctx, state, t); break;
        case 'reward': drawReward(ctx, state, t); break;
        case 'shop': drawShop(ctx, state, t); break;
        case 'rest': drawRest(ctx, state, t); break;
        case 'event': drawEvent(ctx, state, t); break;
        case 'victory': drawEnd(ctx, state, t, true); break;
        case 'defeat': drawEnd(ctx, state, t, false); break;
        case 'title':
        default: drawTitle(ctx, state, t); break;
      }
      ctx.restore();
      if (MT2.FX) MT2.FX.draw(ctx);
    }
  };
})();
