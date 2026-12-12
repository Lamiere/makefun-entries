// Mercusuar Terakhir II — alur run: peta, node, reward, shop, rest, event,
// 15 relic, dan state demo untuk screenshot.
var MT2 = window.MT2 || (window.MT2 = {});

MT2.RELICS = [
  { id: 'brass-key', name: 'Brass Key', icon: '⚿', effect: 'maxHp', text: '+8 Max HP when gained.' },
  { id: 'oil-flask', name: 'Oil Flask', icon: '◍', effect: 'startLight', text: 'Start each combat with +2 Light.' },
  { id: 'spare-wick', name: 'Spare Wick', icon: '≋', effect: 'firstDraw', text: 'Draw 1 extra card on turn 1.' },
  { id: 'gull-feather', name: 'Gull Feather', icon: '⌒', effect: 'goldBonus', text: 'Combat gold +25%.' },
  { id: 'salt-charm', name: 'Salt Charm', icon: '✦', effect: 'healAfterCombat', text: 'Heal 4 HP after each combat.' },
  { id: 'storm-battery', name: 'Storm Battery', icon: 'ϟ', effect: 'firstEnergy', text: '+1 Energy on turn 1.' },
  { id: 'glass-shield', name: 'Glass Shield', icon: '◆', effect: 'startBlock', text: 'Start each combat with 8 Block.' },
  { id: 'ember-heart', name: 'Ember Heart', icon: '♥', effect: 'startStrength', text: 'Start each combat with 1 Strength.' },
  { id: 'fog-compass', name: 'Fog Compass', icon: '✧', effect: 'fogShield', text: 'Ending a turn at 0 Light no longer buffs enemies.' },
  { id: 'merchant-coin', name: 'Merchant Coin', icon: '◎', effect: 'shopDiscount', text: 'Shop prices -20%.' },
  { id: 'keeper-glove', name: "Keeper's Glove", icon: '✋', effect: 'dmgPlus', text: 'Your attacks deal +1 damage.' },
  { id: 'tide-pearl', name: 'Tide Pearl', icon: '○', effect: 'turnHeal', text: 'Heal 2 HP at the start of each turn.' },
  { id: 'prism-eye', name: 'Prism Eye', icon: '◉', effect: 'cahayaLight', text: 'Cahaya cards grant +1 Light; intents reveal at 2 Light.' },
  { id: 'anchor-charm', name: 'Anchor Charm', icon: '⚓', effect: 'blockRetain', text: 'Keep half your Block between turns.' },
  { id: 'dawn-bell', name: 'Dawn Bell', icon: '♪', effect: 'restBonus', text: 'Resting heals 15% more; +10 HP between acts.' }
];

MT2.relicById = function (id) {
  for (var i = 0; i < MT2.RELICS.length; i++) {
    if (MT2.RELICS[i].id === id) return MT2.RELICS[i];
  }
  return null;
};

function grantRelic(state, id) {
  if (!id || state.relics.indexOf(id) >= 0) return false;
  state.relics.push(id);
  if (id === 'brass-key') {
    state.player.maxHp += 8;
    state.player.hp += 8;
  }
  var relic = MT2.relicById(id);
  MT2.log(state, 'Relic gained: ' + (relic ? relic.name : id) + '.');
  return true;
}

function randomRelicId(state, rng) {
  var pool = MT2.RELICS.filter(function (x) { return state.relics.indexOf(x.id) < 0; });
  return pool.length ? MT2.util.pick(rng, pool).id : null;
}

