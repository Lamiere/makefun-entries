// pitch.js — gambar lapangan: strip rumput, garis, kotak penalti, gawang.
// Dipanggil tiap frame dari main.js sebelum pemain dan bola digambar.
var PITCH_X = 60, PITCH_Y = 80, PITCH_W = 1160, PITCH_H = 600;
var GOAL_MOUTH_TOP = 320, GOAL_MOUTH_BOTTOM = 480, GOAL_DEPTH = 24;

function drawPitch(ctx) {
  // Area luar lapangan: hijau gelap (tribun bawah + pinggir).
  ctx.fillStyle = '#0e4d22';
  ctx.fillRect(0, 0, 1280, 800);

  // Strip rumput vertikal berselang-seling di dalam lapangan.
  var stripes = 10, sw = PITCH_W / stripes, i;
  for (i = 0; i < stripes; i++) {
    ctx.fillStyle = (i % 2 === 0) ? '#1f8a3d' : '#1a7a34';
    ctx.fillRect(PITCH_X + i * sw, PITCH_Y, sw + 1, PITCH_H);
  }

  // Garis lapangan putih.
  ctx.strokeStyle = '#f4fff4';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH_X, PITCH_Y, PITCH_W, PITCH_H);
  // Celah di garis gawang selebar mulut gawang: bola harus kelihatan masuk.
  // Warna strip rumput di tiap sisi (strip 0 kiri, strip 9 kanan).
  ctx.fillStyle = '#1f8a3d';
  ctx.fillRect(PITCH_X - 2, GOAL_MOUTH_TOP, 5, GOAL_MOUTH_BOTTOM - GOAL_MOUTH_TOP);
  ctx.fillStyle = '#1a7a34';
  ctx.fillRect(PITCH_X + PITCH_W - 2, GOAL_MOUTH_TOP, 5, GOAL_MOUTH_BOTTOM - GOAL_MOUTH_TOP);

  // Garis tengah + lingkaran tengah + titik tengah.
  ctx.beginPath();
  ctx.moveTo(PITCH_X + PITCH_W / 2, PITCH_Y);
  ctx.lineTo(PITCH_X + PITCH_W / 2, PITCH_Y + PITCH_H);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_X + PITCH_W / 2, PITCH_Y + PITCH_H / 2, 90, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4fff4';
  ctx.beginPath();
  ctx.arc(PITCH_X + PITCH_W / 2, PITCH_Y + PITCH_H / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Kotak penalti kiri + kanan (dalam 150, tinggi 340, tengah y=400).
  ctx.strokeRect(PITCH_X, 230, 150, 340);
  ctx.strokeRect(PITCH_X + PITCH_W - 150, 230, 150, 340);
  // Kotak gawang kecil (dalam 60, tinggi 220).
  ctx.strokeRect(PITCH_X, 290, 60, 220);
  ctx.strokeRect(PITCH_X + PITCH_W - 60, 290, 60, 220);
  // Titik penalti (110 dari garis gawang).
  ctx.beginPath();
  ctx.arc(PITCH_X + 110, 400, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH_X + PITCH_W - 110, 400, 5, 0, Math.PI * 2);
  ctx.fill();

  // Busur corner di 4 sudut lapangan.
  var corners = [
    [PITCH_X, PITCH_Y, 0],
    [PITCH_X + PITCH_W, PITCH_Y, Math.PI / 2],
    [PITCH_X + PITCH_W, PITCH_Y + PITCH_H, Math.PI],
    [PITCH_X, PITCH_Y + PITCH_H, Math.PI * 1.5]
  ];
  for (i = 0; i < corners.length; i++) {
    ctx.beginPath();
    ctx.arc(corners[i][0], corners[i][1], 20, corners[i][2], corners[i][2] + Math.PI / 2);
    ctx.stroke();
  }

  drawGoal(ctx, PITCH_X, true);   // gawang kiri (away menyerang ke sini)
  drawGoal(ctx, PITCH_X + PITCH_W, false); // gawang kanan
}

// Satu gawang: tiang putih tebal + jaring garis tipis di luar garis lapangan.
function drawGoal(ctx, lineX, isLeft) {
  var x0 = isLeft ? lineX - GOAL_DEPTH : lineX;
  var x1 = isLeft ? lineX : lineX + GOAL_DEPTH;
  // Jaring: isi abu-abu muda transparan + garis-garis tipis.
  ctx.fillStyle = 'rgba(230, 240, 235, 0.18)';
  ctx.fillRect(x0, GOAL_MOUTH_TOP, GOAL_DEPTH, GOAL_MOUTH_BOTTOM - GOAL_MOUTH_TOP);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1;
  var y, x;
  for (y = GOAL_MOUTH_TOP + 16; y < GOAL_MOUTH_BOTTOM; y += 16) {
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  }
  for (x = x0 + 8; x < x1; x += 8) {
    ctx.beginPath(); ctx.moveTo(x, GOAL_MOUTH_TOP); ctx.lineTo(x, GOAL_MOUTH_BOTTOM); ctx.stroke();
  }
  // Tiang: dua garis putih tebal di mulut gawang + mistar atas-bawah.
  var backX = isLeft ? lineX - GOAL_DEPTH : lineX + GOAL_DEPTH;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, GOAL_MOUTH_TOP);
  ctx.lineTo(backX, GOAL_MOUTH_TOP);
  ctx.moveTo(lineX, GOAL_MOUTH_BOTTOM);
  ctx.lineTo(backX, GOAL_MOUTH_BOTTOM);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lineX, GOAL_MOUTH_TOP);
  ctx.lineTo(lineX, GOAL_MOUTH_BOTTOM);
  ctx.stroke();
}
