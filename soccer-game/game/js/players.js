// Kampung Kickoff — players.js
// 10 pemain (5v5), AI 4 peran (GK / DF / MF / FW), pemain aktif yang
// dikendalikan manusia (tim home), stamina sprint, tackle lunge,
// umpan (pass) dan tembakan (shoot).
// Classic script: `players` dan `activePlayer` global.

var players = [];
var activePlayer = null;
var switchTimer = 0;

function ownGoalX(team) {
  return team === 'H' ? PITCH.x : PITCH.x + PITCH.w;
}
function oppGoalX(team) {
  return team === 'H' ? PITCH.x + PITCH.w : PITCH.x;
}
function goalCenterY() { return 400; }

function makePlayer(team, num, def, mirror) {
  var bx = mirror ? PITCH.x + PITCH.w - (def.x - PITCH.x) : def.x;
  return {
    id: team + num, team: team, role: def.role, num: num,
    x: bx, y: def.y, vx: 0, vy: 0,
    fx: team === 'H' ? 1 : 0, fy: 0,
    stamina: 100, sprintLocked: false,
    homeX: bx, homeY: def.y, baseX: bx, baseY: def.y,
    speed: SPEED[def.role] || SPEED.BASE,
    color: TEAMS[team].color, dark: TEAMS[team].dark,
    tackleCd: 0, tackleT: 0, lungeX: 0, lungeY: 0,
    diveT: 0, diveVx: 0, diveVy: 0
  };
}

// Bangun 10 pemain dari formasi dasar. Home di indeks genap.
function createPlayers() {
  players = [];
  var defs = FORMATION.H;
  for (var i = 0; i < defs.length; i++) {
    players.push(makePlayer('H', i + 1, defs[i], false));
    players.push(makePlayer('A', i + 1, defs[i], true));
  }
  activePlayer = players[8]; // FW home
  switchTimer = 0;
}

// Terapkan taktik: geser posisi home tiap peran searah serangan.
// Away dicerminkan (offset berlawanan).
function applyTactic(tactic) {
  var t = TACTICS[tactic] || TACTICS.balanced;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    var off = t[p.role] || 0;
    if (p.team === 'A') off = -off;
    p.homeX = p.baseX + off;
    if (p.homeX < PITCH.x + 30) p.homeX = PITCH.x + 30;
    if (p.homeX > PITCH.x + PITCH.w - 30) p.homeX = PITCH.x + PITCH.w - 30;
  }
}

function setActivePlayer(p) {
  if (p && p.team === 'H') activePlayer = p;
}

// Otomatis: pemain home terdekat bola jadi aktif.
// Kiper tidak dipilih kecuali bola sangat dekat dengannya.
function switchActivePlayer() {
  if (!players.length) return;
  var best = null, bestD = 1e9;
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.team !== 'H') continue;
    var dx = p.x - ball.x, dy = p.y - ball.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (p.role === 'GK' && d > 130) continue;
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best && best !== activePlayer) activePlayer = best;
}

function teammatesOf(team, except) {
  var out = [];
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.team === team && p !== except) out.push(p);
  }
  return out;
}

function nearestOpponent(p) {
  var best = null, bestD = 1e9;
  for (var i = 0; i < players.length; i++) {
    var q = players[i];
    if (q.team === p.team) continue;
    var dx = q.x - p.x, dy = q.y - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestD) { bestD = d; best = q; }
  }
  return { p: best, d: bestD };
}

function distTo(a, b) {
  var dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// Gerakkan p menuju titik (tx,ty) dengan kecepatan penuh peran.
function moveToward(p, tx, ty, mult) {
  var dx = tx - p.x, dy = ty - p.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d < 4) { p.vx = 0; p.vy = 0; return; }
  var sp = p.speed * (mult || 1);
  if (d < 60) sp *= d / 60; // melambat saat tiba
  p.vx = dx / d * sp;
  p.vy = dy / d * sp;
}

// ---- Aksi ----

