// effects.js — efek visual kecil: confetti saat gol + bayangan bola.
// Confetti dipakai ui.js (drawBanner memicu, drawScoreboard menggambar).
// drawBallShadow dipanggil main.js tepat sebelum menggambar bola.
var _confetti = [];
var _CONFETTI_COLORS = ['#ffe14d', '#ff5a5a', '#4da6ff', '#7dff8a', '#ff6fb5', '#ffffff', '#ff8c42'];

function spawnConfetti(x, y, n) {
  var count = n || 120;
  var i;
  for (i = 0; i < count; i++) {
    _confetti.push({
      x: x + (Math.random() - 0.5) * 120,
      y: y + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 420,
      vy: -80 - Math.random() * 320,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 12,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      c: _CONFETTI_COLORS[(Math.random() * _CONFETTI_COLORS.length) | 0],
      life: 2.2 + Math.random() * 0.8
    });
  }
}

function confettiActive() {
  return _confetti.length > 0;
}

function stepConfetti(dt) {
  var i, p;
  for (i = _confetti.length - 1; i >= 0; i--) {
    p = _confetti[i];
    p.vy += 520 * dt;      // gravitasi
    p.vx *= (1 - 0.6 * dt); // hambatan udara
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.life -= dt;
    if (p.life <= 0 || p.y > 810) _confetti.splice(i, 1);
  }
}

function drawConfetti(ctx) {
  var i, p;
  for (i = 0; i < _confetti.length; i++) {
    p = _confetti[i];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.c;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// Bayangan bola di tanah: mengecil + memudar saat bola naik (ball.z).
function drawBallShadow(ctx, ball) {
  if (!ball) return;
  var z = ball.z || 0;
  var k = Math.max(0.25, 1 - z / 150);
  ctx.fillStyle = 'rgba(0, 0, 0, ' + (0.35 * k).toFixed(2) + ')';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y, 9 * k + 2, 4.5 * k + 1, 0, 0, Math.PI * 2);
  ctx.fill();
}

// confettiBurst: dipanggil main.js saat gol. Tanpa argumen = ledakan
// di tengah layar; dengan argumen = di titik (x, y) sebanyak n.
function confettiBurst(x, y, n) {
  spawnConfetti(
    typeof x === 'number' ? x : 640,
    typeof y === 'number' ? y : 300,
    n || 160
  );
}
