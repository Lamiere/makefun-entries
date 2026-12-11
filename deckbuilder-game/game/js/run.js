// Mercusuar Terakhir — alur run: node, reward, toko, istirahat, event
(function () {
  'use strict';
  window.MT = window.MT || {};
  var runCount = 0;

  MT.newRun = function () {
    runCount++;
    MT.seedRng(20261211 + runCount * 7919);
    MT.state = {
      screen: 'map', act: 1, row: 0, gold: MT.config.startGold,
      player: { hp: MT.config.playerMaxHp, maxHp: MT.config.playerMaxHp, block: 0, strength: 0, weak: 0, vuln: 0 },
      energy: MT.config.energyPerTurn, maxEnergy: MT.config.energyPerTurn,
      light: 0, fog: 0, pendingLight: 0,
      masterDeck: MT.config.starterDeck.slice(),
      deck: MT.config.starterDeck.slice(), hand: [], discard: [], exhaustPile: [],
      enemies: [], relics: [],
      map: MT.generateMap(1),
      lastSuit: null, chain: 0, chainBonusText: '',
      turn: 1, log: ['🌊 Malam pertama. Nyalakan lampunya, Penjaga.'],
      reward: { cards: [], gold: 0, relicId: null },
      shop: { cards: [], relic: null },
      event: { title: '', text: '', choices: [] },
      eventIdx: -1, currentNodeId: null, currentNodeType: null,
      stats: { kills: 0, cardsPlayed: 0, turns: 0, damageDealt: 0 },
      selectedCard: null,
      message: 'Pilih jalur di ' + MT.config.acts[0].name + '.'
    };
    MT.refresh();
  };
  MT.restart = function () { MT.newRun(); };
  MT.masterDeckSize = function () { return MT.state ? MT.state.masterDeck.length : 0; };

  function completeCurrentNode() {
    var s = MT.state;
    var node = MT.mapNode(s.currentNodeId);
    if (node && !node.done) {
      node.done = true;
      node.current = false;
      node.available = false;
      s.map.nodes.forEach(function (n) { if (!n.done) n.available = false; });
      node.links.forEach(function (id) {
        var next = MT.mapNode(id);
        if (next && !next.done) next.available = true;
      });
    }
    s.currentNodeId = null;
  }

  MT.toMap = function () {
    var s = MT.state;
    if (s.screen === 'title') { s.screen = 'map'; MT.refresh(); return; }
    if (['reward','shop','rest','event'].indexOf(s.screen) >= 0) completeCurrentNode();
    if (s.screen !== 'victory' && s.screen !== 'defeat') s.screen = 'map';
    s.deck = s.masterDeck.slice();
    s.hand = []; s.discard = []; s.enemies = [];
    MT.refresh();
  };

  MT.chooseNode = function (id) {
    var s = MT.state;
    var node = MT.mapNode(id);
    if (!node || !node.available || node.done) return;
    s.currentNodeId = id;
    s.currentNodeType = node.type;
    s.row = node.row;
    s.map.nodes.forEach(function (n) { n.current = (n.id === id); });
    MT.sound('click');
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      MT.startCombat(node.type);
    } else if (node.type === 'shop') {
      openShop();
    } else if (node.type === 'rest') {
      s.screen = 'rest';
      s.message = 'Api kecil di ceruk tangga. Tarik napas, Penjaga.';
      MT.refresh();
    } else if (node.type === 'event') {
      openEvent();
    }
  };

  MT.chooseReward = function (i) {
    var s = MT.state;
    if (s.screen !== 'reward') return;
    if (i >= 0 && s.reward.cards[i]) {
      s.masterDeck.push(s.reward.cards[i]);
      MT.log('Kartu baru: ' + MT.cardById(s.reward.cards[i]).name + '.');
    }
    if (s.reward.relicId && s.relics.indexOf(s.reward.relicId) < 0) {
      s.relics.push(s.reward.relicId);
      MT.log('Relic didapat: ' + MT.relicById(s.reward.relicId).name + '.');
    }
    var wasBoss = s.currentNodeType === 'boss';
    s.reward = { cards: [], gold: 0, relicId: null };
    if (wasBoss && s.act < 3) {
      s.act++;
      s.row = 0;
      s.map = MT.generateMap(s.act);
      s.currentNodeId = null;
      s.screen = 'map';
      s.deck = s.masterDeck.slice(); s.hand = []; s.discard = []; s.enemies = [];
      s.message = MT.config.acts[s.act - 1].name + ' — ' + MT.config.acts[s.act - 1].sub;
      MT.log('Naik ke ' + MT.config.acts[s.act - 1].name + '.');
      MT.refresh();
    } else {
      MT.toMap();
    }
  };

  function openShop() {
    var s = MT.state;
    var price = { common: 45, uncommon: 75, rare: 130 };
    var cards = [];
    while (cards.length < 4) {
      var id = MT.randomCardId(0.1);
      if (cards.some(function (x) { return x.id === id; })) continue;
      cards.push({ id: id, price: price[MT.cardById(id).rarity] + MT.randInt(-5, 10), sold: false });
    }
    var relicId = MT.randomRelicId();
    s.shop = { cards: cards, relic: relicId ? { id: relicId, price: 150, sold: false } : null };
    s.screen = 'shop';
    s.message = 'Pedagang perahu menambatkan sampannya. "Minyak, kartu, relic — semua ada."';
    MT.refresh();
  }
  MT.shopBuyCard = function (i) {
    var s = MT.state, item = s.shop.cards[i];
    if (!item || item.sold) return;
    if (s.gold < item.price) { s.message = 'Emas tidak cukup (' + s.gold + '/' + item.price + ').'; MT.refresh(); return; }
    s.gold -= item.price; item.sold = true;
    s.masterDeck.push(item.id);
    s.message = 'Membeli ' + MT.cardById(item.id).name + ' seharga ' + item.price + ' emas.';
    MT.sound('click'); MT.refresh();
  };
  MT.shopBuyRelic = function () {
    var s = MT.state, item = s.shop.relic;
    if (!item || item.sold) return;
    if (s.gold < item.price) { s.message = 'Emas tidak cukup untuk relic (' + s.gold + '/' + item.price + ').'; MT.refresh(); return; }
    s.gold -= item.price; item.sold = true;
    s.relics.push(item.id);
    s.message = 'Membeli relic ' + MT.relicById(item.id).name + '!';
    MT.sound('win'); MT.refresh();
  };
  MT.leaveShop = function () { MT.toMap(); };

  MT.rest = function (choice) {
    var s = MT.state;
    if (s.screen !== 'rest') return;
    if (choice === 'heal') {
      var amt = Math.floor(s.player.maxHp * 0.3);
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + amt);
      s.message = 'Istirahat memulihkan ' + amt + ' HP (' + s.player.hp + '/' + s.player.maxHp + ').';
      MT.sound('light');
    } else if (choice === 'upgrade') {
      s.player.maxHp += 6;
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 6);
      s.message = 'Mengasah lensa & menguatkan diri: +6 Max HP (sekarang ' + s.player.maxHp + '), pulih 6 HP.';
      MT.sound('win');
    }
    MT.toMap();
  };

  // ---------- 5 event dengan pilihan berdampak nyata ----------
  var EVENTS = [
    { title: 'Perahu Tanpa Awak', text: 'Sebuah perahu menabrak dermaga. Di dalamnya: peti terkunci dan bau minyak tanah yang kuat.',
      choices: [
        { label: 'Dobrak peti', desc: '+45 emas, kehilangan 6 HP', apply: function (s) { s.gold += 45; s.player.hp = Math.max(1, s.player.hp - 6); return '+45 emas, -6 HP.'; } },
        { label: 'Ambil minyaknya', desc: 'Combat berikutnya mulai dengan +3 Cahaya', apply: function (s) { s.pendingLight += 3; return 'Combat berikutnya +3 Cahaya.'; } }
      ] },
    { title: 'Penjaga Lama di Tangga', text: 'Seorang kakek duduk di anak tangga ke-50. "Kamu penjaga yang baru? Duduk. Minum dulu."',
      choices: [
        { label: 'Minum bersamanya', desc: 'Pulihkan 14 HP', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 14); return '+14 HP.'; } },
        { label: 'Minta diajari', desc: 'Dapatkan 1 kartu uncommon acak', apply: function (s) { var pool = MT.cards.filter(function (x) { return x.rarity === 'uncommon'; }); var id = MT.pick(pool).id; s.masterDeck.push(id); return 'Kartu baru: ' + MT.cardById(id).name + '.'; } }
      ] },
    { title: 'Lensa Cadangan di Gudang', text: 'Di balik karung garam ada lensa kecil yang masih bening — dan sesuatu yang berkilau di sudut gelap.',
      choices: [
        { label: 'Ambil yang berkilau', desc: 'Dapatkan 1 relic acak', apply: function (s) { var id = MT.randomRelicId(); if (id) { s.relics.push(id); return 'Relic: ' + MT.relicById(id).name + '!'; } s.gold += 60; return 'Relic habis — diganti +60 emas.'; } },
        { label: 'Jual lensa ke nelayan', desc: '+70 emas', apply: function (s) { s.gold += 70; return '+70 emas.'; } }
      ] },
    { title: 'Badai Mendadak', text: 'Angin merobek atap gudang. Kotak perkakas meluncur ke arahmu di lantai basah.',
      choices: [
        { label: 'Tangkap kotaknya', desc: 'Kehilangan 8 HP, dapatkan kartu rare acak', apply: function (s) { s.player.hp = Math.max(1, s.player.hp - 8); var pool = MT.cards.filter(function (x) { return x.rarity === 'rare'; }); var id = MT.pick(pool).id; s.masterDeck.push(id); return '-8 HP, kartu rare: ' + MT.cardById(id).name + '!'; } },
        { label: 'Berlindung saja', desc: 'Pulihkan 6 HP, combat berikutnya +2 Cahaya', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 6); s.pendingLight += 2; return '+6 HP, combat berikutnya +2 Cahaya.'; } }
      ] },
    { title: 'Surat dalam Botol', text: '"Untuk penjaga berikutnya: emas kami kubur di bawah tangga ke-13. Maaf soal jebakannya."',
      choices: [
        { label: 'Gali di tangga ke-13', desc: '50% +80 emas, 50% kehilangan 10 HP', apply: function (s) { if (MT.rng() < 0.5) { s.gold += 80; return 'Ketemu! +80 emas.'; } s.player.hp = Math.max(1, s.player.hp - 10); return 'Jebakan! -10 HP.'; } },
        { label: 'Biarkan saja', desc: 'Pulihkan 8 HP', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 8); return '+8 HP.'; } }
      ] }
  ];
  function openEvent() {
    var s = MT.state;
    s.eventIdx = MT.randInt(0, EVENTS.length - 1);
    var ev = EVENTS[s.eventIdx];
    s.event = { title: ev.title, text: ev.text, choices: ev.choices.map(function (ch) { return { label: ch.label, desc: ch.desc }; }) };
    s.screen = 'event';
    s.message = ev.title;
    MT.refresh();
  }
  MT.eventChoice = function (i) {
    var s = MT.state;
    if (s.screen !== 'event' || s.eventIdx < 0) return;
    var choice = EVENTS[s.eventIdx].choices[i];
    if (!choice) return;
    var result = choice.apply(s);
    MT.log('Event: ' + result);
    MT.sound('click');
    MT.toMap();
    s.message = result;
    MT.refresh();
  };
})();
