// Kampung Kickoff — ball.js
// Fisika bola, tendangan, deteksi gol, pantulan tiang gawang,
// dan perebutan bola (pickup / intersep umpan).
// Classic script: `ball` global, dipakai players.js dan main.js.

// x,y = posisi di lapangan; z = tinggi bola saat melayang (shoot).
// owner = pemain yang menggiring (null = bola bebas).
// lastTouch = tim terakhir yang menyentuh bola (untuk possession).
// passTarget = rekan yang dituju umpan (untuk statistik pass sukses).
var ball = {
  x: 640, y: 400, z: 0,
  vx: 0, vy: 0, vz: 0,
  owner: null, lastTouch: 'H', passTarget: null, passTeam: null
};

function ballSpeed() {
  return Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
}

// Tendang bola bebas: power 0..1 menentukan kecepatan mendatar,
// angle arah tendangan, zPower kecepatan vertikal awal.
function kickBall(power, angle, zPower) {
  var sp = 540 + power * 560;
  ball.owner = null;
  ball.vx = Math.cos(angle) * sp;
  ball.vy = Math.sin(angle) * sp;
  ball.vz = zPower || 0;
  ball.passTarget = null;
  ball.passTeam = null;
}

// Bola kembali ke tengah untuk kickoff.
function resetBallKickoff() {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = null;
  ball.passTarget = null;
  ball.passTeam = null;
}

// Pantulkan bola dari sebuah tiang (titik px,py dengan radius postR).
// Mengembalikan true bila terjadi pantulan.
function bounceOffPost(px, py) {
  if (ball.z >= GOAL.crossbarZ) return false;
  var dx = ball.x - px, dy = ball.y - py;
  var d = Math.sqrt(dx * dx + dy * dy);
  var minD = BALL_R + GOAL.postR;
  if (d >= minD || d === 0) return false;
  var nx = dx / d, ny = dy / d;
  var dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= 2 * dot * nx;
    ball.vy -= 2 * dot * ny;
    ball.vx *= 0.7; ball.vy *= 0.7;
  }
  ball.x = px + nx * minD;
  ball.y = py + ny * minD;
  if (typeof sfxKick === 'function') { try { sfxKick(); } catch (e) {} }
  return true;
}

function updateBall(dt) {
  // Bola digiring: menempel di depan pemilik, searah hadapnya.
  if (ball.owner) {
    var o = ball.owner;
    ball.x = o.x + o.fx * (PLAYER_R + BALL_R + 3);
    ball.y = o.y + o.fy * (PLAYER_R + BALL_R + 3);
    ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    return;
  }

  // Gerak bebas.
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Gravitasi untuk bola melayang.
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= GRAVITY * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 60) ball.vz = -ball.vz * BALL_BOUNCE;
      else ball.vz = 0;
    }
  }

  // Gesekan: lebih kuat saat menggelinding di tanah.
  var drag = ball.z > 0 ? BALL_AIR_DRAG : BALL_GROUND_DRAG;
  var f = Math.exp(-drag * dt);
  ball.vx *= f; ball.vy *= f;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;

  // Dinding atas / bawah lapangan.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * WALL_BOUNCE;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * WALL_BOUNCE;
  }

  var inMouth = ball.y > GOAL.mouthTop && ball.y < GOAL.mouthBottom;

  // Tiang gawang (4 titik): pantul bila bola di bawah mistar.
  bounceOffPost(PITCH.x, GOAL.mouthTop);
  bounceOffPost(PITCH.x, GOAL.mouthBottom);
  bounceOffPost(PITCH.x + PITCH.w, GOAL.mouthTop);
  bounceOffPost(PITCH.x + PITCH.w, GOAL.mouthBottom);

  // Deteksi gol: melewati garis gawang di dalam mulut, di bawah mistar.
  // Home menyerang ke kanan: gawang kanan = gol home, gawang kiri = gol away.
  if (ball.z < GOAL.crossbarZ) {
    if (ball.x < PITCH.x - 2 && inMouth) {
      if (typeof onGoal === 'function') onGoal('A');
      return;
    }
    if (ball.x > PITCH.x + PITCH.w + 2 && inMouth) {
      if (typeof onGoal === 'function') onGoal('H');
      return;
    }
  }

  // Garis gawang di luar mulut (atau bola melayang di atas mistar):
  // pantul kembali seperti dinding.
  if (ball.x < PITCH.x + BALL_R && (!inMouth || ball.z >= GOAL.crossbarZ)) {
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx) * WALL_BOUNCE;
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && (!inMouth || ball.z >= GOAL.crossbarZ)) {
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx) * WALL_BOUNCE;
  }

  // Pickup: pemain terdekat merebut bola bebas yang pelan.
  // Bola kencang (> PICKUP_SPEED) hanya bisa ditangkap kiper; bila
  // mengenai kiper, bola diblok (terpental) bukan ditangkap.
  if (ball.z < 26) {
    var sp = ballSpeed();
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var dx = p.x - ball.x, dy = p.y - ball.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (sp > PICKUP_SPEED && p.role === 'GK' && d < PLAYER_R + BALL_R + 4) {
        ball.vx = (p.team === 'H' ? 1 : -1) * (Math.abs(ball.vx) * 0.35 + 120);
        ball.vy = (Math.random() * 2 - 1) * 260;
        ball.vz = 100;
        ball.lastTouch = p.team;
        ball.passTarget = null; ball.passTeam = null;
        break;
      }
      if (sp > PICKUP_SPEED && p.role !== 'GK') continue;
      if (d < PLAYER_R + BALL_R + 2) {
        // Umpan sukses: bola sampai ke rekan yang dituju.
        if (ball.passTarget === p && ball.passTeam === p.team) {
          if (typeof recordPass === 'function') recordPass(p.team);
        }
        ball.passTarget = null;
        ball.passTeam = null;
        ball.owner = p;
        ball.lastTouch = p.team;
        ball.vx = 0; ball.vy = 0; ball.vz = 0;
        // Bila tim home merebut, pemain aktif pindah ke perebut.
        if (p.team === 'H' && typeof setActivePlayer === 'function') {
          setActivePlayer(p);
        }
        break;
      }
    }
  }
}