// 8 event; pilihan berdampak nyata pada gold/HP/kartu/relic/Light.
var EVENTS = [
  { id: 'wreck', title: 'The Sunken Wreck', text: 'A wrecked supply boat knocks against the rocks below. Crates bob in the black water.',
    choices: [
      { label: 'Climb down and loot', desc: 'Gain 45 gold, lose 6 HP.', apply: function (s) { s.player.gold += 45; s.stats.goldEarned += 45; s.player.hp = Math.max(1, s.player.hp - 6); return '+45 gold, -6 HP.'; } },
      { label: 'Signal and move on', desc: 'Gain 2 Light cards worth of calm: heal 8 HP.', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 8); return 'Healed 8 HP.'; } }
    ] },
  { id: 'old-keeper', title: "The Old Keeper's Cache", text: 'Behind a loose stone: a tin box, still dry after all these years.',
    choices: [
      { label: 'Open the tin box', desc: 'Gain a random relic.', apply: function (s, r) { var id = randomRelicId(s, r); return grantRelic(s, id) ? 'Found ' + MT2.relicById(id).name + '.' : 'The box was empty.'; } },
      { label: 'Take the coins instead', desc: 'Gain 60 gold.', apply: function (s) { s.player.gold += 60; s.stats.goldEarned += 60; return '+60 gold.'; } }
    ] },
  { id: 'lens-polish', title: 'Polishing the Lens', text: 'The great lens is filmed with salt. An hour of work would make it sing.',
    choices: [
      { label: 'Polish it bright', desc: 'Add a random rare card to your deck.', apply: function (s, r) { var id = MT2.util.pick(r, MT2.cardsByRarity('rare')).id; MT2.Deck.addToDeck(s, id); return 'Added ' + MT2.cardById(id).name + '.'; } },
      { label: 'Rest in its glow', desc: 'Heal 14 HP.', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 14); return 'Healed 14 HP.'; } }
    ] },
  { id: 'fog-market', title: 'A Market in the Fog', text: 'Lanterns hang in the mist where no stall should stand. A figure waits, patient as tide.',
    choices: [
      { label: 'Trade blood for gold', desc: 'Lose 10 HP, gain 80 gold.', apply: function (s) { s.player.hp = Math.max(1, s.player.hp - 10); s.player.gold += 80; s.stats.goldEarned += 80; return '-10 HP, +80 gold.'; } },
      { label: 'Buy a strange card', desc: 'Pay 40 gold, gain a random uncommon or rare card.', apply: function (s, r) { if (s.player.gold < 40) return 'Not enough gold.'; s.player.gold -= 40; var id = MT2.randomCardId(r, 30); MT2.Deck.addToDeck(s, id); return 'Added ' + MT2.cardById(id).name + '.'; } },
      { label: 'Walk away', desc: 'Nothing happens.', apply: function () { return 'The lanterns fade behind you.'; } }
    ] },
  { id: 'gull-nest', title: 'The Gull Nest', text: 'A nest of rope and bright stolen things, tucked under the stair rail.',
    choices: [
      { label: 'Search the nest', desc: 'Gain 35 gold and a random common card.', apply: function (s, r) { s.player.gold += 35; s.stats.goldEarned += 35; var id = MT2.util.pick(r, MT2.cardsByRarity('common')).id; MT2.Deck.addToDeck(s, id); return '+35 gold, added ' + MT2.cardById(id).name + '.'; } },
      { label: 'Leave it be', desc: 'Heal 6 HP in the quiet.', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 6); return 'Healed 6 HP.'; } }
    ] },
  { id: 'bell', title: 'The Fog Bell', text: 'The great bell hangs silent. Ringing it would scatter the mist — and call everything in it.',
    choices: [
      { label: 'Ring the bell', desc: '+6 Max HP, but the fog remembers you.', apply: function (s) { s.player.maxHp += 6; s.player.hp += 6; return '+6 Max HP.'; } },
      { label: 'Oil the mechanism', desc: 'Gain a random relic.', apply: function (s, r) { var id = randomRelicId(s, r); return grantRelic(s, id) ? 'Found ' + MT2.relicById(id).name + '.' : 'Nothing but rust.'; } }
    ] },
  { id: 'driftwood', title: 'Driftwood Shrine', text: 'Sailors carved names into this beam for luck. There is space for one more.',
    choices: [
      { label: 'Carve your name', desc: 'Heal 12 HP.', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 12); return 'Healed 12 HP.'; } },
      { label: 'Burn it for warmth', desc: 'Add a random Api card to your deck.', apply: function (s, r) { var pool = MT2.CARDS.filter(function (c) { return c.suit === 'Api'; }); var id = MT2.util.pick(r, pool).id; MT2.Deck.addToDeck(s, id); return 'Added ' + MT2.cardById(id).name + '.'; } }
    ] },
  { id: 'tide-pool', title: 'The Tide Pool', text: 'In a pool on the landing, something glitters under perfectly still water.',
    choices: [
      { label: 'Reach in', desc: 'Gain 50 gold, lose 4 HP to the cold.', apply: function (s) { s.player.gold += 50; s.stats.goldEarned += 50; s.player.hp = Math.max(1, s.player.hp - 4); return '+50 gold, -4 HP.'; } },
      { label: 'Drink the clear water', desc: 'Heal 10 HP.', apply: function (s) { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 10); return 'Healed 10 HP.'; } }
    ] }
];

