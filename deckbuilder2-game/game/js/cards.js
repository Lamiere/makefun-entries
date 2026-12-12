// Mercusuar Terakhir II — 84 kartu: 36 common, 30 uncommon, 18 rare.
// Suit: Api (api), Cahaya (cahaya lampu), Badai (badai laut), Kaca (kaca lensa).
// Field efek dibaca combat.js: dmg, hits, block, draw, energy, light,
// fogDown, heal, weak, vuln, beam (damage per Light), strength, exhaust.
var MT2 = window.MT2 || (window.MT2 = {});

MT2.CARDS = [
  // ---- COMMON: Api (9) ----
  { id: 'ember-strike', name: 'Ember Strike', cost: 1, suit: 'Api', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 6, text: 'Deal 6 damage.' },
  { id: 'flare-jab', name: 'Flare Jab', cost: 0, suit: 'Api', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 3, text: 'Deal 3 damage.' },
  { id: 'cinder-guard', name: 'Cinder Guard', cost: 1, suit: 'Api', rarity: 'common', kind: 'skill', target: 'self', block: 5, text: 'Gain 5 Block.' },
  { id: 'spark-toss', name: 'Spark Toss', cost: 1, suit: 'Api', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 4, draw: 1, text: 'Deal 4 damage. Draw 1 card.' },
  { id: 'kindle', name: 'Kindle', cost: 0, suit: 'Api', rarity: 'common', kind: 'skill', target: 'self', light: 2, text: 'Gain 2 Light.' },
  { id: 'coal-toss', name: 'Coal Toss', cost: 1, suit: 'Api', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 5, weak: 1, text: 'Deal 5 damage. Apply 1 Weak.' },
  { id: 'warm-hands', name: 'Warm Hands', cost: 1, suit: 'Api', rarity: 'common', kind: 'skill', target: 'self', block: 4, heal: 2, text: 'Gain 4 Block. Heal 2 HP.' },
  { id: 'match-flare', name: 'Match Flare', cost: 1, suit: 'Api', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 7, exhaust: true, text: 'Deal 7 damage. Exhaust.' },
  { id: 'oil-slick', name: 'Oil Slick', cost: 1, suit: 'Api', rarity: 'common', kind: 'skill', target: 'enemy', block: 3, vuln: 1, text: 'Gain 3 Block. Apply 1 Vulnerable.' },

  // ---- COMMON: Cahaya (9) ----
  { id: 'lamp-swing', name: 'Lamp Swing', cost: 1, suit: 'Cahaya', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 6, text: 'Deal 6 damage.' },
  { id: 'wick-trim', name: 'Wick Trim', cost: 0, suit: 'Cahaya', rarity: 'common', kind: 'skill', target: 'self', light: 1, draw: 1, text: 'Gain 1 Light. Draw 1 card.' },
  { id: 'glow-guard', name: 'Glow Guard', cost: 1, suit: 'Cahaya', rarity: 'common', kind: 'skill', target: 'self', block: 6, text: 'Gain 6 Block.' },
  { id: 'beam-spark', name: 'Beam Spark', cost: 1, suit: 'Cahaya', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 3, beam: 1, text: 'Deal 3 damage, +1 per Light you hold.' },
  { id: 'lantern-raise', name: 'Lantern Raise', cost: 1, suit: 'Cahaya', rarity: 'common', kind: 'skill', target: 'self', light: 3, text: 'Gain 3 Light. Reveal enemy intents.' },
  { id: 'bright-step', name: 'Bright Step', cost: 0, suit: 'Cahaya', rarity: 'common', kind: 'skill', target: 'self', block: 3, text: 'Gain 3 Block.' },
  { id: 'halo-jab', name: 'Halo Jab', cost: 1, suit: 'Cahaya', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 5, light: 1, text: 'Deal 5 damage. Gain 1 Light.' },
  { id: 'steady-flame', name: 'Steady Flame', cost: 1, suit: 'Cahaya', rarity: 'common', kind: 'power', target: 'self', strength: 1, text: 'Power: gain 1 Strength this combat.' },
  { id: 'dawn-poke', name: 'Dawn Poke', cost: 0, suit: 'Cahaya', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 2, light: 1, text: 'Deal 2 damage. Gain 1 Light.' },

  // ---- COMMON: Badai (9) ----
  { id: 'gale-slap', name: 'Gale Slap', cost: 1, suit: 'Badai', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 6, text: 'Deal 6 damage.' },
  { id: 'salt-spray', name: 'Salt Spray', cost: 1, suit: 'Badai', rarity: 'common', kind: 'skill', target: 'self', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.' },
  { id: 'gust-cut', name: 'Gust Cut', cost: 0, suit: 'Badai', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 3, text: 'Deal 3 damage.' },
  { id: 'wave-push', name: 'Wave Push', cost: 1, suit: 'Badai', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 4, weak: 1, text: 'Deal 4 damage. Apply 1 Weak.' },
  { id: 'storm-brace', name: 'Storm Brace', cost: 1, suit: 'Badai', rarity: 'common', kind: 'skill', target: 'self', block: 7, exhaust: true, text: 'Gain 7 Block. Exhaust.' },
  { id: 'rain-lash', name: 'Rain Lash', cost: 1, suit: 'Badai', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 3, hits: 2, text: 'Deal 3 damage twice.' },
  { id: 'tide-turn', name: 'Tide Turn', cost: 1, suit: 'Badai', rarity: 'common', kind: 'skill', target: 'self', draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.' },
  { id: 'wind-whistle', name: 'Wind Whistle', cost: 0, suit: 'Badai', rarity: 'common', kind: 'skill', target: 'self', energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.' },
  { id: 'foam-shield', name: 'Foam Shield', cost: 1, suit: 'Badai', rarity: 'common', kind: 'skill', target: 'self', block: 5, light: 1, text: 'Gain 5 Block. Gain 1 Light.' },

  // ---- COMMON: Kaca (9) ----
  { id: 'shard-throw', name: 'Shard Throw', cost: 1, suit: 'Kaca', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 6, text: 'Deal 6 damage.' },
  { id: 'lens-guard', name: 'Lens Guard', cost: 1, suit: 'Kaca', rarity: 'common', kind: 'skill', target: 'self', block: 6, text: 'Gain 6 Block.' },
  { id: 'mirror-jab', name: 'Mirror Jab', cost: 0, suit: 'Kaca', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 3, text: 'Deal 3 damage.' },
  { id: 'prism-cut', name: 'Prism Cut', cost: 1, suit: 'Kaca', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 4, vuln: 1, text: 'Deal 4 damage. Apply 1 Vulnerable.' },
  { id: 'glass-step', name: 'Glass Step', cost: 1, suit: 'Kaca', rarity: 'common', kind: 'skill', target: 'self', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.' },
  { id: 'bottle-smash', name: 'Bottle Smash', cost: 1, suit: 'Kaca', rarity: 'common', kind: 'attack', target: 'enemy', dmg: 8, exhaust: true, text: 'Deal 8 damage. Exhaust.' },
  { id: 'clear-view', name: 'Clear View', cost: 0, suit: 'Kaca', rarity: 'common', kind: 'skill', target: 'self', draw: 1, light: 1, exhaust: true, text: 'Draw 1 card. Gain 1 Light. Exhaust.' },
  { id: 'pane-ward', name: 'Pane Ward', cost: 1, suit: 'Kaca', rarity: 'common', kind: 'skill', target: 'self', block: 5, text: 'Gain 5 Block.' },
  { id: 'glint', name: 'Glint', cost: 0, suit: 'Kaca', rarity: 'common', kind: 'skill', target: 'self', light: 2, exhaust: true, text: 'Gain 2 Light. Exhaust.' },

  // ---- UNCOMMON: Api (8) ----
  { id: 'furnace-blow', name: 'Furnace Blow', cost: 2, suit: 'Api', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 14, text: 'Deal 14 damage.' },
  { id: 'ember-rain', name: 'Ember Rain', cost: 2, suit: 'Api', rarity: 'uncommon', kind: 'attack', target: 'all', dmg: 5, text: 'Deal 5 damage to ALL enemies.' },
  { id: 'stoke-the-coals', name: 'Stoke the Coals', cost: 1, suit: 'Api', rarity: 'uncommon', kind: 'power', target: 'self', strength: 2, text: 'Power: gain 2 Strength this combat.' },
  { id: 'ash-veil', name: 'Ash Veil', cost: 1, suit: 'Api', rarity: 'uncommon', kind: 'skill', target: 'self', block: 9, text: 'Gain 9 Block.' },
  { id: 'flare-signal', name: 'Flare Signal', cost: 1, suit: 'Api', rarity: 'uncommon', kind: 'skill', target: 'self', light: 4, draw: 1, text: 'Gain 4 Light. Draw 1 card.' },
  { id: 'magma-hook', name: 'Magma Hook', cost: 1, suit: 'Api', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 8, vuln: 2, text: 'Deal 8 damage. Apply 2 Vulnerable.' },
  { id: 'burning-oil', name: 'Burning Oil', cost: 1, suit: 'Api', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 6, weak: 2, text: 'Deal 6 damage. Apply 2 Weak.' },
  { id: 'hearth-ward', name: 'Hearth Ward', cost: 2, suit: 'Api', rarity: 'uncommon', kind: 'skill', target: 'self', block: 12, heal: 3, text: 'Gain 12 Block. Heal 3 HP.' },

  // ---- UNCOMMON: Cahaya (8) ----
  { id: 'beam-lance', name: 'Beam Lance', cost: 2, suit: 'Cahaya', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 6, beam: 2, text: 'Deal 6 damage, +2 per Light you hold.' },
  { id: 'lighthouse-sweep', name: 'Lighthouse Sweep', cost: 2, suit: 'Cahaya', rarity: 'uncommon', kind: 'attack', target: 'all', dmg: 7, light: 2, text: 'Deal 7 damage to ALL enemies. Gain 2 Light.' },
  { id: 'radiant-ward', name: 'Radiant Ward', cost: 1, suit: 'Cahaya', rarity: 'uncommon', kind: 'skill', target: 'self', block: 8, light: 2, text: 'Gain 8 Block. Gain 2 Light.' },
  { id: 'sunburst', name: 'Sunburst', cost: 2, suit: 'Cahaya', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 10, light: 3, exhaust: true, text: 'Deal 10 damage. Gain 3 Light. Exhaust.' },
  { id: 'guiding-light', name: 'Guiding Light', cost: 1, suit: 'Cahaya', rarity: 'uncommon', kind: 'power', target: 'self', strength: 1, light: 2, text: 'Power: gain 1 Strength and 2 Light.' },
  { id: 'fog-piercer', name: 'Fog Piercer', cost: 1, suit: 'Cahaya', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 7, fogDown: 1, text: 'Deal 7 damage. Reduce Fog by 1.' },
  { id: 'beacon-call', name: 'Beacon Call', cost: 0, suit: 'Cahaya', rarity: 'uncommon', kind: 'skill', target: 'self', light: 3, exhaust: true, text: 'Gain 3 Light. Exhaust.' },
  { id: 'halo-blast', name: 'Halo Blast', cost: 1, suit: 'Cahaya', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 5, hits: 2, text: 'Deal 5 damage twice.' },

  // ---- UNCOMMON: Badai (7) ----
  { id: 'tempest-slash', name: 'Tempest Slash', cost: 2, suit: 'Badai', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 9, draw: 1, text: 'Deal 9 damage. Draw 1 card.' },
  { id: 'whirlpool', name: 'Whirlpool', cost: 2, suit: 'Badai', rarity: 'uncommon', kind: 'attack', target: 'all', dmg: 6, weak: 1, text: 'Deal 6 damage to ALL enemies. Apply 1 Weak to all.' },
  { id: 'storm-surge', name: 'Storm Surge', cost: 1, suit: 'Badai', rarity: 'uncommon', kind: 'skill', target: 'self', energy: 2, exhaust: true, text: 'Gain 2 Energy. Exhaust.' },
  { id: 'breaker-wave', name: 'Breaker Wave', cost: 2, suit: 'Badai', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 12, block: 4, text: 'Deal 12 damage. Gain 4 Block.' },
  { id: 'cyclone-veil', name: 'Cyclone Veil', cost: 1, suit: 'Badai', rarity: 'uncommon', kind: 'skill', target: 'self', block: 10, text: 'Gain 10 Block.' },
  { id: 'thunderclap', name: 'Thunderclap', cost: 2, suit: 'Badai', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 11, vuln: 1, text: 'Deal 11 damage. Apply 1 Vulnerable.' },
  { id: 'riptide', name: 'Riptide', cost: 1, suit: 'Badai', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 4, hits: 2, draw: 1, text: 'Deal 4 damage twice. Draw 1 card.' },

  // ---- UNCOMMON: Kaca (7) ----
  { id: 'prism-beam', name: 'Prism Beam', cost: 2, suit: 'Kaca', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 5, beam: 3, text: 'Deal 5 damage, +3 per Light you hold.' },
  { id: 'shattered-mirror', name: 'Shattered Mirror', cost: 1, suit: 'Kaca', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 4, hits: 3, text: 'Deal 4 damage 3 times.' },
  { id: 'lens-focus', name: 'Lens Focus', cost: 1, suit: 'Kaca', rarity: 'uncommon', kind: 'skill', target: 'self', light: 3, draw: 1, text: 'Gain 3 Light. Draw 1 card.' },
  { id: 'crystal-ward', name: 'Crystal Ward', cost: 2, suit: 'Kaca', rarity: 'uncommon', kind: 'skill', target: 'self', block: 13, text: 'Gain 13 Block.' },
  { id: 'mirror-maze', name: 'Mirror Maze', cost: 1, suit: 'Kaca', rarity: 'uncommon', kind: 'skill', target: 'enemy', block: 7, weak: 2, text: 'Gain 7 Block. Apply 2 Weak.' },
  { id: 'refraction', name: 'Refraction', cost: 0, suit: 'Kaca', rarity: 'uncommon', kind: 'skill', target: 'self', draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.' },
  { id: 'glass-harpoon', name: 'Glass Harpoon', cost: 1, suit: 'Kaca', rarity: 'uncommon', kind: 'attack', target: 'enemy', dmg: 9, text: 'Deal 9 damage.' },

  // ---- RARE: Api (5) ----
  { id: 'inferno-heart', name: 'Inferno Heart', cost: 3, suit: 'Api', rarity: 'rare', kind: 'power', target: 'self', strength: 3, light: 3, text: 'Power: gain 3 Strength and 3 Light.' },
  { id: 'volcano-swing', name: 'Volcano Swing', cost: 3, suit: 'Api', rarity: 'rare', kind: 'attack', target: 'enemy', dmg: 22, text: 'Deal 22 damage.' },
  { id: 'phoenix-flare', name: 'Phoenix Flare', cost: 2, suit: 'Api', rarity: 'rare', kind: 'attack', target: 'enemy', dmg: 12, heal: 6, exhaust: true, text: 'Deal 12 damage. Heal 6 HP. Exhaust.' },
  { id: 'firestorm', name: 'Firestorm', cost: 3, suit: 'Api', rarity: 'rare', kind: 'attack', target: 'all', dmg: 10, weak: 2, text: 'Deal 10 damage to ALL enemies. Apply 2 Weak to all.' },
  { id: 'eternal-ember', name: 'Eternal Ember', cost: 1, suit: 'Api', rarity: 'rare', kind: 'power', target: 'self', strength: 2, light: 2, text: 'Power: gain 2 Strength and 2 Light.' },

  // ---- RARE: Cahaya (5) ----
  { id: 'final-beam', name: 'Final Beam', cost: 3, suit: 'Cahaya', rarity: 'rare', kind: 'attack', target: 'enemy', dmg: 10, beam: 4, text: 'Deal 10 damage, +4 per Light you hold.' },
  { id: 'dawn-of-docks', name: 'Dawn of the Docks', cost: 2, suit: 'Cahaya', rarity: 'rare', kind: 'skill', target: 'self', light: 6, block: 10, exhaust: true, text: 'Gain 6 Light and 10 Block. Exhaust.' },
  { id: 'solar-keeper', name: 'Solar Keeper', cost: 2, suit: 'Cahaya', rarity: 'rare', kind: 'power', target: 'self', strength: 2, light: 4, text: 'Power: gain 2 Strength and 4 Light.' },
  { id: 'blinding-flash', name: 'Blinding Flash', cost: 1, suit: 'Cahaya', rarity: 'rare', kind: 'attack', target: 'all', dmg: 8, weak: 3, text: 'Deal 8 damage to ALL enemies. Apply 3 Weak to all.' },
  { id: 'aurora-lantern', name: 'Aurora Lantern', cost: 1, suit: 'Cahaya', rarity: 'rare', kind: 'skill', target: 'self', draw: 3, light: 2, exhaust: true, text: 'Draw 3 cards. Gain 2 Light. Exhaust.' },

  // ---- RARE: Badai (4) ----
  { id: 'hurricane-eye', name: 'Hurricane Eye', cost: 3, suit: 'Badai', rarity: 'rare', kind: 'attack', target: 'enemy', dmg: 8, hits: 3, text: 'Deal 8 damage 3 times.' },
  { id: 'tsunami-wall', name: 'Tsunami Wall', cost: 2, suit: 'Badai', rarity: 'rare', kind: 'skill', target: 'self', block: 18, draw: 1, text: 'Gain 18 Block. Draw 1 card.' },
  { id: 'storm-sovereign', name: 'Storm Sovereign', cost: 2, suit: 'Badai', rarity: 'rare', kind: 'power', target: 'self', strength: 3, energy: 1, text: 'Power: gain 3 Strength and 1 Energy.' },
  { id: 'maelstrom', name: 'Maelstrom', cost: 3, suit: 'Badai', rarity: 'rare', kind: 'attack', target: 'all', dmg: 14, vuln: 2, text: 'Deal 14 damage to ALL enemies. Apply 2 Vulnerable to all.' },

  // ---- RARE: Kaca (4) ----
  { id: 'perfect-lens', name: 'Perfect Lens', cost: 2, suit: 'Kaca', rarity: 'rare', kind: 'attack', target: 'enemy', dmg: 8, beam: 3, draw: 1, text: 'Deal 8 damage, +3 per Light. Draw 1 card.' },
  { id: 'diamond-prism', name: 'Diamond Prism', cost: 2, suit: 'Kaca', rarity: 'rare', kind: 'skill', target: 'self', block: 12, light: 4, text: 'Gain 12 Block and 4 Light.' },
  { id: 'mirror-of-tides', name: 'Mirror of Tides', cost: 1, suit: 'Kaca', rarity: 'rare', kind: 'skill', target: 'self', draw: 2, energy: 1, exhaust: true, text: 'Draw 2 cards. Gain 1 Energy. Exhaust.' },
  { id: 'glass-cathedral', name: 'Glass Cathedral', cost: 3, suit: 'Kaca', rarity: 'rare', kind: 'skill', target: 'self', block: 20, heal: 5, exhaust: true, text: 'Gain 20 Block. Heal 5 HP. Exhaust.' }
];

MT2._cardIndex = {};
for (var _ci = 0; _ci < MT2.CARDS.length; _ci++) {
  MT2._cardIndex[MT2.CARDS[_ci].id] = MT2.CARDS[_ci];
}

MT2.cardById = function (id) {
  return MT2._cardIndex[id] || null;
};

MT2.cardsByRarity = function (rarity) {
  return MT2.CARDS.filter(function (c) { return c.rarity === rarity; });
};

// Kartu acak berbobot rarity (reward/shop/event). boost menaikkan peluang rare.
MT2.randomCardId = function (rng, boost) {
  var rarity = MT2.util.weightedPick(rng, [
    { item: 'common', weight: 55 },
    { item: 'uncommon', weight: 32 },
    { item: 'rare', weight: 13 + (boost || 0) }
  ]);
  var pool = MT2.cardsByRarity(rarity);
  return MT2.util.pick(rng, pool).id;
};
