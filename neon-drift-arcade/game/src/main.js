'use strict';
/* Neon Drift Arcade — game orchestration.
   One job: the state machine, the fixed-step loop, input, collisions,
   scoring/combo, achievements, high scores and the debug hooks tests use. */
(function () {
  var ND = window.ND;

  var HISCORE_KEY = 'neon-drift-hiscores';

  var state = {
    mode: 'menu', /* menu | playing | paused | gameover */
    score: 0,
    finalScore: 0,
    lives: 3,
    wave: 1,
    waveActive: false,
    waveTime: 0,
    waveTookHit: false,
    combo: 0,
    comboTimer: 0,
    mult: 1,
    maxMult: 1,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    shieldBlocks: 0,
    time: 0,
    toast: '',
    toastTimer: 0,
    unlocked: [],
    respawnTimer: 0
  };
  ND.state = state;

  var input = {
    left: false, right: false, up: false, down: false,
    fire: false, mouseActive: false, mouseX: ND.W / 2, mouseY: ND.H - 120
  };

  var main = {};
  ND.main = main;

  main.highScores = function () {
    try {
      var raw = window.localStorage.getItem(HISCORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  };

  function saveHighScore(score) {
    try {
      var hs = main.highScores();
      hs.push(score);
      hs.sort(function (a, b) { return b - a; });
      hs = hs.slice(0, 5);
      window.localStorage.setItem(HISCORE_KEY, JSON.stringify(hs));
    } catch (e) { /* storage unavailable; scores just do not persist */ }
  }

  main.unlock = function (id) {
    if (state.unlocked.indexOf(id) >= 0) return;
    state.unlocked.push(id);
    var def = ND.ACHIEVEMENTS.filter(function (a) { return a.id === id; })[0];
    state.toast = def ? def.name : id;
    state.toastTimer = 2.4;
    ND.audio.achievement();
  };

  function checkAchievements() {
    if (state.kills >= 1) main.unlock('firstblood');
    if (state.mult >= 5) main.unlock('combo5');
    if (state.kills >= 25) main.unlock('sharpshooter');
    if (state.score >= 10000) main.unlock('score10k');
    if (state.wave >= 5) main.unlock('survivor');
  }

  main.resetRun = function () {
    state.score = 0;
    state.finalScore = 0;
    state.lives = ND.CONFIG.maxLives;
    state.wave = 1;
    state.waveActive = false;
    state.waveTime = 0;
    state.waveTookHit = false;
    state.combo = 0;
    state.comboTimer = 0;
    state.mult = 1;
    state.maxMult = 1;
    state.kills = 0;
    state.shotsFired = 0;
    state.shotsHit = 0;
    state.shieldBlocks = 0;
    state.toast = '';
    state.toastTimer = 0;
    state.unlocked = [];
    state.respawnTimer = 0;
    ND.player.reset();
    ND.enemies.reset();
    ND.bullets.reset();
    ND.waves.reset();
  };

  main.startGame = function () {
    main.resetRun();
    state.mode = 'playing';
    ND.waves.startWave(1);
  };

  main.onWaveStart = function (wave) {
    state.waveTime = 0;
    ND.waves.startWave(wave);
  };

  main.onWaveClear = function (wave) {
    if (!state.waveTookHit) main.unlock('untouchable');
    if (wave >= 3) main.unlock('wave3');
    checkAchievements();
  };

  main.onBossKilled = function () {
    state.score += 0; /* boss base score already counted in onKill */
    main.unlock('bossslayer');
    ND.bullets.popup(ND.W / 2, 240, 'BOSS DESTROYED', ND.COLORS.amber);
  };

  main.onKill = function (e) {
    state.kills += 1;
    state.combo += 1;
    state.comboTimer = ND.CONFIG.comboWindow;
    state.mult = Math.min(8, 1 + Math.floor(state.combo / 6));
    if (state.mult > state.maxMult) state.maxMult = state.mult;
    var gained = e.score * state.mult;
    state.score += gained;
    ND.bullets.popup(e.x, e.y - 18, '+' + gained, ND.COLORS.amber);
    checkAchievements();
  };

  /* A real hit on the player: loses the combo, may cost a life. */
  main.onPlayerHit = function () {
    if (state.mode !== 'playing') return;
    state.waveTookHit = true;
    state.combo = 0;
    state.mult = 1;
    state.comboTimer = 0;
    var died = ND.player.takeHit();
    if (!died) return;
    state.lives -= 1;
    ND.bullets.explosion(ND.player.x, ND.player.y, ND.COLORS.cyan, 30, 320);
    if (state.lives > 0) {
      state.respawnTimer = 1.4;
    } else {
      main.gameOver();
    }
  };

  main.gameOver = function () {
    state.mode = 'gameover';
    state.finalScore = state.score;
    saveHighScore(state.finalScore);
    ND.audio.gameOver();
  };

  main.useBomb = function () {
    if (state.mode !== 'playing') return;
    if (ND.player.bombs <= 0 || !ND.player.alive) return;
    ND.player.bombs -= 1;
    var px = ND.player.x, py = ND.player.y;
    ND.bullets.explosion(px, py, ND.COLORS.magenta, 40, 420);
    ND.audio.explode(true);
    /* The blast destroys every enemy bullet and damages every enemy. */
    ND.bullets.enemy.length = 0;
    var list = ND.enemies.list.slice();
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (ND.dist2(px, py, e.x, e.y) < ND.CONFIG.bombRadius * ND.CONFIG.bombRadius) {
        ND.enemies.damage(e, e.isBoss ? 15 : 99);
      }
    }
  };

  /* ---- collisions (circle tests, run every fixed step) ---- */
  function collide(dt) {
    var p = ND.player;
    var i, j, b, e;
    /* Player bullets vs enemies. */
    for (i = ND.bullets.player.length - 1; i >= 0; i--) {
      b = ND.bullets.player[i];
      var hit = false;
      for (j = ND.enemies.list.length - 1; j >= 0; j--) {
        e = ND.enemies.list[j];
        var rr = e.radius + b.r;
        if (ND.dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          ND.bullets.player.splice(i, 1);
          state.shotsHit += 1;
          ND.enemies.damage(e, 1);
          ND.bullets.explosion(b.x, b.y, e.color, 4, 60);
          hit = true;
          break;
        }
      }
      if (hit) continue;
    }
    if (!p.alive) return;
    /* Enemy bullets vs player. */
    for (i = ND.bullets.enemy.length - 1; i >= 0; i--) {
      b = ND.bullets.enemy[i];
      var pr = p.radius + b.r;
      if (ND.dist2(b.x, b.y, p.x, p.y) < pr * pr) {
        ND.bullets.enemy.splice(i, 1);
        main.onPlayerHit();
        if (!p.alive) return;
      }
    }
    /* Enemies vs player (ramming). */
    for (i = ND.enemies.list.length - 1; i >= 0; i--) {
      e = ND.enemies.list[i];
      var er = e.radius + p.radius - 4;
      if (ND.dist2(e.x, e.y, p.x, p.y) < er * er) {
        if (!e.isBoss) ND.enemies.damage(e, 99);
        main.onPlayerHit();
        if (!p.alive) return;
      }
    }
    /* Power-ups vs player. */
    for (i = ND.enemies.powerups.length - 1; i >= 0; i--) {
      var pu = ND.enemies.powerups[i];
      var ur = 16 + p.radius;
      if (ND.dist2(pu.x, pu.y, p.x, p.y) < ur * ur) {
        ND.enemies.powerups.splice(i, 1);
        var got = ND.player.addPowerup(pu.type);
        if (got === 'life') {
          state.lives = Math.min(ND.CONFIG.maxLives, state.lives + 1);
          ND.bullets.popup(p.x, p.y - 20, '+1 LIFE', ND.COLORS.green);
        } else {
          ND.bullets.popup(p.x, p.y - 20, ND.POWERUP_TYPES[pu.type].label, ND.POWERUP_TYPES[pu.type].color);
        }
        ND.audio.powerup();
      }
    }
  }

  function update(dt) {
    state.time += dt;
    if (state.toastTimer > 0) state.toastTimer -= dt;
    if (state.mode !== 'playing') return;
    /* Combo decay. */
    if (state.combo > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) { state.combo = 0; state.mult = 1; }
    }
    /* Respawn after death. */
    if (!ND.player.alive && state.lives > 0) {
      state.respawnTimer -= dt;
      if (state.respawnTimer <= 0) ND.player.respawn();
    }
    ND.player.update(dt, input);
    ND.enemies.update(dt);
    ND.bullets.update(dt);
    ND.waves.update(dt);
    collide(dt);
  }

  /* ---- input ---- */
  function keyDown(e) {
    ND.audio.unlock();
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = true;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = true;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') input.up = true;
    if (k === 'ArrowDown' || k === 's' || k === 'S') input.down = true;
    if (k === ' ' || k === 'z' || k === 'Z') { input.fire = true; e.preventDefault(); }
    if (k === 'Enter') {
      if (state.mode === 'menu' || state.mode === 'gameover') main.startGame();
    }
    if (k === 'p' || k === 'P') {
      if (state.mode === 'playing') state.mode = 'paused';
      else if (state.mode === 'paused') state.mode = 'playing';
    }
    if (k === 'x' || k === 'X') main.useBomb();
    if (k === 'm' || k === 'M') ND.audio.toggleMute();
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].indexOf(k) >= 0) e.preventDefault();
  }

  function keyUp(e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = false;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') input.up = false;
    if (k === 'ArrowDown' || k === 's' || k === 'S') input.down = false;
    if (k === ' ' || k === 'z' || k === 'Z') input.fire = false;
  }

  function bindInput(canvas) {
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    canvas.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      input.mouseX = (e.clientX - rect.left) * (ND.W / rect.width);
      input.mouseY = (e.clientY - rect.top) * (ND.H / rect.height);
      input.mouseActive = true;
    });
    canvas.addEventListener('mousedown', function (e) {
      ND.audio.unlock();
      input.fire = true;
      input.mouseActive = true;
    });
    window.addEventListener('mouseup', function () { input.fire = false; });
    canvas.addEventListener('click', function () {
      if (state.mode === 'menu' || state.mode === 'gameover') main.startGame();
    });
  }

  /* ---- debug hooks: tests drive the real code paths through these ---- */
  ND.debug = {
    input: input,
    startGame: main.startGame,
    useBomb: main.useBomb,
    /* Kill every enemy through the real damage path, so the wave clears. */
    clearWave: function () {
      var list = ND.enemies.list.slice();
      for (var i = 0; i < list.length; i++) ND.enemies.damage(list[i], 9999);
    },
    /* A real enemy bullet placed on the player, so the real collision runs. */
    hitPlayer: function () {
      ND.bullets.fireEnemy(ND.player.x, ND.player.y, 0, 0);
    },
    state: function () {
      return {
        mode: state.mode, score: state.score, lives: state.lives,
        wave: state.wave, combo: state.combo, mult: state.mult,
        kills: state.kills, enemies: ND.enemies.list.length,
        playerBullets: ND.bullets.player.length,
        enemyBullets: ND.bullets.enemy.length,
        playerAlive: ND.player.alive, bossHp: ND.enemies.boss ? ND.enemies.boss.hp : null
      };
    }
  };

  /* ---- boot + fixed-step loop ---- */
  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    bindInput(canvas);
    /* Seed: ?seed=N for reproducibility, otherwise time-based. */
    var seed = 1;
    try {
      var params = new URLSearchParams(window.location.search);
      var s = parseInt(params.get('seed') || '', 10);
      seed = isNaN(s) ? (Date.now() % 2147483647) : s;
    } catch (e) { seed = Date.now() % 2147483647; }
    ND.rng = ND.mulberry32(seed);
    ND.shots.apply();
    var last = performance.now();
    var acc = 0;
    var STEP = 1 / 60;
    function frame(now) {
      var dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!ND.shotFrozen) {
        acc += dt;
        var n = 0;
        while (acc >= STEP && n < 5) { update(STEP); acc -= STEP; n++; }
        if (n === 5) acc = 0;
      }
      ND.render.draw(ctx, dt);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
