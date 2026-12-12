// Mercusuar Terakhir II — pengelolaan tumpukan kartu dalam combat.
var MT2 = window.MT2 || (window.MT2 = {});

MT2.Deck = {
  // Bangun draw pile dari deck master run, lalu acak.
  buildDrawPile: function (state, rng) {
    state.drawPile = state.deck.slice();
    MT2.util.shuffle(state.drawPile, rng || state._rng);
    state.discardPile = [];
    state.exhaustPile = [];
    state.hand = [];
    return state.drawPile;
  },

  // Ambil n kartu ke tangan; discard diacak ulang bila draw pile habis.
  draw: function (state, n) {
    var drawn = 0;
    for (var i = 0; i < n; i++) {
      if (state.hand.length >= 10) break;
      if (!state.drawPile.length) {
        if (!state.discardPile.length) break;
        state.drawPile = state.discardPile;
        state.discardPile = [];
        MT2.util.shuffle(state.drawPile, state._rng);
        MT2.log(state, 'Discard pile reshuffled into the draw pile.');
      }
      state.hand.push(state.drawPile.pop());
      drawn++;
    }
    return drawn;
  },

  discardHand: function (state) {
    while (state.hand.length) state.discardPile.push(state.hand.pop());
  },

  addToDeck: function (state, id) {
    if (MT2.cardById(id)) state.deck.push(id);
    return state.deck.length;
  },

  // Ringkasan jumlah tiap tumpukan untuk HUD.
  counts: function (state) {
    return {
      deck: state.deck.length,
      hand: state.hand.length,
      draw: state.drawPile.length,
      discard: state.discardPile.length,
      exhaust: state.exhaustPile.length
    };
  },

  removeFromDeck: function (state, id) {
    var i = state.deck.indexOf(id);
    if (i >= 0) state.deck.splice(i, 1);
    return i >= 0;
  }
};

// Log combat bersama (maks ~8 baris terakhir yang disimpan).
MT2.log = function (state, text) {
  if (!state.log) state.log = [];
  state.log.push(text);
  while (state.log.length > 8) state.log.shift();
};
