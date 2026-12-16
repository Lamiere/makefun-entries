/* Dua Dermaga — one hunt: the rising tide is the score made visible.
 * Each find lifts the water one step in both harbours; each wrong click
 * sends a wave that carries one unfound difference to a different object.
 * The sun is the clock: when it is fully up, the hunt is over.
 */
(function (global) {
  'use strict';
  var DD = global.DD;

  function now() { return Date.now(); }

  DD.Hunt = {
    create: function (sceneIndex) {
      var scene = DD.buildScene(sceneIndex);
      var t = (scene.tier - 1) / (DD.CONFIG.TIERS - 1);
      var total = Math.round(
        DD.CONFIG.TIME_EASY + (DD.CONFIG.TIME_HARD - DD.CONFIG.TIME_EASY) * t);
      return {
        scene: scene,
        diffs: DD.makeDiffs(scene),
        found: DD.DIFF_KINDS.map(function () { return false; }),
        foundCount: 0,
        tide: 0,
        timeLeft: total,
        timeTotal: total,
        sun: 0,
        hintsLeft: DD.CONFIG.HINTS_PER_SCENE,
        hint: null,
        mistakes: 0,
        score: 0,
        status: 'playing',
        message: 'Find the 12 differences before the sun is up.',
        waveAt: 0,
        relocatedCount: 0,
        lastFound: null,
        version: 1,
        rand: DD.rng((scene.seed ^ 0x77C1) >>> 0),
        _rightCache: null,
        _rightVersion: 0
      };
    },

    remaining: function (state) {
      return DD.CONFIG.DIFFS_PER_SCENE - state.foundCount;
    },

    // panel: 'left'|'right'; x/y in panel space.
    click: function (state, panel, x, y) {
      if (state.status !== 'playing') return { result: 'ignored', diff: null };
      var best = null, bestDist = Infinity;
      state.diffs.forEach(function (diff, i) {
        if (state.found[i]) return;
        var dx = x - diff.x, dy = y - diff.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= diff.r && d < bestDist) { best = i; bestDist = d; }
      });

      if (best !== null) {
        state.found[best] = true;
        state.foundCount++;
        state.tide = state.foundCount / DD.CONFIG.DIFFS_PER_SCENE;
        state.score += DD.CONFIG.FIND_SCORE;
        state.lastFound = { x: state.diffs[best].x, y: state.diffs[best].y, at: now() };
        if (state.hint && state.hint.diffUid === state.diffs[best].uid) state.hint = null;
        if (state.foundCount >= DD.CONFIG.DIFFS_PER_SCENE) {
          state.status = 'win';
          state.score += Math.round(state.timeLeft) * 2;
          state.message = 'The tide is full and the harbours match.';
        } else {
          state.message = 'Found — the tide rises. ' +
            DD.Hunt.remaining(state) + ' to go.';
        }
        state.version++;
        return { result: 'hit', diff: state.diffs[best] };
      }

      // Wrong click: a wave sweeps the harbour and one difference moves.
      state.mistakes++;
      state.waveAt = now();
      state.timeLeft = Math.max(0, state.timeLeft - DD.CONFIG.MISS_TIME_PENALTY);
      state.score = Math.max(0, state.score - DD.CONFIG.MISS_SCORE_PENALTY);
      var unfound = [];
      state.diffs.forEach(function (diff, i) { if (!state.found[i]) unfound.push(i); });
      if (unfound.length > 1) {
        var pick = unfound[Math.floor(state.rand() * unfound.length)];
        var taken = state.diffs.map(function (d) { return d.itemUid; });
        state.diffs[pick] = DD.retargetDiff(state.scene, state.diffs[pick], taken, state.rand);
        state.relocatedCount++;
        if (state.hint && state.hint.diffUid === state.diffs[pick].uid) state.hint = null;
      }
      state.message = 'Wrong — a wave moves one difference.';
      if (state.timeLeft <= 0) DD.Hunt._lose(state);
      state.version++;
      return { result: 'miss', diff: null };
    },

    hint: function (state) {
      if (state.status !== 'playing' || state.hintsLeft <= 0) return null;
      var unfound = [];
      state.diffs.forEach(function (diff, i) { if (!state.found[i]) unfound.push(diff); });
      if (!unfound.length) return null;
      // Prefer a difference the gulls have not circled before.
      state.hintedUids = state.hintedUids || [];
      var fresh = unfound.filter(function (d) {
        return state.hintedUids.indexOf(d.uid) === -1;
      });
      var pool = fresh.length ? fresh : unfound;
      var diff = pool[Math.floor(state.rand() * pool.length)];
      state.hintedUids.push(diff.uid);
      state.hintsLeft--;
      state.hint = {
        diffUid: diff.uid, x: diff.x, y: diff.y,
        r: DD.CONFIG.HINT_RADIUS_START, startedAt: now()
      };
      state.message = 'The gulls circle somewhere worth a look.';
      state.version++;
      return diff;
    },

    hintRadius: function (state, at) {
      if (!state.hint) return 0;
      var age = ((at || now()) - state.hint.startedAt) / 1000;
      var k = DD.clamp(age / DD.CONFIG.HINT_SECONDS, 0, 1);
      return DD.CONFIG.HINT_RADIUS_START +
        (DD.CONFIG.HINT_RADIUS_END - DD.CONFIG.HINT_RADIUS_START) * k;
    },

    tick: function (state, dt) {
      if (state.status !== 'playing') return;
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      state.sun = 1 - state.timeLeft / state.timeTotal;
      if (state.hint &&
          now() - state.hint.startedAt > DD.CONFIG.HINT_SECONDS * 1000 + 1200) {
        state.hint = null;
      }
      if (state.timeLeft <= 0) DD.Hunt._lose(state);
    },

    _lose: function (state) {
      state.status = 'lose';
      state.sun = 1;
      state.message = 'The sun is up — ' + DD.Hunt.remaining(state) +
        ' differences stayed hidden.';
      state.version++;
    },

    // Demo/test helper: mark the first n diffs found without scoring noise.
    forceFound: function (state, n) {
      for (var i = 0; i < n && i < state.diffs.length; i++) {
        if (!state.found[i]) { state.found[i] = true; state.foundCount++; }
      }
      state.tide = state.foundCount / DD.CONFIG.DIFFS_PER_SCENE;
      state.score = state.foundCount * DD.CONFIG.FIND_SCORE;
      if (state.foundCount >= DD.CONFIG.DIFFS_PER_SCENE) state.status = 'win';
      state.version++;
    }
  };

  DD.panelItems = function (state, side) {
    if (side === 'left') return state.scene.items;
    if (state._rightVersion !== state.version || !state._rightCache) {
      state._rightCache = DD.rightItems(state.scene, state.diffs);
      state._rightVersion = state.version;
    }
    return state._rightCache;
  };
})(typeof window !== 'undefined' ? window : globalThis);
