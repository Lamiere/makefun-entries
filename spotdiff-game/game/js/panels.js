// Dua Pasar — panel geometry, backdrop painting and the 36 object shapes.
// Layout is the single source of truth for where things are on the
// 1280x900 canvas; main.js hit-tests through it, hud.js draws chrome
// into the same rectangles.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});

  var GEO = {
    W: 1280, H: 900,
    headerH: 104,
    panelY: 118,
    panel: 560,
    messageY: 700,
    chipsY: 736, chipH: 40,
    buttonsY: 806, buttonH: 46,
    scenesX: 48, scenesY: 146, tileW: 94, tileH: 74, tileGap: 5
  };

  function currentGap() {
    var s = DP.App && DP.App.state;
    return s ? s.panelGap : DP.CONFIG.GAP_START;
  }
  function panelRect(panel) {
    var gap = currentGap();
    var leftX = Math.round((GEO.W - (GEO.panel * 2 + gap)) / 2);
    return {
      x: panel === 0 ? leftX : leftX + GEO.panel + gap,
      y: GEO.panelY, w: GEO.panel, h: GEO.panel
    };
  }

  var BUTTONS = [
    { name: 'hint', x: 742, w: 118 },
    { name: 'scenes', x: 872, w: 118 },
    { name: 'restart', x: 1002, w: 118 },
    { name: 'next', x: 1132, w: 118 }
  ].map(function (b) {
    return { name: b.name, x: b.x, y: GEO.buttonsY, w: b.w, h: GEO.buttonH };
  });

  DP.Layout = {
    GEO: GEO,
    BUTTONS: BUTTONS,
    panelRect: panelRect,
    crackCenterX: function () { return GEO.W / 2; },
    panelAt: function (x, y) {
      var s = DP.App && DP.App.state;
      if (s && s.screen === 'scenes') return null;
      for (var p = 0; p < 2; p++) {
        var r = panelRect(p);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return { panel: p, x: Math.round(x - r.x), y: Math.round(y - r.y) };
        }
      }
      return null;
    },
    buttonAt: function (x, y) {
      var s = DP.App && DP.App.state;
      if (s && s.screen === 'scenes') return null;
      for (var i = 0; i < BUTTONS.length; i++) {
        var b = BUTTONS[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          if (b.name === 'next' && !(s && s.status === 'win')) return null;
          if (b.name === 'hint' && !(s && s.status === 'hunt' && s.hintsLeft > 0)) return null;
          return b.name;
        }
      }
      return null;
    },
    sceneTileRect: function (index) {
      var setting = Math.floor(index / 12);
      var tier = index % 12;
      return {
        x: GEO.scenesX + tier * (GEO.tileW + GEO.tileGap),
        y: GEO.scenesY + setting * (GEO.tileH + GEO.tileGap),
        w: GEO.tileW, h: GEO.tileH
      };
    },
    sceneTileAt: function (x, y) {
      var s = DP.App && DP.App.state;
      if (!s || s.screen !== 'scenes') return -1;
      for (var i = 0; i < DP.CONFIG.SCENE_COUNT; i++) {
        var r = DP.Layout.sceneTileRect(i);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
      }
      return -1;
    }
  };

  function hsl(h, s, l, a) {
    h = ((h % 360) + 360) % 360;
    return a === undefined
      ? 'hsl(' + h + ',' + s + '%,' + l + '%)'
      : 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')';
  }
  DP.hsl = hsl;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  DP.roundRect = roundRect;

  // ---- backdrop: identical on both panels (seeded by scene only) ----
  function drawSilhouette(ctx, kind, hue, w) {
    ctx.save();
    ctx.fillStyle = hsl(hue, 38, 11, 0.85);
    ctx.strokeStyle = hsl(hue, 38, 11, 0.85);
    var horizon = 392;
    var i, x;
    if (kind === 'roofs') {
      for (i = 0; i < 7; i++) {
        x = i * 84 - 10;
        ctx.fillRect(x, horizon - 46 - (i % 3) * 16, 76, 90);
        ctx.beginPath();
        ctx.moveTo(x - 6, horizon - 46 - (i % 3) * 16);
        ctx.lineTo(x + 38, horizon - 86 - (i % 3) * 16);
        ctx.lineTo(x + 82, horizon - 46 - (i % 3) * 16);
        ctx.closePath(); ctx.fill();
      }
    } else if (kind === 'masts' || kind === 'piles') {
      ctx.lineWidth = 5;
      for (i = 0; i < 8; i++) {
        x = 30 + i * 72;
        ctx.beginPath(); ctx.moveTo(x, horizon + 60); ctx.lineTo(x, horizon - 120 - (i % 3) * 26); ctx.stroke();
        if (kind === 'masts') {
          ctx.beginPath();
          ctx.moveTo(x, horizon - 118 - (i % 3) * 26);
          ctx.lineTo(x + 34, horizon - 30);
          ctx.lineTo(x, horizon - 30);
          ctx.closePath(); ctx.fill();
        }
      }
    } else if (kind === 'terraces') {
      for (i = 0; i < 5; i++) {
        ctx.fillRect(0, horizon - 70 + i * 34, w - i * 46, 20);
      }
    } else if (kind === 'arches') {
      ctx.lineWidth = 13;
      for (i = 0; i < 5; i++) {
        x = 66 + i * 112;
        ctx.beginPath(); ctx.arc(x, horizon + 30, 46, Math.PI, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 46, horizon + 30); ctx.lineTo(x - 46, horizon + 78); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 46, horizon + 30); ctx.lineTo(x + 46, horizon + 78); ctx.stroke();
      }
    } else if (kind === 'awnings') {
      for (i = 0; i < 6; i++) {
        x = i * 96 - 8;
        ctx.fillRect(x, horizon - 58, 88, 10);
        for (var j = 0; j < 4; j++) {
          ctx.beginPath(); ctx.arc(x + 12 + j * 22, horizon - 48, 11, 0, Math.PI); ctx.fill();
        }
        ctx.fillRect(x + 6, horizon - 48, 7, 96);
        ctx.fillRect(x + 75, horizon - 48, 7, 96);
      }
    } else if (kind === 'beams') {
      ctx.lineWidth = 10;
      for (i = 0; i < 6; i++) {
        x = i * 104;
        ctx.beginPath(); ctx.moveTo(x, horizon + 70); ctx.lineTo(x + 70, horizon - 110); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 70, horizon + 70); ctx.lineTo(x, horizon - 110); ctx.stroke();
      }
      ctx.fillRect(0, horizon - 118, w, 12);
    } else { // canopy
      for (i = 0; i < 9; i++) {
        x = 26 + i * 66;
        ctx.beginPath(); ctx.arc(x, horizon - 74 - (i % 3) * 22, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x - 4, horizon - 60, 8, 120);
      }
    }
    ctx.restore();
  }

  function drawBackdrop(ctx, scene) {
    var b = scene.backdrop;
    var w = GEO.panel, h = GEO.panel;
    ctx.fillStyle = hsl(b.skyHue, 42, 17 - b.darkness * 7);
    ctx.fillRect(0, 0, w, h);
    // distant band + ground
    ctx.fillStyle = hsl(b.skyHue, 36, 23 - b.darkness * 6);
    ctx.fillRect(0, 300, w, 110);
    ctx.fillStyle = hsl(b.groundHue, 34, 19);
    ctx.fillRect(0, 410, w, h - 410);
    ctx.fillStyle = hsl(b.groundHue, 30, 15);
    for (var gy = 0; gy < 4; gy++) ctx.fillRect(0, 446 + gy * 34, w, 3);
    // stars / motes, same on both panels
    var r = DP.rng(4242 ^ (scene.index * 7919));
    ctx.fillStyle = 'hsla(46,90%,82%,0.75)';
    for (var i = 0; i < 46; i++) {
      var sx = r() * w, sy = r() * 270, sr = 0.8 + r() * 1.7;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    // string lights across the top, a market signature
    ctx.strokeStyle = 'hsla(40,60%,70%,0.5)';
    ctx.lineWidth = 2;
    for (var row = 0; row < 2; row++) {
      ctx.beginPath();
      for (var lx = 0; lx <= w; lx += 16) {
        var ly = 26 + row * 44 + Math.sin((lx / w) * Math.PI * 3 + row) * 9;
        if (lx === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
      }
      ctx.stroke();
      for (var bx = 24; bx < w; bx += 48) {
        var by = 26 + row * 44 + Math.sin((bx / w) * Math.PI * 3 + row) * 9;
        ctx.fillStyle = hsl(38 + ((bx + row * 30) % 40), 92, 66);
        ctx.beginPath(); ctx.arc(bx, by + 7, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawSilhouette(ctx, b.silhouette, b.skyHue, w);
  }

  // ---- the 36 shapes, drawn centred on 0,0 with width s ----
  function shapePath(ctx, shape, s, main, accent, dark, light) {
    var u = s / 2; // half width
    ctx.fillStyle = main;
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(2, s * 0.045);
    ctx.lineJoin = 'round';
    function poly(points, fill) {
      ctx.beginPath();
      ctx.moveTo(points[0][0] * u, points[0][1] * u);
      for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0] * u, points[i][1] * u);
      ctx.closePath();
      ctx.fillStyle = fill || main;
      ctx.fill(); ctx.stroke();
    }
    function circ(x, y, r, fill) {
      ctx.beginPath(); ctx.arc(x * u, y * u, r * u, 0, Math.PI * 2);
      ctx.fillStyle = fill || main; ctx.fill(); ctx.stroke();
    }
    function rect(x, y, w, h, fill) {
      ctx.fillStyle = fill || main;
      ctx.fillRect(x * u, y * u, w * u, h * u);
      ctx.strokeRect(x * u, y * u, w * u, h * u);
    }
    function line(x1, y1, x2, y2, width, colour) {
      ctx.strokeStyle = colour || dark;
      ctx.lineWidth = Math.max(2, s * (width || 0.06));
      ctx.beginPath(); ctx.moveTo(x1 * u, y1 * u); ctx.lineTo(x2 * u, y2 * u); ctx.stroke();
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(2, s * 0.045);
    }
    switch (shape) {
      case 'lantern':
        rect(-0.34, -0.86, 0.68, 0.16, accent);
        circ(0, -0.05, 0.72, main);
        ctx.strokeStyle = accent; ctx.lineWidth = Math.max(1.6, s * 0.035);
        [-0.42, 0, 0.42].forEach(function (fx) {
          ctx.beginPath(); ctx.ellipse(fx * u * 0.6, -0.05 * u, Math.abs(fx) * u + 2, 0.7 * u, 0, 0, Math.PI * 2); ctx.stroke();
        });
        rect(-0.3, 0.62, 0.6, 0.14, accent);
        line(0, 0.76, 0, 1.02, 0.05, accent);
        break;
      case 'stall':
        poly([[-1, -0.42], [1, -0.42], [0.78, -0.92], [-0.78, -0.92]], accent);
        rect(-0.78, -0.42, 1.56, 1.14, main);
        rect(-0.78, 0.18, 1.56, 0.2, light);
        circ(-0.42, -0.08, 0.17, accent); circ(0, -0.08, 0.17, light); circ(0.42, -0.08, 0.17, accent);
        break;
      case 'umbrella':
        ctx.beginPath(); ctx.arc(0, -0.12 * u, 0.98 * u, Math.PI, 0); ctx.closePath();
        ctx.fillStyle = main; ctx.fill(); ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.moveTo(0, -1.1 * u); ctx.lineTo(0.5 * u, -0.12 * u); ctx.lineTo(-0.5 * u, -0.12 * u); ctx.closePath(); ctx.fill();
        line(0, -0.12, 0, 0.86, 0.07);
        ctx.beginPath(); ctx.arc(0.16 * u, 0.86 * u, 0.16 * u, 0, Math.PI); ctx.stroke();
        break;
      case 'crate':
        rect(-0.82, -0.66, 1.64, 1.4, main);
        line(-0.82, -0.66, 0.82, 0.74, 0.07, accent);
        line(0.82, -0.66, -0.82, 0.74, 0.07, accent);
        rect(-0.82, -0.66, 1.64, 0.22, accent);
        break;
      case 'barrel':
        poly([[-0.58, -0.84], [0.58, -0.84], [0.78, 0], [0.58, 0.84], [-0.58, 0.84], [-0.78, 0]], main);
        rect(-0.72, -0.42, 1.44, 0.15, accent);
        rect(-0.72, 0.3, 1.44, 0.15, accent);
        break;
      case 'fish':
        ctx.beginPath();
        ctx.moveTo(-0.95 * u, 0);
        ctx.quadraticCurveTo(-0.2 * u, -0.72 * u, 0.55 * u, -0.3 * u);
        ctx.quadraticCurveTo(0.95 * u, 0, 0.55 * u, 0.3 * u);
        ctx.quadraticCurveTo(-0.2 * u, 0.72 * u, -0.95 * u, 0);
        ctx.fillStyle = main; ctx.fill(); ctx.stroke();
        poly([[-0.82, 0], [-1.18, -0.5], [-1.18, 0.5]], accent);
        circ(0.52, -0.14, 0.11, light);
        break;
      case 'boat':
        poly([[-0.98, 0.18], [0.98, 0.18], [0.66, 0.74], [-0.66, 0.74]], main);
        line(0, 0.18, 0, -0.98, 0.07);
        poly([[0.06, -0.95], [0.06, 0.05], [0.72, 0.05]], accent);
        poly([[-0.06, -0.8], [-0.06, 0.05], [-0.58, 0.05]], light);
        break;
      case 'train':
        rect(-0.95, -0.5, 1.9, 0.95, main);
        rect(-0.95, -0.86, 1.1, 0.38, accent);
        rect(-0.78, -0.3, 0.34, 0.36, light); rect(-0.3, -0.3, 0.34, 0.36, light);
        rect(0.2, -0.3, 0.34, 0.36, light); rect(0.64, -0.3, 0.24, 0.36, light);
        circ(-0.58, 0.62, 0.22, dark); circ(0.05, 0.62, 0.22, dark); circ(0.66, 0.62, 0.22, dark);
        break;
      case 'cup':
        poly([[-0.62, -0.55], [0.62, -0.55], [0.48, 0.72], [-0.48, 0.72]], main);
        ctx.beginPath(); ctx.arc(0.72 * u, -0.05 * u, 0.3 * u, -1.2, 1.2); ctx.stroke();
        rect(-0.62, -0.72, 1.24, 0.18, accent);
        line(-0.25, -0.95, -0.18, -1.18, 0.05, light);
        line(0.22, -0.95, 0.3, -1.18, 0.05, light);
        break;
      case 'kettle':
        circ(0, 0.18, 0.68, main);
        poly([[0.55, -0.05], [1.05, -0.55], [0.92, 0.08], [0.6, 0.32]], accent);
        ctx.beginPath(); ctx.arc(0, -0.28 * u, 0.5 * u, Math.PI, 0); ctx.stroke();
        rect(-0.24, -0.72, 0.48, 0.18, accent);
        break;
      case 'wheel':
        circ(0, 0, 0.88, 'rgba(0,0,0,0)');
        ctx.lineWidth = Math.max(3, s * 0.11); ctx.strokeStyle = main;
        ctx.beginPath(); ctx.arc(0, 0, 0.84 * u, 0, Math.PI * 2); ctx.stroke();
        for (var wi = 0; wi < 6; wi++) {
          var wa = wi * Math.PI / 3;
          line(0, 0, Math.cos(wa) * 0.84, Math.sin(wa) * 0.84, 0.05, accent);
        }
        circ(0, 0, 0.2, accent);
        break;
      case 'gear':
        ctx.fillStyle = main; ctx.strokeStyle = dark;
        ctx.beginPath();
        for (var gi = 0; gi < 8; gi++) {
          var ga = gi * Math.PI / 4;
          var gx = Math.cos(ga), gy = Math.sin(ga);
          ctx.save(); ctx.translate(gx * 0.78 * u, gy * 0.78 * u); ctx.rotate(ga);
          ctx.fillRect(-0.13 * u, -0.16 * u, 0.3 * u, 0.32 * u);
          ctx.restore();
        }
        circ(0, 0, 0.72, main);
        circ(0, 0, 0.3, light);
        break;
      case 'tree':
        rect(-0.11, 0.28, 0.22, 0.66, dark);
        circ(0, -0.42, 0.62, main);
        circ(-0.48, -0.05, 0.42, main);
        circ(0.48, -0.05, 0.42, accent);
        circ(-0.2, -0.55, 0.1, light); circ(0.3, -0.3, 0.1, light);
        break;
      case 'flower':
        line(0, 0.95, 0, 0.05, 0.07, dark);
        for (var fi = 0; fi < 6; fi++) {
          var fa = fi * Math.PI / 3;
          circ(Math.cos(fa) * 0.44, -0.42 + Math.sin(fa) * 0.44, 0.34, fi % 2 ? accent : main);
        }
        circ(0, -0.42, 0.3, light);
        poly([[0, 0.55], [-0.55, 0.3], [-0.1, 0.78]], accent);
        break;
      case 'bench':
        rect(-0.92, -0.62, 1.84, 0.17, main);
        rect(-0.92, -0.28, 1.84, 0.17, accent);
        rect(-0.92, 0.12, 1.84, 0.18, main);
        rect(-0.8, 0.3, 0.16, 0.62, dark);
        rect(0.64, 0.3, 0.16, 0.62, dark);
        break;
      case 'lamp':
        line(0, 0.95, 0, -0.35, 0.08, dark);
        poly([[-0.42, -0.35], [0.42, -0.35], [0.26, -0.95], [-0.26, -0.95]], accent);
        circ(0, -0.62, 0.24, light);
        rect(-0.34, 0.88, 0.68, 0.14, dark);
        break;
      case 'kite':
        poly([[0, -1], [0.66, -0.1], [0, 0.95], [-0.66, -0.1]], main);
        poly([[0, -1], [0.66, -0.1], [0, -0.1]], accent);
        line(0, 0.95, -0.3, 1.3, 0.04, light);
        circ(-0.3, 1.32, 0.09, accent);
        break;
      case 'basket':
        poly([[-0.78, -0.28], [0.78, -0.28], [0.58, 0.8], [-0.58, 0.8]], main);
        rect(-0.84, -0.46, 1.68, 0.2, accent);
        ctx.beginPath(); ctx.arc(0, -0.4 * u, 0.62 * u, Math.PI, 0); ctx.stroke();
        circ(-0.34, -0.62, 0.2, accent); circ(0.05, -0.72, 0.22, light); circ(0.42, -0.6, 0.19, accent);
        break;
      case 'jar':
        poly([[-0.34, -0.85], [0.34, -0.85], [0.62, -0.3], [0.62, 0.55], [0.4, 0.85], [-0.4, 0.85], [-0.62, 0.55], [-0.62, -0.3]], main);
        rect(-0.4, -1, 0.8, 0.18, accent);
        rect(-0.62, 0.02, 1.24, 0.26, light);
        break;
      case 'sign':
        rect(-0.09, -0.1, 0.18, 1.05, dark);
        poly([[-0.85, -0.85], [0.55, -0.85], [0.92, -0.52], [0.55, -0.2], [-0.85, -0.2]], main);
        circ(-0.5, -0.52, 0.13, light);
        line(-0.2, -0.52, 0.42, -0.52, 0.09, accent);
        break;
      case 'clock':
        circ(0, -0.1, 0.82, light);
        ctx.strokeStyle = main; ctx.lineWidth = Math.max(3, s * 0.09);
        ctx.beginPath(); ctx.arc(0, -0.1 * u, 0.8 * u, 0, Math.PI * 2); ctx.stroke();
        line(0, -0.1, 0, -0.62, 0.07, dark);
        line(0, -0.1, 0.42, 0.12, 0.07, accent);
        rect(-0.5, 0.78, 1, 0.16, main);
        break;
      case 'bird':
        ctx.beginPath(); ctx.ellipse(0, 0.05 * u, 0.72 * u, 0.5 * u, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = main; ctx.fill(); ctx.stroke();
        circ(0.58, -0.42, 0.34, main);
        poly([[0.86, -0.42], [1.22, -0.3], [0.86, -0.18]], accent);
        ctx.beginPath(); ctx.ellipse(-0.12 * u, 0, 0.42 * u, 0.24 * u, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = accent; ctx.fill(); ctx.stroke();
        line(-0.1, 0.55, -0.1, 0.9, 0.05); line(0.25, 0.55, 0.25, 0.9, 0.05);
        break;
      case 'cat':
        circ(0, 0.28, 0.58, main);
        circ(0, -0.48, 0.46, main);
        poly([[-0.42, -0.72], [-0.48, -1.12], [-0.08, -0.88]], accent);
        poly([[0.42, -0.72], [0.48, -1.12], [0.08, -0.88]], accent);
        ctx.beginPath(); ctx.arc(0.72 * u, 0.55 * u, 0.34 * u, -0.4, 2.2); ctx.stroke();
        break;
      case 'flag':
        line(-0.55, 1, -0.55, -1, 0.07, dark);
        ctx.beginPath();
        ctx.moveTo(-0.55 * u, -1 * u);
        ctx.quadraticCurveTo(0.1 * u, -1.18 * u, 0.85 * u, -0.92 * u);
        ctx.quadraticCurveTo(0.1 * u, -0.62 * u, -0.55 * u, -0.42 * u);
        ctx.closePath(); ctx.fillStyle = main; ctx.fill(); ctx.stroke();
        circ(0.12, -0.8, 0.17, light);
        break;
      case 'bridge':
        ctx.lineWidth = Math.max(3, s * 0.13); ctx.strokeStyle = main;
        ctx.beginPath(); ctx.arc(0, 0.55 * u, 0.92 * u, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
        ctx.lineWidth = Math.max(2, s * 0.05); ctx.strokeStyle = accent;
        ctx.beginPath(); ctx.arc(0, 0.55 * u, 0.92 * u, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
        [-0.7, -0.35, 0, 0.35, 0.7].forEach(function (fx) {
          line(fx, -0.05 - (1 - Math.abs(fx)) * 0.32, fx, 0.72, 0.06, dark);
        });
        line(-1, 0.78, 1, 0.78, 0.05, light);
        break;
      case 'house':
        rect(-0.68, -0.12, 1.36, 0.95, main);
        poly([[-0.92, -0.12], [0, -0.95], [0.92, -0.12]], accent);
        rect(-0.18, 0.28, 0.36, 0.55, dark);
        rect(-0.55, 0.08, 0.26, 0.26, light);
        rect(0.3, 0.08, 0.26, 0.26, light);
        break;
      case 'mountain':
        poly([[-1.05, 0.85], [-0.25, -0.95], [0.35, 0.1], [0.62, -0.45], [1.05, 0.85]], main);
        poly([[-0.48, -0.48], [-0.25, -0.95], [-0.02, -0.48], [-0.16, -0.6], [-0.28, -0.44], [-0.38, -0.62]], light);
        circ(0.72, -0.78, 0.2, accent);
        break;
      case 'sun':
        for (var si = 0; si < 8; si++) {
          var sa = si * Math.PI / 4;
          line(Math.cos(sa) * 0.62, Math.sin(sa) * 0.62, Math.cos(sa) * 0.98, Math.sin(sa) * 0.98, 0.09, accent);
        }
        circ(0, 0, 0.58, main);
        break;
      case 'moon':
        // true crescent: outer arc plus an offset inner arc, no masking
        ctx.beginPath();
        ctx.arc(0, 0, 0.82 * u, Math.PI * 0.32, Math.PI * 1.68);
        ctx.quadraticCurveTo(0.62 * u, 0, Math.cos(Math.PI * 0.32) * 0.82 * u, Math.sin(Math.PI * 0.32) * 0.82 * u);
        ctx.closePath();
        ctx.fillStyle = main; ctx.fill(); ctx.stroke();
        circ(0.72, -0.72, 0.13, light);
        circ(-0.42, 0.34, 0.11, accent);
        break;
      case 'star':
        ctx.beginPath();
        for (var ti = 0; ti < 10; ti++) {
          var ta = -Math.PI / 2 + ti * Math.PI / 5;
          var tr = (ti % 2 === 0 ? 0.95 : 0.44) * u;
          var tx = Math.cos(ta) * tr, ty = Math.sin(ta) * tr;
          if (ti === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
        }
        ctx.closePath(); ctx.fillStyle = main; ctx.fill(); ctx.stroke();
        circ(0, 0, 0.18, accent);
        break;
      case 'drum':
        rect(-0.72, -0.62, 1.44, 1.24, main);
        ctx.beginPath(); ctx.ellipse(0, -0.62 * u, 0.72 * u, 0.2 * u, 0, 0, Math.PI * 2);
        ctx.fillStyle = light; ctx.fill(); ctx.stroke();
        line(-0.72, -0.35, 0.72, 0.35, 0.05, accent);
        line(0.72, -0.35, -0.72, 0.35, 0.05, accent);
        line(-0.5, -0.95, -0.15, -0.68, 0.06, dark);
        line(0.55, -0.98, 0.2, -0.68, 0.06, dark);
        break;
      case 'guitar':
        circ(-0.22, 0.38, 0.55, main);
        circ(0.12, 0.02, 0.4, main);
        ctx.save(); ctx.translate(0.42 * u, -0.42 * u); ctx.rotate(-0.7);
        ctx.fillStyle = accent; ctx.fillRect(-0.09 * u, -0.85 * u, 0.18 * u, 0.95 * u);
        ctx.strokeRect(-0.09 * u, -0.85 * u, 0.18 * u, 0.95 * u);
        ctx.restore();
        circ(-0.1, 0.22, 0.2, dark);
        break;
      case 'hat':
        ctx.beginPath(); ctx.ellipse(0, 0.42 * u, 1 * u, 0.26 * u, 0, 0, Math.PI * 2);
        ctx.fillStyle = main; ctx.fill(); ctx.stroke();
        poly([[-0.52, 0.42], [-0.38, -0.62], [0.38, -0.62], [0.52, 0.42]], main);
        rect(-0.46, 0.12, 0.92, 0.2, accent);
        break;
      case 'bottle':
        poly([[-0.2, -1], [0.2, -1], [0.24, -0.45], [0.52, -0.1], [0.52, 0.85], [-0.52, 0.85], [-0.52, -0.1], [-0.24, -0.45]], main);
        rect(-0.52, 0.12, 1.04, 0.42, light);
        rect(-0.24, -1.14, 0.48, 0.16, accent);
        break;
      case 'bicycle':
        circ(-0.62, 0.55, 0.36, 'rgba(0,0,0,0)');
        circ(0.62, 0.55, 0.36, 'rgba(0,0,0,0)');
        line(-0.62, 0.55, -0.05, -0.18, 0.06, main);
        line(-0.05, -0.18, 0.62, 0.55, 0.06, main);
        line(-0.05, -0.18, 0.42, -0.28, 0.06, accent);
        line(0.42, -0.28, 0.62, 0.55, 0.06, accent);
        line(-0.28, -0.34, 0.02, -0.34, 0.08, dark);
        break;
      case 'anchor':
        circ(0, -0.78, 0.2, 'rgba(0,0,0,0)');
        line(0, -0.58, 0, 0.72, 0.1, main);
        line(-0.5, -0.28, 0.5, -0.28, 0.09, accent);
        ctx.lineWidth = Math.max(3, s * 0.1); ctx.strokeStyle = main;
        ctx.beginPath(); ctx.arc(0, 0.18 * u, 0.66 * u, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
        poly([[-0.82, 0.28], [-0.52, 0.18], [-0.66, 0.58]], accent);
        poly([[0.82, 0.28], [0.52, 0.18], [0.66, 0.58]], accent);
        break;
      default:
        circ(0, 0, 0.7, main);
        circ(0, 0, 0.34, accent);
    }
  }

  // Pattern band: four unmistakable weaves worn like a stall ribbon.
  function drawPatternBand(ctx, item, s, accent, dark) {
    var w = s * 0.78, h = Math.max(7, s * 0.17);
    var x = -w / 2, y = s * 0.34;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = dark;
    ctx.fillStyle = dark;
    ctx.lineWidth = 2;
    var i;
    if (item.pattern === 0) { // stripes
      for (i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * w / 5, y + h);
        ctx.lineTo(x + i * w / 5 + h, y);
        ctx.stroke();
      }
    } else if (item.pattern === 1) { // dots
      for (i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x + w * (0.12 + i * 0.19), y + h / 2, h * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (item.pattern === 2) { // grid
      for (i = 1; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * w / 5, y); ctx.lineTo(x + i * w / 5, y + h); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
    } else { // zigzag
      ctx.beginPath();
      for (i = 0; i <= 6; i++) {
        var zx = x + i * w / 6;
        var zy = y + (i % 2 === 0 ? h * 0.78 : h * 0.22);
        if (i === 0) ctx.moveTo(zx, zy); else ctx.lineTo(zx, zy);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, w, h);
  }

  function drawItem(ctx, item) {
    var obj = DP.objectById(item.objId);
    var s = item.s;
    // shadow: 0 leans left, 1 centred, 2 leans right and darker
    var shX = (item.shadow - 1) * s * 0.24;
    ctx.save();
    ctx.fillStyle = 'rgba(8,6,18,' + (0.22 + item.shadow * 0.13) + ')';
    ctx.beginPath();
    ctx.ellipse(item.x + shX, item.y + s * 0.58, s * 0.46, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rot);
    if (item.flip) ctx.scale(-1, 1);
    var main = hsl(obj.hue + item.hueShift, 62, 56);
    var accent = hsl(obj.accent + item.hueShift, 68, 60);
    var dark = hsl(obj.hue + item.hueShift, 45, 24);
    var light = hsl(46, 88, 84);
    shapePath(ctx, obj.shape, s, main, accent, dark, light);

    // painted face: eyes look toward dir, mouth shows expr
    var fr = Math.max(7, s * 0.17);
    ctx.fillStyle = 'hsla(44,90%,90%,0.92)';
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -s * 0.04, fr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#241a2e';
    var look = item.dir * fr * 0.28;
    ctx.beginPath(); ctx.arc(-fr * 0.36 + look, -s * 0.04 - fr * 0.18, Math.max(1.4, fr * 0.13), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(fr * 0.36 + look, -s * 0.04 - fr * 0.18, Math.max(1.4, fr * 0.13), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#241a2e';
    ctx.lineWidth = Math.max(1.4, fr * 0.14);
    ctx.beginPath();
    if (item.expr === 0) ctx.arc(look * 0.5, -s * 0.04 + fr * 0.12, fr * 0.42, 0.25, Math.PI - 0.25);
    else if (item.expr === 1) { ctx.moveTo(-fr * 0.34, -s * 0.04 + fr * 0.42); ctx.lineTo(fr * 0.34, -s * 0.04 + fr * 0.42); }
    else ctx.arc(look * 0.5, -s * 0.04 + fr * 0.4, fr * 0.2, 0, Math.PI * 2);
    ctx.stroke();

    drawPatternBand(ctx, item, s, accent, dark);

    // count pips under the band
    var pips = item.count;
    var pipR = Math.max(2.2, s * 0.045);
    var spacing = pipR * 2.7;
    var startX = -((pips - 1) * spacing) / 2;
    for (var i = 0; i < pips; i++) {
      ctx.beginPath();
      ctx.arc(startX + i * spacing, s * 0.6, pipR, 0, Math.PI * 2);
      ctx.fillStyle = light; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.stroke();
    }

    // label tag, top-left, never mirrored text (counter the flip)
    ctx.save();
    if (item.flip) ctx.scale(-1, 1);
    var tagW = Math.max(17, s * 0.34);
    var tagH = Math.max(13, s * 0.24);
    var tagX = (item.flip ? 1 : -1) * s * 0.52 - tagW / 2;
    var tagY = -s * 0.62 - tagH / 2;
    ctx.fillStyle = 'hsl(44,88%,88%)';
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.5;
    roundRect(ctx, tagX, tagY, tagW, tagH, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1e33';
    ctx.font = '700 ' + Math.max(10, s * 0.19) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, tagX + tagW / 2, tagY + tagH / 2 + 0.5);
    ctx.restore();

    ctx.restore();
  }

  // One twin panel: backdrop, items, markers, hint, aim.
  function drawPanel(ctx, state, panel, items) {
    var r = panelRect(panel);
    ctx.save();
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.fillStyle = 'hsl(38,55%,42%)';
    ctx.fill();
    roundRect(ctx, r.x, r.y, r.w, r.h, 11);
    ctx.clip();
    ctx.translate(r.x, r.y);
    drawBackdrop(ctx, state.scene);
    items.forEach(function (item) { drawItem(ctx, item); });

    // hint: a shrinking dashed circle over the area, both panels
    if (state.hint && state.status === 'hunt') {
      ctx.save();
      ctx.strokeStyle = 'hsla(46,96%,68%,0.95)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(state.hint.x, state.hint.y, state.hint.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'hsla(46,96%,68%,0.35)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(state.hint.x, state.hint.y, state.hint.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // found markers: gold rings on both panels
    state.diffs.forEach(function (d) {
      if (!state.found[d.id]) return;
      ctx.save();
      ctx.strokeStyle = 'hsl(44,96%,62%)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'hsla(20,70%,30%,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82 + 3.4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'hsl(44,96%,62%)';
      ctx.beginPath(); ctx.arc(d.x + d.r * 0.58, d.y - d.r * 0.58, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(d.x + d.r * 0.58 - 4, d.y - d.r * 0.58);
      ctx.lineTo(d.x + d.r * 0.58 - 1, d.y - d.r * 0.58 + 3.4);
      ctx.lineTo(d.x + d.r * 0.58 + 4.4, d.y - d.r * 0.58 - 3.6);
      ctx.stroke();
      ctx.restore();
    });

    // keyboard aim reticle
    if (state.aimActive && state.aim && state.aim.panel === panel && state.status === 'hunt') {
      ctx.save();
      ctx.strokeStyle = 'hsla(150,80%,72%,0.95)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(state.aim.x, state.aim.y, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(state.aim.x - 26, state.aim.y); ctx.lineTo(state.aim.x - 9, state.aim.y);
      ctx.moveTo(state.aim.x + 9, state.aim.y); ctx.lineTo(state.aim.x + 26, state.aim.y);
      ctx.moveTo(state.aim.x, state.aim.y - 26); ctx.lineTo(state.aim.x, state.aim.y - 9);
      ctx.moveTo(state.aim.x, state.aim.y + 9); ctx.lineTo(state.aim.x, state.aim.y + 26);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // panel caption tab
    ctx.save();
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    var label = panel === 0 ? 'PASAR KIRI' : 'PASAR KANAN';
    var tw = ctx.measureText(label).width + 26;
    roundRect(ctx, r.x + r.w / 2 - tw / 2, r.y - 15, tw, 27, 8);
    ctx.fillStyle = 'hsl(28,48%,22%)';
    ctx.fill();
    ctx.strokeStyle = 'hsl(42,70%,55%)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = 'hsl(44,88%,84%)';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y - 1);
    ctx.restore();
  }

  // The crack seam between the panels: width and glow follow state.crack.
  function drawCrack(ctx, state, now) {
    var cx = GEO.W / 2;
    var top = GEO.panelY - 8;
    var height = GEO.panel + 16;
    var crack = DP.clamp(state.crack, 0, 1.35);
    ctx.save();
    if (crack <= 0.02) {
      // healed: a single warm seam of light
      ctx.strokeStyle = 'hsla(46,95%,72%,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, top + height); ctx.stroke();
      ctx.strokeStyle = 'hsla(46,95%,72%,0.28)';
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, top + height); ctx.stroke();
      ctx.restore();
      return;
    }
    var halfW = 3 + crack * 15;
    var r = DP.rng(9871 ^ (state.sceneIndex * 131));
    var points = [];
    for (var y = 0; y <= height; y += 34) {
      points.push({ x: cx + (r() * 2 - 1) * halfW * 0.75, y: top + y });
    }
    // glow underlay
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'hsla(40,96%,60%,' + (0.16 + crack * 0.2) + ')';
    ctx.lineWidth = halfW * 2.6;
    ctx.beginPath();
    points.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    // bright jagged core, flickering a little
    var flicker = 0.82 + 0.18 * Math.sin(now * 0.011);
    ctx.strokeStyle = 'hsla(47,98%,' + Math.round(66 * flicker + 12) + '%,0.96)';
    ctx.lineWidth = 2.4 + crack * 3.2;
    ctx.beginPath();
    points.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    // side branches
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = 'hsla(43,94%,64%,0.75)';
    for (var b = 0; b < points.length; b += 3) {
      var bp = points[b];
      var dir = b % 2 === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(bp.x, bp.y);
      ctx.lineTo(bp.x + dir * (12 + crack * 22), bp.y + 16 + (b % 4) * 5);
      ctx.lineTo(bp.x + dir * (20 + crack * 30), bp.y + 34);
      ctx.stroke();
    }
    ctx.restore();
    if (DP.Effects && DP.Effects.drawCrackEmbers) {
      DP.Effects.drawCrackEmbers(ctx, cx, top, height, crack);
    }
  }

  DP.Panels = {
    drawPanel: drawPanel,
    drawCrack: drawCrack,
    drawBackdrop: drawBackdrop,
    drawItem: drawItem
  };
})();
