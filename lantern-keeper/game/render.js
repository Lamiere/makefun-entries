/* render.js — lukis 5 scenes "The Lantern Keeper's Last Night" di canvas.
   Semua gambar digambar dengan kode (shapes + warna solid), TANPA file gambar
   eksternal dan TANPA network. Ekspor: drawScene(ctx, sceneId, state, hoverHotspotId),
   drawHUD(ctx, state). */

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var STARS = (function () {
  var rnd = mulberry32(20261206);
  var arr = [];
  for (var i = 0; i < 130; i++) {
    arr.push({ x: rnd() * 1280, y: rnd() * 380, r: 0.6 + rnd() * 1.4, a: 0.35 + rnd() * 0.6 });
  }
  return arr;
})();

function sceneKind(id) {
  var s = (id || '').toLowerCase();
  if (s.indexOf('lamp') !== -1 || s.indexOf('lighthouse') !== -1 || s.indexOf('puncak') !== -1 || s.indexOf('tower') !== -1) return 'lamp';
  if (s.indexOf('cott') !== -1 || s.indexOf('rumah') !== -1 || s.indexOf('house') !== -1) return 'cottage';
  if (s.indexOf('pier') !== -1 || s.indexOf('dermaga') !== -1 || s.indexOf('dock') !== -1) return 'pier';
  if (s.indexOf('cave') !== -1 || s.indexOf('gua') !== -1) return 'cave';
  if (s.indexOf('cliff') !== -1 || s.indexOf('tebing') !== -1 || s.indexOf('path') !== -1) return 'cliff';
  return 'pier';
}

function lampParts(state) {
  if (!state) return 0;
  if (Array.isArray(state.lampParts)) return state.lampParts.length;
  if (typeof state.lampProgress === 'number') return state.lampProgress;
  return 0;
}

function beamAlpha(state) {
  return 0.08 + 0.20 * lampParts(state);
}

