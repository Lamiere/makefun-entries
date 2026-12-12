// Mercusuar Terakhir II — mesin combat.
// CAHAYA: Light >= 3 mengungkap nextIntent; kartu Beam = damage per Light;
// akhiri giliran dengan 0 Light -> Fog +1 dan semua musuh +1 Strength.
// ARUS: suit sama berurutan menaikkan combo; combo >= 2 memberi +2
// damage (attack) / +2 Block (skill).
var MT2 = window.MT2 || (window.MT2 = {});

function fxBurst(x, y, color, n) {
  if (typeof MT2.FX !== 'undefined' && MT2.FX && MT2.FX.burst) {
    try { MT2.FX.burst(x, y, color, n); } catch (e) { /* efek opsional */ }
  }
}
function sfx(name) {
  if (typeof MT2.Audio !== 'undefined' && MT2.Audio && MT2.Audio.play) {
    try { MT2.Audio.play(name); } catch (e) { /* audio opsional */ }
  }
}
function hasRelic(state, id) { return state.relics.indexOf(id) >= 0; }

MT2.Combat = {
  aliveEnemies: function (state) {
    return state.enemies.filter(function (e) { return e.hp > 0; });
  },

  start: function (state, enemyDefIds, rng) {
    if (rng) state._rng = rng;
    var r = state._rng || Math.random;
    var p = state.player;

    state.enemies = enemyDefIds.map(function (defId) {
      var def = MT2.enemyById(defId);
      var hp = def.hp;
      if (state._combatKind === 'elite' && !def.boss) hp = Math.round(hp * 1.4);
      var offset = MT2.util.randInt(r, 0, def.intents.length - 1);
      return {
        defId: def.id,
        name: (state._combatKind === 'elite' && !def.boss ? 'Elite ' : '') + def.name,
        hp: hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0,
        intent: def.intents[offset % def.intents.length],
        nextIntent: def.intents[(offset + 1) % def.intents.length],
        intentIdx: offset,
        boss: !!def.boss, shape: def.shape, hue: def.hue
      };
    });

    p.block = hasRelic(state, 'glass-shield') ? 8 : 0;
    p.maxEnergy = MT2.CONFIG.energyMax;
    p.energy = p.maxEnergy + (hasRelic(state, 'storm-battery') ? 1 : 0);
    p.light = 2 + (hasRelic(state, 'oil-flask') ? 2 : 0);
    p.fog = 0;
    p.strength = hasRelic(state, 'ember-heart') ? 1 : 0;
    state.turn = 1;
    state.combo = { suit: null, count: 0, best: state.combo ? state.combo.best : 0 };
    state.targetIdx = 0;
    state.reward = null;
    state.log = [];
    MT2.Deck.buildDrawPile(state, r);
    MT2.Deck.draw(state, MT2.CONFIG.handSize + (hasRelic(state, 'spare-wick') ? 1 : 0));
    state.screen = 'combat';
    state.message = state.enemies.map(function (e) { return e.name; }).join(' + ') +
      ' climb toward the lamp!';
    MT2.log(state, 'Turn 1 — keep the light above zero.');
    sfx('combat');
    return state;
  },

  // Target musuh hidup saat ini (state.targetIdx, digeser bila target mati).
  target: function (state) {
    var alive = MT2.Combat.aliveEnemies(state);
    if (!alive.length) return null;
    var idx = MT2.util.clamp(state.targetIdx || 0, 0, state.enemies.length - 1);
    if (state.enemies[idx] && state.enemies[idx].hp > 0) return state.enemies[idx];
    state.targetIdx = state.enemies.indexOf(alive[0]);
    return alive[0];
  },

  damageEnemy: function (state, enemy, amount) {
    if (!enemy || enemy.hp <= 0 || amount <= 0) return 0;
    var dmg = amount;
    if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
    var blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    dmg -= blocked;
    enemy.hp = Math.max(0, enemy.hp - dmg);
    state.stats.damageDealt += dmg;
    fxBurst(880, 380, '#ffd94d', 10);
    if (enemy.hp <= 0) {
      MT2.log(state, enemy.name + ' dissolves into fog.');
      sfx('kill');
    }
    return dmg;
  },

  playCard: function (state, handIdx) {
    if (state.screen !== 'combat') return false;
    var id = state.hand[handIdx];
    var card = MT2.cardById(id);
    if (!card) return false;
    var p = state.player;
    if (p.energy < card.cost) {
      state.message = 'Not enough energy for ' + card.name + '.';
      sfx('deny');
      return false;
    }
    p.energy -= card.cost;
    state.hand.splice(handIdx, 1);
    state.stats.cardsPlayed++;

    // ARUS: rantai suit yang sama.
    if (state.combo.suit === card.suit) state.combo.count++;
    else { state.combo.suit = card.suit; state.combo.count = 1; }
    if (state.combo.count > state.combo.best) state.combo.best = state.combo.count;
    var comboBonus = state.combo.count >= MT2.CONFIG.comboBonusAt
      ? MT2.CONFIG.comboBonus : 0;
    if (comboBonus) {
      MT2.log(state, 'Current x' + state.combo.count + ' (' + card.suit +
        ') — +' + comboBonus + (card.kind === 'attack' ? ' damage.' : ' Block.'));
    }

    // Efek diri dulu supaya Beam memakai Light terbaru.
    if (card.light) p.light = Math.min(MT2.CONFIG.lightMax, p.light + card.light);
    if (card.suit === 'Cahaya' && hasRelic(state, 'prism-eye')) {
      p.light = Math.min(MT2.CONFIG.lightMax, p.light + 1);
    }
    if (card.fogDown) p.fog = Math.max(0, p.fog - card.fogDown);
    if (card.energy) p.energy += card.energy;
    if (card.heal) p.hp = Math.min(p.maxHp, p.hp + card.heal);
    if (card.strength) p.strength += card.strength;
    if (card.block) p.block += card.block + (card.kind === 'skill' ? comboBonus : 0);

    // Target serangan / debuff.
    var targets = [];
    if (card.target === 'all') targets = MT2.Combat.aliveEnemies(state);
    else if (card.target === 'enemy') {
      var t = MT2.Combat.target(state);
      if (t) targets = [t];
    }
    if (card.weak) targets.forEach(function (e) { e.weak += card.weak; });
    if (card.vuln) targets.forEach(function (e) { e.vuln += card.vuln; });

    if (card.dmg) {
      var perHit = card.dmg + p.strength +
        (card.kind === 'attack' ? comboBonus : 0) +
        (hasRelic(state, 'keeper-glove') ? 1 : 0) +
        (card.beam ? card.beam * p.light : 0);
      var hits = card.hits || 1;
      targets.forEach(function (e) {
        for (var h = 0; h < hits; h++) MT2.Combat.damageEnemy(state, e, perHit);
      });
      sfx(card.beam ? 'beam' : 'hit');
      MT2.log(state, card.name + ' hits for ' + perHit +
        (hits > 1 ? ' x' + hits : '') + '.');
    } else {
      sfx(card.kind === 'power' ? 'power' : 'card');
      MT2.log(state, 'Played ' + card.name + '.');
    }

    if (card.draw) MT2.Deck.draw(state, card.draw);

    if (card.exhaust || card.kind === 'power') state.exhaustPile.push(id);
    else state.discardPile.push(id);

    MT2.Combat.target(state); // rapikan targetIdx bila target mati
    MT2.Combat.checkEnd(state);
    return true;
  },

  endTurn: function (state) {
    if (state.screen !== 'combat') return false;
    var p = state.player;
    MT2.Deck.discardHand(state);
    state.stats.turnsTotal++;

    // Musuh menjalankan intent.
    MT2.Combat.aliveEnemies(state).forEach(function (e) {
      e.block = 0; // block lama hangus saat giliran musuh mulai
      var it = e.intent;
      if (it.kind === 'attack') {
        var dmg = it.value + e.strength;
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        var blocked = Math.min(p.block, dmg);
        p.block -= blocked;
        dmg -= blocked;
        p.hp = Math.max(0, p.hp - dmg);
        MT2.log(state, e.name + ' attacks for ' + (it.value + e.strength) +
          (blocked ? ' (' + blocked + ' blocked)' : '') + '.');
        fxBurst(300, 420, '#ff7a59', 8);
        sfx('hurt');
      } else if (it.kind === 'block') {
        e.block += it.value;
        MT2.log(state, e.name + ' braces (+' + it.value + ' Block).');
      } else if (it.kind === 'buff') {
        e.strength += it.value;
        MT2.log(state, e.name + ' grows stronger (+' + it.value + ' Strength).');
      } else if (it.kind === 'debuff') {
        p.light = Math.max(0, p.light - it.value);
        if (it.value >= 3) p.fog += 1;
        MT2.log(state, e.name + ' dims the lamp (-' + it.value + ' Light).');
        sfx('dim');
      }
      if (e.weak > 0) e.weak--;
      if (e.vuln > 0) e.vuln--;
      // Intent bergeser; nextIntent = pola berikutnya.
      var def = MT2.enemyById(e.defId);
      e.intentIdx = (e.intentIdx + 1) % def.intents.length;
      e.intent = def.intents[e.intentIdx];
      e.nextIntent = def.intents[(e.intentIdx + 1) % def.intents.length];
    });

    if (p.hp <= 0) {
      state.screen = 'defeat';
      state.message = 'The last light goes out.';
      sfx('defeat');
      return true;
    }

    // Fog menebal bila giliran berakhir tanpa cahaya.
    if (p.light <= 0) {
      p.fog += 1;
      if (!hasRelic(state, 'fog-compass')) {
        MT2.Combat.aliveEnemies(state).forEach(function (e) { e.strength += 1; });
        MT2.log(state, 'Darkness! Fog thickens — enemies +1 Strength.');
      } else {
        MT2.log(state, 'Darkness, but the Fog Compass holds the mist back.');
      }
      sfx('fog');
    }

    // Giliran pemain berikutnya.
    state.turn++;
    p.block = hasRelic(state, 'anchor-charm') ? Math.floor(p.block / 2) : 0;
    p.energy = p.maxEnergy;
    if (hasRelic(state, 'tide-pearl')) p.hp = Math.min(p.maxHp, p.hp + 2);
    state.combo.suit = null;
    state.combo.count = 0;
    MT2.Deck.draw(state, MT2.CONFIG.handSize);
    state.message = 'Turn ' + state.turn + ' — Light ' + p.light + ', Fog ' + p.fog + '.';
    return true;
  },

  // nextIntent hanya terbaca bila Light cukup (Prism Eye menurunkan ambang).
  intentRevealed: function (state) {
    var need = hasRelic(state, 'prism-eye') ? 2 : MT2.CONFIG.lightRevealAt;
    return state.player.light >= need;
  },

  // Total damage serangan musuh giliran ini (untuk peringatan HUD).
  incomingDamage: function (state) {
    var total = 0;
    MT2.Combat.aliveEnemies(state).forEach(function (e) {
      if (e.intent.kind === 'attack') {
        var dmg = e.intent.value + e.strength;
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        total += dmg;
      }
    });
    return total;
  },

  checkEnd: function (state) {
    if (state.screen !== 'combat') return false;
    if (state.player.hp <= 0) {
      state.screen = 'defeat';
      state.message = 'The last light goes out.';
      sfx('defeat');
      return true;
    }
    if (MT2.Combat.aliveEnemies(state).length > 0) return false;

    // Menang combat -> reward.
    var r = state._rng || Math.random;
    var kind = state._combatKind || 'combat';
    state.stats.combatsWon++;
    if (kind === 'elite') state.stats.elitesWon++;
    if (hasRelic(state, 'salt-charm')) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
    }
    var gold = kind === 'boss' ? MT2.util.randInt(r, 70, 95)
      : kind === 'elite' ? MT2.util.randInt(r, 40, 60)
      : MT2.util.randInt(r, 18, 32);
    if (hasRelic(state, 'gull-feather')) gold = Math.round(gold * 1.25);

    var boost = kind === 'boss' ? 25 : kind === 'elite' ? 15 : 0;
    var cards = [];
    var guard = 0;
    while (cards.length < 3 && guard++ < 40) {
      var cid = MT2.randomCardId(r, boost);
      if (cards.indexOf(cid) < 0) cards.push(cid);
    }
    var relicId = null;
    if (kind === 'elite' || kind === 'boss') {
      var pool = MT2.RELICS.filter(function (x) {
        return state.relics.indexOf(x.id) < 0;
      });
      if (pool.length) relicId = MT2.util.pick(r, pool).id;
    }
    state.reward = { cards: cards, gold: gold, relicId: relicId };
    state.screen = 'reward';
    state.message = kind === 'boss' ? 'The boss dissolves. The stairs are clear.'
      : 'Combat won. Choose a card.';
    MT2.log(state, 'Victory! +' + gold + ' gold.');
    sfx('reward');
    fxBurst(640, 360, '#ffd94d', 24);
    return true;
  }
};