// Umpan ke arah klik (tx,ty): pilih rekan yang paling searah klik.
function tryPass(from, tx, ty) {
  if (ball.owner !== from) return false;
  var dx = tx - from.x, dy = ty - from.y;
  var dl = Math.sqrt(dx * dx + dy * dy);
  if (dl < 10) return false;
  dx /= dl; dy /= dl;
  var best = null, bestScore = 0.3;
  var mates = teammatesOf(from.team, from);
  for (var i = 0; i < mates.length; i++) {
    var m = mates[i];
    var mx = m.x - from.x, my = m.y - from.y;
    var md = Math.sqrt(mx * mx + my * my);
    if (md < 20) continue;
    var dot = (mx * dx + my * dy) / md;
    var score = dot * (1 - md / 1000);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return false;
  passTo(from, best);
  return true;
}

function passTo(from, tm) {
  var dx = tm.x - from.x, dy = tm.y - from.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  var angle = Math.atan2(dy, dx);
  var power = Math.max(0.05, Math.min(0.7, d / 900));
  ball.lastTouch = from.team;
  ball.passTarget = tm;
  ball.passTeam = from.team;
  kickBall(power, angle, 25);
  if (typeof sfxKick === 'function') { try { sfxKick(); } catch (e) {} }
}

// Tembakan: arah ke tengah gawang lawan + sebaran kecil, power 0..1
// menentukan kecepatan dan ketinggian (z).
function doShoot(p, power) {
  if (ball.owner !== p) return false;
  var gx = oppGoalX(p.team);
  var aimY = goalCenterY() + (Math.random() * 2 - 1) * 55;
  var angle = Math.atan2(aimY - p.y, gx - p.x);
  ball.lastTouch = p.team;
  kickBall(power, angle, 60 + power * 200);
  if (typeof recordShot === 'function') recordShot(p.team);
  if (typeof sfxKick === 'function') { try { sfxKick(); } catch (e) {} }
  return true;
}

// Tackle: lunge cepat ke arah bola, cooldown 1.2 detik.
// Bila menyentuh pemilik bola lawan saat lunge, bola direbut.
function doTackle(p) {
  if (!p || p.tackleCd > 0 || p.tackleT > 0) return false;
  var dx = ball.x - p.x, dy = ball.y - p.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d === 0) return false;
  p.tackleCd = TACKLE_COOLDOWN;
  p.tackleT = TACKLE_LUNGE;
  p.lungeX = dx / d; p.lungeY = dy / d;
  return true;
}

// ---- AI ----

// Kiper: jaga garis gawang mengikuti y bola; dive saat ada tembakan
// kencang menuju gawangnya.
function aiGoalkeeper(p, dt) {
  var gx = ownGoalX(p.team);
  var inX = p.team === 'H' ? gx + 26 : gx - 26;

  // Picu dive: bola bebas, melaju ke arah gawang, cukup cepat & dekat.
  if (p.diveT <= 0 && !ball.owner) {
    var toward = p.team === 'H' ? ball.vx < -380 : ball.vx > 380;
    var nearLine = Math.abs(ball.x - gx) < 340;
    var inLane = Math.abs(ball.y - goalCenterY()) < 230;
    if (toward && nearLine && inLane) {
      p.diveT = 0.45;
      p.diveVy = ball.y >= p.y ? 1 : -1;
      p.diveVx = p.team === 'H' ? 0.35 : -0.35;
    }
  }
  if (p.diveT > 0) {
    p.diveT -= dt;
    p.vx = p.diveVx * 430;
    p.vy = p.diveVy * 430;
    // Penyelamatan: sentuh bola saat dive -> bola terpental keluar.
    var dx = ball.x - p.x, dy = ball.y - p.y;
    if (!ball.owner && Math.sqrt(dx * dx + dy * dy) < PLAYER_R + BALL_R + 6) {
      ball.vx = (p.team === 'H' ? 1 : -1) * (Math.abs(ball.vx) * 0.5 + 140);
      ball.vy = (Math.random() * 2 - 1) * 280;
      ball.vz = 140;
      ball.lastTouch = p.team;
      p.diveT = 0;
      if (typeof sfxKick === 'function') { try { sfxKick(); } catch (e) {} }
    }
    return;
  }

  var ty = ball.y;
  if (ty < GOAL.mouthTop + 10) ty = GOAL.mouthTop + 10;
  if (ty > GOAL.mouthBottom - 10) ty = GOAL.mouthBottom - 10;
  moveToward(p, inX, ty, 0.9);
}

