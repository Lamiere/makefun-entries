// Mercusuar Terakhir II — card faces and hand layout.
// Cards are parchment against the dark sea so names and numbers survive
// at thumbnail size; the suit strip carries the colour coding.
(function () {
  'use strict';
  var MT2 = window.MT2 = window.MT2 || {};

  var CARD_W = 148; // 5 cards at 146 spacing fit between the HUD wings without covering each other's names
  var CARD_H = 232;
  var HAND_Y = 650;

  var SUIT_FALLBACK = {
    Api: '#d84f35',
    Cahaya: '#e9a83a',
    Badai: '#2e8fa3',
    Kaca: '#5fb8a6'
  };
  var RARITY_FALLBACK = {
    common: '#8fa8a0',
    uncommon: '#3fae9c',
    rare: '#ffb03d',
    epic: '#ff7a59',
    legendary: '#ffd94d',
    starter: '#8fa8a0',
    basic: '#8fa8a0'
  };
  var KIND_ICON = {
    attack: '⚔', skill: '🛡', power: '✦', curse: '☠', status: '☁'
  };

  function suitColor(suit) {
    var cfg = MT2.CONFIG || {};
    if (cfg.suitColors && cfg.suitColors[suit]) return cfg.suitColors[suit];
    return SUIT_FALLBACK[suit] || '#7d9b94';
  }

  function rarityColor(rarity) {
    var cfg = MT2.CONFIG || {};
    var key = String(rarity || 'common').toLowerCase();
    if (cfg.rarityColors) {
      if (cfg.rarityColors[rarity]) return cfg.rarityColors[rarity];
      if (cfg.rarityColors[key]) return cfg.rarityColors[key];
    }
    return RARITY_FALLBACK[key] || '#8fa8a0';
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [];
    var line = '';
    for (var i = 0; i < words.length; i++) {
      var trial = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(trial).width <= maxWidth || !line) {
        line = trial;
      } else {
        lines.push(line);
        line = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
      lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '…');
    }
    return lines;
  }

  // Procedural suit emblem inside the art window — one bold silhouette each.
  function drawEmblem(ctx, suit, kind, cx, cy, s, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    if (suit === 'Api') {
      // Flame.
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.6, s * 0.55, 0, s * 0.85);
      ctx.bezierCurveTo(-s * 0.6, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.25);
      ctx.bezierCurveTo(s * 0.38, s * 0.15, s * 0.3, s * 0.6, 0, s * 0.8);
      ctx.bezierCurveTo(-s * 0.3, s * 0.6, -s * 0.38, s * 0.15, 0, -s * 0.25);
      ctx.fill();
    } else if (suit === 'Cahaya') {
      // Lamp with rays.
      ctx.lineWidth = s * 0.16;
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62);
        ctx.lineTo(Math.cos(a) * s * 0.98, Math.sin(a) * s * 0.98);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (suit === 'Badai') {
      // Curling wave.
      ctx.lineWidth = s * 0.24;
      ctx.lineCap = 'round';
      for (var row = 0; row < 3; row++) {
        ctx.beginPath();
        var yy = -s * 0.55 + row * s * 0.55;
        ctx.moveTo(-s, yy);
        ctx.bezierCurveTo(-s * 0.4, yy - s * 0.5, s * 0.1, yy + s * 0.5, s * 0.55, yy);
        ctx.bezierCurveTo(s * 0.8, yy - s * 0.3, s * 0.95, yy - s * 0.1, s, yy);
        ctx.stroke();
      }
    } else {
      // Kaca: glass prism splitting a beam.
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.95);
      ctx.lineTo(s * 0.85, s * 0.8);
      ctx.lineTo(-s * 0.85, s * 0.8);
      ctx.closePath();
      ctx.globalAlpha = 0.75;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#e8fff8';
      ctx.lineWidth = s * 0.12;
      ctx.beginPath();
      ctx.moveTo(-s * 1.05, -s * 0.1);
      ctx.lineTo(-s * 0.1, s * 0.15);
      ctx.lineTo(s * 1.05, -s * 0.45);
      ctx.stroke();
    }
    ctx.restore();
    void kind;
  }

  function drawCard(ctx, card, x, y, w, h, opts) {
    if (!ctx || !card) return;
    opts = opts || {};
    w = w || CARD_W;
    h = h || CARD_H;
    var scale = w / CARD_W;
    if (opts.hover) y -= 30 * scale;
    var suit = card.suit || 'Cahaya';
    var sColor = suitColor(suit);
    var rColor = rarityColor(card.rarity);
    var affordable = opts.affordable !== false;

    ctx.save();
    // Shadow + body.
    ctx.fillStyle = 'rgba(2,10,14,0.55)';
    roundRect(ctx, x + 4, y + (opts.hover ? 14 : 7), w, h, 14 * scale);
    ctx.fill();
    roundRect(ctx, x, y, w, h, 14 * scale);
    ctx.fillStyle = '#f4e7c8';
    ctx.fill();
    ctx.lineWidth = (opts.hover ? 5 : 4) * scale;
    ctx.strokeStyle = opts.hover ? '#ffd94d' : rColor;
    ctx.stroke();
    ctx.clip();

    // Suit strip across the top; the name lives inside it.
    ctx.fillStyle = sColor;
    ctx.fillRect(x, y, w, 40 * scale);
    ctx.fillStyle = 'rgba(6,24,30,0.25)';
    ctx.fillRect(x, y + 36 * scale, w, 4 * scale);

    // Art window: night sea behind the emblem.
    ctx.fillStyle = '#12303a';
    ctx.fillRect(x + 9 * scale, y + 47 * scale, w - 18 * scale, 66 * scale);
    ctx.fillStyle = 'rgba(255,217,77,0.16)';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 80 * scale, 34 * scale, 0, Math.PI * 2);
    ctx.fill();
    drawEmblem(ctx, suit, card.kind, x + w / 2, y + 80 * scale, 26 * scale, sColor);

    // The card's headline number, huge, in the art corner.
    var numMatch = String(card.text || '').match(/\d+/);
    if (numMatch) {
      ctx.font = '800 ' + Math.round(34 * scale) + 'px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5 * scale;
      ctx.strokeStyle = 'rgba(4,18,24,0.85)';
      ctx.strokeText(numMatch[0], x + w - 14 * scale, y + 96 * scale);
      ctx.fillStyle = '#ffd94d';
      ctx.fillText(numMatch[0], x + w - 14 * scale, y + 96 * scale);
    }

    // Suit + kind line.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 ' + Math.round(14 * scale) + 'px system-ui, sans-serif';
    ctx.fillStyle = sColor;
    var kindLabel = String(card.kind || '').toUpperCase();
    var kindIcon = KIND_ICON[String(card.kind || '').toLowerCase()] || '◆';
    ctx.fillText(kindIcon + ' ' + suit.toUpperCase() + (kindLabel ? ' · ' + kindLabel : ''),
      x + w / 2, y + 126 * scale);

    // Rules text.
    ctx.font = '600 ' + Math.round(15.5 * scale) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#22333a';
    var lines = wrapLines(ctx, card.text || '', w - 24 * scale, 5);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x + w / 2, y + (146 + i * 19) * scale);
    }

    // Rarity gem + label, bottom left.
    ctx.save();
    ctx.translate(x + 18 * scale, y + h - 16 * scale);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = rColor;
    var gem = 8 * scale;
    ctx.fillRect(-gem / 2, -gem / 2, gem, gem);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.font = '700 ' + Math.round(12 * scale) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#5a6b66';
    ctx.fillText(String(card.rarity || 'common').toUpperCase(), x + 28 * scale, y + h - 15 * scale);

    ctx.restore();

    // Name (drawn after clip so long names can use the full strip).
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var nameSize = 19 * scale;
    ctx.font = '700 ' + Math.round(nameSize) + 'px Georgia, serif';
    var name = String(card.name || 'Card');
    while (ctx.measureText(name).width > w - 62 * scale && nameSize > 13 * scale) {
      nameSize -= 1;
      ctx.font = '700 ' + Math.round(nameSize) + 'px Georgia, serif';
    }
    ctx.fillStyle = '#fff8e6';
    ctx.fillText(name, x + w / 2 + 14 * scale, y + 21 * scale);
    // Upgraded cards earn a gold star in the strip's right corner.
    if (card.upgraded || /\+$/.test(name)) {
      ctx.font = '800 ' + Math.round(17 * scale) + 'px system-ui, sans-serif';
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('★', x + w - 15 * scale, y + 20 * scale);
    }

    // Cost orb, overlapping the top-left corner.
    var orbR = 21 * scale;
    var orbX = x + 20 * scale;
    var orbY = y + 20 * scale;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fillStyle = affordable ? '#12303a' : '#5a1f1a';
    ctx.fill();
    ctx.lineWidth = 3.5 * scale;
    ctx.strokeStyle = affordable ? '#ffd94d' : '#ff5a47';
    ctx.stroke();
    ctx.font = '800 ' + Math.round(26 * scale) + 'px system-ui, sans-serif';
    ctx.fillStyle = affordable ? '#ffd94d' : '#ff8a7a';
    ctx.fillText(String(card.cost == null ? 0 : card.cost), orbX, orbY + 1);

    // Keyboard number badge, bottom right.
    if (opts.index != null && opts.index >= 0) {
      ctx.beginPath();
      ctx.arc(x + w - 17 * scale, y + h - 17 * scale, 13 * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#12303a';
      ctx.fill();
      ctx.lineWidth = 2 * scale;
      ctx.strokeStyle = '#9fc4ba';
      ctx.stroke();
      ctx.font = '800 ' + Math.round(15 * scale) + 'px system-ui, sans-serif';
      ctx.fillStyle = '#eaf6f1';
      ctx.fillText(String(opts.index + 1), x + w - 17 * scale, y + h - 16 * scale);
    }

    // Unaffordable: dim the whole card, cost already reads red.
    if (!affordable) {
      roundRect(ctx, x, y, w, h, 14 * scale);
      ctx.fillStyle = 'rgba(8,20,26,0.52)';
      ctx.fill();
    }
    ctx.restore();
  }

  // Hand layout: centred under the battlefield, leaving both HUD wings free.
  function layout(count) {
    var slots = [];
    if (!count || count < 1) return slots;
    var spacing = count <= 5 ? 146 : Math.min(146, 700 / (count - 1));
    var totalW = CARD_W + spacing * (count - 1);
    var startX = (1280 - totalW) / 2;
    for (var i = 0; i < count; i++) {
      slots.push({ x: startX + i * spacing, y: HAND_Y, w: CARD_W, h: CARD_H });
    }
    return slots;
  }

  function hitTest(px, py, count) {
    var slots = layout(count);
    // Later cards sit on top where they overlap, so scan back to front.
    for (var i = slots.length - 1; i >= 0; i--) {
      var s = slots[i];
      if (px >= s.x && px <= s.x + s.w && py >= s.y - 30 && py <= s.y + s.h) return i;
    }
    return -1;
  }

  MT2.CardsUI = {
    CARD_W: CARD_W,
    CARD_H: CARD_H,
    layout: layout,
    drawCard: drawCard,
    hitTest: hitTest,
    suitColor: suitColor,
    rarityColor: rarityColor,
    wrapLines: wrapLines
  };
})();
