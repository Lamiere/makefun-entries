// Kampung Kickoff — main.js
// Game loop (requestAnimationFrame), state machine, statistik,
// dan demo hook untuk screenshot (?demo=kickoff|goal|shot|fulltime).
// Classic script, dimuat TERAKHIR: membuat ctx dan menjalankan game.
// Fungsi TAMPILAN (drawPitch, drawCrowd, drawScoreboard, drawBanner,
// drawMenu, drawFullTime, drawStamina) dan audio (sfxKick, sfxWhistle,
// sfxCheer, sfxClick, crowdCheer) dipanggil dengan guard typeof agar
// game tidak crash bila salah satunya belum tersedia.

// State global bersama (lihat spek).
var G = {
  phase: 'menu', // menu | countdown | play | goal | fulltime
  scoreH: 0, scoreA: 0,
  clock: MATCH_SECONDS,
  tactic: 'balanced',
  goalTimer: 0,
  stats: { shotsH: 0, shotsA: 0, passesH: 0, passesA: 0, possH: 0, possA: 0 }
};

var canvas = null;
var ctx = null;
var countdownT = 0;
var crowdT = 0;
var excitement = 0;
var kickoffTeam = 'H';
var lastScorer = 'H'; // tim terakhir yang mencetak gol (untuk banner)
var lastTs = 0;

function safeCall(fn) {
  try { if (typeof fn === 'function') fn(); } catch (e) {}
}
function safeSfx(name) {
  try {
    var fn = window[name];
    if (typeof fn === 'function') fn();
  } catch (e) {}
}

function recordShot(team) {
  if (team === 'H') G.stats.shotsH++;
  else G.stats.shotsA++;
}
function recordPass(team) {
  if (team === 'H') G.stats.passesH++;
  else G.stats.passesA++;
}

function doCheer() {
  excitement = 1;
  safeCall(window.crowdCheer);
  safeSfx('sfxCheer');
}

function resetStats() {
  G.stats = { shotsH: 0, shotsA: 0, passesH: 0, passesA: 0, possH: 0, possA: 0 };
}

// Kickoff ulang: posisi kembali ke formasi, tim `team` memegang bola.
function resetKickoff(team) {
  kickoffTeam = team;
  createPlayers();
  applyTactic(G.tactic);
  resetBallKickoff();
  var fw = null;
  for (var i = 0; i < players.length; i++) {
    if (players[i].team === team && players[i].role === 'FW') { fw = players[i]; break; }
  }
  if (fw) {
    ball.owner = fw;
    ball.lastTouch = team;
    if (team === 'H') setActivePlayer(fw);
    else switchActivePlayer();
  }
  Input.charging = false;
  Input.charge = 0;
}

// Mulai pertandingan baru dengan taktik pilihan.
function startMatch(tactic) {
  G.tactic = tactic || 'balanced';
  G.scoreH = 0;
  G.scoreA = 0;
  G.clock = MATCH_SECONDS;
  resetStats();
  resetKickoff('H'); // home kickoff di awal laga
  G.phase = 'countdown';
  countdownT = 3.2;
  safeSfx('sfxClick');
}

// Gol: skor naik, banner 2 detik + sorakan + confetti, lalu kickoff
// ulang oleh tim yang kebobolan.
function onGoal(team) {
  if (G.phase !== 'play') return;
  if (team === 'H') G.scoreH++;
  else G.scoreA++;
  lastScorer = team;
  G.phase = 'goal';
  G.goalTimer = 2;
  kickoffTeam = team === 'H' ? 'A' : 'H';
  doCheer();
  try { if (typeof confettiBurst === 'function') confettiBurst(); } catch (e) {}
  safeSfx('sfxWhistle');
}

// Peluit panjang: pertandingan selesai.
function endMatch() {
  G.phase = 'fulltime';
  G.clock = 0;
  try {
    if (typeof sfxWhistle === 'function') sfxWhistle(true);
  } catch (e) {}
}

