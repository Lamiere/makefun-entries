// Emberfall Vale — render.js
// All drawing: valley world, entities, day/night lighting, HUD, menus, title.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const lightCanvas = document.createElement('canvas');
lightCanvas.width = CFG.VIEW_W;
lightCanvas.height = CFG.VIEW_H;
const lctx = lightCanvas.getContext('2d');

function screenPos(x, y) { return { x: x - G.camera.x, y: y - G.camera.y }; }

function drawTree(x, y, sway, big) {
  const s = big ? 1.15 : 1;
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(x - 4 * s, y - 6, 8 * s, 22);
  const lean = Math.sin(sway) * 2;
  ctx.fillStyle = '#2d5a27';
  tri(x + lean - 26 * s, y - 8, x + lean + 26 * s, y - 8, x + lean, y - 44 * s);
  ctx.fillStyle = '#35702e';
  tri(x + lean - 20 * s, y - 30, x + lean + 20 * s, y - 30, x + lean, y - 58 * s);
  ctx.fillStyle = '#3f8038';
  tri(x + lean - 13 * s, y - 48, x + lean + 13 * s, y - 48, x + lean, y - 72 * s);
}
function tri(x1, y1, x2, y2, x3, y3) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
}
function drawRock(x, y) {
  ctx.fillStyle = '#8b95a1';
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 8); ctx.lineTo(x - 12, y - 12); ctx.lineTo(x + 6, y - 16);
  ctx.lineTo(x + 18, y - 2); ctx.lineTo(x + 12, y + 10); ctx.lineTo(x - 8, y + 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aab4c0';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 12); ctx.lineTo(x + 6, y - 16); ctx.lineTo(x + 10, y - 4); ctx.lineTo(x - 6, y - 2);
  ctx.closePath(); ctx.fill();
}
function drawBush(x, y, has) {
  ctx.fillStyle = '#2f6b2a';
  ctx.beginPath(); ctx.arc(x, y - 6, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f8a35';
  ctx.beginPath(); ctx.arc(x - 10, y - 2, 12, 0, Math.PI * 2); ctx.arc(x + 11, y - 2, 12, 0, Math.PI * 2); ctx.fill();
  if (has) {
    ctx.fillStyle = '#ff5d7a';
    for (const [dx, dy] of [[-12, -12], [2, -16], [12, -8], [-4, -4], [8, -2]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawFiber(x, y) {
  ctx.strokeStyle = '#b5e48c'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * 5, y + 4);
    ctx.quadraticCurveTo(x + i * 6, y - 10, x + i * 8, y - 16 - Math.abs(i)); ctx.stroke();
  }
}
function drawBranch(x, y) {
  ctx.fillStyle = '#6b4423';
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.5);
  ctx.fillRect(-20, -5, 40, 10);
  ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-20, -5, 40, 4);
  ctx.restore();
}
function drawCampfire(x, y, flame) {
  ctx.fillStyle = '#7d838c';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 16, y + Math.sin(a) * 9, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 12, y - 4); ctx.lineTo(x + 12, y + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 12, y - 4); ctx.lineTo(x - 12, y + 2); ctx.stroke();
  const f = 1 + Math.sin(flame * 9) * 0.18 + Math.sin(flame * 23) * 0.08;
  ctx.fillStyle = '#ff7a1a';
  tri(x - 11, y - 2, x + 11, y - 2, x, y - 26 * f);
  ctx.fillStyle = '#ffc93d';
  tri(x - 6, y - 2, x + 6, y - 2, x, y - 16 * f);
}
function drawShelter(x, y) {
  ctx.fillStyle = '#8a6b45';
  tri(x - 34, y + 12, x + 34, y + 12, x, y - 34);
  ctx.fillStyle = '#a8845a';
  tri(x - 26, y + 12, x + 26, y + 12, x, y - 34);
  ctx.fillStyle = '#2b1d12';
  tri(x - 10, y + 12, x + 10, y + 12, x, y - 12);
  ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 44); ctx.stroke();
}
function drawTrap(x, y, caught) {
  ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 14); ctx.stroke();
  if (caught) {
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.arc(x, y - 4, 8, 0, Math.PI * 2); ctx.fill();
  }
}
function drawWolf(w) {
  const dir = w.state === 'chase' || w.state === 'corner' ? Math.sign(G.player.x - w.x) || 1 : 1;
  ctx.save();
  ctx.translate(w.x, w.y);
  if (w.flash > 0) ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#6f7680';
  ctx.beginPath(); ctx.ellipse(0, -6, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d848e';
  ctx.beginPath(); ctx.arc(20 * dir, -12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14 * dir, -20); ctx.lineTo(17 * dir, -30); ctx.lineTo(21 * dir, -20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(22 * dir, -20); ctx.lineTo(25 * dir, -30); ctx.lineTo(28 * dir, -19); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6f7680'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, -8); ctx.quadraticCurveTo(-32, -14, -30, -26); ctx.stroke();
  ctx.fillStyle = isNight() ? '#ff5346' : '#2b1d12';
  ctx.beginPath(); ctx.arc(23 * dir, -13, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (w.hp < w.maxHp) {
    ctx.fillStyle = '#20242a'; ctx.fillRect(w.x - 18, w.y - 42, 36, 5);
    ctx.fillStyle = '#ff5346'; ctx.fillRect(w.x - 18, w.y - 42, 36 * (w.hp / w.maxHp), 5);
  }
}
function drawRabbit(rb) {
  ctx.fillStyle = '#ddd5c2';
  ctx.beginPath(); ctx.ellipse(rb.x, rb.y - 4, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(rb.x + 9 * rb.dir, rb.y - 10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(rb.x + 6 * rb.dir - 1, rb.y - 24, 3, 10);
  ctx.fillRect(rb.x + 10 * rb.dir - 1, rb.y - 24, 3, 10);
}
function drawPlayer(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (G.invulnT > 0 && Math.floor(G.elapsed * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  // cloak body
  ctx.fillStyle = '#3d6b4f';
  ctx.beginPath(); ctx.moveTo(-12, 12); ctx.lineTo(-9, -8 + bob); ctx.lineTo(9, -8 + bob); ctx.lineTo(12, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c4f3a';
  ctx.fillRect(-12, 8, 24, 4);
  // head + hood
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -14 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d6b4f';
  ctx.beginPath(); ctx.arc(0, -15 + bob, 11, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-11, -15 + bob); ctx.lineTo(11, -15 + bob); ctx.lineTo(0, -27 + bob); ctx.closePath(); ctx.fill();
  // axe in hand
  if (p.axe) {
    const swing = G.swingT > 0 ? Math.sin((0.25 - G.swingT) / 0.25 * Math.PI) * -1.2 : 0;
    ctx.save();
    ctx.translate(12 * p.facing, -4 + bob);
    ctx.rotate(p.facing * (0.5 + swing));
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = '#b8c0cc';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(10, -12); ctx.lineTo(0, -8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // torch glow in hand
  if (p.torchOn) {
    ctx.fillStyle = '#ff9e1a';
    ctx.beginPath(); ctx.arc(-13 * p.facing, -6 + bob, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWorld() {
  const cam = G.camera;
  // ground
  const grad = ctx.createLinearGradient(0, 0, 0, CFG.VIEW_H);
  grad.addColorStop(0, '#3a5c2e');
  grad.addColorStop(1, '#2c4a24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  // speckles
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, CFG.VIEW_W, CFG.VIEW_H); ctx.clip();
  for (const s of G.speckles) {
    const sx = s.x - cam.x, sy = s.y - cam.y;
    if (sx < -5 || sx > CFG.VIEW_W + 5 || sy < -5 || sy > CFG.VIEW_H + 5) continue;
    ctx.fillStyle = s.c > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(sx, sy, 3, 3);
  }
  // river
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath();
  ctx.moveTo(-cam.x, 1300 - cam.y);
  for (let x = -50; x <= CFG.WORLD_W + 50; x += 50) {
    ctx.lineTo(x - cam.x, 1300 + Math.sin(x * 0.004) * 70 - 42 - cam.y);
  }
  for (let x = CFG.WORLD_W + 50; x >= -50; x -= 50) {
    ctx.lineTo(x - cam.x, 1300 + Math.sin(x * 0.004) * 70 + 42 - cam.y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let x = 0; x < CFG.WORLD_W; x += 260) {
    const y = 1300 + Math.sin(x * 0.004) * 70;
    ctx.fillRect(x - cam.x, y - cam.y, 60, 3);
  }
  // world border: dark forest edge
  ctx.strokeStyle = '#1d3318'; ctx.lineWidth = 40;
  ctx.strokeRect(20 - cam.x, 20 - cam.y, CFG.WORLD_W - 40, CFG.WORLD_H - 40);
  ctx.restore();

  // entities sorted by y
  const draws = [];
  for (const n of G.nodes) {
    if (n.hp <= 0 && n.kind !== 'bush' && n.kind !== 'fiber') continue;
    draws.push({ y: n.y, fn: () => {
      if (n.kind === 'tree') drawTree(n.x - cam.x, n.y - cam.y, n.sway + G.elapsed * 0.7);
      else if (n.kind === 'rock') drawRock(n.x - cam.x, n.y - cam.y);
      else if (n.kind === 'bush') drawBush(n.x - cam.x, n.y - cam.y, n.has);
      else if (n.kind === 'fiber') { if (n.has) drawFiber(n.x - cam.x, n.y - cam.y); }
      else if (n.kind === 'branch') drawBranch(n.x - cam.x, n.y - cam.y);
      if (n.hp > 0 && n.hp < n.maxHp && n.kind !== 'bush' && n.kind !== 'fiber') {
        ctx.fillStyle = '#20242a'; ctx.fillRect(n.x - cam.x - 14, n.y - cam.y - 82, 28, 4);
        ctx.fillStyle = '#ffd34d'; ctx.fillRect(n.x - cam.x - 14, n.y - cam.y - 82, 28 * (n.hp / n.maxHp), 4);
      }
    }});
  }
  for (const s of G.structures) {
    draws.push({ y: s.y, fn: () => {
      if (s.kind === 'campfire') drawCampfire(s.x - cam.x, s.y - cam.y, G.elapsed);
      else drawShelter(s.x - cam.x, s.y - cam.y);
    }});
  }
  for (const t of G.traps) draws.push({ y: t.y, fn: () => drawTrap(t.x - cam.x, t.y - cam.y, t.caught) });
  for (const rb of G.rabbits) draws.push({ y: rb.y, fn: () => { ctx.save(); ctx.translate(-cam.x, -cam.y); drawRabbit(rb); ctx.restore(); } });
  for (const w of G.wolves) draws.push({ y: w.y, fn: () => { ctx.save(); ctx.translate(-cam.x, -cam.y); drawWolf(w); ctx.restore(); } });
  if (G.player) draws.push({ y: G.player.y, fn: () => { ctx.save(); ctx.translate(-cam.x, -cam.y); drawPlayer(G.player); ctx.restore(); } });
  draws.sort((a, b) => a.y - b.y);
  for (const d of draws) d.fn();

  // particles + floats (world space)
  for (const pt of G.particles) {
    ctx.globalAlpha = clamp(1 - pt.t / pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - cam.x - pt.size / 2, pt.y - cam.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of G.floats) {
    ctx.globalAlpha = clamp(1 - f.t / f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left'; // floats above used centered text; HUD expects left

  // clouds (soft, screen space drift)
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (const c of G.clouds) {
    const cx = ((c.x + G.elapsed * c.v) % (CFG.WORLD_W + 300)) - cam.x * 0.9;
    const cy = c.y - cam.y * 0.9;
    ctx.beginPath(); ctx.ellipse(cx, cy, 90 * c.s, 22 * c.s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 50 * c.s, cy + 8, 60 * c.s, 16 * c.s, 0, 0, Math.PI * 2); ctx.fill();
  }

  // fireflies at night
  if (isNight()) {
    for (const f of G.fireflies) {
      const a = 0.25 + 0.55 * Math.abs(Math.sin(G.elapsed * 1.5 + f.ph));
      ctx.fillStyle = 'rgba(190,255,120,' + a.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(f.x - cam.x + Math.sin(G.elapsed + f.ph) * 12, f.y - cam.y + Math.cos(G.elapsed * 0.8 + f.ph) * 10, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawLighting() {
  const d = darkness();
  if (d <= 0.01 && !G.player?.torchOn) return;
  lctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = 'rgba(6,8,26,' + d.toFixed(3) + ')';
  lctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  lctx.globalCompositeOperation = 'destination-out';
  const punch = (x, y, r, a) => {
    const g = lctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath(); lctx.arc(x, y, r, 0, Math.PI * 2); lctx.fill();
  };
  const cam = G.camera;
  for (const s of G.structures) {
    if (s.kind === 'campfire') punch(s.x - cam.x, s.y - cam.y, CFG.CAMPFIRE_LIGHT, 0.95);
  }
  if (G.player) {
    if (G.player.torchOn) punch(G.player.x - cam.x, G.player.y - cam.y, 150, 0.9);
    else punch(G.player.x - cam.x, G.player.y - cam.y, 70, 0.55);
  }
  ctx.drawImage(lightCanvas, 0, 0);
}

function bar(x, y, w, h, frac, fg, bg, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fg; ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h - 4);
  ctx.textAlign = 'left';
}

function drawHUD() {
  const p = G.player;
  if (!p) return;
  // top-left panel
  ctx.fillStyle = 'rgba(10,16,12,0.72)';
  ctx.fillRect(12, 12, 300, 108);
  ctx.strokeStyle = '#6b8f5e'; ctx.lineWidth = 1; ctx.strokeRect(12, 12, 300, 108);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', 22, 32);
  bar(22, 40, 280, 16, p.hp / p.maxHp, '#c0392b', '#4a1410', 'HP', Math.ceil(p.hp) + '/' + p.maxHp);
  bar(22, 60, 280, 16, p.hunger / 100, '#e67e22', '#4a2c10', 'Lapar', Math.floor(p.hunger) + '/100');
  ctx.fillStyle = '#cfe3c2'; ctx.font = '13px Georgia, serif';
  ctx.fillText('Hari ke-' + G.day + '  •  ' + fmtClock(hourOfDay()) + '  •  Skor ' + G.score, 22, 96);
  ctx.fillText(isNight() ? 'Malam — serigala aktif!' : 'Siang — aman berkumpul', 22, 112);

  // clock dial top-center
  const cx = CFG.VIEW_W / 2, cy = 40;
  ctx.fillStyle = 'rgba(10,16,12,0.72)';
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6b8f5e'; ctx.stroke();
  const ang = Math.PI * (G.time * 2 - 0.5);
  const sx = cx + Math.cos(ang) * 20, sy = cy + Math.sin(ang) * 20;
  ctx.fillStyle = isNight() ? '#e8e8d8' : '#ffd34d';
  ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cfe3c2'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(fmtClock(hourOfDay()), cx, cy + 46);
  ctx.textAlign = 'left';

  // top-right: mode + achievements
  ctx.fillStyle = 'rgba(10,16,12,0.72)';
  ctx.fillRect(CFG.VIEW_W - 252, 12, 240, 52);
  ctx.strokeStyle = '#6b8f5e'; ctx.strokeRect(CFG.VIEW_W - 252, 12, 240, 52);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(G.endlessNight ? 'Mode: Malam Tanpa Akhir' : 'Mode: Normal', CFG.VIEW_W - 242, 32);
  ctx.fillStyle = '#cfe3c2'; ctx.font = '13px Georgia, serif';
  const got = Object.keys(G.achievements).length;
  ctx.fillText('Pencapaian ' + got + '/' + ACHIEVEMENTS.length + '   •   Serigala diusir: ' + G.wolvesRepelled, CFG.VIEW_W - 242, 52);

  // objective line
  ctx.fillStyle = 'rgba(10,16,12,0.6)';
  const ow = ctx.measureText(G.objective).width + 24;
  ctx.fillRect(12, 128, ow, 24);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(G.objective, 24, 145);

  // hotbar bottom-center
  const slots = [
    { key: '1', name: 'Kayu', n: G.inv.wood, color: '#d9a05b' },
    { key: '2', name: 'Batu', n: G.inv.stone, color: '#b8c0cc' },
    { key: '3', name: 'Berry (F: makan)', n: G.inv.berry, color: '#ff8fb0' },
    { key: '4', name: 'Serat', n: G.inv.fiber, color: '#b5e48c' },
    { key: '5', name: 'Daging Masak (F)', n: G.inv.cooked, color: '#ff9e4d' },
  ];
  const bw = 118, gap = 8, total = slots.length * bw + (slots.length - 1) * gap;
  let bx = (CFG.VIEW_W - total) / 2;
  const by = CFG.VIEW_H - 62;
  slots.forEach((s, i) => {
    const sel = G.selected === i;
    ctx.fillStyle = sel ? 'rgba(255,233,168,0.9)' : 'rgba(10,16,12,0.78)';
    ctx.fillRect(bx, by, bw, 50);
    ctx.strokeStyle = sel ? '#ffd34d' : '#6b8f5e'; ctx.lineWidth = sel ? 2 : 1;
    ctx.strokeRect(bx, by, bw, 50);
    ctx.fillStyle = sel ? '#1d2b1a' : '#cfe3c2'; ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(s.key + '  ' + s.name, bx + 8, by + 18);
    ctx.fillStyle = s.color; ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('x' + s.n, bx + 8, by + 42);
    bx += bw + gap;
  });
  // tools line
  ctx.fillStyle = 'rgba(10,16,12,0.72)';
  ctx.fillRect(12, CFG.VIEW_H - 62, 290, 50);
  ctx.strokeStyle = '#6b8f5e'; ctx.strokeRect(12, CFG.VIEW_H - 62, 290, 50);
  ctx.fillStyle = '#cfe3c2'; ctx.font = '13px Georgia, serif';
  ctx.fillText('Kapak: ' + (p.axe ? 'YA' : 'belum') + '   Obor: ' + (p.torch ? (p.torchOn ? 'NYALA (T)' : 'padam (T)') : 'belum'), 22, CFG.VIEW_H - 42);
  ctx.fillText('Daging: ' + G.inv.meat + '  •  Q: Craft  •  E: Kumpul', 22, CFG.VIEW_H - 22);

  // interaction prompt
  if (G.mode === 'play' && !G.craftOpen) {
    const fire = nearestStructure(p.x, p.y, 'campfire', 95);
    const node = nearestHarvestable(p.x, p.y, CFG.INTERACT_RANGE);
    let prompt = '';
    if (fire && G.inv.meat > 0) prompt = '[E] Masak daging di campfire';
    else if (node) prompt = '[E] ' + ({ tree: 'Tebang pohon', branch: 'Ambil ranting', rock: 'Tambang batu', bush: 'Petik berry', fiber: 'Kumpul serat' })[node.kind];
    else {
      for (const t of G.traps) if (t.caught && dist(p.x, p.y, t.x, t.y) < 60) prompt = '[E] Ambil daging kelinci';
    }
    if (prompt) {
      ctx.font = 'bold 16px Georgia, serif';
      const w = ctx.measureText(prompt).width + 24;
      ctx.fillStyle = 'rgba(10,16,12,0.78)';
      ctx.fillRect((CFG.VIEW_W - w) / 2, CFG.VIEW_H - 128, w, 30);
      ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
      ctx.fillText(prompt, CFG.VIEW_W / 2, CFG.VIEW_H - 107);
      ctx.textAlign = 'left';
    }
  }

  // toasts
  let ty = 170;
  for (const t of G.toasts) {
    ctx.globalAlpha = clamp(1.4 - t.t / t.life, 0, 1);
    ctx.fillStyle = 'rgba(10,16,12,0.8)';
    const w = Math.max(ctx.measureText(t.text).width, ctx.measureText(t.sub).width) + 24;
    ctx.fillRect(CFG.VIEW_W - w - 12, ty, w, t.sub ? 44 : 28);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(t.text, CFG.VIEW_W - w, ty + 18);
    if (t.sub) { ctx.fillStyle = '#cfe3c2'; ctx.font = '12px Georgia, serif'; ctx.fillText(t.sub, CFG.VIEW_W - w, ty + 36); }
    ty += t.sub ? 52 : 36;
  }
  ctx.globalAlpha = 1;

  // hurt vignette
  if (G.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(200,30,20,' + (G.hurtFlash * 0.9).toFixed(2) + ')';
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  }
  // low hunger warning
  if (p.hunger < 25 && G.mode === 'play') {
    ctx.fillStyle = Math.floor(G.elapsed * 2) % 2 === 0 ? '#ff6b5e' : '#ffb347';
    ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('LAPAR! Makan berry (3 + F) atau daging masak (5 + F)', CFG.VIEW_W / 2, 200);
    ctx.textAlign = 'left';
  }
}

function drawCraftMenu() {
  ctx.fillStyle = 'rgba(4,8,6,0.72)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  const pw = 620, ph = 440, px = (CFG.VIEW_W - pw) / 2, py = (CFG.VIEW_H - ph) / 2;
  ctx.fillStyle = '#14231a'; ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CRAFTING — Emberfall Vale', CFG.VIEW_W / 2, py + 36);
  ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#cfe3c2';
  ctx.fillText('Kayu ' + G.inv.wood + '   •   Batu ' + G.inv.stone + '   •   Berry ' + G.inv.berry + '   •   Serat ' + G.inv.fiber + '   •   Daging ' + G.inv.meat, CFG.VIEW_W / 2, py + 60);
  ctx.textAlign = 'left';
  G.craftRects = [];
  let ry = py + 84;
  RECIPES.forEach((r, i) => {
    const ok = canCraft(r);
    const rh = 44;
    ctx.fillStyle = ok ? 'rgba(255,211,77,0.16)' : 'rgba(0,0,0,0.35)';
    ctx.fillRect(px + 20, ry, pw - 40, rh);
    ctx.strokeStyle = ok ? '#ffd34d' : '#4a5a4a'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 20, ry, pw - 40, rh);
    ctx.fillStyle = ok ? '#ffe9a8' : '#8a9a8a'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText((i + 1) + '. ' + r.name, px + 34, ry + 19);
    ctx.fillStyle = '#cfe3c2'; ctx.font = '13px Georgia, serif';
    ctx.fillText(r.desc, px + 34, ry + 36);
    const cost = Object.entries(r.cost).map(([k, v]) => k + ' ' + v + ' (punya ' + (G.inv[k] || 0) + ')').join('  +  ');
    ctx.fillStyle = ok ? '#b5e48c' : '#ff9e9e'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(cost, px + pw - 34, ry + 26);
    ctx.textAlign = 'left';
    G.craftRects.push({ x: px + 20, y: ry, w: pw - 40, h: rh, i });
    ry += rh + 6;
  });
  ctx.fillStyle = '#9fb4a0'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Tekan 1-6 atau klik resep  •  Q / Esc untuk tutup', CFG.VIEW_W / 2, py + ph - 14);
  ctx.textAlign = 'left';
}

function drawTitle() {
  ctx.fillStyle = 'rgba(4,8,6,0.62)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('S U R V I V A L   G A M E', CFG.VIEW_W / 2, 150);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', CFG.VIEW_W / 2, 230);
  ctx.fillStyle = '#cfe3c2';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Bertahanlah di lembah. Kumpulkan, bangun, dan jangan biarkan malam menelanmu.', CFG.VIEW_W / 2, 268);
  G.titleButtons = [];
  const buttons = [
    { label: 'MULAI — Mode Normal', mode: 'normal', y: 340 },
    { label: 'MULAI — Malam Tanpa Akhir', mode: 'endless', y: 410 },
  ];
  for (const b of buttons) {
    const bw = 420, bh = 54, bx = (CFG.VIEW_W - bw) / 2;
    ctx.fillStyle = 'rgba(255,211,77,0.92)';
    ctx.fillRect(bx, b.y, bw, bh);
    ctx.fillStyle = '#1d2b1a'; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(b.label, CFG.VIEW_W / 2, b.y + 34);
    G.titleButtons.push({ x: bx, y: b.y, w: bw, h: bh, mode: b.mode });
  }
  ctx.fillStyle = '#cfe3c2'; ctx.font = '15px Georgia, serif';
  ctx.fillText('WASD gerak  •  E kumpul / masak  •  Q craft  •  1-5 pilih item  •  F pakai  •  T obor  •  Space dodge  •  Klik serang', CFG.VIEW_W / 2, 510);
  ctx.fillText('Siang untuk berkumpul. Malam untuk bertahan. Campfire mengusir serigala, shelter memulihkanmu.', CFG.VIEW_W / 2, 538);
  ctx.fillStyle = '#9fb4a0'; ctx.font = '13px Georgia, serif';
  ctx.fillText('Bertahan 3 hari untuk menang  •  Skor: hari, resource, dan serigala yang kau usir', CFG.VIEW_W / 2, 580);
  ctx.textAlign = 'left';
}

function drawEndScreen() {
  ctx.fillStyle = 'rgba(4,6,8,0.78)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  if (G.mode === 'dead') {
    ctx.fillStyle = '#ff6b5e'; ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('KAMU TIDAK BERTAHAN', CFG.VIEW_W / 2, 300);
  } else {
    ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('KAMU BERTAHAN 3 HARI!', CFG.VIEW_W / 2, 300);
  }
  ctx.fillStyle = '#ffe9a8'; ctx.font = '20px Georgia, serif';
  ctx.fillText('Hari ke-' + G.day + '   •   Skor ' + G.score + '   •   Resource dikumpulkan ' + G.gathered + '   •   Serigala diusir ' + G.wolvesRepelled, CFG.VIEW_W / 2, 350);
  ctx.fillStyle = '#cfe3c2'; ctx.font = '16px Georgia, serif';
  ctx.fillText('Tekan R untuk main lagi', CFG.VIEW_W / 2, 400);
  ctx.textAlign = 'left';
}

function render() {
  // camera follows the player (or slow pan on the title screen)
  const p = G.player;
  if (p) {
    if (G.mode === 'title') {
      G.camera.x = clamp(CFG.WORLD_W / 2 - CFG.VIEW_W / 2 + Math.sin(G.elapsed * 0.05) * 300, 0, CFG.WORLD_W - CFG.VIEW_W);
      G.camera.y = clamp(CFG.WORLD_H / 2 - CFG.VIEW_H / 2 + Math.cos(G.elapsed * 0.04) * 150, 0, CFG.WORLD_H - CFG.VIEW_H);
    } else {
      const tx = clamp(p.x - CFG.VIEW_W / 2, 0, CFG.WORLD_W - CFG.VIEW_W);
      const ty = clamp(p.y - CFG.VIEW_H / 2, 0, CFG.WORLD_H - CFG.VIEW_H);
      G.camera.x = lerp(G.camera.x, tx, 0.12);
      G.camera.y = lerp(G.camera.y, ty, 0.12);
    }
  }
  ctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  drawWorld();
  drawLighting();
  if (G.mode === 'title') { drawHUDTitleOnly(); drawTitle(); return; }
  drawHUD();
  if (G.craftOpen) drawCraftMenu();
  if (G.mode === 'dead' || (G.mode === 'won' && !G.wonShown)) drawEndScreen();
}

function drawHUDTitleOnly() {
  // A slim header on the title screen so the shot reads as a game at a glance.
  ctx.fillStyle = 'rgba(10,16,12,0.72)';
  ctx.fillRect(12, 12, 300, 60);
  ctx.strokeStyle = '#6b8f5e'; ctx.strokeRect(12, 12, 300, 60);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', 22, 34);
  ctx.fillStyle = '#cfe3c2'; ctx.font = '13px Georgia, serif';
  ctx.fillText('Hari ke-1  •  08:53  •  Skor 0', 22, 56);
}
