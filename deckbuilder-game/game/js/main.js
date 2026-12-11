// Mercusuar Terakhir — boot, demo hook deterministik, keyboard
(function () {
  'use strict';
  window.MT = window.MT || {};

  function setIntent(enemy, intent, next, revealed) {
    enemy.intent = intent; enemy.nextIntent = next; enemy.revealed = !!revealed;
  }
  function demoCombat() {
    var s = MT.state;
    s.act = 2; s.row = 3; s.screen = 'combat'; s.currentNodeType = 'combat';
    s.gold = 137; s.turn = 3; s.energy = 2; s.light = 4; s.fog = 2;
    s.player.hp = 54; s.player.maxHp = 72; s.player.block = 8; s.player.strength = 1;
    s.relics = ['lensa_cadangan', 'jangkar_kecil', 'prisma_tajam'];
    s.hand = ['berkas_fresnel', 'sembur_api', 'tahan_pintu', 'mata_lensa', 'nyalakan_sumbu'];
    s.deck = ['pukul_dayung','senter_kuningan','tahan_pintu','isi_minyak','pecahan_lensa','hembus_badai','fokus_lensa','kaca_tebal','obor_badai','sorot_buta','langkah_kabut','prisma_retak','kapak_pemadam','lilin_penjaga'];
    s.discard = ['pukul_dayung','tahan_pintu','bara_kecil','cermin_saku','angin_barat','jaga_ambang'];
    s.exhaustPile = ['pijar_redup'];
    s.masterDeck = s.deck.concat(s.hand, s.discard, s.exhaustPile);
    var a = MT.spawnEnemy('bayang_tangga', 26);
    setIntent(a, { type:'attack', value:11, label:'Dorong Turun 11' }, { type:'attack', value:9, label:'Tangan Dingin 9' }, true);
    var b = MT.spawnEnemy('lumut_hidup', 48);
    setIntent(b, { type:'block', value:9, label:'Menebal +9 Block' }, { type:'attack', value:8, label:'Sulur 8' }, false);
    b.block = 5;
    var cEnemy = MT.spawnEnemy('penjaga_lonceng', 31);
    setIntent(cEnemy, { type:'attack', value:12, label:'Dentum Besar 12' }, { type:'debuff', value:1, label:'Gema: 1 Lemah' }, false);
    cEnemy.vuln = 1;
    s.enemies = [a, b, cEnemy];
    s.lastSuit = 'Cahaya'; s.chain = 2;
    s.chainBonusText = '≋ ARUS Cahaya x2: kartu Cahaya berikutnya +2 damage / tarik 1!';
    s.log = [
      '≋ ARUS Cahaya x2 aktif!',
      '🔦 Mengintip: Bayang Tangga berikutnya → Tangan Dingin 9',
      '🌫 Kabut di level 2 — serangan musuh +2.',
      'Senter Kuningan mengenai Penjaga Lonceng.',
      'Turn 3 di Tangga Kabut.'
    ];
    s.stats = { kills: 7, cardsPlayed: 23, turns: 11, damageDealt: 214 };
    s.message = 'Act II — Tangga Kabut. Jaga Cahaya di atas 0 sebelum akhir turn!';
  }
  function demoBoss() {
    var s = MT.state;
    s.act = 3; s.row = 6; s.screen = 'combat'; s.currentNodeType = 'boss';
    s.gold = 208; s.turn = 4; s.energy = 3; s.light = 6; s.fog = 1;
    s.player.hp = 47; s.player.maxHp = 78; s.player.block = 10; s.player.strength = 2;
    s.relics = ['lensa_cadangan', 'sumbu_baja', 'prisma_tajam', 'penangkal_kabut'];
    s.hand = ['ledakan_lampu', 'matahari_kecil', 'benteng_kaca', 'petir_rantai', 'cahaya_pandu'];
    s.deck = ['pukul_dayung','tahan_pintu','fokus_lensa','obor_badai','kaca_tebal','sorot_buta','kapak_pemadam','lilin_penjaga','prisma_retak','hembus_badai'];
    s.discard = ['bara_kecil','cermin_saku','angin_barat','jaga_ambang','senter_kuningan','isi_minyak','pecahan_lensa','langkah_kabut'];
    s.masterDeck = s.deck.concat(s.hand, s.discard);
    var boss = MT.spawnEnemy('yang_memadamkan', 112);
    setIntent(boss, { type:'attack', value:20, label:'Padamkan 20' }, { type:'buff', value:2, label:'Semakin Gelap: +2 Kekuatan' }, true);
    var minion = MT.spawnEnemy('ngengat_raksasa', 38);
    setIntent(minion, { type:'attack', value:11, label:'Kepak 11' }, { type:'buff', value:2, label:'Serbuk Sayap: +2 Kekuatan' }, false);
    s.enemies = [boss, minion];
    s.lastSuit = 'Api'; s.chain = 1; s.chainBonusText = '';
    s.log = ['🌑 Yang Memadamkan menunggu kamu lelah.', '🔦 Intent berikutnya terungkap: Semakin Gelap.', 'Beam Fresnel siap: Cahaya 6.'];
    s.stats = { kills: 19, cardsPlayed: 61, turns: 34, damageDealt: 687 };
    s.message = 'BOSS FINAL — Ruang Lampu. Jangan biarkan lampunya padam.';
  }
  function demoMap() {
    var s = MT.state;
    s.act = 2; s.screen = 'map'; s.gold = 164;
    s.player.hp = 58; s.player.maxHp = 72;
    s.relics = ['lensa_cadangan', 'koin_kapal'];
    s.map = MT.generateMap(2);
    // Tandai jalur yang sudah dilewati: satu node per baris 0..2
    var path = [];
    for (var r = 0; r <= 2; r++) {
      var node = s.map.nodes.filter(function (n) { return n.row === r; })[0];
      if (r > 0) {
        var linked = path[r - 1].links[0];
        node = MT.mapNode(linked);
      }
      node.done = true; node.available = false;
      path.push(node);
    }
    s.map.nodes.forEach(function (n) { if (!n.done) n.available = false; });
    path[2].links.forEach(function (id) { MT.mapNode(id).available = true; });
    s.row = 3;
    s.masterDeck = MT.config.starterDeck.concat(['obor_badai', 'prisma_retak', 'sorot_buta', 'benteng_kaca']);
    s.deck = s.masterDeck.slice();
    s.stats = { kills: 9, cardsPlayed: 31, turns: 15, damageDealt: 302 };
    s.log = ['Naik ke Act II — Tangga Kabut.', 'Elite dikalahkan: +38 emas.'];
    s.message = 'Act II — Tangga Kabut. Pilih jalur berikutnya menuju Ruang Lampu.';
  }
  function demoVictory() {
    var s = MT.state;
    s.act = 3; s.screen = 'victory'; s.gold = 246;
    s.player.hp = 31; s.player.maxHp = 78;
    s.light = 9; s.fog = 0;
    s.relics = ['lensa_cadangan', 'sumbu_baja', 'termos_kopi', 'prisma_tajam', 'penangkal_kabut'];
    s.masterDeck = MT.config.starterDeck.concat(['berkas_fresnel','ledakan_lampu','matahari_kecil','benteng_kaca','petir_rantai','obor_badai','prisma_retak','sorot_buta']);
    s.deck = s.masterDeck.slice();
    s.stats = { kills: 24, cardsPlayed: 88, turns: 47, damageDealt: 1043 };
    s.log = ['🌑 Yang Memadamkan tumbang.', '✦ Lampunya menyala lagi.'];
    s.message = 'Lampunya menyala lagi. Pantai ini selamat — untuk malam ini.';
  }

  function boot() {
    MT.newRun();
    var params = new URLSearchParams(window.location.search);
    var demo = params.get('demo');
    if (demo) {
      MT.seedRng(424242); // demo deterministik, byte-identical antar-run
      if (demo === 'combat') demoCombat();
      else if (demo === 'boss') demoBoss();
      else if (demo === 'map') demoMap();
      else if (demo === 'victory') demoVictory();
      else if (demo === 'defeat') {
        demoBoss();
        MT.state.screen = 'defeat';
        MT.state.player.hp = 0;
        MT.state.light = 0; MT.state.fog = 5;
        MT.state.message = 'Lampunya padam. Kabut menelan pantai…';
      }
      MT.refresh();
    } else {
      MT.state.screen = 'title';
      MT.refresh();
    }
  }

  document.addEventListener('keydown', function (ev) {
    if (!MT.state) return;
    var s = MT.state;
    var key = ev.key.toLowerCase();
    if (key >= '1' && key <= '5' && s.screen === 'combat') {
      var idx = parseInt(key, 10) - 1;
      var cardId = s.hand[idx];
      if (!cardId) return;
      var card = MT.cardById(cardId);
      var alive = s.enemies.filter(function (e) { return e.hp > 0; });
      if (card.target === 'enemy' && alive.length > 1) MT.selectCard(idx);
      else MT.playCard(idx, s.enemies.indexOf(alive[0]));
    } else if ((key === 'e' || (key === ' ' && s.screen === 'combat')) && s.screen === 'combat') {
      ev.preventDefault();
      MT.endTurn();
    } else if (key === 'm') {
      if (['title','reward','shop','rest','event'].indexOf(s.screen) >= 0) MT.toMap();
    } else if (key === 'r') {
      MT.restart();
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
