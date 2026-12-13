/* Bagan Terakhir — hud.js
   HUD selalu terlihat: hitungan tangkapan besar, koin, spot/umpan/gear,
   jam malam + sisa waktu, event, pesan, petunjuk kontrol. */
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};
  var L = BT.LAYOUT;

  function baitOf(state) {
    var baits = BT.BAITS || [];
    return baits[BT.clamp(state.baitIdx | 0, 0, Math.max(0, baits.length - 1))] || { name: 'Umpan', tier: 1 };
  }
  function gearOf(state) {
    var gear = BT.GEAR || [];
    var tier = state.gearTier || 1;
    for (var i = 0; i < gear.length; i++) if (gear[i].tier === tier) return gear[i];
    return gear[BT.clamp(tier - 1, 0, Math.max(0, gear.length - 1))] || { tier: tier, name: 'Joran bambu' };
  }
  BT.baitOf = baitOf;
  BT.gearOf = gearOf;

  function chip(ctx, x, y, label, value, accent) {
    ctx.save();
    ctx.font = '700 13px system-ui, sans-serif';
    var lw = ctx.measureText(label).width;
    ctx.font = '800 19px system-ui, sans-serif';
    var vw = ctx.measureText(value).width;
    var w = lw + vw + 34;
    BT.rr(ctx, x, y, w, 40, 12);
    ctx.fillStyle = 'rgba(4, 26, 33, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 190, 110, 0.30)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#9fc6c2';
    ctx.fillText(label, x + 14, y + 26);
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillStyle = accent || '#fdf6e8';
    ctx.fillText(value, x + 20 + lw, y + 27);
    ctx.restore();
    return w;
  }

  BT.drawHud = function (ctx, state) {
    var totals = state.totals || { count: 0, weight: 0, value: 0 };
    var spot = BT.spotOf(state);
    var bait = baitOf(state);
    var gear = gearOf(state);
    ctx.save();

    /* ---- bilah atas kiri: hitungan tangkapan BESAR (terbaca di thumbnail) ---- */
    BT.panel(ctx, 18, 16, 560, 86, 16);
    ctx.textAlign = 'left';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#ffb054';
    ctx.fillText('TANGKAPAN MALAM INI', 38, 42);
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillStyle = '#fdf6e8';
    var big = BT.fmt(totals.count) + ' ekor';
    ctx.fillText(big, 38, 86);
    var bigW = ctx.measureText(big).width;
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText('· ' + BT.fmt(totals.weight, 1) + ' kg', 48 + bigW, 86);
    ctx.textAlign = 'right';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(BT.fmt(totals.value), 558, 72);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#c9a86a';
    ctx.fillText('nilai koin', 558, 92);

    /* ---- bilah atas kanan: koin + jam malam + sisa waktu ---- */
    BT.panel(ctx, 896, 16, 366, 86, 16);
    /* koin emas */
    ctx.beginPath(); ctx.arc(934, 46, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#f2b33d'; ctx.fill();
    ctx.strokeStyle = '#a86f14'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#7a4d0a';
    ctx.font = '900 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('K', 934, 53);
    ctx.textAlign = 'left';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(BT.fmt(state.coins || 0), 960, 58);
    ctx.textAlign = 'right';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillStyle = '#fdf6e8';
    ctx.fillText(state.clockLabel || '19:00', 1242, 56);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#9fc6c2';
    ctx.fillText('jam malam', 1242, 74);
    /* bar sisa waktu sampai fajar */
    var total = (BT.CONFIG && BT.CONFIG.nightSeconds) || 0;
    var frac = total > 0
      ? BT.clamp((state.timeLeft || 0) / total, 0, 1)
      : BT.clamp((state.timeLeft || 0) / 600, 0, 1);
    BT.rr(ctx, 916, 84, 326, 10, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    var tg = ctx.createLinearGradient(916, 0, 1242, 0);
    tg.addColorStop(0, '#ef8438');
    tg.addColorStop(0.35, '#ffd166');
    tg.addColorStop(1, '#7ee2d8');
    ctx.fillStyle = tg;
    if (frac > 0.01) { BT.rr(ctx, 916, 84, 326 * frac, 10, 5); ctx.fill(); }

    /* ---- chip spot / umpan / gear (kiri, di bawah hitungan) ---- */
    var cx = 18;
    cx += chip(ctx, cx, 114, 'SPOT', (spot.name || 'Teluk') + ' · ' + BT.fmt(spot.depth || 0) + ' m') + 10;
    cx += chip(ctx, cx, 114, 'UMPAN', bait.name || 'Umpan', '#ffe2ae') + 10;
    cx += chip(ctx, cx, 114, 'GEAR', 'Tier ' + (gear.tier || state.gearTier || 1), '#bfe8df') + 10;
    var kinds = 0, coll = state.collection || {};
    for (var key in coll) if (coll[key] > 0) kinds++;
    chip(ctx, cx, 114, 'KOLEKSI', kinds + '/' + ((BT.SPECIES || []).length || 120), '#ffd166');

    /* ---- event aktif (kanan) ---- */
    if (state.event && state.event.name) {
      ctx.font = '800 18px system-ui, sans-serif';
      var evText = state.event.name;
      var evW = Math.min(430, ctx.measureText(evText).width + 44);
      BT.rr(ctx, L.W - 18 - evW, 114, evW, 40, 12);
      ctx.fillStyle = 'rgba(58, 36, 10, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 190, 110, 0.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(L.W - 18 - evW + 20, 134, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffb054';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffe2ae';
      ctx.fillText(evText, L.W - 18 - evW + 36, 141, evW - 48);
    }

    /* ---- pesan tengah-bawah ---- */
    if (state.message) {
      ctx.font = '700 21px system-ui, sans-serif';
      var mw = ctx.measureText(state.message).width + 48;
      var mx = (L.W - mw) / 2;
      var my = (state.phase === 'fight' || state.phase === 'bite') ? 726 : 806;
      BT.rr(ctx, mx, my, mw, 44, 22);
      ctx.fillStyle = 'rgba(4, 26, 33, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 190, 110, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fdf6e8';
      ctx.fillText(state.message, L.W / 2, my + 29);
    }

    /* ---- petunjuk kontrol ringkas di dasar ---- */
    ctx.textAlign = 'center';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(207, 232, 228, 0.72)';
    ctx.fillText('←/→ bidik & ganti spot · ↑/↓ kedalaman · Spasi lempar / tarik · 1–5 umpan · M koleksi · B toko', L.W / 2, 886);

    ctx.restore();
  };
})();
