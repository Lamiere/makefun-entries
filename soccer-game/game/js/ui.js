// ui.js — semua teks di layar: scoreboard, banner, menu, full-time, stamina.
// Teks dijaga sedikit (maks ~80 kata per layar), font sistem saja.
// Confetti hidup di effects.js; banner GOAL! memicunya otomatis.
var FONT = 'Arial, Helvetica, sans-serif';
var _lastConfettiStep = 0;

function _roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function _fmtClock(sec) {
  var s = Math.max(0, Math.ceil(sec));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return (m < 10 ? '0' + m : '' + m) + ':' + (r < 10 ? '0' + r : '' + r);
}

function _tacticLabel(t) {
  if (t === 'attack') return 'ATTACK';
  if (t === 'defend') return 'DEFEND';
  return 'BALANCED';
}

// Confetti di-step maksimal sekali per frame, dari mana pun dipanggil.
function _confettiFrame(ctx) {
  if (typeof stepConfetti !== 'function' || typeof drawConfetti !== 'function') return;
  var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (now - _lastConfettiStep > 12) {
    stepConfetti(0.016);
    _lastConfettiStep = now;
  }
  drawConfetti(ctx);
}

// Scoreboard: bar tengah-atas, nama tim + skor + jam + taktik.
function drawScoreboard(ctx) {
  var w = 460, x = (1280 - w) / 2, y = 10, h = 40;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  _roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Penanda warna tim: merah (Kampung) kiri, biru (Riverside) kanan.
  ctx.fillStyle = '#e33f3f';
  ctx.fillRect(x + 18, y + 8, 14, 14);
  ctx.fillStyle = '#3f7fe3';
  ctx.fillRect(x + w - 32, y + 8, 14, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px ' + FONT;
  var score = (typeof G !== 'undefined')
    ? (G.scoreH + ' - ' + G.scoreA) : '0 - 0';
  var clock = (typeof G !== 'undefined') ? _fmtClock(G.clock) : '02:00';
  var tactic = (typeof G !== 'undefined') ? _tacticLabel(G.tactic) : 'BALANCED';
  ctx.fillText('KAMPUNG ' + score + ' RIVERSIDE', 640, y + 14);
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(clock + '  ·  ' + tactic, 640, y + 32);

  _confettiFrame(ctx);
}

// Banner besar di tengah layar (dipakai untuk GOAL!).
// Saat teks GOAL! muncul pertama kali, confetti meledak dari tengah.
function drawBanner(ctx, text, sub) {
  if (typeof spawnConfetti === 'function' && text && text.indexOf('GOAL') !== -1) {
    if (typeof confettiActive === 'function' && !confettiActive()) {
      spawnConfetti(640, 300, 160);
    }
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(0, 300, 1280, 150);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 84px ' + FONT;
  ctx.fillText(text, 640, 355);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText(sub, 640, 420);
  }
  _confettiFrame(ctx);
}

// Hitung mundur 3-2-1 sebelum kickoff.
function drawCountdown(ctx, n) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 110px ' + FONT;
  ctx.fillText(String(n), 640, 400);
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillStyle = '#ffe14d';
  ctx.fillText('Siap-siap...', 640, 480);
}

// Menu awal: judul + 3 pilihan taktik + kontrol.
function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(6, 40, 18, 0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 76px ' + FONT;
  ctx.fillText('KAMPUNG KICKOFF', 640, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText('5v5 Street Soccer', 640, 225);

  var tactics = [
    { key: '1', id: 'attack', name: 'ATTACK', desc: 'Maju semua, kejar gol' },
    { key: '2', id: 'balanced', name: 'BALANCED', desc: 'Seimbang serang-bertahan' },
    { key: '3', id: 'defend', name: 'DEFEND', desc: 'Rapat di belakang' }
  ];
  var sel = (typeof G !== 'undefined') ? G.tactic : 'balanced';
  var i, t, y;
  for (i = 0; i < tactics.length; i++) {
    t = tactics[i];
    y = 320 + i * 78;
    if (t.id === sel) {
      ctx.fillStyle = 'rgba(255, 225, 77, 0.22)';
      _roundRect(ctx, 440, y - 32, 400, 64, 10);
      ctx.fill();
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = (t.id === sel) ? '#ffe14d' : '#ffffff';
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText(t.key + ' — ' + t.name, 640, y - 8);
    ctx.fillStyle = '#cfe8d4';
    ctx.font = '18px ' + FONT;
    ctx.fillText(t.desc, 640, y + 18);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('Enter / klik untuk mulai', 640, 590);
  ctx.fillStyle = '#cfe8d4';
  ctx.font = '17px ' + FONT;
  ctx.fillText('WASD gerak · Klik pass · Space tahan tembak · Shift sprint · X tackle', 640, 630);
  ctx.fillText('Pertandingan 2 menit — skor terbanyak menang', 640, 660);
}

// Layar akhir: hasil + statistik + main lagi.
function drawFullTime(ctx, stats) {
  ctx.fillStyle = 'rgba(6, 40, 18, 0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 64px ' + FONT;
  ctx.fillText('FULL TIME', 640, 150);

  var sH = (typeof G !== 'undefined') ? G.scoreH : 0;
  var sA = (typeof G !== 'undefined') ? G.scoreA : 0;
  var result = 'DRAW';
  if (sH > sA) result = 'KAMPUNG UNITED MENANG!';
  else if (sA > sH) result = 'RIVERSIDE FC MENANG!';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px ' + FONT;
  ctx.fillText('Kampung ' + sH + ' - ' + sA + ' Riverside', 640, 240);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(result, 640, 295);

  var st = stats || (typeof G !== 'undefined' ? G.stats : null) || {};
  var shotsH = st.shotsH || 0, shotsA = st.shotsA || 0;
  var passesH = st.passesH || 0, passesA = st.passesA || 0;
  var pH = st.possH || 0, pA = st.possA || 0;
  var tot = pH + pA;
  var pctH = tot > 0 ? Math.round(pH / tot * 100) : 50;
  var pctA = 100 - pctH;
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px ' + FONT;
  ctx.fillText('Shots   ' + shotsH + ' - ' + shotsA, 640, 380);
  ctx.fillText('Passes   ' + passesH + ' - ' + passesA, 640, 420);
  ctx.fillText('Possession   ' + pctH + '% - ' + pctA + '%', 640, 460);

  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('Tekan R untuk main lagi', 640, 550);
}

// Bar stamina di atas pemain aktif.
function drawStamina(ctx, player) {
  if (!player) return;
  var w = 40, h = 6;
  var x = player.x - w / 2, y = player.y - 26;
  var pct = Math.max(0, Math.min(100, player.stamina || 0)) / 100;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = pct > 0.5 ? '#37d67a' : (pct > 0.25 ? '#ffd23f' : '#ff5a5a');
  ctx.fillRect(x, y, w * pct, h);
  // Lingkaran penanda pemain aktif.
  ctx.strokeStyle = '#ffe14d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 18, 0, Math.PI * 2);
  ctx.stroke();
}
