// Mercusuar Terakhir II — pointer and keyboard routing.
// The renderer rebuilds MT2.UI.zones every frame; this module only
// hit-tests them (topmost last) and forwards actions to the game.
(function () {
  'use strict';
  var MT2 = window.MT2 = window.MT2 || {};
  var existing = MT2.UI || {};

  function clickSound(action) {
    if (!MT2.Audio) return;
    if (action.type === 'playCard') MT2.Audio.play('draw');
    else if (action.type === 'endTurn') MT2.Audio.play('fog');
    else if (action.type === 'buy') MT2.Audio.play('coin');
    else if (action.type === 'rest' && action.choice === 'heal') MT2.Audio.play('heal');
    else if (action.type === 'start' || action.type === 'restart') MT2.Audio.play('light');
    else MT2.Audio.play('click');
  }

  MT2.UI = {
    zones: existing.zones || [],
    hover: existing.hover || { x: -1, y: -1 },

    setHover: function (x, y) {
      MT2.UI.hover.x = x;
      MT2.UI.hover.y = y;
    },

    clearHover: function () {
      MT2.UI.hover.x = -1;
      MT2.UI.hover.y = -1;
    },

    // Topmost zone containing the point, or null. Zones are pushed in
    // draw order, so the last match is the one visually on top.
    zoneAt: function (x, y) {
      var zones = MT2.UI.zones || [];
      for (var i = zones.length - 1; i >= 0; i--) {
        var z = zones[i];
        if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
      }
      return null;
    },

    // Lets the main loop switch the canvas cursor over clickable zones.
    cursorAt: function (x, y) {
      return MT2.UI.zoneAt(x, y) ? 'pointer' : 'default';
    },

    handleClick: function (x, y, state, game) {
      var target = game || MT2.Game;
      if (!target || !target.dispatch) return null;
      if (MT2.Audio && MT2.Audio.ensure) MT2.Audio.ensure();
      var found = MT2.UI.zoneAt(x, y);
      if (!found) return null;
      clickSound(found.action);
      target.dispatch(found.action);
      return found.action;
    },

    // 1–9 play hand cards (or pick event/reward choices), E ends the
    // turn, M toggles the map, R restarts, Enter/Space confirms.
    handleKey: function (key, state, game) {
      var target = game || MT2.Game;
      if (!target || !target.dispatch || !state) return null;
      var k = String(key || '').toLowerCase();
      var action = null;
      if (/^[1-9]$/.test(k)) {
        var idx = parseInt(k, 10) - 1;
        if (state.screen === 'combat' && idx < (state.hand || []).length) {
          action = { type: 'playCard', idx: idx };
        } else if (state.screen === 'event' && state.event &&
            idx < (state.event.choices || []).length) {
          action = { type: 'event', idx: idx };
        } else if (state.screen === 'reward' && state.reward &&
            idx < (state.reward.cards || []).length) {
          action = { type: 'chooseReward', idx: idx };
        }
      } else if (k === 'e' || k === ' ') {
        if (state.screen === 'combat') action = { type: 'endTurn' };
        else if (state.screen === 'title') action = { type: 'start' };
        else if (state.screen === 'victory' || state.screen === 'defeat') action = { type: 'restart' };
      } else if (k === 'enter') {
        if (state.screen === 'title') action = { type: 'start' };
        else if (state.screen === 'victory' || state.screen === 'defeat') action = { type: 'restart' };
        else if (state.screen === 'shop' || state.screen === 'map') action = { type: 'continue' };
      } else if (k === 'm') {
        if (state.screen !== 'title') action = { type: 'toggleMap' };
      } else if (k === 'r') {
        action = { type: 'restart' };
      } else if (k === 's' && state.screen === 'reward') {
        action = { type: 'chooseReward', idx: -1 };
      }
      if (!action) return null;
      if (MT2.Audio && MT2.Audio.ensure) MT2.Audio.ensure();
      clickSound(action);
      target.dispatch(action);
      return action;
    }
  };
})();
