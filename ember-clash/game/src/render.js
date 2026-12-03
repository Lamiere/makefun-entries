'use strict';
/* Render — sunset dojo, fighters, HUD, overlays. Pure canvas 2D. */

const Render = {
  draw(ctx, G) {
    this.background(ctx, G);
    this.arena(ctx, G);
    this.particles(ctx, G);
    this.projectiles(ctx, G);
    this.fighter(ctx, G.f1, G);
    this.fighter(ctx, G.f2, G);
    this.hud(ctx, G);
    this.overlay(ctx, G);
  },

  background(ctx, G) {
    const g = ctx.createLinearGradient(0, 0, 0, CFG.H);
    g.addColorStop(0, '#2b1055');
    g.addColorStop(0.45, '#7b2d5e');
    g.addColorStop(0.72, '#e2603a');
    g.addColorStop(1, '#f7b733');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.W, CFG.H);

    // Low sun.
    const sx = 640, sy = 470;
    const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
    sg.addColorStop(0, 'rgba(255,236,170,0.95)');
    sg.addColorStop(0.35, 'rgba(255,170,60,0.75)');
    sg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(sx, sy, 62, 0, Math.PI * 2); ctx.fill();

    // Far mountains (parallax layer 1).
    ctx.fillStyle = '#4a2350';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(140, 380); ctx.lineTo(300, 500); ctx.lineTo(470, 360);
    ctx.lineTo(640, 510); ctx.lineTo(820, 390); ctx.lineTo(990, 520);
    ctx.lineTo(1150, 400); ctx.lineTo(1280, 500); ctx.lineTo(1280, 640); ctx.lineTo(0, 640);
    ctx.closePath(); ctx.fill();
    // Near hills (parallax layer 2).
    ctx.fillStyle = '#33182e';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(220, 470); ctx.lineTo(430, 580); ctx.lineTo(660, 470);
    ctx.lineTo(900, 590); ctx.lineTo(1100, 480); ctx.lineTo(1280, 570);
    ctx.lineTo(1280, 640); ctx.lineTo(0, 640);
    ctx.closePath(); ctx.fill();
    // Birds.
    ctx.strokeStyle = 'rgba(40,16,40,0.8)';
    ctx.lineWidth = 2.5;
    for (const [bx, by, s] of [[300, 150, 14], [360, 120, 11], [920, 170, 13], [990, 135, 10]]) {
      ctx.beginPath();
      ctx.moveTo(bx - s, by); ctx.quadraticCurveTo(bx - s / 2, by - s * 0.7, bx, by);
      ctx.quadraticCurveTo(bx + s / 2, by - s * 0.7, bx + s, by);
      ctx.stroke();
    }
  },

  arena(ctx, G) {
    // Dojo floor: wooden planks.
    const fg = ctx.createLinearGradient(0, CFG.FLOOR_Y, 0, CFG.H);
    fg.addColorStop(0, '#8a5a2e');
    fg.addColorStop(1, '#5d3a1c');
    ctx.fillStyle = fg;
    ctx.fillRect(0, CFG.FLOOR_Y, CFG.W, CFG.H - CFG.FLOOR_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= CFG.W; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, CFG.FLOOR_Y); ctx.lineTo(x - 24, CFG.H); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, CFG.FLOOR_Y + 26); ctx.lineTo(CFG.W, CFG.FLOOR_Y + 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, CFG.FLOOR_Y + 52); ctx.lineTo(CFG.W, CFG.FLOOR_Y + 52); ctx.stroke();
    // Centre emblem.
    ctx.strokeStyle = 'rgba(255,220,150,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(640, CFG.FLOOR_Y + 40, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(640, CFG.FLOOR_Y + 40, 18, 0, Math.PI * 2); ctx.stroke();

    // Torii-style gate posts + torches.
    for (const px of [90, 1190]) {
      ctx.fillStyle = '#3d1f12';
      ctx.fillRect(px - 9, 470, 18, CFG.FLOOR_Y - 470);
      ctx.fillStyle = '#7a3a16';
      ctx.fillRect(px - 14, 462, 28, 12);
    }
    ctx.fillStyle = '#3d1f12';
    ctx.fillRect(76, 452, 1128, 14);
    this.torch(ctx, 150, CFG.FLOOR_Y, G);
    this.torch(ctx, 1130, CFG.FLOOR_Y, G);
  },

  torch(ctx, x, baseY, G) {
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(x - 4, baseY - 74, 8, 74);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 9, baseY - 82, 18, 10);
    const fl = 1 + 0.18 * Math.sin(G.frame * 0.35 + x) + 0.1 * Math.sin(G.frame * 0.9 + x * 2);
    const fg = ctx.createRadialGradient(x, baseY - 100, 2, x, baseY - 100, 34 * fl);
    fg.addColorStop(0, 'rgba(255,240,170,0.95)');
    fg.addColorStop(0.5, 'rgba(255,150,40,0.75)');
    fg.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(x, baseY - 100, 34 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(x, baseY - 122 * fl);
    ctx.quadraticCurveTo(x + 9, baseY - 100, x, baseY - 84);
    ctx.quadraticCurveTo(x - 9, baseY - 100, x, baseY - 122 * fl);
    ctx.fill();
  },

  particles(ctx, G) {
    for (const p of G.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  projectiles(ctx, G) {
    for (const p of G.projectiles) {
      const def = FIGHTER_DEFS[p.kind];
      const gg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 14);
      gg.addColorStop(0, '#ffffff');
      gg.addColorStop(0.35, def.boltCore);
      gg.addColorStop(0.7, def.bolt);
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 14, 0, Math.PI * 2); ctx.fill();
      // Trail.
      ctx.fillStyle = def.bolt;
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(p.x - p.vx * 2.4, p.y, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  },

  fighter(ctx, f, G) {
    const d = f.def;
    const bob = f.state === 'idle' ? Math.sin((G.frame + (f.kind === 'frost' ? 30 : 0)) * 0.09) * 2 : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);

    if (f.state === 'ko') {
      // Lying flat on the floor.
      ctx.rotate(f.facing * 0.06);
      this.body(ctx, f, 0, -26, true);
      ctx.restore();
      return;
    }

    // Shadow stays on the floor even while jumping.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 4 + (CFG.FLOOR_Y - f.y), 46, 8, 0, 0, Math.PI * 2); ctx.fill();

    const crouch = f.state === 'crouch' || f.state === 'block';
    const hipY = crouch ? -58 : -84;
    const shoulderY = crouch ? -104 : -138;
    const headY = crouch ? -128 : -158;
    const flash = f.flash > 0 && (f.flash % 2 === 0);

    ctx.strokeStyle = flash ? '#ffffff' : d.bodyDark;
    ctx.fillStyle = flash ? '#ffffff' : d.body;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';

    // Legs.
    const step = f.state === 'walk' ? Math.sin(f.walkCycle * 0.45) * 14 : 0;
    const legSpread = f.state === 'jump' ? 10 : 20;
    ctx.beginPath(); ctx.moveTo(0, hipY);
    ctx.lineTo(-legSpread + step, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, hipY);
    ctx.lineTo(legSpread - step, -6); ctx.stroke();

    // Torso.
    ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, shoulderY); ctx.stroke();
    // Belt.
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-13, hipY + 4); ctx.lineTo(13, hipY + 4); ctx.stroke();

    // Arms depend on pose.
    ctx.strokeStyle = flash ? '#ffffff' : d.body;
    ctx.lineWidth = 11;
    const reach = f.facing;
    if (f.state === 'attack' && f.atk) {
      const m = MOVES[f.atk.kind];
      const ext = f.atk.frame >= m.startup && f.atk.frame < m.startup + m.active ? 1 : 0.55;
      if (f.atk.kind === 'kick') {
        // Extended leg.
        ctx.strokeStyle = flash ? '#ffffff' : d.bodyDark;
        ctx.lineWidth = 13;
        ctx.beginPath(); ctx.moveTo(0, hipY);
        ctx.lineTo(reach * (52 + ext * 46), hipY + 6 - ext * 8); ctx.stroke();
        // Guard arm.
        ctx.strokeStyle = flash ? '#ffffff' : d.body;
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(reach * 18, shoulderY + 16); ctx.stroke();
      } else if (f.atk.kind === 'fireball') {
        ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(reach * (26 + ext * 22), shoulderY + 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, shoulderY + 6); ctx.lineTo(reach * (24 + ext * 20), shoulderY + 14); ctx.stroke();
        if (f.atk.frame >= m.startup - 2) {
          const gg = ctx.createRadialGradient(reach * 56, shoulderY + 8, 2, reach * 56, shoulderY + 8, 26);
          gg.addColorStop(0, '#ffffff');
          gg.addColorStop(0.5, d.glow);
          gg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gg;
          ctx.beginPath(); ctx.arc(reach * 56, shoulderY + 8, 26, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        // Jab / air punch: one arm extended.
        ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(reach * (30 + ext * 44), shoulderY + 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, shoulderY + 4); ctx.lineTo(reach * 16, shoulderY + 20); ctx.stroke();
      }
    } else if (f.state === 'block' || f.state === 'crouch') {
      ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(reach * 24, shoulderY + 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, shoulderY + 6); ctx.lineTo(reach * 22, shoulderY + 18); ctx.stroke();
    } else if (f.winPose) {
      ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(reach * 14, shoulderY - 44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(-reach * 18, shoulderY + 16); ctx.stroke();
    } else if (f.state === 'hit') {
      ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(-reach * 22, shoulderY - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(-reach * 18, shoulderY + 20); ctx.stroke();
    } else {
      // Guard.
      const sway = Math.sin(G.frame * 0.09) * 3;
      ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(reach * 20, shoulderY + 12 + sway); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, shoulderY + 4); ctx.lineTo(reach * 18, shoulderY + 24 - sway); ctx.stroke();
    }

    // Head.
    ctx.fillStyle = flash ? '#ffffff' : d.skin;
    ctx.beginPath(); ctx.arc(0, headY, 17, 0, Math.PI * 2); ctx.fill();
    // Hair / crest.
    ctx.fillStyle = flash ? '#ffffff' : d.hair;
    ctx.beginPath();
    if (f.kind === 'ember') {
      ctx.moveTo(-16, headY - 6);
      ctx.lineTo(-12, headY - 30); ctx.lineTo(-4, headY - 16);
      ctx.lineTo(2, headY - 32); ctx.lineTo(9, headY - 15);
      ctx.lineTo(16, headY - 26); ctx.lineTo(15, headY - 4);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.moveTo(-15, headY - 8);
      ctx.lineTo(-8, headY - 28); ctx.lineTo(0, headY - 12);
      ctx.lineTo(8, headY - 30); ctx.lineTo(15, headY - 8);
      ctx.closePath(); ctx.fill();
    }
    // Eyes.
    ctx.fillStyle = '#1c0f0a';
    ctx.beginPath(); ctx.arc(f.facing * 6, headY - 1, 2.6, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  },

  /* Lying-down body for the KO pose. */
  body(ctx, f, x, y, lying) {
    const d = f.def;
    ctx.save();
    ctx.translate(x, y);
    if (lying) ctx.rotate(f.facing * Math.PI / 2 * 0.94);
    ctx.strokeStyle = d.bodyDark;
    ctx.fillStyle = d.body;
    ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
    if (lying) {
      // Legs stick out the other way when flat on the floor.
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.stroke();
    }
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(0, -66, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(0, -70, 14, Math.PI, 0); ctx.fill();
    ctx.restore();
  },

  hud(ctx, G) {
    const barW = 470, barH = 26, y = 26;
    this.healthBar(ctx, 40, y, barW, barH, G.f1, false);
    this.healthBar(ctx, CFG.W - 40 - barW, y, barW, barH, G.f2, true);
    // Names.
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText('EMBER', 44, y + barH + 24);
    ctx.textAlign = 'right';
    ctx.fillText('FROST', CFG.W - 44, y + barH + 24);
    // Round pips.
    for (let i = 0; i < CFG.ROUNDS_TO_WIN; i++) {
      ctx.beginPath(); ctx.arc(52 + i * 22, y + barH + 46, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < G.f1.rounds ? '#ffb347' : 'rgba(255,255,255,0.25)'; ctx.fill();
      ctx.beginPath(); ctx.arc(CFG.W - 52 - i * 22, y + barH + 46, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < G.f2.rounds ? '#7fd4ff' : 'rgba(255,255,255,0.25)'; ctx.fill();
    }
    // Timer.
    const cx = CFG.W / 2;
    ctx.fillStyle = '#1c0f1e';
    ctx.beginPath(); ctx.arc(cx, y + 22, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f7b733'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, Math.ceil(G.timer / 60))), cx, y + 24);
    ctx.textBaseline = 'alphabetic';
    // Meter bars.
    this.meterBar(ctx, 40, y + barH + 62, barW, 10, G.f1, false);
    this.meterBar(ctx, CFG.W - 40 - barW, y + barH + 62, barW, 10, G.f2, true);
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffe08a';
    ctx.textAlign = 'left'; ctx.fillText('METER — Q: FIREBALL', 44, y + barH + 88);
    ctx.textAlign = 'right'; ctx.fillText('METER — P: FROST BOLT', CFG.W - 44, y + barH + 88);
    // Round label.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROUND ' + G.round, cx, y + barH + 62);
  },

  healthBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    const frac = f.displayHp / CFG.MAX_HP;
    const live = f.hp / CFG.MAX_HP;
    ctx.fillStyle = '#5d0f0f';
    ctx.fillRect(x, y, w, h);
    // Draining ghost (recent damage).
    ctx.fillStyle = '#ffb347';
    if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
    else ctx.fillRect(x, y, w * frac, h);
    // Live health.
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (f.kind === 'ember') { grad.addColorStop(0, '#ff7b00'); grad.addColorStop(1, '#e8491d'); }
    else { grad.addColorStop(0, '#7fd4ff'); grad.addColorStop(1, '#2f7fd0'); }
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w * (1 - live), y, w * live, h);
    else ctx.fillRect(x, y, w * live, h);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  },

  meterBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#2a1a2e';
    ctx.fillRect(x, y, w, h);
    const frac = f.meter / CFG.MAX_METER;
    ctx.fillStyle = f.meter >= MOVES.fireball.cost ? '#ffe066' : '#b89a4a';
    if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
    else ctx.fillRect(x, y, w * frac, h);
  },

  overlay(ctx, G) {
    if (G.state === 'title') this.title(ctx, G);
    else if (G.state === 'intro') this.banner(ctx, 'ROUND ' + G.round, G.round === 1 ? 'EMBER vs FROST — best of 3' : 'First to 2 rounds takes the match');
    else if (G.state === 'roundEnd') this.banner(ctx, G.banner, G.bannerSub);
    else if (G.state === 'matchEnd') this.matchEnd(ctx, G);
    else if (G.state === 'fight' && G.fightFlash > 0) {
      ctx.globalAlpha = Math.min(1, G.fightFlash / 30);
      this.centerText(ctx, 'FIGHT!', CFG.H / 2 - 40, 84, '#ffe08a');
      ctx.globalAlpha = 1;
    }
  },

  centerText(ctx, text, y, size, color) {
    ctx.font = 'bold ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(20,5,20,0.85)';
    ctx.strokeText(text, CFG.W / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(text, CFG.W / 2, y);
  },

  banner(ctx, main, sub) {
    ctx.fillStyle = 'rgba(15,5,20,0.45)';
    ctx.fillRect(0, 250, CFG.W, 150);
    this.centerText(ctx, main, 330, 76, '#ffe08a');
    if (sub) {
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText(sub, CFG.W / 2, 372);
    }
  },

  title(ctx, G) {
    ctx.fillStyle = 'rgba(12,4,18,0.55)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    this.centerText(ctx, 'EMBER CLASH', 190, 96, '#ffb347');
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('A two-player fighting game — fire meets frost in the sunset dojo', CFG.W / 2, 236);
    // Mode buttons.
    const modes = [
      { label: '1 PLAYER — vs CPU', sub: 'You are EMBER · W A S D + F G Q', y: 330 },
      { label: '2 PLAYERS — LOCAL', sub: 'P2: arrows + K L P', y: 430 },
    ];
    modes.forEach((m, i) => {
      const sel = G.menuIndex === i;
      ctx.fillStyle = sel ? '#ffb347' : 'rgba(255,255,255,0.10)';
      ctx.strokeStyle = sel ? '#fff' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      const bx = CFG.W / 2 - 260, by = m.y - 34, bw = 520, bh = 62;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
      ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = sel ? '#2b0f16' : '#fff';
      ctx.fillText(m.label, CFG.W / 2, m.y + 2);
      ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = sel ? '#5d2f16' : 'rgba(255,255,255,0.75)';
      ctx.fillText(m.sub, CFG.W / 2, m.y + 26);
      G.menuRects[i] = { x: bx, y: by, w: bw, h: bh };
    });
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.textAlign = 'center';
    ctx.fillText('↑ ↓ to choose · Enter to start · Best of 3 · 60-second rounds', CFG.W / 2, 540);
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · Q fireball', CFG.W / 2, 570);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · P frost bolt', CFG.W / 2, 596);
  },

  matchEnd(ctx, G) {
    const winner = G.winner;
    ctx.fillStyle = 'rgba(12,4,18,0.42)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    this.centerText(ctx, (winner ? winner.def.name : 'DRAW') + ' WINS!', 300, 88, winner && winner.kind === 'ember' ? '#ffb347' : '#7fd4ff');
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('Final score — EMBER ' + G.f1.rounds + ' : ' + G.f2.rounds + ' FROST', CFG.W / 2, 360);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('Press R or click anywhere for a rematch', CFG.W / 2, 410);
  },
};
