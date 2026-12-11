// Mercusuar Terakhir — combat: Cahaya, Kabut, Arus (chain suit), intent
(function () {
  'use strict';
  window.MT = window.MT || {};

  MT.spawnEnemy = function (defId, hpOverride) {
    var def = MT.enemyById(defId);
    var idx = MT.randInt(0, def.patterns.length - 1);
    var hp = hpOverride || def.hp;
    return {
      defId: def.id, name: def.name, icon: def.icon,
      hp: hp, maxHp: def.hp, block: 0, strength: 0, weak: 0, vuln: 0,
      patternIdx: idx,
      intent: def.patterns[idx],
      nextIntent: def.patterns[(idx + 1) % def.patterns.length],
      revealed: false, boss: def.boss, elite: def.elite
    };
  };

  function actPool(act, eliteWanted) {
    return MT.enemies.filter(function (e) {
      return e.act === act && !e.boss && e.elite === eliteWanted;
    });
  }

  MT.startCombat = function (nodeType) {
    var s = MT.state;
    s.currentNodeType = nodeType;
    s.screen = 'combat';
    s.turn = 1;
    s.fog = 0;
    s.light = MT.clamp((MT.hasRelic('lensa_cadangan') ? 2 : 0) + (s.pendingLight || 0), 0, MT.config.maxLight);
    s.pendingLight = 0;
    s.energy = s.maxEnergy + (MT.hasRelic('sumbu_baja') ? 1 : 0);
    s.player.block = MT.hasRelic('jangkar_kecil') ? 6 : 0;
    s.player.strength = MT.hasRelic('sarung_besi') ? 1 : 0;
    s.player.weak = 0; s.player.vuln = 0;
    s.lastSuit = null; s.chain = 0; s.chainBonusText = '';
    s.selectedCard = null;
    s.fogShieldUsed = false;
    s.kacaHealedThisTurn = false;
    s.deck = MT.shuffle(s.masterDeck);
    s.hand = []; s.discard = []; s.exhaustPile = [];
    // Susun musuh
    s.enemies = [];
    if (nodeType === 'boss') {
      var boss = MT.enemies.filter(function (e) { return e.act === s.act && e.boss; })[0];
      s.enemies.push(MT.spawnEnemy(boss.id));
    } else if (nodeType === 'elite') {
      var elite = MT.pick(actPool(s.act, true));
      s.enemies.push(MT.spawnEnemy(elite.id));
      if (s.act >= 2) s.enemies.push(MT.spawnEnemy(MT.pick(actPool(s.act, false)).id));
    } else {
      var count = s.row <= 1 ? MT.randInt(1, 2) : MT.randInt(2, 3);
      for (var i = 0; i < count; i++) {
        s.enemies.push(MT.spawnEnemy(MT.pick(actPool(s.act, false)).id));
      }
    }
    MT.drawCards(MT.config.handSize + (MT.hasRelic('buku_catatan') ? 1 : 0));
    s.message = nodeType === 'boss' ? 'BOSS! Jaga lampumu tetap menyala.' :
      nodeType === 'elite' ? 'Elite menghadang jalanmu!' : 'Sesuatu bergerak di kabut…';
    MT.log('Combat dimulai: ' + s.enemies.map(function (e) { return e.name; }).join(', ') + '.');
    MT.sound('click');
    MT.refresh();
  };

  function aliveEnemies() {
    return MT.state.enemies.filter(function (e) { return e.hp > 0; });
  }

  function damageEnemy(enemy, amount) {
    var s = MT.state;
    var dealt = amount;
    if (enemy.vuln > 0) dealt = Math.floor(dealt * 1.5);
    var blocked = Math.min(enemy.block, dealt);
    enemy.block -= blocked;
    dealt -= blocked;
    enemy.hp = Math.max(0, enemy.hp - dealt);
    s.stats.damageDealt += dealt;
    if (enemy.hp <= 0 && !enemy.countedDead) {
      enemy.countedDead = true;
      s.stats.kills++;
      MT.log(enemy.icon + ' ' + enemy.name + ' tumbang!');
    }
    return dealt;
  }

  function checkCombatEnd() {
    var s = MT.state;
    if (aliveEnemies().length > 0) return false;
    // Menang
    if (MT.hasRelic('termos_kopi')) {
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 4);
      MT.log('☕ Termos Kopi: +4 HP.');
    }
    s.hand = []; s.selectedCard = null;
    if (s.currentNodeType === 'boss' && s.act >= 3) {
      s.screen = 'victory';
      s.message = 'Lampunya menyala lagi. Pantai ini selamat.';
      MT.sound('win');
      MT.refresh();
      return true;
    }
    var base = s.currentNodeType === 'boss' ? MT.randInt(55, 70)
      : s.currentNodeType === 'elite' ? MT.randInt(30, 45) : MT.randInt(12, 22);
    if (MT.hasRelic('koin_kapal')) base = Math.round(base * 1.25);
    var boost = s.currentNodeType === 'boss' ? 0.25 : s.currentNodeType === 'elite' ? 0.15 : 0;
    var cards = [];
    while (cards.length < 3) {
      var id = MT.randomCardId(boost);
      if (cards.indexOf(id) < 0) cards.push(id);
    }
    s.reward = {
      cards: cards, gold: base,
      relicId: (s.currentNodeType === 'elite' || s.currentNodeType === 'boss') ? MT.randomRelicId() : null
    };
    s.gold += base;
    s.screen = 'reward';
    s.message = 'Menang! +' + base + ' emas. Pilih 1 kartu.';
    MT.sound('win');
    MT.refresh();
    return true;
  }

  MT.selectCard = function (i) {
    var s = MT.state;
    if (s.screen !== 'combat') return;
    s.selectedCard = (s.selectedCard === i) ? null : i;
    MT.sound('click');
    MT.refresh();
  };

  MT.playCard = function (handIndex, targetIndex) {
    var s = MT.state;
    if (s.screen !== 'combat') return;
    var cardId = s.hand[handIndex];
    if (!cardId) return;
    var card = MT.cardById(cardId);
    if (card.cost > s.energy) {
      s.message = 'Energi tidak cukup untuk ' + card.name + ' (butuh ' + card.cost + ').';
      MT.refresh();
      return;
    }
    // Tentukan target
    var targets = [];
    if (card.target === 'enemy') {
      var t = s.enemies[targetIndex];
      if (!t || t.hp <= 0) {
        var alive = aliveEnemies();
        if (alive.length === 1) t = alive[0];
        else { s.selectedCard = handIndex; s.message = 'Pilih musuh target untuk ' + card.name + '.'; MT.refresh(); return; }
      }
      targets = [t];
    } else if (card.target === 'all') {
      targets = aliveEnemies();
    }
    s.energy -= card.cost;
    s.hand.splice(handIndex, 1);
    s.selectedCard = null;
    s.stats.cardsPlayed++;
    var fx = card.fx || {};
    // --- Arus: chain suit berurutan ---
    if (s.lastSuit === card.suit) s.chain++;
    else { s.lastSuit = card.suit; s.chain = 1; }
    var chainBonus = 0, chainDraw = 0;
    if (s.chain >= 2) {
      if (card.type === 'Serangan') { chainBonus = 2; s.chainBonusText = '≋ ARUS ' + card.suit + ' x' + s.chain + ': +2 damage!'; }
      else { chainDraw = 1; s.chainBonusText = '≋ ARUS ' + card.suit + ' x' + s.chain + ': tarik 1 kartu!'; }
      MT.log(s.chainBonusText);
      MT.sound('chain');
    } else {
      s.chainBonusText = '';
    }
    // --- Efek ke diri ---
    if (fx.light) { s.light = MT.clamp(s.light + fx.light, 0, MT.config.maxLight); MT.sound('light'); }
    if (fx.block) { s.player.block += fx.block; MT.sound('block'); }
    if (fx.heal) s.player.hp = Math.min(s.player.maxHp, s.player.hp + fx.heal);
    if (fx.energy) s.energy += fx.energy;
    if (fx.strength) s.player.strength += fx.strength;
    if (card.suit === 'Kaca' && MT.hasRelic('cangkir_kaca') && !s.kacaHealedThisTurn) {
      s.kacaHealedThisTurn = true;
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 1);
      MT.log('◇ Cangkir Kaca: +1 HP.');
    }
    // --- Damage ---
    if (fx.dmg && targets.length) {
      var beamBonus = fx.beam ? fx.beam * (s.light + (MT.hasRelic('prisma_tajam') ? 1 : 0)) : 0;
      var perHit = fx.dmg + s.player.strength + beamBonus;
      if (s.player.weak > 0) perHit = Math.floor(perHit * 0.75);
      var hits = fx.hits || 1;
      targets.forEach(function (enemy) {
        for (var h = 0; h < hits; h++) {
          if (enemy.hp <= 0) break;
          var amt = perHit + (h === 0 ? chainBonus : 0);
          var dealt = damageEnemy(enemy, amt);
          if (MT.effects && MT.effects.burst) MT.effects.burst(0.5, 0.4, '-' + dealt, '#ffd94d');
        }
        if (enemy.hp > 0) {
          if (fx.weak) enemy.weak += fx.weak;
          if (fx.vuln) enemy.vuln += fx.vuln;
        }
      });
      MT.sound('hit');
      MT.log(card.name + ' mengenai ' + targets.map(function (e) { return e.name; }).join(', ') + '.');
    } else {
      MT.sound('play');
      MT.log('Mainkan ' + card.name + '.');
    }
    if (fx.draw) MT.drawCards(fx.draw);
    if (chainDraw) MT.drawCards(chainDraw);
    if (fx.selfDmg) s.player.hp = Math.max(0, s.player.hp - fx.selfDmg);
    if (fx.exhaust) s.exhaustPile.push(cardId); else s.discard.push(cardId);
    if (checkCombatEnd()) return;
    if (s.player.hp <= 0) { MT.defeat(); return; }
    MT.refresh();
  };

  MT.revealIntent = function (enemyIndex) {
    var s = MT.state;
    var enemy = s.enemies[enemyIndex];
    if (!enemy || enemy.hp <= 0 || enemy.revealed) return;
    if (s.light < 1) { s.message = 'Butuh 1 Cahaya untuk mengintip intent berikutnya.'; MT.refresh(); return; }
    s.light -= 1;
    enemy.revealed = true;
    s.message = '🔦 Intent berikutnya ' + enemy.name + ': ' + enemy.nextIntent.label;
    MT.log('🔦 Mengintip: ' + enemy.name + ' berikutnya → ' + enemy.nextIntent.label);
    MT.sound('light');
    MT.refresh();
  };

  function enemyAct(enemy) {
    var s = MT.state;
    var intent = enemy.intent;
    if (intent.type === 'attack') {
      var amt = intent.value + enemy.strength + s.fog;
      if (enemy.weak > 0) amt = Math.floor(amt * 0.75);
      if (s.player.vuln > 0) amt = Math.floor(amt * 1.5);
      var blocked = Math.min(s.player.block, amt);
      s.player.block -= blocked;
      var dealt = amt - blocked;
      s.player.hp = Math.max(0, s.player.hp - dealt);
      MT.log(enemy.icon + ' ' + enemy.name + ' menyerang ' + amt + ' (' + blocked + ' diblok, -' + dealt + ' HP).');
      if (dealt > 0) MT.sound('hurt');
    } else if (intent.type === 'block') {
      enemy.block += intent.value;
      MT.log(enemy.icon + ' ' + enemy.name + ' +' + intent.value + ' Block.');
    } else if (intent.type === 'buff') {
      enemy.strength += intent.value;
      MT.log(enemy.icon + ' ' + enemy.name + ' +' + intent.value + ' Kekuatan.');
    } else if (intent.type === 'debuff') {
      s.player.weak += intent.value;
      MT.log(enemy.icon + ' ' + enemy.name + ' membuatmu Lemah ' + intent.value + '.');
    } else if (intent.type === 'summon') {
      if (aliveEnemies().length < 4) {
        var minionId = s.act === 1 ? 'nelayan_hanyut' : s.act === 2 ? 'bayang_tangga' : 'ngengat_raksasa';
        s.enemies.push(MT.spawnEnemy(minionId));
        MT.log(enemy.icon + ' ' + enemy.name + ' memanggil bantuan!');
      } else {
        MT.log(enemy.icon + ' ' + enemy.name + ' mencoba memanggil, tapi kabut sudah penuh.');
      }
    }
    // Maju ke intent berikutnya
    var def = MT.enemyById(enemy.defId);
    enemy.patternIdx = (enemy.patternIdx + 1) % def.patterns.length;
    enemy.intent = def.patterns[enemy.patternIdx];
    enemy.nextIntent = def.patterns[(enemy.patternIdx + 1) % def.patterns.length];
    enemy.revealed = false;
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
  }

  MT.endTurn = function () {
    var s = MT.state;
    if (s.screen !== 'combat') return;
    s.stats.turns++;
    // Kabut naik bila lampu padam
    if (s.light <= 0) {
      if (MT.hasRelic('penangkal_kabut') && !s.fogShieldUsed) {
        s.fogShieldUsed = true;
        MT.log('≋ Penangkal Kabut mencegah Kabut naik!');
        s.message = 'Penangkal Kabut menahan kabut — kali ini saja.';
      } else {
        s.fog++;
        MT.log('🌫 Lampu padam! Kabut naik ke ' + s.fog + ' (serangan musuh + ' + s.fog + ').');
        s.message = '🌫 Kabut naik ke ' + s.fog + '! Nyalakan cahaya sebelum akhir turn.';
      }
    }
    s.discard = s.discard.concat(s.hand);
    s.hand = [];
    s.selectedCard = null;
    aliveEnemies().slice().forEach(function (enemy) {
      if (s.player.hp > 0 && enemy.hp > 0) enemyAct(enemy);
    });
    if (s.player.hp <= 0) { MT.defeat(); return; }
    if (s.player.weak > 0) s.player.weak--;
    if (s.player.vuln > 0) s.player.vuln--;
    // Turn pemain baru
    s.turn++;
    s.energy = s.maxEnergy;
    s.player.block = 0;
    s.lastSuit = null; s.chain = 0; s.chainBonusText = '';
    s.kacaHealedThisTurn = false;
    MT.drawCards(MT.config.handSize);
    MT.sound('click');
    MT.refresh();
  };

  MT.defeat = function () {
    var s = MT.state;
    s.screen = 'defeat';
    s.message = 'Lampunya padam. Kabut menelan pantai…';
    MT.sound('hurt');
    MT.refresh();
  };
})();
