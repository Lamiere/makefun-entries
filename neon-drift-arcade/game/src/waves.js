'use strict';
/* Neon Drift Arcade — the wave director.
   One job: build each wave's spawn queue from a named pattern, feed enemies in,
   and call the wave-clear / boss flow. 8 named patterns, then scaled loops. */
(function () {
  var ND = window.ND;

  var waves = {
    queue: [],
    spawnTimer: 0,
    banner: '',
    bannerTimer: 0,
    interWaveTimer: 0
  };
  ND.waves = waves;

  waves.isBossWave = function (n) { return n % 3 === 0; };
  waves.waveName = function (n) {
    return ND.WAVE_NAMES[n] || ('SECTOR ' + n);
  };

  waves.reset = function () {
    waves.queue.length = 0;
    waves.spawnTimer = 0;
    waves.banner = '';
    waves.bannerTimer = 0;
    waves.interWaveTimer = 0;
  };

  waves.startWave = function (n) {
    var st = ND.state;
    st.waveActive = true;
    st.waveTookHit = false;
    waves.queue = waves.buildQueue(n);
    waves.spawnTimer = 0.5;
    waves.banner = 'WAVE ' + n + ' — ' + waves.waveName(n);
    waves.bannerTimer = 2.2;
    if (waves.isBossWave(n)) {
      ND.enemies.spawnBoss(n);
      waves.banner = 'WARNING — VOID MAW';
    }
  };

  /* A queue of {at, type, x} spawn events, stamped in seconds from wave start. */
  waves.buildQueue = function (n) {
    var q = [];
    var pattern = ((n - 1) % 8) + 1;
    var scale = 1 + Math.floor((n - 1) / 8) * 0.5;
    function add(at, type, x) { q.push({ at: at, type: type, x: x }); }
    function line(at, type, count, y) {
      for (var i = 0; i < count; i++) add(at + i * 0.35, type, 120 + i * ((ND.W - 240) / Math.max(1, count - 1)));
    }
    function column(at, type, count, x) {
      for (var i = 0; i < count; i++) add(at + i * 0.5, type, x);
    }
    var i, t;
    if (pattern === 1) { /* DRIFT LINE: rows of drifters */
      for (i = 0; i < 3; i++) line(i * 2.2, 'drifter', 6, 0);
      line(7, 'weaver', 3, 0);
    } else if (pattern === 2) { /* WEAVER CROSS */
      for (i = 0; i < 4; i++) line(i * 1.8, 'weaver', 4, 0);
      column(8, 'drifter', 4, ND.W / 2);
    } else if (pattern === 3) { /* BOSS WAVE: boss + trickle */
      add(4, 'drifter', 200); add(6, 'drifter', ND.W - 200);
      add(9, 'weaver', ND.W / 2);
    } else if (pattern === 4) { /* ASTEROID STORM */
      for (i = 0; i < 10; i++) add(i * 0.7, 'asteroid', ND.rand(60, ND.W - 60));
      line(8, 'drifter', 5, 0);
      line(11, 'weaver', 3, 0);
    } else if (pattern === 5) { /* DASHER SWARM */
      for (i = 0; i < 12; i++) add(i * 0.55, 'dasher', ND.rand(80, ND.W - 80));
      column(7, 'tank', 2, ND.W / 3);
    } else if (pattern === 6) { /* BOSS WAVE II: boss + escorts */
      add(3, 'weaver', 180); add(3, 'weaver', ND.W - 180);
      add(7, 'dasher', ND.W / 2); add(10, 'tank', ND.W / 2);
    } else if (pattern === 7) { /* SPIRAL GAUNTLET: alternating flanks */
      for (i = 0; i < 14; i++) {
        t = i * 0.6;
        add(t, i % 2 === 0 ? 'weaver' : 'dasher', i % 2 === 0 ? 140 : ND.W - 140);
      }
      line(9, 'asteroid', 4, 0);
    } else { /* TANK WALL */
      for (i = 0; i < 3; i++) line(i * 2.6, 'tank', 3, 0);
      for (i = 0; i < 6; i++) add(8 + i * 0.6, 'weaver', ND.rand(100, ND.W - 100));
    }
    /* Scale: extra drifters on later loops. */
    var extra = Math.floor((scale - 1) * 6);
    for (i = 0; i < extra; i++) add(2 + i * 1.1, 'drifter', ND.rand(80, ND.W - 80));
    q.sort(function (a, b) { return a.at - b.at; });
    return q;
  };

  waves.update = function (dt) {
    var st = ND.state;
    if (waves.bannerTimer > 0) waves.bannerTimer -= dt;
    if (!st.waveActive) {
      waves.interWaveTimer -= dt;
      if (waves.interWaveTimer <= 0) {
        st.wave += 1;
        ND.main.onWaveStart(st.wave);
      }
      return;
    }
    waves.spawnTimer -= dt;
    while (waves.queue.length > 0 && waves.queue[0].at <= st.waveTime) {
      var s = waves.queue.shift();
      ND.enemies.spawn(s.type, s.x, -30);
    }
    st.waveTime += dt;
    /* Wave clears when the queue is empty and nothing hostile remains. */
    if (waves.queue.length === 0 && ND.enemies.list.length === 0) {
      waves.clearWave();
    }
  };

  waves.clearWave = function () {
    var st = ND.state;
    st.waveActive = false;
    var bonus = 500 + st.wave * 100;
    st.score += bonus * st.mult;
    ND.bullets.popup(ND.W / 2, ND.H / 2 - 60, 'WAVE CLEAR  +' + (bonus * st.mult), ND.COLORS.green);
    ND.audio.waveClear();
    ND.main.onWaveClear(st.wave);
    waves.interWaveTimer = 2.5;
  };

  waves.remainingByType = function () {
    var counts = {};
    var i, e;
    for (i = 0; i < ND.enemies.list.length; i++) {
      e = ND.enemies.list[i];
      counts[e.type] = (counts[e.type] || 0) + 1;
    }
    for (i = 0; i < waves.queue.length; i++) {
      var q = waves.queue[i];
      counts[q.type] = (counts[q.type] || 0) + 1;
    }
    return counts;
  };
})();
