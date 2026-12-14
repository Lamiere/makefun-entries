// Barisan Bambu — hud.js
// Bilah atas, bar urutan giliran, panel kanan (tujuan, moral, unit,
// popup preview damage, legenda terrain, log), dan layar misi/roster/hasil.
'use strict';

BT.hud = (function () {
  var INK = '#e8e3d0', DIM = '#b7c4ae', GOLD = '#c9a959', PANEL = '#1a3328',
      PANEL2 = '#22402f', LINE = '#2e4a38', RED = '#ff8b94', GREEN = '#8ce99a';

  function text(ctx, str, x, y, size, color, align, bold) {
    ctx.font = (bold ? 'bold ' : '') + size + 'px Georgia, serif';
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.fillText(str, x, y);
  }

  function panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill || PANEL;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function countsLine() {
    var c = BT.counts();
    return c.forms + ' forms · ' + c.missions + ' misi · ' + c.skills +
           ' skill · ' + c.enemies + ' musuh · ' + c.terrain + ' terrain';
  }

  // Bilah atas: judul, hitungan kuota, misi, giliran, emas.
  function topBar(ctx) {
    var st = BT.state;
    ctx.fillStyle = '#142a1f'; ctx.fillRect(0, 0, BT.view.W, 54);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(BT.view.W, 54); ctx.stroke();
    text(ctx, 'BARISAN BAMBU', 18, 36, 27, GOLD, 'left', true);
    text(ctx, countsLine(), 330, 35, 19, INK, 'left', true);
    var right = 'Giliran ' + st.turn + '  ·  ' +
             (st.phase === 'player' ? 'Fase Desa' : 'Fase Perampok') +
             '  ·  Emas ' + (st.gold || 0);
    text(ctx, right, BT.view.W - 18, 35, 18, INK, 'right');
  }

  // Bar urutan giliran: keping unit urut kecepatan, pihak berwarna.
  function turnOrder(ctx) {
    var st = BT.state;
    text(ctx, 'URUTAN', 18, 84, 14, DIM, 'left', true);
    var x = 92, y = 62, w = 104, h = 30;
    (st.turnOrder || []).slice(0, 11).forEach(function (id) {
      var u = BT.unitById(id);
      if (!u || !u.alive) return;
      var sel = st.selectedId === id;
      ctx.fillStyle = u.side === 'player' ? '#1f5138' : '#5c2430';
      if (u.acted) ctx.globalAlpha = 0.45;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = sel ? '#ffd166' : LINE; ctx.lineWidth = sel ? 3 : 1.5;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      var label = u.name.length > 13 ? u.name.slice(0, 12) + '…' : u.name;
      text(ctx, label, x + w / 2, y + 14, 12.5, INK, 'center', sel);
      text(ctx, 'SPD ' + u.speed + ' · HP ' + u.hp, x + w / 2, y + 27, 11, DIM, 'center');
      x += w + 6;
    });
  }

  function moraleBar(ctx, x, y, w, label, value, color) {
    text(ctx, label, x, y + 13, 14, INK, 'left', true);
    var bx = x + 118, bw = w - 118 - 44;
    ctx.fillStyle = '#0e2016'; ctx.fillRect(bx, y, bw, 15);
    ctx.fillStyle = color; ctx.fillRect(bx, y, bw * BT.clamp(value, 0, 100) / 100, 15);
    ctx.strokeStyle = LINE; ctx.strokeRect(bx + 0.5, y + 0.5, bw - 1, 14);
    text(ctx, String(value), bx + bw + 8, y + 13, 14, INK, 'left', true);
  }

  // Popup preview damage: hit%, rentang damage, kritis, balasan, alasan.
  function previewBox(ctx, x, y, w) {
    var p = BT.state.preview;
    panel(ctx, x, y, w, 168, '#2a2118');
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, 166);
    if (!p) {
      text(ctx, 'PREVIEW SERANGAN', x + 14, y + 28, 15, GOLD, 'left', true);
      text(ctx, 'Pilih unit, arahkan kursor ke musuh', x + 14, y + 56, 15, DIM);
      text(ctx, 'dalam jangkauan untuk melihat hit%,', x + 14, y + 78, 15, DIM);
      text(ctx, 'damage, kritis, dan serangan balasan.', x + 14, y + 100, 15, DIM);
      return;
    }
    var a = BT.unitById(p.attackerId), d = BT.unitById(p.defenderId);
    text(ctx, 'PREVIEW SERANGAN', x + 14, y + 26, 15, GOLD, 'left', true);
    text(ctx, (a ? a.name : '?') + '  →  ' + (d ? d.name : '?'), x + 14, y + 50, 12.5, INK, 'left', true);
    var colW = (w - 28) / 3;
    [['HIT', p.hit + '%'], ['DAMAGE', p.dmgMin + '–' + p.dmgMax],
     ['KRITIS', p.crit + '% · ' + p.critDamage]].forEach(function (kv, i) {
      text(ctx, kv[0], x + 14 + i * colW, y + 76, 12, DIM, 'left', true);
      text(ctx, kv[1], x + 14 + i * colW, y + 100, 21, i === 0 ? '#ffd166' : INK, 'left', true);
    });
    var yy = y + 124;
    if (p.lethal) { text(ctx, 'Serangan ini bisa menghabisi musuh!', x + 14, yy, 14, GREEN, 'left', true); yy += 20; }
    if (p.counter) {
      text(ctx, 'Balasan musuh: hit ' + p.counter.hit + '% · dmg ' +
                p.counter.dmgMin + '–' + p.counter.dmgMax, x + 14, yy, 14, RED);
      yy += 20;
    }
    (p.notes || []).slice(0, 2).forEach(function (n) {
      text(ctx, '· ' + n, x + 14, yy, 13.5, DIM); yy += 18;
    });
  }

  function selectedCard(ctx, x, y, w) {
    var st = BT.state;
    var u = BT.unitById(st.selectedId) || BT.unitAt(st.cursor.x, st.cursor.y);
    panel(ctx, x, y, w, 150);
    if (!u) {
      text(ctx, 'UNIT', x + 14, y + 28, 15, GOLD, 'left', true);
      text(ctx, 'Klik unit desa atau tekan Tab.', x + 14, y + 58, 15, DIM);
      return;
    }
    text(ctx, u.name.toUpperCase(), x + 14, y + 28, 15.5,
         u.side === 'player' ? GREEN : RED, 'left', true);
    var frac = BT.clamp(u.hp / u.maxHp, 0, 1);
    ctx.fillStyle = '#0e2016'; ctx.fillRect(x + 14, y + 40, w - 28, 14);
    ctx.fillStyle = frac > 0.5 ? '#51cf66' : (frac > 0.25 ? '#ffd166' : '#ff6b6b');
    ctx.fillRect(x + 14, y + 40, (w - 28) * frac, 14);
    text(ctx, 'HP ' + u.hp + '/' + u.maxHp, x + 14, y + 72, 14, INK, 'left', true);
    var fb = BT.formationBonus(u);
    text(ctx, 'Barisan: ' + BT.lineLength(u) + ' unit · +' + fb.def + ' DEF perisai',
         x + w - 14, y + 72, 14, '#ffd166', 'right', true);
    text(ctx, 'ATK ' + u.atk + ' DEF ' + u.def + ' MOV ' + u.move +
              ' RNG ' + u.rangeMin + '–' + u.rangeMax + ' HIT ' + u.hit +
              ' CRIT ' + u.crit + ' SPD ' + u.speed,
         x + 14, y + 96, 13.5, INK);
    var skills = (u.skills || []).map(function (id, i) {
      var sk = BT.skillById(id);
      if (!sk) return '';
      var cd = (u.cooldowns && u.cooldowns[id]) || 0;
      return '[' + (i + 1) + '] ' + sk.name + (cd > 0 ? ' (cd ' + cd + ')' : '');
    }).filter(Boolean);
    text(ctx, skills.length ? skills.join('   ') : 'Tanpa skill aktif',
         x + 14, y + 122, 14, DIM);
    var t = BT.terrainAt(u.x, u.y);
    text(ctx, 'Berdiri di ' + t.name + (t.cover ? ' · cover ' + t.cover + '%' : '') +
              (t.rangeMod ? ' · range +' + t.rangeMod : ''),
         x + 14, y + 142, 13.5, DIM);
  }

  function terrainLegend(ctx, x, y, w) {
    panel(ctx, x, y, w, 104);
    text(ctx, 'TERRAIN', x + 14, y + 24, 14, GOLD, 'left', true);
    var keys = Object.keys(BT.TERRAIN);
    keys.forEach(function (k, i) {
      var t = BT.TERRAIN[k];
      var col = i % 2, row = Math.floor(i / 2);
      var lx = x + 14 + col * (w / 2), ly = y + 38 + row * 17;
      ctx.fillStyle = t.color; ctx.fillRect(lx, ly - 11, 14, 14);
      ctx.strokeStyle = LINE; ctx.strokeRect(lx + 0.5, ly - 10.5, 13, 13);
      var note = !t.passable ? 'tertutup'
        : 'g' + t.moveCost + (t.cover ? ' cov' + t.cover : '') +
          (t.hitMod ? ' hit' + (t.hitMod > 0 ? '+' : '') + t.hitMod : '') +
          (t.rangeMod ? ' rng+' + t.rangeMod : '');
      text(ctx, t.name + ' · ' + note, lx + 20, ly, 11.5, INK);
    });
  }

  // Panel kanan pertempuran.
  function sidePanel(ctx) {
    var st = BT.state;
    var x = BT.view.panelX, w = BT.view.panelW;
    panel(ctx, x, 104, w, 74);
    text(ctx, 'TUJUAN', x + 14, 128, 14, GOLD, 'left', true);
    text(ctx, st.objectiveText || 'Usir semua perampok', x + 14, 152, 16, INK, 'left', true);
    var aliveP = st.units.filter(function (u) { return u.alive && u.side === 'player'; }).length;
    var aliveE = st.units.filter(function (u) { return u.alive && u.side === 'enemy'; }).length;
    text(ctx, 'Desa ' + aliveP + ' unit · Perampok ' + aliveE + ' unit',
         x + 14, 170, 13.5, DIM);

    panel(ctx, x, 186, w, 66);
    text(ctx, 'MORAL BARISAN', x + 14, 208, 14, GOLD, 'left', true);
    moraleBar(ctx, x + 14, 216, w - 28, 'Desa', st.morale.player, '#51cf66');
    moraleBar(ctx, x + 14, 236, w - 28, 'Perampok', st.morale.enemy, '#ff6b6b');

    selectedCard(ctx, x, 260, w);
    previewBox(ctx, x, 418, w);
    terrainLegend(ctx, x, 594, w);

    panel(ctx, x, 706, w, 46);
    var log = st.log.slice(-2);
    log.forEach(function (line, i) {
      var s = line.length > 52 ? line.slice(0, 51) + '…' : line;
      text(ctx, s, x + 14, 726 + i * 18, 13.5, i === log.length - 1 ? INK : DIM);
    });
  }

  function footer(ctx) {
    text(ctx, 'Panah/WASD kursor · Enter pilih/serang · Tab unit berikut · E akhiri giliran · M misi · R roster · Esc batal',
         18, 884, 16, DIM, 'left');
    text(ctx, 'Klik petak untuk gerak/serang · tombol 1/2 skill',
         BT.view.W - 18, 884, 16, DIM, 'right');
  }

  // ---- Layar pilih misi: 8 bab x 12 misi, semua terhitung. ----
  function missionsScreen(ctx) {
    var st = BT.state;
    BT.view.missionRects = [];
    text(ctx, 'Pilih Misi — ' + BT.MISSIONS.length + ' misi dalam 8 bab', 18, 92, 24, INK, 'left', true);
    var clearedCount = Object.keys(st.cleared || {}).length;
    text(ctx, 'Selesai ' + clearedCount + '/' + BT.MISSIONS.length +
              ' · Emas ' + (st.gold || 0) + ' · Enter mulai misi pertama · R roster',
         BT.view.W - 18, 92, 16, DIM, 'right');
    var chapters = BT.missionsByChapter();
    var colW = (BT.view.W - 36 - 7 * 10) / 8;
    chapters.forEach(function (ch, ci) {
      var x = 18 + ci * (colW + 10);
      var parts = ch.chapter.split(' · ');
      text(ctx, parts[0], x, 118, 13, GOLD, 'left', true);
      text(ctx, parts[1] || '', x, 134, 12.5, DIM, 'left', true);
      ch.missions.forEach(function (m, mi) {
        var y = 150 + mi * 57, h = 50;
        var done = st.cleared && st.cleared[m.index];
        panel(ctx, x, y, colW, h, done ? '#1f5138' : PANEL);
        if (m.index === 0) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, colW - 2, h - 2); }
        var name = m.name.length > 17 ? m.name.slice(0, 16) + '…' : m.name;
        text(ctx, (m.index + 1) + '. ' + name, x + 7, y + 19, 12.5, INK, 'left', true);
        text(ctx, m.enemyCount + ' musuh · ' + m.reward + ' emas' + (done ? ' · ✓' : ''),
             x + 7, y + 37, 11.5, DIM);
        BT.view.missionRects.push({ x: x, y: y, w: colW, h: h, index: m.index });
      });
    });
  }

  // ---- Roster: 144 forms + 96 skill, padat dan terhitung. ----
  function rosterScreen(ctx) {
    text(ctx, 'Roster Desa — ' + BT.FORMS.length + ' unit forms (48 jenis × 3 pangkat)',
         18, 92, 24, INK, 'left', true);
    text(ctx, BT.SKILLS.length + ' skill · ' + BT.ENEMY_KINDS.length +
              ' jenis musuh · Esc/M kembali', BT.view.W - 18, 92, 16, DIM, 'right');
    var cols = 8, colW = (BT.view.W - 36 - (cols - 1) * 8) / cols;
    BT.FORMS.forEach(function (f, i) {
      var col = i % cols, row = Math.floor(i / cols);
      var x = 18 + col * (colW + 8), y = 104 + row * 27;
      ctx.fillStyle = 'hsl(' + f.hue + ',45%,' + (16 + f.rankIndex * 6) + '%)';
      ctx.fillRect(x, y, colW, 23);
      ctx.strokeStyle = LINE; ctx.strokeRect(x + 0.5, y + 0.5, colW - 1, 22);
      var name = f.name.length > 15 ? f.name.slice(0, 14) + '…' : f.name;
      text(ctx, name, x + 6, y + 16, 12, INK, 'left', f.rankIndex === 2);
      text(ctx, 'HP' + f.hp + ' A' + f.atk, x + colW - 6, y + 16, 11, DIM, 'right');
    });
    var sy = 104 + 18 * 27 + 14;
    text(ctx, BT.SKILLS.length + ' SKILL', 18, sy, 16, GOLD, 'left', true);
    var skillCols = 6, sw = (BT.view.W - 36) / skillCols;
    BT.SKILLS.forEach(function (sk, i) {
      var col = i % skillCols, row = Math.floor(i / skillCols);
      var name = sk.name.length > 24 ? sk.name.slice(0, 23) + '…' : sk.name;
      text(ctx, '· ' + name, 18 + col * sw, sy + 20 + row * 15, 11.5,
           sk.kind === 'passive' ? DIM : INK);
    });
  }

  // ---- Hasil misi. ----
  function resultScreen(ctx) {
    var st = BT.state;
    var win = st.screen === 'victory';
    ctx.fillStyle = win ? 'rgba(20,60,38,0.92)' : 'rgba(60,24,30,0.92)';
    ctx.fillRect(240, 210, 800, 420);
    ctx.strokeStyle = win ? '#51cf66' : '#ff6b6b'; ctx.lineWidth = 3;
    ctx.strokeRect(240, 210, 800, 420);
    text(ctx, win ? 'BARISAN BERTAHAN!' : 'BARISAN PECAH', 640, 300, 52,
         win ? GREEN : RED, 'center', true);
    if (st.mission) {
      text(ctx, st.mission.name + ' · ' + st.mission.chapter, 640, 348, 21, INK, 'center');
    }
    var ev = st.lastEvent || {};
    if (win) {
      text(ctx, 'Hadiah ' + (ev.reward || (st.mission ? st.mission.reward : 0)) +
                ' emas · total emas ' + (st.gold || 0), 640, 398, 20, '#ffd166', 'center', true);
    }
    var clearedCount = Object.keys(st.cleared || {}).length;
    text(ctx, 'Misi selesai ' + clearedCount + '/' + BT.MISSIONS.length +
              ' · moral desa ' + st.morale.player, 640, 438, 18, INK, 'center');
    var log = st.log.slice(-3);
    log.forEach(function (line, i) {
      text(ctx, line, 640, 482 + i * 24, 15, DIM, 'center');
    });
    text(ctx, 'Enter / M — kembali ke pilih misi', 640, 592, 17, GOLD, 'center', true);
  }

  return {
    topBar: topBar, turnOrder: turnOrder, sidePanel: sidePanel,
    footer: footer, missionsScreen: missionsScreen,
    rosterScreen: rosterScreen, resultScreen: resultScreen
  };
})();