// ---- Gambar pemain + bola (bagian MEKANIK) ----

function drawPlayersBall(c) {
  // Bayangan bola mengecil saat z naik.
  var shScale = 1 - Math.min(0.55, ball.z / 260);
  c.fillStyle = 'rgba(0,0,0,0.30)';
  c.beginPath();
  c.ellipse(ball.x, ball.y + 4, BALL_R * shScale + 2, (BALL_R * shScale + 2) * 0.45, 0, 0, Math.PI * 2);
  c.fill();

  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    // Bayangan pemain.
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath();
    c.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
    c.fill();
    // Badan.
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = p.dark;
    c.stroke();
    // Ring kuning untuk pemain aktif.
    if (p === activePlayer && G.phase === 'play') {
      c.lineWidth = 3;
      c.strokeStyle = '#ffd23e';
      c.beginPath();
      c.arc(p.x, p.y, PLAYER_R + 4, 0, Math.PI * 2);
      c.stroke();
    }
    // Nomor punggung.
    c.fillStyle = '#ffffff';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(p.num), p.x, p.y + 0.5);
  }

  // Bola: putih dengan titik hitam, posisi z mengangkat gambarnya.
  var by = ball.y - ball.z;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = '#222222';
  c.stroke();
  c.fillStyle = '#222222';
  c.beginPath();
  c.arc(ball.x - 2, by - 1, 2, 0, Math.PI * 2);
  c.fill();
}

// ---- Loop utama ----

function update(dt) {
  crowdT += dt;
  if (excitement > 0) excitement = Math.max(0, excitement - dt * 0.25);

  if (G.phase === 'countdown') {
    countdownT -= dt;
    if (countdownT <= 0) G.phase = 'play';
    return;
  }
  if (G.phase === 'play') {
    G.clock -= dt;
    // Possession: tim pemilik sentuhan terakhir.
    if (ball.lastTouch === 'H') G.stats.possH += dt;
    else G.stats.possA += dt;
    // Charge shoot mengisi selama Space ditahan (0.9 detik ke penuh).
    if (Input.charging) Input.charge = Math.min(1, Input.charge + dt / 0.9);
    updateBall(dt);
    // Gol bisa mengubah phase di dalam updateBall.
    if (G.phase !== 'play') return;
    updatePlayers(dt);
    if (G.clock <= 0) { G.clock = 0; endMatch(); }
    return;
  }
  if (G.phase === 'goal') {
    G.goalTimer -= dt;
    if (G.goalTimer <= 0) {
      resetKickoff(kickoffTeam);
      G.phase = 'countdown';
      countdownT = 1.6;
    }
    return;
  }
  // menu & fulltime: tidak ada update game.
}

function draw() {
  var c = ctx;
  c.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (typeof drawPitch === 'function') drawPitch(c);
  if (typeof drawCrowd === 'function') drawCrowd(c, crowdT * 1000, excitement);
  drawPlayersBall(c);

  if (G.phase === 'menu') {
    if (typeof drawMenu === 'function') drawMenu(c);
    return;
  }
  if (typeof drawScoreboard === 'function') drawScoreboard(c);

  if (G.phase === 'countdown') {
    var n = Math.ceil(countdownT);
    if (typeof drawBanner === 'function') drawBanner(c, String(n), 'Siap...!');
  } else if (G.phase === 'goal') {
    var scorer = lastScorer === 'H' ? 'Kampung United' : 'Riverside FC';
    if (typeof drawBanner === 'function') drawBanner(c, 'GOAL!', scorer + ' mencetak gol');
  } else if (G.phase === 'fulltime') {
    if (typeof drawFullTime === 'function') drawFullTime(c, G.stats);
  } else if (G.phase === 'play') {
    if (typeof drawStamina === 'function' && activePlayer) drawStamina(c, activePlayer);
    // Bar charge shoot di atas pemain aktif saat menahan Space.
    if (Input.charging && activePlayer && ball.owner === activePlayer) {
      var w = 44, h = 6;
      var bx = activePlayer.x - w / 2, by = activePlayer.y - PLAYER_R - 16;
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.fillRect(bx - 1, by - 1, w + 2, h + 2);
      c.fillStyle = Input.charge > 0.66 ? '#ff5340' : (Input.charge > 0.33 ? '#ffd23e' : '#7ee081');
      c.fillRect(bx, by, w * Input.charge, h);
    }
  }
}

