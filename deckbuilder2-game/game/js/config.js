// Mercusuar Terakhir II — konfigurasi global dan utilitas acak.
var MT2 = window.MT2 || (window.MT2 = {});

MT2.CONFIG = {
  W: 1280,
  H: 900,
  title: 'Mercusuar Terakhir II',
  acts: [
    { n: 1, name: 'The Docks', sub: 'Fog creatures crawl up from the black water.' },
    { n: 2, name: 'Fog Stairs', sub: 'Every step upward, the mist grows teeth.' },
    { n: 3, name: 'Lamp Room', sub: 'Keep the final light burning, whatever climbs.' }
  ],
  suits: ['Api', 'Cahaya', 'Badai', 'Kaca'],
  suitColors: { Api: '#ff8a3d', Cahaya: '#ffd94d', Badai: '#5fd4c4', Kaca: '#bfe8ff' },
  suitIcons: { Api: '▲', Cahaya: '☀', Badai: '≋', Kaca: '◆' },
  rarityColors: { common: '#cfd8dc', uncommon: '#6fd3e7', rare: '#ffb84d' },
  energyMax: 3,
  handSize: 5,
  playerMaxHp: 72,
  lightMax: 10,
  lightRevealAt: 3,
  startingGold: 80,
  comboBonusAt: 2,
  comboBonus: 2,
  nodeLabels: {
    combat: 'Combat', elite: 'Elite', event: 'Event',
    shop: 'Shop', rest: 'Rest', boss: 'Boss'
  },
  nodeColors: {
    combat: '#e8e3d5', elite: '#ff7a59', event: '#c39bd3',
    shop: '#ffd94d', rest: '#7fd08c', boss: '#ff4d6d'
  },
  startingDeck: [
    'ember-strike', 'ember-strike', 'lamp-swing', 'lamp-swing',
    'gale-slap', 'shard-throw', 'cinder-guard', 'glow-guard',
    'lens-guard', 'kindle', 'lantern-raise', 'foam-shield'
  ]
};

MT2.util = {
  clamp: function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); },

  // PRNG deterministik: seed sama -> urutan acak sama (run bisa direproduksi).
  mulberry32: function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  shuffle: function (arr, rng) {
    var r = rng || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  },

  pick: function (rng, arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor((rng || Math.random)() * arr.length)];
  },

  randInt: function (rng, a, b) {
    return a + Math.floor((rng || Math.random)() * (b - a + 1));
  },

  // Pilihan berbobot: items = [{item, weight}, ...]
  weightedPick: function (rng, items) {
    var total = 0, i;
    for (i = 0; i < items.length; i++) total += items[i].weight;
    var roll = (rng || Math.random)() * total;
    for (i = 0; i < items.length; i++) {
      roll -= items[i].weight;
      if (roll <= 0) return items[i].item;
    }
    return items[items.length - 1].item;
  }
};
