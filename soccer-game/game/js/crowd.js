// crowd.js — penonton di strip atas (y 0..70) dan bawah (y 730..800).
// Titik-titik warna-warni yang melompat saat excitement tinggi.
// crowdCheer() dipanggil main.js saat gol; excitement decay pelan sendiri.
var _crowdDots = null;
var _crowdExcitement = 0;
var _crowdLastT = 0;
var _CROWD_COLORS = ['#ff5a5a', '#ffd23f', '#4da6ff', '#ffffff', '#ff8c42', '#ff6fb5', '#7dff8a', '#c9a7ff'];

function _crowdSeeded(n) {
  // Angka pseudo-acak deterministik: tribun stabil, tidak berkedip tiap frame.
  var s = (n * 2654435761) % 4294967296;
  s = (s ^ (s >>> 15)) >>> 0;
  return s / 4294967296;
}

function _crowdBuild() {
  var dots = [], i;
  for (i = 0; i < 520; i++) {
    var top = i < 260;
    dots.push({
      x: 20 + _crowdSeeded(i * 3 + 1) * 1240,
      y: top ? 8 + _crowdSeeded(i * 3 + 2) * 56 : 738 + _crowdSeeded(i * 3 + 2) * 54,
      r: 3 + _crowdSeeded(i * 5 + 1) * 3,
      c: _CROWD_COLORS[i % _CROWD_COLORS.length],
      ph: _crowdSeeded(i * 7 + 3) * Math.PI * 2,
      sp: 5 + _crowdSeeded(i * 11 + 5) * 4
    });
  }
  return dots;
}

function crowdCheer() {
  _crowdExcitement = 1;
}

function drawCrowd(ctx, t, excitement) {
  if (!_crowdDots) _crowdDots = _crowdBuild();
  var dt = _crowdLastT ? Math.min(0.05, (t - _crowdLastT) / 1000) : 0.016;
  _crowdLastT = t;
  if (typeof excitement === 'number' && excitement > _crowdExcitement) _crowdExcitement = excitement;
  _crowdExcitement = Math.max(0, _crowdExcitement - dt * 0.22);

  // Tribun: strip gelap di atas dan bawah lapangan.
  ctx.fillStyle = '#12351f';
  ctx.fillRect(0, 0, 1280, 70);
  ctx.fillRect(0, 730, 1280, 70);
  // Pembatas tribun-lapangan.
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(0, 70, 1280, 3);
  ctx.fillRect(0, 727, 1280, 3);

  var i, d, jump;
  for (i = 0; i < _crowdDots.length; i++) {
    d = _crowdDots[i];
    // Lompat saat excitement tinggi; goyangan kecil saat tenang.
    jump = Math.abs(Math.sin(t / 1000 * d.sp + d.ph)) * (2 + _crowdExcitement * 14);
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