// Bek: marking lawan terdekat + kembali ke formasi; kejar bola bila dekat.
function aiDefender(p, dt) {
  var gx = ownGoalX(p.team);
  if (!ball.owner && distTo(p, ball) < 170) { moveToward(p, ball.x, ball.y, 1); return; }
  var near = nearestOpponent(p);
  if (near.p && near.d < 320) {
    // Berdiri di antara lawan dan gawang sendiri.
    var tx = near.p.x + (gx - near.p.x) * 0.22;
    var ty = near.p.y + (goalCenterY() - near.p.y) * 0.22;
    moveToward(p, tx, ty, 0.95);
    return;
  }
  moveToward(p, p.homeX + (ball.x - 640) * 0.08, p.homeY, 0.8);
}

// Gelandang: support run ke ruang kosong saat rekan menguasai bola,
// kejar bola bila paling dekat, sisanya jaga posisi.
function aiMidfielder(p, dt) {
  if (ball.owner && ball.owner.team === p.team && ball.owner !== p) {
    // Lari ke ruang: maju searah serangan, menjauh dari bek terdekat.
    var dir = p.team === 'H' ? 1 : -1;
    var near = nearestOpponent(p);
    var side = near.p && near.p.y > p.y ? -1 : 1;
    var tx = p.x + dir * 130;
    var ty = p.y + side * 90;
    if (tx < PITCH.x + 40) tx = PITCH.x + 40;
    if (tx > PITCH.x + PITCH.w - 40) tx = PITCH.x + PITCH.w - 40;
    if (ty < PITCH.y + 30) ty = PITCH.y + 30;
    if (ty > PITCH.y + PITCH.h - 30) ty = PITCH.y + PITCH.h - 30;
    moveToward(p, tx, ty, 1);
    return;
  }
  if (!ball.owner) {
    var mates = teammatesOf(p.team, p);
    var closest = true;
    for (var i = 0; i < mates.length; i++) {
      if (mates[i].role !== 'GK' && distTo(mates[i], ball) < distTo(p, ball) - 20) { closest = false; break; }
    }
    if (closest) { moveToward(p, ball.x, ball.y, 1); return; }
  }
  moveToward(p, p.homeX + (ball.x - 640) * 0.15, p.homeY + (ball.y - 400) * 0.1, 0.85);
}

// Penyerang: lari ke ruang kosong di belakang bek lawan; kejar bola lepas
// bila paling dekat; tembak bila sudah dekat gawang (saat menguasai bola).
function aiForward(p, dt) {
  if (ball.owner === p) {
    aiCarrier(p, dt);
    return;
  }
  if (ball.owner && ball.owner.team === p.team) {
    var dir = p.team === 'H' ? 1 : -1;
    var near = nearestOpponent(p);
    var side = near.p && near.p.y > p.y ? -1 : 1;
    var tx = oppGoalX(p.team) - dir * 130;
    var ty = goalCenterY() + side * 120;
    moveToward(p, tx, ty, 1);
    return;
  }
  if (!ball.owner && distTo(p, ball) < 200) { moveToward(p, ball.x, ball.y, 1); return; }
  moveToward(p, p.homeX + (ball.x - 640) * 0.2, p.homeY, 0.85);
}

// AI saat menguasai bola: tembak bila dekat gawang, umpan bila ditekan,
// sisanya giring ke arah gawang.
function aiCarrier(p, dt) {
  var gx = oppGoalX(p.team);
  var dGoal = Math.sqrt((gx - p.x) * (gx - p.x) + (goalCenterY() - p.y) * (goalCenterY() - p.y));
  if (dGoal < 300) {
    var power = 0.55 + (1 - dGoal / 300) * 0.45;
    doShoot(p, power);
    return;
  }
  var near = nearestOpponent(p);
  if (near.p && near.d < 60) {
    // Ditekan: umpan ke rekan yang paling lapang.
    var mates = teammatesOf(p.team, p);
    var best = null, bestSpace = -1;
    for (var i = 0; i < mates.length; i++) {
      var m = mates[i];
      var space = nearestOpponent(m).d;
      if (space > bestSpace) { bestSpace = space; best = m; }
    }
    if (best) { passTo(p, best); return; }
  }
  // Giring: ke gawang, sedikit menghindar dari bek terdekat.
  var ty = goalCenterY();
  if (near.p) ty = p.y + (near.p.y > p.y ? -70 : 70);
  if (ty < PITCH.y + 30) ty = PITCH.y + 30;
  if (ty > PITCH.y + PITCH.h - 30) ty = PITCH.y + PITCH.h - 30;
  moveToward(p, gx, ty, 0.95);
}

