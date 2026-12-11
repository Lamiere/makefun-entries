// Mercusuar Terakhir — RNG seeded, shuffle, draw, helper bersama
(function () {
  'use strict';
  window.MT = window.MT || {};
  var seed = 20261211;
  MT.seedRng = function (s) { seed = (s >>> 0) || 1; };
  MT.rng = function () {
    // mulberry32 — deterministik untuk demo & run yang bisa diulang
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  MT.randInt = function (min, max) { return min + Math.floor(MT.rng() * (max - min + 1)); };
  MT.pick = function (arr) { return arr[Math.floor(MT.rng() * arr.length)]; };
  MT.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(MT.rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  };
  MT.clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  MT.hasRelic = function (id) { return MT.state && MT.state.relics.indexOf(id) >= 0; };
  MT.log = function (msg) {
    if (!MT.state) return;
    MT.state.log.unshift(msg);
    if (MT.state.log.length > 6) MT.state.log.length = 6;
  };
  MT.sound = function (name) { if (MT.audio && MT.audio.play) MT.audio.play(name); };
  MT.refresh = function () { if (MT.render) MT.render(); };
  // Tarik n kartu dari deck ke hand; discard di-shuffle balik bila deck habis.
  MT.drawCards = function (n) {
    var s = MT.state, drawn = 0;
    for (var i = 0; i < n; i++) {
      if (s.deck.length === 0) {
        if (s.discard.length === 0) break;
        s.deck = MT.shuffle(s.discard);
        s.discard = [];
        MT.log('Discard di-shuffle kembali ke deck.');
      }
      s.hand.push(s.deck.pop());
      drawn++;
    }
    return drawn;
  };
  // Pilihan kartu berbobot rarity: common 60% / uncommon 30% / rare 10%
  MT.randomCardId = function (rareBoost) {
    var roll = MT.rng() + (rareBoost || 0);
    var rarity = roll < 0.60 ? 'common' : (roll < 0.90 ? 'uncommon' : 'rare');
    var pool = MT.cards.filter(function (cd) { return cd.rarity === rarity; });
    return MT.pick(pool).id;
  };
  MT.deckCounts = function () {
    var s = MT.state;
    return { deck: s.deck.length, hand: s.hand.length, discard: s.discard.length, exhaust: s.exhaustPile.length };
  };
  MT.randomRelicId = function () {
    var owned = MT.state ? MT.state.relics : [];
    var pool = MT.relics.filter(function (r) { return owned.indexOf(r.id) < 0; });
    if (!pool.length) return null;
    return MT.pick(pool).id;
  };
})();
