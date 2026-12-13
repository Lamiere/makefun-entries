/* Bagan Terakhir — render.js
   Adegan utama: langit malam, bagan bambu + nelayan + lampu petromaks,
   tali & ikan prosedural, meter tegangan, overlay menu/landed.
   Overlay log/shop/dawn di log-ui.js, HUD di hud.js. */
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};
  var L = BT.LAYOUT;

  function isRare(sp) {
    if (!sp) return false;
    var r = sp.rarity;
    if (typeof r === 'number') return r >= 4;
    var s = String(r || '').toLowerCase();
    return s.indexOf('langka') >= 0 || s.indexOf('legenda') >= 0 || s.indexOf('epik') >= 0 || s.indexOf('mitos') >= 0;
  }
  BT.isRare = isRare;

  function formName(i) {
    var f = (BT.SIZE_FORMS || [])[i];
    if (!f) return ['Kecil', 'Biasa', 'Raksasa'][i] || '';
    return (typeof f === 'string') ? f : (f.name || '');
  }
  BT.formName = formName;

  /* ================= ikan prosedural ================= */
  BT.drawFish = function (ctx, x, y, opts) {
    opts = opts || {};
    var sp = opts.species || {};
    var t = opts.t || 0;
    var dir = opts.dir || 1;                 /* 1 menghadap kanan */
    var formScale = [0.78, 1, 1.38][opts.formIdx || 0] || 1;
    var lenCm = (typeof sp.len === 'number' && sp.len > 0) ? sp.len : 42;
    var len = BT.clamp(lenCm * 1.55, 52, 215) * formScale * (opts.scale || 1);
    var hgt = len * 0.36;
    var hue = (typeof sp.hue === 'number') ? sp.hue : 190;
    var thrash = opts.thrash || 0;           /* 0 tenang, 1 melawan keras */
    var wag = Math.sin(t * (6 + thrash * 9)) * (0.10 + thrash * 0.16);
    var tilt = (opts.tilt || 0) + Math.sin(t * 3.1) * 0.04 * (1 + thrash);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt * dir);
    ctx.scale(dir, 1);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

    var noseX = len * 0.5, tailX = -len * 0.42;
    var tailTipY = wag * len;

    /* sirip ekor (berkibar) */
    ctx.fillStyle = 'hsla(' + hue + ', 62%, 42%, 0.92)';
    ctx.beginPath();
    ctx.moveTo(tailX + len * 0.04, 0);
    ctx.quadraticCurveTo(tailX - len * 0.10, tailTipY - hgt * 0.52, tailX - len * 0.17, tailTipY - hgt * 0.62);
    ctx.quadraticCurveTo(tailX - len * 0.08, tailTipY, tailX - len * 0.17, tailTipY + hgt * 0.62);
    ctx.quadraticCurveTo(tailX - len * 0.10, tailTipY + hgt * 0.52, tailX + len * 0.04, 0);
    ctx.closePath();
    ctx.fill();

    /* sirip punggung */
    ctx.fillStyle = 'hsla(' + hue + ', 58%, 38%, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, -hgt * 0.42);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 0.86, len * 0.20, -hgt * 0.44);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 0.34, -len * 0.16, -hgt * 0.42);
    ctx.closePath();
    ctx.fill();

    /* badan */
    var bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
    bodyGrad.addColorStop(0, 'hsl(' + hue + ', 66%, 34%)');
    bodyGrad.addColorStop(0.45, 'hsl(' + hue + ', 70%, 52%)');
    bodyGrad.addColorStop(0.78, 'hsl(' + hue + ', 55%, 72%)');
    bodyGrad.addColorStop(1, 'hsl(' + ((hue + 24) % 360) + ', 60%, 84%)');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(noseX, 0);
    ctx.quadraticCurveTo(len * 0.30, -hgt * 0.54, -len * 0.05, -hgt * 0.46);
    ctx.quadraticCurveTo(tailX + len * 0.10, -hgt * 0.30, tailX, tailTipY * 0.35);
    ctx.quadraticCurveTo(tailX + len * 0.10, hgt * 0.30, -len * 0.05, hgt * 0.46);
    ctx.quadraticCurveTo(len * 0.30, hgt * 0.54, noseX, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'hsla(' + hue + ', 70%, 22%, 0.55)';
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.stroke();

    /* corak: garis vertikal samar, pola dari id spesies */
    ctx.save();
    ctx.clip();
    var stripes = 3 + Math.floor(BT.rand((sp.id || 0) + 7) * 4);
    ctx.fillStyle = 'hsla(' + ((hue + 180) % 360) + ', 55%, 26%, 0.20)';
    for (var i = 0; i < stripes; i++) {
      var sx = len * 0.26 - i * (len * 0.55 / stripes);
      ctx.beginPath();
      ctx.ellipse(sx, 0, len * 0.035, hgt * 0.52, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    /* kilau punggung */
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(len * 0.08, -hgt * 0.30, len * 0.30, hgt * 0.13, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    /* garis lateral */
    ctx.strokeStyle = 'hsla(' + hue + ', 65%, 24%, 0.5)';
    ctx.lineWidth = Math.max(1, len * 0.01);
    ctx.setLineDash([len * 0.045, len * 0.03]);
    ctx.beginPath();
    ctx.moveTo(len * 0.34, -hgt * 0.05);
    ctx.quadraticCurveTo(0, -hgt * 0.02, tailX + len * 0.05, tailTipY * 0.3);
    ctx.stroke();
    ctx.setLineDash([]);

    /* insang */
    ctx.strokeStyle = 'hsla(' + hue + ', 65%, 26%, 0.65)';
    ctx.lineWidth = Math.max(1.4, len * 0.016);
    ctx.beginPath();
    ctx.arc(len * 0.24, 0, hgt * 0.34, -1.15, 1.15);
    ctx.stroke();

    /* sirip dada, berdenyut */
    var finFlap = Math.sin(t * (5 + thrash * 7)) * 0.35;
    ctx.fillStyle = 'hsla(' + hue + ', 66%, 40%, 0.88)';
    ctx.save();
    ctx.translate(len * 0.16, hgt * 0.16);
    ctx.rotate(0.7 + finFlap);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-len * 0.16, hgt * 0.10, -len * 0.20, hgt * 0.34);
    ctx.quadraticCurveTo(-len * 0.05, hgt * 0.30, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    /* mulut + mata */
    ctx.strokeStyle = 'hsla(' + hue + ', 60%, 20%, 0.8)';
    ctx.lineWidth = Math.max(1.4, len * 0.014);
    ctx.beginPath();
    ctx.moveTo(noseX - len * 0.015, hgt * 0.05);
    ctx.quadraticCurveTo(noseX - len * 0.07, hgt * 0.10, noseX - len * 0.11, hgt * 0.07);
    ctx.stroke();
    var eyeR = Math.max(2.6, len * 0.035);
    ctx.fillStyle = '#f4fbfa';
    ctx.beginPath(); ctx.arc(len * 0.345, -hgt * 0.13, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a1c22';
    ctx.beginPath(); ctx.arc(len * 0.355, -hgt * 0.13, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(len * 0.365, -hgt * 0.17, eyeR * 0.2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    return len;
  };

  /* ================= langit & latar ================= */
  function drawSky(ctx, state, t) {
    var g = ctx.createLinearGradient(0, 0, 0, L.surface);
    g.addColorStop(0, '#03101d');
    g.addColorStop(0.55, '#072636');
    g.addColorStop(1, '#0d3d47');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L.W, L.surface + 2);

    /* bintang berkelip */
    for (var i = 0; i < 170; i++) {
      var sx = BT.rand(i * 3 + 1) * L.W;
      var sy = BT.rand(i * 5 + 2) * (L.surface - 70);
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + i * 1.7));
      ctx.fillStyle = 'rgba(230, 246, 248, ' + (0.75 * tw * (1 - sy / L.surface * 0.55)).toFixed(3) + ')';
      var r = BT.rand(i * 7 + 3) < 0.12 ? 1.9 : 1.1;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }

    /* bulan sabit + halo */
    var mx = 1092, my = 104;
    BT.glow(ctx, mx, my, 120, '220, 238, 235', 0.16);
    ctx.fillStyle = '#e9f2ec';
    ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#06202f';
    ctx.beginPath(); ctx.arc(mx + 15, my - 8, 30, 0, Math.PI * 2); ctx.fill();

    /* awan siluet melayang */
    ctx.fillStyle = 'rgba(6, 30, 42, 0.75)';
    for (var c = 0; c < 4; c++) {
      var cx = ((BT.rand(c * 11 + 4) * 1400 + t * (4 + c * 1.6)) % 1500) - 110;
      var cy = 52 + c * 44 + BT.rand(c * 13) * 18;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 120 + c * 26, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 70, cy + 6, 84, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 76, cy + 7, 72, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    /* pulau jauh + mangrove siluet kanan */
    ctx.fillStyle = '#06232e';
    ctx.beginPath();
    ctx.moveTo(560, L.surface);
    ctx.quadraticCurveTo(700, L.surface - 66, 850, L.surface - 40);
    ctx.quadraticCurveTo(980, L.surface - 18, 1080, L.surface);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#041a24';
    ctx.beginPath();
    ctx.moveTo(980, L.surface);
    for (var x = 980; x <= L.W; x += 26) {
      var h = 34 + BT.rand(x) * 46 + Math.sin(x * 0.05) * 10;
      ctx.lineTo(x + 13, L.surface - h);
      ctx.lineTo(x + 26, L.surface - 12 - BT.rand(x + 9) * 16);
    }
    ctx.lineTo(L.W, L.surface);
    ctx.closePath(); ctx.fill();
    /* perahu nelayan lain jauh di teluk, lampu kecil bergoyang */
    var boatX = 880 + Math.sin(t * 0.07) * 26;
    var boatY = L.surface - 4 + Math.sin(t * 1.1) * 1.6;
    ctx.fillStyle = '#04161f';
    ctx.beginPath();
    ctx.moveTo(boatX - 44, boatY);
    ctx.lineTo(boatX + 46, boatY);
    ctx.lineTo(boatX + 32, boatY + 11);
    ctx.lineTo(boatX - 30, boatY + 11);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(boatX - 3, boatY - 30, 5, 30);
    BT.glow(ctx, boatX, boatY - 34, 44, '255, 190, 100', 0.5 + 0.16 * Math.sin(t * 5.1));
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.arc(boatX, boatY - 34, 4, 0, Math.PI * 2); ctx.fill();

    /* batang mangrove */
    ctx.strokeStyle = '#041a24';
    ctx.lineWidth = 4;
    for (var m = 0; m < 9; m++) {
      var bx = 1010 + m * 31 + BT.rand(m * 17) * 12;
      ctx.beginPath();
      ctx.moveTo(bx, L.surface + 16);
      ctx.lineTo(bx + 4, L.surface - 34 - BT.rand(m * 19) * 26);
      ctx.stroke();
    }
  }

  /* ================= bagan, nelayan, lampu ================= */
  function drawBagan(ctx, state, t) {
    var deckY = L.deckY;
    ctx.save();
    ctx.lineCap = 'round';

    /* tiang pancang bambu masuk air + palang silang */
    var poles = [118, 196, 282, 366, 438];
    for (var i = 0; i < poles.length; i++) {
      var px = poles[i];
      ctx.strokeStyle = i % 2 ? '#2a1d12' : '#332416';
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(px, deckY - 4); ctx.lineTo(px + (i % 2 ? 14 : -10), 520); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 190, 110, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px - 3, deckY); ctx.lineTo(px + (i % 2 ? 10 : -13), 470); ctx.stroke();
    }
    ctx.strokeStyle = '#241a10';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(118, 430); ctx.lineTo(438, 352); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(118, 352); ctx.lineTo(438, 438); ctx.stroke();

    /* gubuk beratap rumbia (kiri) */
    ctx.fillStyle = '#1d140d';
    ctx.fillRect(104, deckY - 96, 150, 96);
    ctx.fillStyle = '#120c07';
    ctx.beginPath();
    ctx.moveTo(88, deckY - 92);
    ctx.lineTo(179, deckY - 152);
    ctx.lineTo(272, deckY - 92);
    ctx.quadraticCurveTo(179, deckY - 76, 88, deckY - 92);
    ctx.closePath(); ctx.fill();
    /* serat rumbia */
    ctx.strokeStyle = 'rgba(214, 164, 96, 0.28)';
    ctx.lineWidth = 2;
    for (var r = 0; r < 12; r++) {
      var rx = 104 + r * 13;
      ctx.beginPath();
      ctx.moveTo(rx + 26, deckY - 138 + Math.abs(r - 5.5) * 5);
      ctx.lineTo(rx, deckY - 90);
      ctx.stroke();
    }
    /* jendela gubuk berpendar hangat */
    var flick = 0.82 + 0.18 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    ctx.fillStyle = 'rgba(255, 178, 84, ' + (0.85 * flick).toFixed(3) + ')';
    ctx.fillRect(150, deckY - 72, 42, 40);
    ctx.strokeStyle = '#0d0906';
    ctx.lineWidth = 4;
    ctx.strokeRect(150, deckY - 72, 42, 40);
    ctx.beginPath(); ctx.moveTo(171, deckY - 72); ctx.lineTo(171, deckY - 32); ctx.stroke();

    /* lantai papan bagan */
    ctx.fillStyle = '#3a2817';
    ctx.fillRect(L.deckX0, deckY, L.deckX1 - L.deckX0, 13);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    for (var p = 0; p < 14; p++) {
      var plankX = L.deckX0 + p * 26;
      ctx.beginPath(); ctx.moveTo(plankX, deckY); ctx.lineTo(plankX, deckY + 13); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 190, 110, 0.22)';
    ctx.fillRect(L.deckX0, deckY, L.deckX1 - L.deckX0, 3);

    /* ember + keranjang + gulungan tali */
    ctx.fillStyle = '#12333d';
    ctx.beginPath();
    ctx.moveTo(330, deckY); ctx.lineTo(336, deckY - 30); ctx.lineTo(366, deckY - 30); ctx.lineTo(372, deckY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(140, 220, 225, 0.5)';
    ctx.fillRect(337, deckY - 30, 28, 4);
    ctx.strokeStyle = '#8a6a3e';
    ctx.lineWidth = 3.4;
    for (var coil = 0; coil < 3; coil++) {
      ctx.beginPath();
      ctx.ellipse(292, deckY - 4 - coil * 4, 21 - coil * 4, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* tiang lampu + lengan gantung */
    ctx.strokeStyle = '#2c1f13';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(268, deckY); ctx.lineTo(268, 150); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(268, 152); ctx.lineTo(L.lampX + 6, 158); ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 14, 8, 0.9)';
    ctx.lineWidth = 2.4;
    var sway = Math.sin(t * 1.3) * 4;
    ctx.beginPath(); ctx.moveTo(L.lampX + 4, 158); ctx.lineTo(L.lampX + sway, L.lampY - 26); ctx.stroke();

    /* lampu petromaks */
    var lx = L.lampX + sway, ly = L.lampY;
    BT.glow(ctx, lx, ly, 240, '255, 176, 84', 0.5 * flick);
    BT.glow(ctx, lx, ly, 84, '255, 205, 120', 0.75 * flick);
    ctx.fillStyle = '#1a120a';
    ctx.beginPath(); /* tudung atas */
    ctx.moveTo(lx - 17, ly - 14); ctx.lineTo(lx, ly - 30); ctx.lineTo(lx + 17, ly - 14);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(lx - 13, ly + 14, 26, 9); /* tangki bawah */
    var glass = ctx.createRadialGradient(lx, ly, 1, lx, ly, 17);
    glass.addColorStop(0, 'rgba(255, 246, 214, 1)');
    glass.addColorStop(0.55, 'rgba(255, 196, 96, ' + (0.95 * flick).toFixed(3) + ')');
    glass.addColorStop(1, 'rgba(255, 140, 44, 0.85)');
    ctx.fillStyle = glass;
    BT.rr(ctx, lx - 12, ly - 14, 24, 28, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 12, 6, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx - 12, ly); ctx.lineTo(lx + 12, ly); ctx.stroke();

    drawFisherman(ctx, state, t);
    ctx.restore();
  }

  function drawFisherman(ctx, state, t) {
    var deckY = L.deckY;
    var fighting = state.phase === 'fight';
    var lean = fighting ? BT.clamp((state.tension || 0) / 100, 0, 1) * 10 : Math.sin(t * 0.8) * 1.6;
    var hipX = 392, hipY = deckY - 26;
    var shX = hipX + 8 + lean, shY = deckY - 84;
    ctx.save();
    ctx.lineCap = 'round';
    /* kaki menjuntai di tepi bagan */
    ctx.strokeStyle = '#0c1620';
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(hipX + 30, deckY - 8); ctx.lineTo(hipX + 34, deckY + 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hipX - 8, hipY + 4); ctx.lineTo(hipX + 16, deckY - 2); ctx.lineTo(hipX + 14, deckY + 30); ctx.stroke();
    /* badan (kaus gelap, sisi lampu kena rim-light amber) */
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 27;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(shX, shY); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 178, 92, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hipX - 11, hipY - 4); ctx.lineTo(shX - 11, shY + 2); ctx.stroke();
    /* kepala + topi caping */
    ctx.fillStyle = '#16262f';
    ctx.beginPath(); ctx.arc(shX + 4, shY - 20, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 178, 92, 0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(shX + 4, shY - 20, 15, Math.PI * 0.55, Math.PI * 1.25); ctx.stroke();
    ctx.fillStyle = '#241a10';
    ctx.beginPath();
    ctx.moveTo(shX - 24, shY - 30);
    ctx.quadraticCurveTo(shX + 5, shY - 50, shX + 34, shY - 29);
    ctx.quadraticCurveTo(shX + 5, shY - 22, shX - 24, shY - 30);
    ctx.closePath(); ctx.fill();
    /* lengan memegang joran */
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(shX, shY + 8); ctx.lineTo(L.rodBaseX + 16, L.rodBaseY + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(shX - 4, shY + 14); ctx.lineTo(L.rodBaseX - 12, L.rodBaseY + 20); ctx.stroke();
    ctx.restore();

    /* joran melengkung mengikuti tegangan */
    var tip = BT.rodTip(state);
    var bend = BT.clamp((state.tension || 0) / 100, 0, 1);
    var ctrlX = BT.lerp(L.rodBaseX, tip.x, 0.55);
    var ctrlY = BT.lerp(L.rodBaseY, tip.y, 0.55) - 26 + bend * 46;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(L.rodBaseX - 34, L.rodBaseY + 26);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 196, 120, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.rodBaseX - 34, L.rodBaseY + 24);
    ctx.quadraticCurveTo(ctrlX, ctrlY - 2, tip.x, tip.y - 1);
    ctx.stroke();
    /* gulungan (reel) */
    ctx.fillStyle = '#0e1e28';
    ctx.beginPath(); ctx.arc(L.rodBaseX - 2, L.rodBaseY + 22, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 190, 110, 0.7)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(L.rodBaseX - 2, L.rodBaseY + 22, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    var ra = t * (fighting ? 9 : 0.6);
    ctx.moveTo(L.rodBaseX - 2, L.rodBaseY + 22);
    ctx.lineTo(L.rodBaseX - 2 + Math.cos(ra) * 15, L.rodBaseY + 22 + Math.sin(ra) * 15);
    ctx.stroke();
    ctx.restore();
  }

  /* ================= tali, kail, ikan terkait ================= */
  function drawLineAndFish(ctx, state, t) {
    var phase = state.phase;
    if (phase === 'menu' || phase === 'log' || phase === 'shop' || phase === 'dawn') return;
    var tip = BT.rodTip(state);
    var hook = BT.hookPos(state);
    var fish = state.fish;
    var tension = BT.clamp(state.tension || 0, 0, 100);

    /* bidikan saat aim: lengkung putus-putus + cincin target */
    if (phase === 'aim') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 205, 130, 0.75)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + hook.x) / 2, Math.min(tip.y, L.surface) - 130, hook.x, L.surface);
      ctx.stroke();
      ctx.setLineDash([]);
      var pulse = 1 + Math.sin(t * 4) * 0.14;
      ctx.strokeStyle = 'rgba(255, 205, 130, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(hook.x, L.surface + 3, 34 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 170, 0.95)';
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(BT.fmt(Math.max(0, state.hookDepth || 0)) + ' m', hook.x, L.surface - 26);
      ctx.restore();
      return;
    }

    /* titik ujung tali: mulut ikan saat terkait, mata kail selain itu */
    var endX = hook.x, endY = hook.y;
    var fishDir = -1;
    if (fish && (phase === 'fight' || phase === 'landed')) {
      fishDir = (hook.x > tip.x) ? -1 : 1; /* ikan menghadap nelayan */
      var sp = fish.species || {};
      var fl = BT.clamp((sp.len || 42) * 1.55, 52, 215) * ([0.78, 1, 1.38][fish.formIdx || 0] || 1);
      endX = hook.x + fishDir * fl * 0.46;
      endY = hook.y - 2;
    }

    /* tali: kendur saat longgar, lurus tegang saat fight */
    var sag = (1 - tension / 100) * 46 + 4;
    var midX = (tip.x + endX) / 2;
    var midY = (tip.y + endY) / 2 + sag;
    ctx.save();
    ctx.strokeStyle = tension > 82 ? 'rgba(255, 120, 90, 0.95)' : 'rgba(235, 248, 248, 0.88)';
    ctx.lineWidth = tension > 60 ? 2.6 : 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();
    /* getaran tali saat tegangan tinggi */
    if (tension > 55) {
      ctx.strokeStyle = 'rgba(255, 220, 180, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(midX + Math.sin(t * 46) * 3, midY + Math.cos(t * 52) * 3, endX, endY);
      ctx.stroke();
    }
    ctx.restore();

    /* pelampung kecil di permukaan saat menunggu/gigitan */
    if (phase === 'waiting' || phase === 'bite' || phase === 'sinking') {
      var dip = phase === 'bite' ? 7 + Math.sin(t * 16) * 3 : Math.sin(t * 2.2) * 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 248, 248, 0.4)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hook.x, L.surface + dip); ctx.lineTo(hook.x, hook.y); ctx.stroke();
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath(); ctx.ellipse(hook.x, L.surface + dip, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c73e2e';
      ctx.beginPath(); ctx.ellipse(hook.x, L.surface + dip - 5, 7, 5.4, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (phase === 'waiting') BT.ripple(ctx, hook.x, L.surface + 2, t, 0.25);
    }

    if (fish && (phase === 'fight' || phase === 'landed')) {
      var mode = fish.mode || 'calm';
      var thrash = mode === 'fighting' ? 1 : (mode === 'tired' ? 0.25 : 0.5);
      if (isRare(fish.species)) BT.glow(ctx, hook.x, hook.y, 130, '255, 205, 110', 0.35);
      BT.drawFish(ctx, hook.x, hook.y, {
        species: fish.species, formIdx: fish.formIdx, t: t,
        dir: fishDir, thrash: thrash,
        tilt: mode === 'fighting' ? Math.sin(t * 5.2) * 0.16 : 0.03
      });
      BT.bubbles(ctx, hook.x, hook.y - 8, t, mode === 'fighting' ? 16 : 8);
      if (hook.y < L.surface + 66) {
        BT.splash(ctx, hook.x, L.surface + 2, t, mode === 'fighting' ? 0.95 : 0.5);
      }
      /* label mode + stamina di atas ikan */
      ctx.save();
      ctx.textAlign = 'center';
      var label = mode === 'fighting' ? 'MELAWAN — tahan!' : (mode === 'tired' ? 'LELAH — tarik sekarang!' : 'Tenang…');
      ctx.font = '800 19px system-ui, sans-serif';
      var lw = ctx.measureText(label).width + 30;
      var ly = Math.max(120, hook.y - 84);
      BT.rr(ctx, hook.x - lw / 2, ly - 24, lw, 34, 17);
      ctx.fillStyle = mode === 'fighting' ? 'rgba(120, 26, 16, 0.88)' : (mode === 'tired' ? 'rgba(16, 84, 52, 0.9)' : 'rgba(6, 34, 44, 0.85)');
      ctx.fill();
      ctx.fillStyle = '#fdf6e8';
      ctx.fillText(label, hook.x, ly);
      /* bar stamina */
      var stam = BT.clamp((fish.stamina === undefined ? 50 : fish.stamina) / 100, 0, 1);
      BT.rr(ctx, hook.x - 62, ly + 16, 124, 9, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
      BT.rr(ctx, hook.x - 62, ly + 16, 124 * stam, 9, 4);
      ctx.fillStyle = stam > 0.4 ? '#ffb054' : '#7ee2a8'; ctx.fill();
      ctx.restore();
    } else if (phase !== 'landed') {
      /* mata kail + umpan */
      ctx.save();
      ctx.strokeStyle = 'rgba(230, 240, 240, 0.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(hook.x, hook.y + 6, 7, Math.PI * 0.9, Math.PI * 2.15);
      ctx.stroke();
      ctx.fillStyle = '#d98a4a';
      ctx.beginPath(); ctx.ellipse(hook.x + 2, hook.y + 2, 7, 5, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (phase === 'sinking') BT.bubbles(ctx, hook.x, hook.y, t, 7);
      /* label kedalaman kail */
      ctx.save();
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(205, 240, 242, 0.9)';
      ctx.fillText(BT.fmt(Math.max(0, state.hookDepth || 0)) + ' m', hook.x + 16, hook.y + 5);
      ctx.restore();
    }

    /* indikator gigitan besar */
    if (phase === 'bite') {
      ctx.save();
      var bx = hook.x, by = L.surface - 58;
      var sc = 1 + Math.sin(t * 14) * 0.1;
      ctx.translate(bx, by);
      ctx.scale(sc, sc);
      BT.glow(ctx, 0, 0, 74, '255, 190, 90', 0.55);
      ctx.fillStyle = '#ffb054';
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a3c10';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.fillStyle = '#40200a';
      ctx.font = '900 40px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, 15);
      ctx.font = '800 21px system-ui, sans-serif';
      ctx.fillStyle = '#ffe2ae';
      ctx.fillText('GIGITAN!', 0, 58);
      ctx.restore();
      BT.splash(ctx, hook.x, L.surface + 2, t, 0.55);
    }
  }

  /* ================= meter tegangan ================= */
  function drawTension(ctx, state, t) {
    if (state.phase !== 'fight' && state.phase !== 'bite') return;
    var tension = BT.clamp(state.tension || 0, 0, 100);
    var x = 356, y = 796, w = 568, h = 30;
    ctx.save();
    BT.panel(ctx, x - 18, y - 40, w + 36, h + 58, 16);
    ctx.textAlign = 'left';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffe2ae';
    ctx.fillText('TEGANGAN TALI', x, y - 14);
    ctx.textAlign = 'right';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillStyle = tension > 82 ? '#ff7a5c' : '#fdf6e8';
    ctx.fillText(BT.fmt(tension) + '%', x + w, y - 12);

    /* jalur zona hijau -> kuning -> oranye -> merah putus */
    var zones = [
      [0, 55, '#2fae6e'], [55, 78, '#e8c33c'], [78, 92, '#ef8438'], [92, 100, '#d63a2a']
    ];
    for (var i = 0; i < zones.length; i++) {
      var zx = x + w * zones[i][0] / 100;
      var zw = w * (zones[i][1] - zones[i][0]) / 100;
      ctx.fillStyle = zones[i][2];
      ctx.globalAlpha = 0.32;
      ctx.fillRect(zx, y, zw, h);
      ctx.globalAlpha = 1;
    }
    /* isi sampai tegangan saat ini */
    var fillW = w * tension / 100;
    var fg = ctx.createLinearGradient(x, 0, x + w, 0);
    fg.addColorStop(0, '#2fae6e');
    fg.addColorStop(0.55, '#e8c33c');
    fg.addColorStop(0.8, '#ef8438');
    fg.addColorStop(1, '#d63a2a');
    ctx.fillStyle = fg;
    BT.rr(ctx, x, y, Math.max(h, fillW), h, 8);
    ctx.fill();
    /* arsir zona putus + label */
    ctx.save();
    ctx.beginPath(); ctx.rect(x + w * 0.92, y, w * 0.08, h); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    for (var s = -2; s < 6; s++) {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.92 + s * 12, y + h + 4);
      ctx.lineTo(x + w * 0.92 + s * 12 + 16, y - 4);
      ctx.stroke();
    }
    ctx.restore();
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9d2';
    ctx.fillText('PUTUS', x + w * 0.96, y + h + 16);
    /* jarum penunjuk */
    var nx = x + fillW;
    ctx.fillStyle = '#fdf6e8';
    ctx.beginPath();
    ctx.moveTo(nx, y - 6); ctx.lineTo(nx - 9, y - 18); ctx.lineTo(nx + 9, y - 18);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2, y - 4, 4, h + 8);
    if (tension > 82) {
      ctx.strokeStyle = 'rgba(255, 90, 60, ' + (0.55 + 0.45 * Math.sin(t * 12)).toFixed(3) + ')';
      ctx.lineWidth = 3.4;
      BT.rr(ctx, x - 18, y - 40, w + 36, h + 58, 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ================= overlay menu & landed ================= */
  function drawMenu(ctx, state, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 14, 20, 0.42)';
    ctx.fillRect(0, 0, L.W, L.H);
    var x = 596, y = 196, w = 600, h = 430;
    BT.panel(ctx, x, y, w, h, 22);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb054';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText('SATU MALAM TERAKHIR DI TELUK', x + w / 2, y + 52);
    ctx.fillStyle = '#fdf6e8';
    ctx.font = '700 74px Georgia, serif';
    ctx.fillText('Bagan Terakhir', x + w / 2, y + 132);
    ctx.font = '400 20px Georgia, serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText('Lampu petromaks menyala, ikan berkumpul di bawah bagan.', x + w / 2, y + 172);
    ctx.fillText('Pancing sebanyak-banyaknya sebelum fajar.', x + w / 2, y + 200);

    var chips = [
      BT.fmt((BT.SPECIES || []).length || 120) + ' spesies · 360 forms',
      BT.fmt((BT.BAITS || []).length || 48) + ' umpan',
      BT.fmt((BT.SPOTS || []).length || 24) + ' spot'
    ];
    ctx.font = '800 19px system-ui, sans-serif';
    var totalW = 0, widths = [];
    for (var i = 0; i < chips.length; i++) {
      widths[i] = ctx.measureText(chips[i]).width + 36;
      totalW += widths[i] + 12;
    }
    var cx = x + (w - totalW + 12) / 2;
    for (var j = 0; j < chips.length; j++) {
      BT.rr(ctx, cx, y + 232, widths[j], 42, 21);
      ctx.fillStyle = 'rgba(255, 176, 84, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 190, 110, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ffe2ae';
      ctx.fillText(chips[j], cx + widths[j] / 2, y + 260);
      cx += widths[j] + 12;
    }

    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8e4';
    ctx.fillText('←/→ bidik · Spasi lempar & tarik · M koleksi · B toko', x + w / 2, y + 322);
    var pulse = 0.72 + 0.28 * Math.sin(t * 3.4);
    ctx.globalAlpha = pulse;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffb054';
    ctx.fillText('Tekan Enter atau klik untuk mulai', x + w / 2, y + 378);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawLanded(ctx, state, t) {
    var fish = state.fish;
    if (!fish) return;
    var sp = fish.species || {};
    var x = 700, y = 330, w = 500, h = 300;
    ctx.save();
    BT.panel(ctx, x, y, w, h, 22);
    if (isRare(sp)) BT.sparkles(ctx, x + w / 2, y + 96, t, 18);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb054';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('TERTANGKAP!', x + w / 2, y + 42);
    BT.drawFish(ctx, x + w / 2, y + 112, {
      species: sp, formIdx: fish.formIdx, t: t, dir: 1, thrash: 0.35, scale: 1.25
    });
    ctx.fillStyle = '#fdf6e8';
    ctx.font = '700 40px Georgia, serif';
    ctx.fillText(sp.name || 'Ikan misterius', x + w / 2, y + 196);
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8e4';
    var form = formName(fish.formIdx);
    var rarity = (typeof sp.rarity === 'string') ? sp.rarity : '';
    ctx.fillText([form, rarity, sp.family].filter(Boolean).join(' · '), x + w / 2, y + 226);
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffe2ae';
    ctx.fillText(BT.fmt(fish.weight || 0, 1) + ' kg   ·   ' + BT.fmt(fish.value || 0) + ' koin', x + w / 2, y + 268);
    ctx.restore();
  }

  /* ================= pintu utama ================= */
  BT.draw = function (ctx, state) {
    if (!ctx || !state) return;
    var t = state.t || 0;
    drawSky(ctx, state, t);
    BT.drawWater(ctx, state, t);
    drawBagan(ctx, state, t);
    drawLineAndFish(ctx, state, t);
    drawTension(ctx, state, t);
    if (BT.drawHud) BT.drawHud(ctx, state);
    if (state.phase === 'menu') drawMenu(ctx, state, t);
    else if (state.phase === 'landed') drawLanded(ctx, state, t);
    else if (state.phase === 'log' && BT.drawLog) BT.drawLog(ctx, state);
    else if (state.phase === 'shop' && BT.drawShop) BT.drawShop(ctx, state);
    else if (state.phase === 'dawn' && BT.drawDawn) BT.drawDawn(ctx, state);
  };
})();