MT2.Run = {
  eventCount: EVENTS.length,
  grantRelic: grantRelic,

  newRun: function (seed) {
    var rng = MT2.util.mulberry32(seed || 1);
    var state = {
      screen: 'map',
      act: 1,
      seed: seed || 1,
      turn: 0,
      player: {
        hp: MT2.CONFIG.playerMaxHp, maxHp: MT2.CONFIG.playerMaxHp,
        block: 0, energy: MT2.CONFIG.energyMax, maxEnergy: MT2.CONFIG.energyMax,
        light: 0, fog: 0, gold: MT2.CONFIG.startingGold, strength: 0
      },
      deck: MT2.CONFIG.startingDeck.slice(),
      hand: [], drawPile: [], discardPile: [], exhaustPile: [],
      enemies: [],
      relics: [],
      map: MT2.MapGen.generate(1, rng),
      combo: { suit: null, count: 0, best: 0 },
      log: ['The fog is climbing. Light the way up.'],
      reward: null, shop: null, event: null,
      message: 'Act 1 — The Docks. Choose a node.',
      stats: { combatsWon: 0, elitesWon: 0, cardsPlayed: 0, damageDealt: 0, turnsTotal: 0, goldEarned: 0 },
      targetIdx: 0, muted: false, demo: null,
      _rng: rng, _combatKind: null, _eventDef: null
    };
    return state;
  },

  // Setelah node selesai: buka node berikutnya, kembali ke peta.
  backToMap: function (state) {
    var current = MT2.MapGen.nodeById(state.map, state.map.currentId);
    if (current) {
      current.links.forEach(function (id) {
        var n = MT2.MapGen.nodeById(state.map, id);
        if (n && !n.visited) n.available = true;
      });
    }
    state.shop = null;
    state.event = null;
    state.screen = 'map';
    state.message = 'Act ' + state.act + ' — ' +
      MT2.CONFIG.acts[state.act - 1].name + '. Choose the next node.';
    return state;
  },

  enterNode: function (state, nodeId) {
    var node = MT2.MapGen.nodeById(state.map, nodeId);
    if (!node || node.visited) return false;
    if (!node.available && state.map.currentId !== nodeId) return false;
    node.visited = true;
    node.available = false;
    state.map.currentId = nodeId;
    var r = state._rng || Math.random;
    var pool = MT2.enemiesForAct(state.act);

    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      state._combatKind = node.type;
      var ids = [];
      if (node.type === 'combat') {
        var count = state.act === 1 ? 2 : MT2.util.randInt(r, 2, 3);
        var shuffled = MT2.util.shuffle(pool.slice(), r);
        for (var i = 0; i < count; i++) ids.push(shuffled[i % shuffled.length].id);
      } else if (node.type === 'elite') {
        var strong = pool.slice().sort(function (a, b) { return b.hp - a.hp; });
        ids.push(strong[0].id);
        if (r() < 0.5) ids.push(MT2.util.pick(r, pool).id);
      } else {
        ids.push(MT2.bossForAct(state.act).id);
        if (state.act >= 2) {
          var weak = pool.slice().sort(function (a, b) { return a.hp - b.hp; });
          ids.push(weak[0].id);
        }
      }
      MT2.Combat.start(state, ids, r);
      return true;
    }

    if (node.type === 'shop') {
      state.shop = MT2.Run.makeShop(state, r);
      state.screen = 'shop';
      state.message = 'A supply stall in the fog. Spend wisely.';
      return true;
    }
    if (node.type === 'rest') {
      state.screen = 'rest';
      state.message = 'A sheltered landing. Rest, or hone your deck.';
      return true;
    }
    if (node.type === 'event') {
      var def = MT2.util.pick(r, EVENTS);
      state._eventDef = def;
      state.event = {
        title: def.title, text: def.text,
        choices: def.choices.map(function (c) { return { label: c.label, desc: c.desc }; })
      };
      state.screen = 'event';
      state.message = def.title;
      return true;
    }
    return false;
  },

  makeShop: function (state, rng) {
    var discount = state.relics.indexOf('merchant-coin') >= 0 ? 0.8 : 1;
    var basePrice = { common: 45, uncommon: 75, rare: 120 };
    var cards = [];
    var guard = 0;
    while (cards.length < 5 && guard++ < 60) {
      var id = MT2.randomCardId(rng, 5);
      if (cards.some(function (c) { return c.id === id; })) continue;
      var card = MT2.cardById(id);
      cards.push({
        id: id,
        price: Math.round((basePrice[card.rarity] + MT2.util.randInt(rng, -8, 12)) * discount),
        sold: false
      });
    }
    var relics = [];
    guard = 0;
    while (relics.length < 2 && guard++ < 40) {
      var rid = randomRelicId(state, rng);
      if (!rid || relics.some(function (x) { return x.id === rid; })) continue;
      relics.push({ id: rid, price: Math.round(MT2.util.randInt(rng, 140, 185) * discount), sold: false });
    }
    return { cards: cards, relics: relics, healPrice: Math.round(50 * discount) };
  },

  buyShop: function (state, kind, idx) {
    if (!state.shop) return false;
    var p = state.player;
    if (kind === 'heal') {
      if (p.gold < state.shop.healPrice || p.hp >= p.maxHp) return false;
      p.gold -= state.shop.healPrice;
      p.hp = Math.min(p.maxHp, p.hp + 20);
      state.message = 'Healed 20 HP.';
      return true;
    }
    var list = kind === 'relic' ? state.shop.relics : state.shop.cards;
    var item = list[idx];
    if (!item || item.sold || p.gold < item.price) return false;
    p.gold -= item.price;
    item.sold = true;
    if (kind === 'relic') {
      grantRelic(state, item.id);
      state.message = 'Bought ' + MT2.relicById(item.id).name + '.';
    } else {
      MT2.Deck.addToDeck(state, item.id);
      state.message = 'Bought ' + MT2.cardById(item.id).name + '.';
    }
    return true;
  },

  restChoice: function (state, choice) {
    var p = state.player;
    if (choice === 'heal') {
      var pct = 0.30 + (state.relics.indexOf('dawn-bell') >= 0 ? 0.15 : 0);
      var amount = Math.round(p.maxHp * pct);
      p.hp = Math.min(p.maxHp, p.hp + amount);
      MT2.log(state, 'Rested and healed ' + amount + ' HP.');
    } else if (choice === 'upgrade') {
      var id = MT2.util.pick(state._rng, MT2.cardsByRarity('rare')).id;
      MT2.Deck.addToDeck(state, id);
      p.maxHp += 2;
      MT2.log(state, 'Honed the deck: added ' + MT2.cardById(id).name + ', +2 Max HP.');
    }
    MT2.Run.backToMap(state);
    return true;
  },

  eventChoice: function (state, idx) {
    if (!state._eventDef) return false;
    var choice = state._eventDef.choices[idx];
    if (!choice) return false;
    var result = choice.apply(state, state._rng || Math.random);
    MT2.log(state, state._eventDef.title + ': ' + result);
    state._eventDef = null;
    MT2.Run.backToMap(state);
    state.message = result;
    return true;
  },

  chooseReward: function (state, idx) {
    if (!state.reward) return false;
    var reward = state.reward;
    if (idx >= 0 && reward.cards[idx]) {
      MT2.Deck.addToDeck(state, reward.cards[idx]);
      MT2.log(state, 'Added ' + MT2.cardById(reward.cards[idx]).name + ' to the deck.');
    }
    state.player.gold += reward.gold;
    state.stats.goldEarned += reward.gold;
    if (reward.relicId) grantRelic(state, reward.relicId);
    state.reward = null;

    if (state._combatKind === 'boss') {
      state._combatKind = null;
      if (state.act >= 3) {
        state.screen = 'victory';
        state.message = 'Dawn breaks. The last light still burns.';
        return true;
      }
      MT2.Run.advanceAct(state);
      return true;
    }
    state._combatKind = null;
    MT2.Run.backToMap(state);
    return true;
  },

  advanceAct: function (state) {
    state.act = Math.min(3, state.act + 1);
    state.map = MT2.MapGen.generate(state.act, state._rng);
    var heal = 10 + (state.relics.indexOf('dawn-bell') >= 0 ? 10 : 0);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    state.player.fog = 0;
    state.screen = 'map';
    state.message = 'Act ' + state.act + ' — ' +
      MT2.CONFIG.acts[state.act - 1].name + '. ' +
      MT2.CONFIG.acts[state.act - 1].sub;
    MT2.log(state, 'Climbed to Act ' + state.act + ' (+' + heal + ' HP).');
    return state;
  },

  demoState: function (kind) {
    var state = MT2.Run.newRun(20261212);
    state.demo = kind;

    if (kind === 'combat') {
      state.act = 2;
      state.map = MT2.MapGen.generate(2, state._rng);
      state.relics = ['oil-flask', 'glass-shield', 'ember-heart', 'gull-feather', 'spare-wick'];
      state.deck = MT2.CONFIG.startingDeck.concat(
        ['beam-lance', 'furnace-blow', 'cyclone-veil', 'final-beam', 'prism-cut', 'kindle',
         'ember-rain', 'radiant-ward', 'riptide', 'lens-focus', 'halo-blast', 'ash-veil']);
      state._combatKind = 'combat';
      MT2.Combat.start(state, ['stair-wraith', 'fog-serpent', 'drowned-keeper'], state._rng);
      state.enemies[0].hp = 34;
      state.enemies[1].hp = 47; state.enemies[1].block = 6;
      state.enemies[2].hp = 52; state.enemies[2].weak = 1;
      state.hand = ['final-beam', 'furnace-blow', 'cyclone-veil', 'prism-cut', 'kindle'];
      state.drawPile = ['ember-strike', 'lamp-swing', 'gale-slap', 'glow-guard',
        'shard-throw', 'foam-shield', 'beam-lance', 'radiant-ward', 'riptide'];
      state.discardPile = ['cinder-guard', 'lens-guard', 'lantern-raise',
        'ember-rain', 'halo-blast', 'ash-veil'];
      state.exhaustPile = ['beacon-call'];
      state.player.hp = 54; state.player.maxHp = 72;
      state.player.block = 8; state.player.energy = 2;
      state.player.light = 4; state.player.fog = 2;
      state.player.gold = 137; state.player.strength = 1;
      state.combo = { suit: 'Cahaya', count: 3, best: 3 };
      state.turn = 3;
      state.targetIdx = 1;
      state.log = [
        'Turn 3 — Light 4, Fog 2.',
        'Current x3 (Cahaya) — +2 damage.',
        'Beam Lance hits for 14.',
        'Fog Serpent braces (+6 Block).'
      ];
      state.message = 'Act 2 — Fog Stairs. Light 4 reveals every intent.';
      state.stats = { combatsWon: 5, elitesWon: 1, cardsPlayed: 41, damageDealt: 318, turnsTotal: 17, goldEarned: 212 };
      return state;
    }

    if (kind === 'boss') {
      state.act = 3;
      state.map = MT2.MapGen.generate(3, state._rng);
      state.relics = ['oil-flask', 'glass-shield', 'ember-heart', 'salt-charm',
        'storm-battery', 'keeper-glove', 'prism-eye', 'anchor-charm'];
      state.deck = MT2.CONFIG.startingDeck.concat(
        ['final-beam', 'inferno-heart', 'prism-beam', 'cyclone-veil', 'beam-lance',
         'furnace-blow', 'diamond-prism', 'maelstrom', 'radiant-ward', 'lens-focus']);
      state._combatKind = 'boss';
      MT2.Combat.start(state, ['the-extinguisher', 'lamp-wraith', 'void-eel'], state._rng);
      state.enemies[0].hp = 188;
      state.enemies[1].hp = 41;
      state.enemies[2].hp = 60; state.enemies[2].vuln = 2;
      state.hand = ['final-beam', 'prism-beam', 'cyclone-veil', 'kindle', 'furnace-blow'];
      state.drawPile = ['ember-strike', 'lamp-swing', 'beam-lance', 'radiant-ward',
        'lens-focus', 'gale-slap', 'shard-throw'];
      state.discardPile = ['cinder-guard', 'glow-guard', 'maelstrom', 'diamond-prism'];
      state.player.hp = 47; state.player.block = 11;
      state.player.energy = 3; state.player.light = 6;
      state.player.fog = 3; state.player.gold = 203; state.player.strength = 2;
      state.combo = { suit: 'Cahaya', count: 2, best: 4 };
      state.turn = 4;
      state.log = [
        'The Extinguisher climbs into the Lamp Room.',
        'Current x2 (Cahaya) — +2 damage.',
        'Void Eel is Vulnerable (2).',
        'Light 6 — every intent revealed.'
      ];
      state.message = 'Final boss — The Extinguisher. Keep the light alive.';
      state.stats = { combatsWon: 14, elitesWon: 3, cardsPlayed: 132, damageDealt: 1045, turnsTotal: 52, goldEarned: 689 };
      return state;
    }

    if (kind === 'map') {
      state.act = 2;
      state.map = MT2.MapGen.generate(2, state._rng);
      state.relics = ['oil-flask', 'gull-feather', 'salt-charm', 'merchant-coin'];
      state.player.hp = 58; state.player.gold = 164; state.player.light = 3;
      var path = ['a2r0c1', 'a2r1c1', 'a2r2c2', 'a2r3c1'];
      state.map.nodes.forEach(function (n) {
        n.available = false;
        if (path.indexOf(n.id) >= 0) n.visited = true;
      });
      state.map.currentId = 'a2r3c1';
      var current = MT2.MapGen.nodeById(state.map, 'a2r3c1');
      current.links.forEach(function (id) {
        var n = MT2.MapGen.nodeById(state.map, id);
        if (n) n.available = true;
      });
      state.deck = MT2.CONFIG.startingDeck.concat(
        ['beam-lance', 'ember-rain', 'cyclone-veil', 'prism-cut', 'radiant-ward', 'riptide']);
      state.screen = 'map';
      state.message = 'Act 2 — Fog Stairs. The boss waits at the top.';
      state.stats = { combatsWon: 7, elitesWon: 1, cardsPlayed: 63, damageDealt: 512, turnsTotal: 26, goldEarned: 341 };
      return state;
    }

    if (kind === 'victory') {
      state.act = 3;
      state.map = MT2.MapGen.generate(3, state._rng);
      state.relics = ['oil-flask', 'glass-shield', 'ember-heart', 'salt-charm',
        'storm-battery', 'keeper-glove', 'prism-eye', 'anchor-charm', 'dawn-bell'];
      state.deck = MT2.CONFIG.startingDeck.concat(
        ['final-beam', 'inferno-heart', 'prism-beam', 'cyclone-veil', 'beam-lance',
         'furnace-blow', 'diamond-prism', 'maelstrom', 'radiant-ward', 'lens-focus',
         'ember-rain', 'halo-blast']);
      state.player.hp = 39; state.player.gold = 268; state.player.light = 8;
      state.screen = 'victory';
      state.message = 'Dawn breaks over the harbor. The last light still burns.';
      state.log = ['The Extinguisher dissolves into morning fog.'];
      state.stats = { combatsWon: 16, elitesWon: 4, cardsPlayed: 148, damageDealt: 1217, turnsTotal: 58, goldEarned: 812 };
      return state;
    }

    return state;
  }
};