function loop(ts) {
  var dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
  lastTs = ts;
  if (dt > 0.033) dt = 0.033;
  if (dt < 0) dt = 0;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

// ---- Demo hook untuk screenshot (state asli game) ----

function applyDemo() {
  var q = {};
  var qs = window.location.search.replace(/^\?/, '');
  if (qs) {
    var parts = qs.split('&');
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      q[kv[0]] = decodeURIComponent(kv[1] || '');
    }
  }
  var demo = q.demo;
  if (!demo) return;
  createPlayers();
  applyTactic('balanced');
  resetBallKickoff();
  if (demo === 'kickoff') {
    startMatch('balanced');
  } else if (demo === 'goal') {
    startMatch('balanced');
    G.phase = 'goal';
    G.scoreH = 1;
    lastScorer = 'H';
    G.goalTimer = 1.5;
    ball.x = PITCH.x + PITCH.w - 8;
    ball.y = 400;
    ball.z = 0;
    ball.owner = null;
    excitement = 1;
    safeCall(window.crowdCheer);
    try { if (typeof confettiBurst === 'function') confettiBurst(); } catch (e) {}
  } else if (demo === 'shot') {
    startMatch('balanced');
    G.phase = 'play';
    G.clock = 87;
    ball.owner = null;
    ball.x = 900; ball.y = 350; ball.z = 60;
    ball.vx = 560; ball.vy = 30; ball.vz = 0;
    ball.lastTouch = 'H';
    // Kiper away diving ke arah bola.
    for (var i = 0; i < players.length; i++) {
      if (players[i].team === 'A' && players[i].role === 'GK') {
        players[i].diveT = 0.45;
        players[i].diveVy = 1;
        players[i].diveVx = -0.35;
        break;
      }
    }
  } else if (demo === 'fulltime') {
    startMatch('balanced');
    G.phase = 'fulltime';
    G.clock = 0;
    G.scoreH = 2; G.scoreA = 1;
    G.stats = { shotsH: 9, shotsA: 6, passesH: 24, passesA: 18, possH: 68, possA: 52 };
  }
}

// ---- Init ----

function initGame() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  createPlayers();
  applyTactic('balanced');
  resetBallKickoff();
  ball.owner = players[8]; // FW home pegang bola di menu
  ball.lastTouch = 'H';

  initInput(canvas, {
    canShoot: function () {
      return G.phase === 'play' && ball.owner === activePlayer;
    },
    onShoot: function (power) {
      if (G.phase !== 'play') return;
      if (activePlayer) doShoot(activePlayer, Math.max(0.15, power));
    },
    onTackle: function () {
      if (G.phase === 'play' && activePlayer) doTackle(activePlayer);
    },
    onTactic: function (t) {
      if (G.phase === 'menu') {
        G.tactic = t;
        safeSfx('sfxClick');
      }
    },
    onConfirm: function () {
      if (G.phase === 'menu') startMatch(G.tactic);
      else if (G.phase === 'fulltime') startMatch(G.tactic);
    },
    onRestart: function () {
      if (G.phase === 'fulltime' || G.phase === 'goal') startMatch(G.tactic);
    },
    onClick: function (gx, gy) {
      if (G.phase === 'menu') { startMatch(G.tactic); return; }
      if (G.phase === 'fulltime') { startMatch(G.tactic); return; }
      if (G.phase === 'play' && activePlayer) tryPass(activePlayer, gx, gy);
    }
  });

  applyDemo();
  requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}
