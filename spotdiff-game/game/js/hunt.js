// Dua Pasar — hunt state: the healing crack, lamp oil, hints, relocation.
// Finding a difference pulls the twin panels together and narrows the crack;
// a wrong click widens it, burns oil, and one unfound difference jumps to
// another object, so guessing is never free.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});

  function gapFor(crack) {
    return Math.round(DP.lerp(DP.CONFIG.GAP_MIN, DP.CONFIG.GAP_START, DP.clamp(crack, 0, 1)));
  }
  DP.gapForCrack = gapFor;

  DP.createHunt = function (sceneIndex) {
    var scene = DP.buildScene(sceneIndex);
    var total = DP.CONFIG.baseTime(scene.tier);
    return {
      screen: 'hunt',
      scene: scene,
      sceneIndex: scene.index,
      diffs: DP.makeDiffs(scene),
      found: DP.CONFIG.KINDS.map(function () { return false; }),
      foundCount: 0,
      remaining: DP.CONFIG.DIFFS_PER_SCENE,
      mistakes: 0,
      hintsLeft: DP.CONFIG.HINTS_PER_SCENE,
      hintsUsed: 0,
      hint: null, // {x, y, r, t, diffId} — an area, never the exact point
      crack: DP.CONFIG.CRACK_START,
      panelGap: DP.CONFIG.GAP_START,
      oil: 1,
      timeLeft: total,
      timeTotal: total,
      status: 'hunt', // hunt | win | lose
      score: 0,
      message: 'Find 12 differences. Heal the crack.',
      lastEvent: null, // {type, diffId, kind, panel, x, y, at}
      relocatedCount: 0,
      aim: { panel: 0, x: 280, y: 280 },
      elapsed: 0,
      rng: DP.rng(0xC0FFEE ^ (scene.index * 1103515245))
    };
  };

  function refreshDerived(state) {
    state.foundCount = state.found.filter(Boolean).length;
    state.remaining = DP.CONFIG.DIFFS_PER_SCENE - state.foundCount;
    state.panelGap = DP.clamp(
      Math.round(gapFor(state.crack) + Math.max(0, state.crack - 1) * 40),
      DP.CONFIG.GAP_MIN, DP.CONFIG.GAP_MAX);
  }

  DP.huntClick = function (state, panel, x, y) {
    if (!state || state.status !== 'hunt' || state.screen !== 'hunt') {
      return { result: 'ignored' };
    }
    state.aim = { panel: panel, x: x, y: y };
    var hit = null, already = null;
    state.diffs.forEach(function (d) {
      var dx = x - d.x, dy = y - d.y;
      if (Math.sqrt(dx * dx + dy * dy) <= d.r) {
        if (state.found[d.id]) already = d; else if (!hit) hit = d;
      }
    });
    if (hit) {
      state.found[hit.id] = true;
      state.crack = Math.max(0, state.crack - 1 / DP.CONFIG.DIFFS_PER_SCENE);
      state.score += DP.CONFIG.SCORE_HIT + Math.round(state.oil * 20);
      state.message = hit.note + '. ' + (DP.CONFIG.DIFFS_PER_SCENE - state.foundCount - 1) + ' to go.';
      if (state.hint && state.hint.diffId === hit.id) state.hint = null;
      state.lastEvent = { type: 'hit', diffId: hit.id, kind: hit.kind, panel: panel, x: x, y: y, at: state.elapsed };
      refreshDerived(state);
      if (state.remaining === 0) {
        state.status = 'win'; state.screen = 'win'; state.crack = 0; state.panelGap = DP.CONFIG.GAP_MIN;
        state.score += Math.round(state.oil * 300);
        state.message = 'The two markets are one again.';
        state.lastEvent = { type: 'win', diffId: hit.id, kind: hit.kind, panel: panel, x: x, y: y, at: state.elapsed };
      }
      return { result: 'hit', diffId: hit.id, kind: hit.kind };
    }
    if (already) {
      state.message = 'Already found: ' + already.note + '.';
      state.lastEvent = { type: 'already', diffId: already.id, kind: already.kind, panel: panel, x: x, y: y, at: state.elapsed };
      return { result: 'already', diffId: already.id, kind: already.kind };
    }
    // Miss: crack widens, oil burns, one unfound difference relocates.
    state.mistakes++;
    state.crack = Math.min(1.35, state.crack + 0.07);
    state.oil = Math.max(0, state.oil - DP.CONFIG.OIL_MISS_PENALTY);
    state.timeLeft = Math.max(0, state.oil * state.timeTotal);
    state.score = Math.max(0, state.score + DP.CONFIG.SCORE_MISS);
    var unfound = state.diffs.filter(function (d) { return !state.found[d.id]; });
    var moved = null;
    if (unfound.length > 0) {
      var victim = unfound[Math.floor(state.rng() * unfound.length) % unfound.length];
      moved = DP.relocateDiff(state.scene, state.diffs, victim.id, state.rng);
      state.diffs[victim.id] = moved;
      state.relocatedCount++;
      if (state.hint && state.hint.diffId === victim.id) state.hint = null;
    }
    state.message = 'Wrong spot — the crack widens and a difference moved.';
    state.lastEvent = {
      type: 'miss', panel: panel, x: x, y: y, at: state.elapsed,
      relocatedId: moved ? moved.id : null, relocatedKind: moved ? moved.kind : null
    };
    refreshDerived(state);
    if (state.oil <= 0) {
      state.status = 'lose';
      state.message = 'The lamp oil ran out.';
    }
    return { result: 'miss', relocatedId: moved ? moved.id : null };
  };

  DP.huntHint = function (state) {
    if (!state || state.status !== 'hunt' || state.hintsLeft <= 0) return null;
    var unfound = state.diffs.filter(function (d) { return !state.found[d.id]; });
    if (!unfound.length) return null;
    var d = unfound[Math.floor(state.rng() * unfound.length) % unfound.length];
    state.hintsLeft--; state.hintsUsed++;
    state.score = Math.max(0, state.score + DP.CONFIG.SCORE_HINT);
    // Circle centred near — not on — the difference, shrinking over ~4s.
    var ang = state.rng() * Math.PI * 2, off = 24 + state.rng() * 36;
    state.hint = {
      x: Math.round(DP.clamp(d.x + Math.cos(ang) * off, 40, 520)),
      y: Math.round(DP.clamp(d.y + Math.sin(ang) * off, 40, 520)),
      r: 150, t: 0, diffId: d.id
    };
    state.message = 'A hint circle narrows somewhere…';
    state.lastEvent = { type: 'hint', diffId: d.id, kind: d.kind, at: state.elapsed };
    return state.hint;
  };

  DP.huntTick = function (state, dt) {
    if (!state || state.status !== 'hunt') return state;
    dt = DP.clamp(dt || 0, 0, 0.1);
    state.elapsed += dt;
    if (!state.freezeTimer) {
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      state.oil = state.timeTotal > 0 ? state.timeLeft / state.timeTotal : 0;
      if (state.timeLeft <= 0) {
        state.status = 'lose'; state.oil = 0;
        state.message = 'The lamp oil ran out.';
        state.lastEvent = { type: 'lose', at: state.elapsed };
      }
    }
    if (state.hint) {
      state.hint.t += dt;
      state.hint.r = Math.max(46, 150 - state.hint.t * 26); // shrinks, then holds
      if (state.hint.t > 9) state.hint = null;
    }
    return state;
  };

  // Compact HUD summary: counters that must always stay visible.
  DP.huntSummary = function (state) {
    return {
      title: state.scene.title,
      found: state.foundCount,
      remaining: state.remaining,
      total: DP.CONFIG.DIFFS_PER_SCENE,
      hintsLeft: state.hintsLeft,
      mistakes: state.mistakes,
      oil: state.oil,
      clock: DP.formatTime(state.timeLeft),
      crack: state.crack,
      panelGap: state.panelGap,
      score: state.score,
      status: state.status,
      foundKinds: state.diffs.filter(function (d) { return state.found[d.id]; })
        .map(function (d) { return d.kind; })
    };
  };

  // Demo hooks for screenshots: frozen, mid-action, honest states.
  DP.demoState = function (kind) {
    if (kind === 'scenes') {
      var s = DP.createHunt(0);
      s.screen = 'scenes'; s.status = 'hunt'; s.freezeTimer = true;
      s.message = '96 scenes — pick a market.';
      return s;
    }
    if (kind === 'win') {
      var w = DP.createHunt(0);
      w.found = w.found.map(function () { return true; });
      w.crack = 0; w.oil = 0.58; w.timeLeft = w.timeTotal * 0.58;
      w.score = 1540; w.status = 'win'; w.screen = 'win'; w.freezeTimer = true;
      w.message = 'The two markets are one again.';
      refreshDerived(w); w.panelGap = DP.CONFIG.GAP_MIN;
      return w;
    }
    if (kind === 'hard') {
      var h = DP.createHunt(95);
      markFound(h, 3);
      h.oil = 0.42; h.timeLeft = h.timeTotal * 0.42;
      h.score = 320; h.mistakes = 2; h.hintsLeft = 1; h.hintsUsed = 2;
      h.freezeTimer = true;
      h.message = 'Dawn Pier, hardest tier — 9 differences left.';
      return h;
    }
    // Default "hunt": Night Market mid-tier, 5 found, 7 left, hint active.
    var d = DP.createHunt(5);
    markFound(d, 5);
    d.oil = 0.65; d.timeLeft = d.timeTotal * 0.65;
    d.score = 610; d.mistakes = 1; d.hintsLeft = 2; d.hintsUsed = 1;
    d.freezeTimer = true;
    var target = d.diffs.filter(function (x) { return !d.found[x.id]; })[0];
    d.hint = { x: DP.clamp(target.x + 34, 40, 520), y: DP.clamp(target.y - 26, 40, 520), r: 96, t: 2, diffId: target.id };
    d.message = '5 found — 7 differences still hide in the crack.';
    return d;
  };

  function markFound(state, n) {
    for (var i = 0; i < n; i++) state.found[i] = true;
    state.crack = Math.max(0, 1 - n / DP.CONFIG.DIFFS_PER_SCENE);
    refreshDerived(state);
  }
})();
