'use strict';
/* Neon Drift Arcade — deterministic screenshot scenes.
   One job: ?shot=menu|play|boss|gameover&seed=N builds a fixed, fully
   populated scene and freezes the simulation so screenshots are stable.
   Sets window.__shotReady once the scene has rendered. */
(function () {
  var ND = window.ND;

  var shots = {};
  ND.shots = shots;

  function seedRng(seed) {
    ND.rng = ND.mulberry32(seed >>> 0);
  }

  function baseScene(seed, score, combo, lives, wave) {
    var st = ND.state;
    seedRng(seed);
    ND.main.resetRun();
    st.score = score;
    st.combo = combo;
    st.mult = Math.min(8, 1 + Math.floor(combo / 6));
    st.maxMult = st.mult;
    st.lives = lives;
    st.wave = wave;
    st.waveActive = true;
    st.waveTime = 6;
    /* Frozen scenes never tick: clear the spawn-in blink or the ship hides. */
    ND.player.invuln = 0;
  }

  function seedPlay(seed) {
    baseScene(seed, 2450, 12, 3, 2);
    var st = ND.state;
    st.kills = 18;
    st.shotsFired = 96;
    st.shotsHit = 61;
    st.unlocked = ['firstblood', 'combo5'];
    st.mode = 'playing';
    ND.player.x = ND.W / 2 - 40;
    ND.player.y = ND.H - 120;
    ND.player.rapidTimer = 6;
    ND.player.spreadTimer = 4;
    ND.waves.banner = 'WAVE 2 — WEAVER CROSS';
    ND.waves.bannerTimer = 2.2;
    /* A busy mid-fight field, placed by the seeded RNG. */
    var types = ['drifter', 'drifter', 'weaver', 'weaver', 'dasher', 'tank', 'asteroid', 'drifter', 'weaver', 'asteroid', 'drifter', 'dasher'];
    for (var i = 0; i < types.length; i++) {
      ND.enemies.spawn(types[i], 150 + (i * 97) % 980, 110 + (i * 53) % 260);
    }
    /* Two more hostiles low in the field so the lower half is not empty. */
    ND.enemies.spawn('weaver', 300, 460);
    ND.enemies.spawn('dasher', 980, 480);
    for (var b = 0; b < 9; b++) {
      ND.bullets.firePlayer(ND.W / 2 - 40 + (b - 4) * 12, ND.H - 160 - b * 52, (b % 3 - 1) * 0.12);
    }
    ND.bullets.fireAimed(400, 200, 240, -0.2);
    ND.bullets.fireAimed(760, 180, 240, 0.15);
    ND.bullets.fireAimed(900, 260, 240, 0);
    ND.bullets.explosion(420, 210, '#ff2e88', 18, 200);
    ND.bullets.explosion(820, 160, '#ffc233', 14, 160);
    ND.bullets.popup(420, 190, '+150', '#ffc233');
    ND.bullets.popup(900, 200, '+200', '#ffc233');
    ND.enemies.dropPowerup(640, 300);
    st.toast = 'COMBO x5';
    st.toastTimer = 2;
  }

  function seedBoss(seed) {
    baseScene(seed, 6100, 9, 2, 3);
    var st = ND.state;
    st.kills = 41;
    st.shotsFired = 210;
    st.shotsHit = 132;
    st.mode = 'playing';
    ND.player.x = ND.W / 2 + 60;
    ND.player.y = ND.H - 130;
    ND.player.shieldTimer = 8;
    var boss = ND.enemies.spawnBoss(3);
    boss.hp = Math.floor(boss.maxHp * 0.55);
    boss.x = ND.W / 2 - 80;
    ND.enemies.spawn('weaver', 300, 260);
    ND.enemies.spawn('weaver', ND.W - 300, 260);
    ND.enemies.spawn('drifter', 200, 330);
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 + 0.4;
      ND.bullets.fireEnemy(boss.x, boss.y + 30, Math.cos(a) * 150, Math.sin(a) * 150);
    }
    for (var b = 0; b < 7; b++) {
      ND.bullets.firePlayer(ND.player.x + (b - 3) * 10, ND.player.y - 40 - b * 46, 0);
    }
    ND.bullets.explosion(boss.x - 60, boss.y + 40, '#ff2e88', 20, 220);
    ND.waves.banner = 'WARNING — VOID MAW';
    ND.waves.bannerTimer = 2.2;
  }

  function seedGameOver(seed) {
    baseScene(seed, 0, 0, 0, 4);
    var st = ND.state;
    st.mode = 'gameover';
    st.finalScore = 12850;
    st.score = 12850; /* HUD top bar must agree with the final score below it. */
    st.kills = 87;
    st.shotsFired = 412;
    st.shotsHit = 268;
    st.maxMult = 6;
    st.unlocked = ['firstblood', 'combo5', 'sharpshooter', 'wave3'];
    try {
      var hs = [12850, 9200, 7400, 5100, 3200];
      window.localStorage.setItem('neon-drift-hiscores', JSON.stringify(hs));
    } catch (e) { /* storage unavailable; menu falls back to zeros */ }
    ND.player.alive = false;
    ND.bullets.explosion(ND.W / 2, ND.H - 120, '#22e6ff', 30, 300);
  }

  function seedMenu(seed) {
    seedRng(seed);
    ND.main.resetRun();
    ND.state.mode = 'menu';
    try {
      window.localStorage.setItem('neon-drift-hiscores', JSON.stringify([12850, 9200, 7400, 5100, 3200]));
    } catch (e) { /* ignore */ }
  }

  /* Returns the shot name, or null when no ?shot param is present. */
  shots.apply = function () {
    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (e) { return null; }
    var shot = params.get('shot');
    if (!shot) return null;
    var seed = parseInt(params.get('seed') || '7', 10);
    if (isNaN(seed)) seed = 7;
    if (shot === 'play') seedPlay(seed);
    else if (shot === 'boss') seedBoss(seed);
    else if (shot === 'gameover') seedGameOver(seed);
    else seedMenu(seed);
    /* Freeze the simulation: the rendered frame stays identical. */
    ND.shotFrozen = true;
    var frames = 0;
    (function markReady() {
      frames++;
      if (frames >= 2) { window.__shotReady = true; return; }
      requestAnimationFrame(markReady);
    })();
    return shot;
  };
})();