function drawSky(ctx) {
  ctx.fillStyle = '#0b1d33';
  ctx.fillRect(0, 0, 1280, 420);
  for (var i = 0; i < STARS.length; i++) {
    var st = STARS[i];
    ctx.globalAlpha = st.a;
    ctx.fillStyle = '#dfe9f2';
    ctx.fillRect(st.x, st.y, st.r, st.r);
  }
  ctx.globalAlpha = 1;
  // Bulan sabit
  ctx.fillStyle = '#f4e9c8';
  ctx.beginPath(); ctx.arc(1080, 90, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b1d33';
  ctx.beginPath(); ctx.arc(1096, 78, 38, 0, Math.PI * 2); ctx.fill();
  // Awan tipis
  ctx.fillStyle = '#12293f';
  ctx.beginPath(); ctx.ellipse(300, 110, 150, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(700, 70, 110, 16, 0, 0, Math.PI * 2); ctx.fill();
}

function drawSea(ctx, horizonY) {
  ctx.fillStyle = '#0d2b45';
  ctx.fillRect(0, horizonY, 1280, 800 - horizonY);
  ctx.strokeStyle = '#1d4a68';
  ctx.lineWidth = 2;
  for (var i = 0; i < 7; i++) {
    var y = horizonY + 24 + i * 46;
    ctx.beginPath();
    for (var x = 0; x <= 1280; x += 40) {
      var yy = y + Math.sin((x + i * 90) / 90) * 4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Pantulan bulan di laut
  ctx.fillStyle = 'rgba(244, 233, 200, 0.16)';
  for (var j = 0; j < 8; j++) {
    var w = 60 - j * 5;
    ctx.fillRect(1080 - w / 2, horizonY + 30 + j * 40, w, 5);
  }
}

function drawLighthouseTower(ctx, x, baseY, h, state) {
  var wTop = 64, wBot = 92;
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, baseY);
  ctx.lineTo(x - wTop / 2, baseY - h);
  ctx.lineTo(x + wTop / 2, baseY - h);
  ctx.lineTo(x + wBot / 2, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#274b63';
  ctx.fillRect(x - wBot / 2 + 4, baseY - h * 0.66, wBot - 8, 16);
  ctx.fillRect(x - wBot / 2 + 8, baseY - h * 0.33, wBot - 16, 16);
  // Ruang lampu
  ctx.fillStyle = '#1a2f42';
  ctx.fillRect(x - 44, baseY - h - 52, 88, 52);
  var glow = beamAlpha(state);
  ctx.fillStyle = 'rgba(255, 214, 120, ' + Math.min(1, glow + 0.25) + ')';
  ctx.beginPath(); ctx.arc(x, baseY - h - 26, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, baseY - h - 26, 12, 0, Math.PI * 2); ctx.fill();
  // Atap
  ctx.fillStyle = '#274b63';
  ctx.beginPath();
  ctx.moveTo(x - 52, baseY - h - 52); ctx.lineTo(x, baseY - h - 84); ctx.lineTo(x + 52, baseY - h - 52);
  ctx.closePath(); ctx.fill();
  // Sorot cahaya (beam) — makin terang seiring progress lampu
  if (glow > 0.12) {
    ctx.fillStyle = 'rgba(255, 214, 120, ' + glow + ')';
    ctx.beginPath();
    ctx.moveTo(x, baseY - h - 26);
    ctx.lineTo(x + 460, baseY - h - 90);
    ctx.lineTo(x + 460, baseY - h + 30);
    ctx.closePath(); ctx.fill();
  }
}

function drawMira(ctx, x, y, scale) {
  scale = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Siluet Mira: mantel panjang + syal + lentera di tangan
  ctx.fillStyle = '#101c2a';
  ctx.beginPath(); ctx.ellipse(0, -34, 13, 30, 0, 0, Math.PI * 2); ctx.fill(); // badan
  ctx.beginPath(); ctx.arc(0, -72, 11, 0, Math.PI * 2); ctx.fill(); // kepala
  ctx.fillStyle = '#274b63';
  ctx.fillRect(-14, -86, 28, 6); // topi lebar
  ctx.fillRect(-5, -92, 10, 8);
  ctx.fillStyle = '#101c2a';
  ctx.fillRect(-13, -30, 7, 30); // kaki kiri
  ctx.fillRect(6, -30, 7, 30);   // kaki kanan
  // Lengan + lentera
  ctx.strokeStyle = '#101c2a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(10, -52); ctx.lineTo(26, -34); ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(20, -34, 12, 16); // lentera
  ctx.fillStyle = 'rgba(255, 214, 120, 0.35)';
  ctx.beginPath(); ctx.arc(26, -26, 26, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawNPC(ctx, npc, state) {
  var pos = { bram: { x: 880, y: 560 }, sari: { x: 1020, y: 570 }, camar: { x: 640, y: 300 } };
  var p = pos[(npc.id || '').toLowerCase()] || { x: 700, y: 560 };
  var x = (typeof npc.x === 'number') ? npc.x : p.x;
  var y = (typeof npc.y === 'number') ? npc.y : p.y;
  var id = (npc.id || '').toLowerCase();
  if (id.indexOf('camar') !== -1 || id.indexOf('gull') !== -1) {
    // The thieving gull: WHITE bird on a twig nest, so it reads against the night sky.
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y + 22, 42, 12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y + 22, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e8eef4';
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.quadraticCurveTo(x - 8, y - 18, x, y);
    ctx.quadraticCurveTo(x + 8, y - 18, x + 26, y);
    ctx.quadraticCurveTo(x + 8, y - 6, x, y);
    ctx.quadraticCurveTo(x - 8, y - 6, x - 26, y);
    ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14, y - 10, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.moveTo(x + 20, y - 12); ctx.lineTo(x + 30, y - 9); ctx.lineTo(x + 20, y - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#101c2a';
    ctx.beginPath(); ctx.arc(x + 15, y - 12, 2, 0, Math.PI * 2); ctx.fill();
    return;
  }
  var tall = id.indexOf('bram') !== -1;
  ctx.fillStyle = '#101c2a';
  ctx.beginPath(); ctx.ellipse(x, y - (tall ? 40 : 30), tall ? 16 : 12, tall ? 40 : 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - (tall ? 88 : 68), 12, 0, Math.PI * 2); ctx.fill();
  if (tall) {
    // Topi pelaut + janggut Bram
    ctx.fillStyle = '#274b63';
    ctx.fillRect(x - 15, y - 100, 30, 6);
    ctx.fillStyle = '#dfe9f2';
    ctx.beginPath(); ctx.ellipse(x, y - 68, 9, 8, 0, 0, Math.PI); ctx.fill();
    // Tongkat
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 22, y - 70); ctx.lineTo(x + 26, y); ctx.stroke();
  } else {
    // Sari: rambut panjang + keranjang ikan
    ctx.fillStyle = '#101c2a';
    ctx.fillRect(x - 14, y - 78, 6, 26);
    ctx.fillRect(x + 8, y - 78, 6, 26);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x + 24, y - 18, 12, 0, Math.PI); ctx.stroke();
  }
  ctx.fillStyle = '#101c2a';
  ctx.fillRect(x - 14, y - 8, 8, 10);
  ctx.fillRect(x + 6, y - 8, 8, 10);
}

function paintLampRoom(ctx, scene, state) {
  // Interior ruang lampu: lantai kayu, lensa besar di tengah, jendela laut
  ctx.fillStyle = '#1a2f42';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#0d2b45';
  for (var i = 0; i < 4; i++) ctx.fillRect(90 + i * 300, 60, 130, 200);
  ctx.strokeStyle = '#2a4a66';
  ctx.lineWidth = 6;
  for (var j = 0; j < 4; j++) ctx.strokeRect(90 + j * 300, 60, 130, 200);
  // Lantai kayu
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(0, 560, 1280, 240);
  ctx.strokeStyle = '#2a2013';
  ctx.lineWidth = 2;
  for (var k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(0, 600 + k * 26); ctx.lineTo(1280, 600 + k * 26); ctx.stroke(); }
  // Lensa besar + cahaya
  var glow = beamAlpha(state);
  ctx.fillStyle = 'rgba(255, 214, 120, ' + (glow * 0.9) + ')';
  ctx.beginPath(); ctx.arc(640, 340, 190, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(640, 340, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(640, 340, 78, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#274b63';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(640, 340, 130, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 340, 78, 0, Math.PI * 2); ctx.stroke();
  // Engkol + kaleng minyak di lantai
  ctx.fillStyle = '#274b63';
  ctx.fillRect(180, 500, 90, 60);
  ctx.beginPath(); ctx.arc(225, 500, 26, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(1010, 510, 60, 50);
  ctx.fillRect(1030, 488, 20, 22);
}

function paintCottage(ctx, scene, state) {
  ctx.fillStyle = '#0b1d33';
  ctx.fillRect(0, 420, 1280, 380);
  ctx.fillStyle = '#14291f';
  ctx.fillRect(0, 560, 1280, 240);
  // Cottage: dinding batu, atap, jendela hangat, pintu
  ctx.fillStyle = '#6b5a44';
  ctx.fillRect(420, 330, 440, 250);
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath();
  ctx.moveTo(380, 340); ctx.lineTo(640, 210); ctx.lineTo(900, 340);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(470, 400, 90, 90);
  ctx.fillRect(720, 400, 90, 90);
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 5;
  ctx.strokeRect(470, 400, 90, 90);
  ctx.strokeRect(720, 400, 90, 90);
  ctx.beginPath(); ctx.moveTo(515, 400); ctx.lineTo(515, 490); ctx.moveTo(470, 445); ctx.lineTo(560, 445); ctx.stroke();
  ctx.fillStyle = '#274b63';
  ctx.fillRect(600, 430, 80, 150);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(668, 505, 6, 0, Math.PI * 2); ctx.fill();
  // Cerobong + asap
  ctx.fillStyle = '#4a4038';
  ctx.fillRect(790, 230, 40, 90);
  ctx.fillStyle = 'rgba(223, 233, 242, 0.35)';
  ctx.beginPath(); ctx.ellipse(810, 180, 26, 40, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(830, 120, 20, 30, 0.2, 0, Math.PI * 2); ctx.fill();
  // Tumpukan kayu + tali
  ctx.fillStyle = '#8a6d3b';
  for (var i = 0; i < 5; i++) ctx.fillRect(180 + i * 14, 540 - (i % 2) * 14, 60, 12);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(1060, 540, 34, 0, Math.PI * 2); ctx.stroke();
  // Mercusuar kecil di kejauhan
  drawLighthouseTower(ctx, 1150, 560, 180, state);
}

function paintPier(ctx, scene, state) {
  drawSea(ctx, 430);
  // Dermaga kayu menjorok ke laut
  ctx.fillStyle = '#4a3620';
  ctx.fillRect(120, 470, 1040, 130);
  ctx.strokeStyle = '#2a2013';
  ctx.lineWidth = 3;
  for (var i = 0; i < 13; i++) { ctx.beginPath(); ctx.moveTo(120 + i * 86, 470); ctx.lineTo(120 + i * 86, 600); ctx.stroke(); }
  ctx.fillStyle = '#3a2c1c';
  for (var j = 0; j < 6; j++) ctx.fillRect(160 + j * 170, 600, 22, 90);
  // Tiang lentera dermaga
  ctx.fillStyle = '#101c2a';
  ctx.fillRect(200, 380, 12, 92);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(190, 356, 32, 26);
  ctx.fillStyle = 'rgba(255, 214, 120, 0.30)';
  ctx.beginPath(); ctx.arc(206, 369, 44, 0, Math.PI * 2); ctx.fill();
  // Perahu nelayan Sari (bocor) + jaring
  ctx.fillStyle = '#5a3b22';
  ctx.beginPath();
  ctx.moveTo(700, 620); ctx.lineTo(980, 620); ctx.lineTo(930, 680); ctx.lineTo(750, 680);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#274b63';
  ctx.fillRect(830, 540, 10, 84);
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath(); ctx.moveTo(840, 544); ctx.lineTo(840, 620); ctx.lineTo(920, 620); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(700, 640); ctx.lineTo(760, 600); ctx.lineTo(820, 640); ctx.lineTo(880, 600); ctx.stroke();
  // Mercusuar di ujung tanjung
  drawLighthouseTower(ctx, 150, 470, 260, state);
  // Peti + ember di dermaga
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(1080, 500, 70, 60);
  ctx.fillRect(1090, 480, 50, 22);
  ctx.fillStyle = '#274b63';
  ctx.fillRect(1010, 530, 44, 34);
}

function paintCave(ctx, scene, state) {
  ctx.fillStyle = '#0a1520';
  ctx.fillRect(0, 0, 1280, 800);
  // Mulut gua: lengkung batu gelap
  ctx.fillStyle = '#1a2f42';
  ctx.beginPath();
  ctx.moveTo(0, 800); ctx.lineTo(0, 240);
  ctx.quadraticCurveTo(320, 60, 640, 90);
  ctx.quadraticCurveTo(960, 120, 1280, 220);
  ctx.lineTo(1280, 800); ctx.closePath(); ctx.fill();
  // Langit + laut terlihat dari mulut gua
  ctx.fillStyle = '#0b1d33';
  ctx.beginPath();
  ctx.moveTo(180, 800); ctx.lineTo(180, 330);
  ctx.quadraticCurveTo(640, 190, 1100, 330);
  ctx.lineTo(1100, 800); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4e9c8';
  ctx.beginPath(); ctx.arc(900, 300, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d2b45';
  ctx.fillRect(180, 560, 920, 240);
  ctx.strokeStyle = '#1d4a68';
  ctx.lineWidth = 2;
  for (var i = 0; i < 4; i++) {
    ctx.beginPath();
    for (var x = 180; x <= 1100; x += 40) {
      var yy = 600 + i * 44 + Math.sin((x + i * 70) / 80) * 4;
      if (x === 180) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Stalaktit + stalagmit
  ctx.fillStyle = '#274b63';
  var sx = [300, 430, 700, 900, 1020];
  for (var s = 0; s < sx.length; s++) {
    ctx.beginPath(); ctx.moveTo(sx[s] - 22, 210); ctx.lineTo(sx[s], 300 + (s % 2) * 30); ctx.lineTo(sx[s] + 22, 210); ctx.closePath(); ctx.fill();
  }
  // Kolam pasang berkilau + peti brankas
  ctx.fillStyle = 'rgba(255, 214, 120, 0.20)';
  ctx.beginPath(); ctx.ellipse(640, 700, 220, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(240, 640, 110, 80);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(280, 668, 30, 30);
  // Lentera Mira memantul di dinding gua
  ctx.fillStyle = 'rgba(255, 214, 120, 0.12)';
  ctx.beginPath(); ctx.arc(640, 480, 150, 0, Math.PI * 2); ctx.fill();
}

function paintCliff(ctx, scene, state) {
  drawSea(ctx, 470);
  // Tebing + jalan setapak
  ctx.fillStyle = '#1a2f42';
  ctx.beginPath();
  ctx.moveTo(0, 470); ctx.lineTo(1280, 430); ctx.lineTo(1280, 800); ctx.lineTo(0, 800);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#274b63';
  ctx.beginPath();
  ctx.moveTo(0, 520); ctx.lineTo(1280, 470); ctx.lineTo(1280, 560); ctx.lineTo(0, 610);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.moveTo(0, 600); ctx.lineTo(1280, 540); ctx.lineTo(1280, 600); ctx.lineTo(0, 660);
  ctx.closePath(); ctx.fill();
  // Pagar kayu di tepi tebing
  ctx.strokeStyle = '#4a3620';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, 540); ctx.lineTo(1280, 480); ctx.stroke();
  for (var i = 0; i < 12; i++) {
    ctx.beginPath(); ctx.moveTo(60 + i * 110, 546 - i * 5); ctx.lineTo(60 + i * 110, 500 - i * 5); ctx.stroke();
  }
  // Mercusuar jauh di tanjung
  drawLighthouseTower(ctx, 1130, 470, 240, state);
  // Batu + semak + penanda jalan
  ctx.fillStyle = '#101c2a';
  ctx.beginPath(); ctx.ellipse(300, 700, 70, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(900, 720, 90, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(180, 560, 10, 60);
  ctx.beginPath(); ctx.moveTo(185, 560); ctx.lineTo(230, 572); ctx.lineTo(185, 584); ctx.closePath(); ctx.fill();
  // Ombak menghantam kaki tebing
  ctx.fillStyle = 'rgba(223, 233, 242, 0.5)';
  for (var w = 0; w < 10; w++) {
    ctx.beginPath(); ctx.arc(80 + w * 130, 760 + Math.sin(w * 2) * 8, 10, 0, Math.PI * 2); ctx.fill();
  }
}

function paintGeneric(ctx, scene, state) {
  drawSea(ctx, 430);
  ctx.fillStyle = '#1a2f42';
  ctx.fillRect(0, 430, 1280, 370);
  drawLighthouseTower(ctx, 640, 560, 220, state);
}

function drawCharacters(ctx, scene, state) {
  var kind = sceneKind(scene.id);
  var miraPos = {
    lamp: { x: 1010, y: 560 }, cottage: { x: 640, y: 560 },
    pier: { x: 480, y: 560 }, cave: { x: 640, y: 560 }, cliff: { x: 640, y: 560 }
  }[kind] || { x: 640, y: 560 };
  drawMira(ctx, miraPos.x, miraPos.y, 1);
  var npcs = (window.GAME_DATA && window.GAME_DATA.npcs) || [];
  for (var i = 0; i < npcs.length; i++) {
    if (npcs[i].scene === scene.id) drawNPC(ctx, npcs[i], state);
  }
}

function drawHotspots(ctx, scene, hoverHotspotId) {
  var hs = scene.hotspots || [];
  var t = Date.now() / 500;
  for (var i = 0; i < hs.length; i++) {
    var h = hs[i];
    var cx = h.x + h.w / 2, cy = h.y + h.h / 2;
    var pulse = 0.45 + 0.25 * Math.sin(t + i);
    ctx.fillStyle = 'rgba(255, 214, 120, ' + pulse.toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    if (h.id === hoverHotspotId) {
      ctx.strokeStyle = '#ffd97a';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 214, 120, 0.18)';
      ctx.fillRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8);
    }
  }
}

function drawScene(ctx, sceneId, state, hoverHotspotId) {
  var scenes = (window.GAME_DATA && window.GAME_DATA.scenes) || [];
  var scene = null;
  for (var i = 0; i < scenes.length; i++) if (scenes[i].id === sceneId) { scene = scenes[i]; break; }
  if (!scene) scene = scenes[0];
  if (!scene) return;
  var kind = sceneKind(scene.id);
  drawSky(ctx);
  if (kind === 'lamp') paintLampRoom(ctx, scene, state);
  else if (kind === 'cottage') paintCottage(ctx, scene, state);
  else if (kind === 'pier') paintPier(ctx, scene, state);
  else if (kind === 'cave') paintCave(ctx, scene, state);
  else if (kind === 'cliff') paintCliff(ctx, scene, state);
  else paintGeneric(ctx, scene, state);
  drawCharacters(ctx, scene, state);
  drawHotspots(ctx, scene, hoverHotspotId);
  // Nama scene di kiri atas canvas
  ctx.fillStyle = 'rgba(8, 22, 38, 0.75)';
  ctx.fillRect(16, 16, 30 + scene.name.length * 11, 40);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(scene.name, 30, 37);
}

function drawHUD(ctx, state) {
  var parts = lampParts(state);
  // Signal horn is tracked separately from the 4 lamp parts — never count it here.
  if (state && Array.isArray(state.lampParts)) {
    parts = state.lampParts.filter(function (p) { return p !== 'signal'; }).length;
  }
  var labels = ['Oil', 'Wick', 'Lens', 'Crank'];
  ctx.fillStyle = 'rgba(8, 22, 38, 0.78)';
  ctx.fillRect(16, 66, 250, 108);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIGHTHOUSE LAMP  ' + parts + '/4', 30, 84);
  for (var i = 0; i < 4; i++) {
    var x = 34 + i * 58;
    var y = 118;
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2);
    if (i < parts) {
      ctx.fillStyle = '#f2c14e';
      ctx.fill();
      ctx.fillStyle = '#101c2a';
    } else {
      ctx.fillStyle = '#0e2438';
      ctx.fill();
      ctx.strokeStyle = '#2a4a66';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#7fa3bd';
    }
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(['O', 'W', 'L', 'C'][i], x, y + 1);
    ctx.textAlign = 'left';
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = i < parts ? '#ffd97a' : '#7fa3bd';
    ctx.fillText(labels[i], x - 14, y + 32);
  }
  var solved = (state && Array.isArray(state.solved)) ? state.solved.length : 0;
  ctx.fillStyle = '#e8eef4';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Puzzles solved: ' + solved + '/12', 30, 162);
}
