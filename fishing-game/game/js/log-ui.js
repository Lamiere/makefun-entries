/* Bagan Terakhir — log-ui.js
   Panel koleksi 120 spesies, toko gear+umpan, ringkasan fajar. */
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};
  var L = BT.LAYOUT;

  function speciesById(id) {
    var list = BT.SPECIES || [];
    if (list[id] && list[id].id === id) return list[id];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[id] || null;
  }
  BT.speciesById = speciesById;

  function dim(ctx) {
    ctx.fillStyle = 'rgba(3, 14, 20, 0.62)';
    ctx.fillRect(0, 0, L.W, L.H);
  }

  function shortName(name, max) {
    name = String(name || '');
    return name.length > max ? name.slice(0, max - 1) + '…' : name;
  }

  /* ================= koleksi: grid 12 x 10 ================= */
  BT.drawLog = function (ctx, state) {
    var species = BT.SPECIES || [];
    var collection = state.collection || {};
    var totals = state.totals || { count: 0, weight: 0, value: 0 };
    var caughtKinds = 0;
    for (var k = 0; k < species.length; k++) {
      if ((collection[species[k].id] || 0) > 0) caughtKinds++;
    }
    ctx.save();
    dim(ctx);
    var x = 44, y = 40, w = L.W - 88, h = L.H - 80;
    BT.panel(ctx, x, y, w, h, 20);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fdf6e8';
    ctx.font = '700 40px Georgia, serif';
    ctx.fillText('Koleksi Ikan', x + 34, y + 56);
    ctx.textAlign = 'right';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(caughtKinds + '/' + (species.length || 120) + ' spesies · 360 forms', x + w - 34, y + 54);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText(
      BT.fmt(totals.count) + ' ekor · ' + BT.fmt(totals.weight, 1) + ' kg · ' + BT.fmt(totals.value) + ' koin',
      x + w - 34, y + 84
    );
    ctx.textAlign = 'left';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = '#9fc6c2';
    ctx.fillText('Tiga ukuran tiap spesies: Kecil · Biasa · Raksasa. Bingkai emas = langka. Tekan M / Esc untuk kembali.', x + 34, y + 86);

    var cols = 12, rows = 10;
    var gx = x + 28, gy = y + 104;
    var gw = w - 56, gh = h - 132;
    var cw = gw / cols, ch = gh / rows;
    for (var i = 0; i < cols * rows; i++) {
      var sp = species[i];
      var col = i % cols, row = Math.floor(i / cols);
      var cx = gx + col * cw, cy = gy + row * ch;
      var count = sp ? (collection[sp.id] || 0) : 0;
      var got = count > 0;
      BT.rr(ctx, cx + 3, cy + 3, cw - 6, ch - 6, 9);
      ctx.fillStyle = got ? 'rgba(18, 62, 72, 0.92)' : 'rgba(8, 30, 38, 0.72)';
      ctx.fill();
      ctx.strokeStyle = got && BT.isRare && BT.isRare(sp)
        ? 'rgba(255, 205, 110, 0.85)'
        : 'rgba(160, 220, 220, 0.16)';
      ctx.lineWidth = got && BT.isRare && BT.isRare(sp) ? 2 : 1.2;
      ctx.stroke();
      if (!sp) continue;
      /* titik warna spesies / siluet tanda tanya */
      if (got) {
        ctx.fillStyle = 'hsl(' + (sp.hue || 190) + ', 68%, 56%)';
        ctx.beginPath();
        ctx.ellipse(cx + cw / 2, cy + 19, 15, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + cw / 2 - 14, cy + 19);
        ctx.lineTo(cx + cw / 2 - 24, cy + 11);
        ctx.lineTo(cx + cw / 2 - 24, cy + 27);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0a1c22';
        ctx.beginPath(); ctx.arc(cx + cw / 2 + 9, cy + 17, 2.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(160, 200, 205, 0.35)';
        ctx.font = '700 19px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('?', cx + cw / 2, cy + 26);
      }
      ctx.textAlign = 'center';
      ctx.font = got ? '700 13.5px system-ui, sans-serif' : '600 13.5px system-ui, sans-serif';
      ctx.fillStyle = got ? '#fdf6e8' : 'rgba(170, 205, 208, 0.55)';
      ctx.fillText(shortName(sp.name, 13), cx + cw / 2, cy + ch - 22, cw - 10);
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.fillStyle = got ? '#ffd166' : 'rgba(170, 205, 208, 0.45)';
      ctx.fillText(got ? '×' + BT.fmt(count) : '—', cx + cw / 2, cy + ch - 6);
    }
    ctx.restore();
  };

  /* ================= toko: 12 gear + 48 umpan ================= */
  BT.drawShop = function (ctx, state) {
    var gear = BT.GEAR || [];
    var baits = BT.BAITS || [];
    var totals = state.totals || { count: 0, weight: 0, value: 0 };
    var ownedTier = state.gearTier || 1;
    ctx.save();
    dim(ctx);
    var x = 54, y = 44, w = L.W - 108, h = L.H - 88;
    BT.panel(ctx, x, y, w, h, 20);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fdf6e8';
    ctx.font = '700 40px Georgia, serif';
    ctx.fillText('Toko Bagan', x + 34, y + 56);
    ctx.textAlign = 'right';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(BT.fmt(state.coins || 0) + ' koin', x + w - 34, y + 54);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText(
      'Jual tangkapan: ' + BT.fmt(totals.count) + ' ekor = ' + BT.fmt(totals.value) + ' koin',
      x + w - 34, y + 84
    );
    ctx.textAlign = 'left';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = '#9fc6c2';
    ctx.fillText('Gear lebih tinggi = tali lebih kuat, ikan besar lebih jinak. B / Esc untuk kembali.', x + 34, y + 86);

    /* kiri: 12 tier gear */
    var gx = x + 30, gy = y + 108, gw = 520;
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillStyle = '#ffb054';
    ctx.fillText('GEAR — ' + (gear.length || 12) + ' tier', gx, gy);
    var rowH = 47;
    for (var i = 0; i < Math.min(12, gear.length); i++) {
      var g = gear[i];
      var ry = gy + 14 + i * rowH;
      var owned = g.tier <= ownedTier;
      var current = g.tier === ownedTier;
      var afford = (state.coins || 0) >= (g.price || 0);
      BT.rr(ctx, gx, ry, gw, rowH - 7, 11);
      ctx.fillStyle = current ? 'rgba(84, 54, 14, 0.92)' : 'rgba(10, 38, 48, 0.85)';
      ctx.fill();
      ctx.strokeStyle = current ? 'rgba(255, 205, 110, 0.9)' : 'rgba(160, 220, 220, 0.18)';
      ctx.lineWidth = current ? 2.2 : 1.2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText('T' + g.tier, gx + 16, ry + 28);
      ctx.font = '700 19px system-ui, sans-serif';
      ctx.fillStyle = owned ? '#fdf6e8' : '#cfe8e4';
      ctx.fillText(shortName(g.name, 30), gx + 64, ry + 28, gw - 210);
      ctx.textAlign = 'right';
      if (current) {
        ctx.font = '800 16px system-ui, sans-serif';
        ctx.fillStyle = '#7ee2a8';
        ctx.fillText('DIPAKAI', gx + gw - 16, ry + 28);
      } else if (owned) {
        ctx.font = '700 16px system-ui, sans-serif';
        ctx.fillStyle = '#9fc6c2';
        ctx.fillText('dimiliki', gx + gw - 16, ry + 28);
      } else {
        ctx.font = '900 20px system-ui, sans-serif';
        ctx.fillStyle = afford ? '#ffd166' : 'rgba(220, 160, 150, 0.75)';
        ctx.fillText(BT.fmt(g.price || 0) + ' koin', gx + gw - 16, ry + 28);
      }
    }

    /* kanan: 48 umpan dalam grid 6 x 8 */
    var bx = x + 584, by = y + 108, bw = w - 614;
    ctx.textAlign = 'left';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillStyle = '#ffb054';
    ctx.fillText('UMPAN — ' + (baits.length || 48) + ' jenis', bx, by);
    var bCols = 6, bRows = 8;
    var bcw = bw / bCols, bch = 62;
    for (var j = 0; j < Math.min(bCols * bRows, baits.length); j++) {
      var b = baits[j];
      var col = j % bCols, row = Math.floor(j / bCols);
      var cx = bx + col * bcw, cy = by + 14 + row * bch;
      var active = j === (state.baitIdx | 0);
      BT.rr(ctx, cx + 3, cy + 3, bcw - 6, bch - 6, 9);
      ctx.fillStyle = active ? 'rgba(84, 54, 14, 0.95)' : 'rgba(10, 38, 48, 0.85)';
      ctx.fill();
      ctx.strokeStyle = active ? 'rgba(255, 205, 110, 0.95)' : 'rgba(160, 220, 220, 0.16)';
      ctx.lineWidth = active ? 2.2 : 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '700 12.5px system-ui, sans-serif';
      ctx.fillStyle = active ? '#ffe2ae' : '#e6f2ee';
      ctx.fillText(shortName(b.name, 12), cx + bcw / 2, cy + 24, bcw - 8);
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillStyle = '#9fc6c2';
      ctx.fillText('tier ' + (b.tier || 1), cx + bcw / 2, cy + 41);
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(BT.fmt(b.price || 0), cx + bcw / 2, cy + 56);
    }
    ctx.textAlign = 'left';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = '#9fc6c2';
    ctx.fillText('Umpan tier tinggi menarik ikan langka di kedalaman.', bx, by + 14 + bRows * bch + 26);
    ctx.restore();
  };

  /* ================= fajar: hasil semalam ================= */
  BT.drawDawn = function (ctx, state) {
    var totals = state.totals || { count: 0, weight: 0, value: 0 };
    var catches = (state.catches || []).slice();
    var t = state.t || 0;
    ctx.save();
    /* langit fajar menimpa adegan */
    var g = ctx.createLinearGradient(0, 0, 0, L.H);
    g.addColorStop(0, 'rgba(38, 44, 84, 0.55)');
    g.addColorStop(0.34, 'rgba(214, 110, 62, 0.52)');
    g.addColorStop(0.5, 'rgba(255, 176, 92, 0.42)');
    g.addColorStop(0.62, 'rgba(20, 60, 72, 0.35)');
    g.addColorStop(1, 'rgba(4, 26, 33, 0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L.W, L.H);
    BT.glow(ctx, 1010, L.surface - 6, 300, '255, 190, 110', 0.55);
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(1010, L.surface - 4, 42, Math.PI, Math.PI * 2);
    ctx.fill();

    var x = 190, y = 84, w = 900, h = 716;
    BT.panel(ctx, x, y, w, h, 24);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb054';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('FAJAR MENYINGSING — LAMPU DIPADAMKAN', L.W / 2, y + 54);
    ctx.fillStyle = '#fdf6e8';
    ctx.font = '700 58px Georgia, serif';
    ctx.fillText('Hasil Semalam', L.W / 2, y + 118);

    /* tiga angka besar */
    var stats = [
      [BT.fmt(totals.count), 'ekor tertangkap'],
      [BT.fmt(totals.weight, 1) + ' kg', 'berat total'],
      [BT.fmt(totals.value), 'koin hasil jual']
    ];
    for (var i = 0; i < 3; i++) {
      var sx = x + 60 + i * 272;
      BT.rr(ctx, sx, y + 148, 248, 116, 16);
      ctx.fillStyle = 'rgba(255, 176, 84, 0.13)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 190, 110, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = '900 46px system-ui, sans-serif';
      ctx.fillStyle = i === 2 ? '#ffd166' : '#fdf6e8';
      ctx.fillText(stats[i][0], sx + 124, y + 206);
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillStyle = '#cfe8e4';
      ctx.fillText(stats[i][1], sx + 124, y + 236);
    }

    /* tangkapan terbaik + terberat */
    var best = null, heaviest = null;
    for (var c = 0; c < catches.length; c++) {
      if (!best || (catches[c].value || 0) > (best.value || 0)) best = catches[c];
      if (!heaviest || (catches[c].weight || 0) > (heaviest.weight || 0)) heaviest = catches[c];
    }
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffe2ae';
    if (best) {
      var bs = speciesById(best.speciesId);
      ctx.fillText(
        'Terbaik: ' + (bs ? bs.name : 'Ikan') + ' (' + BT.formName(best.formIdx) + ') — ' +
        BT.fmt(best.weight, 1) + ' kg · ' + BT.fmt(best.value) + ' koin',
        L.W / 2, y + 312
      );
    }
    if (heaviest && heaviest !== best) {
      var hs = speciesById(heaviest.speciesId);
      ctx.fillStyle = '#cfe8e4';
      ctx.fillText(
        'Terberat: ' + (hs ? hs.name : 'Ikan') + ' — ' + BT.fmt(heaviest.weight, 1) + ' kg',
        L.W / 2, y + 344
      );
    }

    /* daftar tangkapan teratas menurut nilai */
    catches.sort(function (a, b) { return (b.value || 0) - (a.value || 0); });
    var top = catches.slice(0, 8);
    ctx.textAlign = 'left';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillStyle = '#ffb054';
    ctx.fillText('TANGKAPAN TERATAS', x + 70, y + 396);
    if (!top.length) {
      ctx.font = '600 19px Georgia, serif';
      ctx.fillStyle = '#cfe8e4';
      ctx.fillText('Malam ini teluk sedang pelit. Besok coba umpan lain.', x + 70, y + 436);
    }
    for (var r = 0; r < top.length; r++) {
      var item = top[r];
      var sp = speciesById(item.speciesId);
      var ry = y + 424 + r * 34;
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillStyle = '#9fc6c2';
      ctx.fillText((r + 1) + '.', x + 70, ry);
      if (sp) {
        ctx.fillStyle = 'hsl(' + (sp.hue || 190) + ', 68%, 56%)';
        ctx.beginPath();
        ctx.ellipse(x + 128, ry - 6, 16, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = '700 19px system-ui, sans-serif';
      ctx.fillStyle = '#fdf6e8';
      ctx.fillText((sp ? sp.name : 'Ikan') + ' · ' + BT.formName(item.formIdx), x + 160, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#cfe8e4';
      ctx.fillText(BT.fmt(item.weight, 1) + ' kg', x + w - 220, ry);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(BT.fmt(item.value) + ' koin', x + w - 70, ry);
      ctx.textAlign = 'left';
    }

    var pulse = 0.72 + 0.28 * Math.sin(t * 3.2);
    ctx.globalAlpha = pulse;
    ctx.textAlign = 'center';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffb054';
    ctx.fillText('Tekan Enter untuk malam berikutnya', L.W / 2, y + h - 34);
    ctx.globalAlpha = 1;
    ctx.restore();
  };
})();