function aiSteer(p, dt) {
  if (ball.owner === p) { aiCarrier(p, dt); return; }
  if (p.role === 'GK') aiGoalkeeper(p, dt);
  else if (p.role === 'DF') aiDefender(p, dt);
  else if (p.role === 'MF') aiMidfielder(p, dt);
  else aiForward(p, dt);
}

// ---- Update utama ----

function updatePlayers(dt) {
  // Ganti pemain aktif otomatis tiap 0.25 detik.
  switchTimer -= dt;
  if (switchTimer <= 0) { switchActivePlayer(); switchTimer = 0.25; }

  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p.tackleCd > 0) p.tackleCd -= dt;

    if (p === activePlayer) {
      // Manusia: gerak dari Input, sprint pakai stamina.
      var mx = Input.x || 0, my = Input.y || 0;
      var ml = Math.sqrt(mx * mx + my * my);
      var sprinting = false;
      if (ml > 0.01) {
        mx /= ml; my /= ml;
        sprinting = !!Input.sprint && !p.sprintLocked && p.stamina > 0;
        var sp = p.speed * (sprinting ? SPRINT_MULT : 1);
        p.vx = mx * sp; p.vy = my * sp;
      } else {
        p.vx = 0; p.vy = 0;
      }
      if (sprinting) {
        p.stamina -= STAMINA_DRAIN * dt;
        if (p.stamina <= 0) { p.stamina = 0; p.sprintLocked = true; }
      } else {
        p.stamina += STAMINA_REGEN * dt;
        if (p.stamina > 100) p.stamina = 100;
        if (p.sprintLocked && p.stamina >= STAMINA_LOCK) p.sprintLocked = false;
      }
      // Lunge tackle menimpa gerakan biasa selama tackleT.
      if (p.tackleT > 0) {
        p.tackleT -= dt;
        p.vx = p.lungeX * TACKLE_SPEED;
        p.vy = p.lungeY * TACKLE_SPEED;
      }
    } else {
      // AI: regen stamina pelan, jalankan peran.
      p.stamina += STAMINA_REGEN * dt;
      if (p.stamina > 100) p.stamina = 100;
      if (p.tackleT > 0) {
        p.tackleT -= dt;
        p.vx = p.lungeX * TACKLE_SPEED;
        p.vy = p.lungeY * TACKLE_SPEED;
      } else {
        aiSteer(p, dt);
        // AI non-kiper ikut tackle: rebut bila pembawa bola lawan dekat.
        if (p.role !== 'GK' && ball.owner && ball.owner.team !== p.team) {
          if (distTo(p, ball.owner) < 34) doTackle(p);
        }
      }
    }

    // Tackle merebut bola: sentuh pemilik bola lawan saat lunge.
    if (p.tackleT > 0 && ball.owner && ball.owner.team !== p.team) {
      if (distTo(p, ball.owner) < TACKLE_RANGE) {
        ball.owner = p;
        ball.lastTouch = p.team;
        ball.passTarget = null; ball.passTeam = null;
        ball.vx = 0; ball.vy = 0; ball.vz = 0;
        p.tackleT = 0;
        if (p.team === 'H') setActivePlayer(p);
      }
    }

    // Integrasi posisi.
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < PITCH.x + 6) p.x = PITCH.x + 6;
    if (p.x > PITCH.x + PITCH.w - 6) p.x = PITCH.x + PITCH.w - 6;
    if (p.y < PITCH.y + 6) p.y = PITCH.y + 6;
    if (p.y > PITCH.y + PITCH.h - 6) p.y = PITCH.y + PITCH.h - 6;

    // Arah hadap mengikuti gerakan.
    var vl = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (vl > 20) { p.fx = p.vx / vl; p.fy = p.vy / vl; }
  }

  // Separasi: dorong pemain yang bertumpukan agar tidak menempel.
  for (var a = 0; a < players.length; a++) {
    for (var b = a + 1; b < players.length; b++) {
      var pa = players[a], pb = players[b];
      var dx = pb.x - pa.x, dy = pb.y - pa.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      var minD = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < minD) {
        var push = (minD - d) / 2;
        var nx = dx / d, ny = dy / d;
        pa.x -= nx * push; pa.y -= ny * push;
        pb.x += nx * push; pb.y += ny * push;
      }
    }
  }
}
