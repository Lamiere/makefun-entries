// Dua Pasar — twin-market spot-the-difference. Shared constants + seeded RNG.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});

  DP.CONFIG = {
    PANEL_W: 560,
    PANEL_H: 560,
    SCENE_COUNT: 96,
    DIFFS_PER_SCENE: 12,
    OBJECT_COUNT: 144,
    SETTINGS: [
      'Night Market', 'Harbour', 'Rice Terraces', 'Station',
      'Coffee Stall', 'Workshop', 'City Park', 'Dawn Pier'
    ],
    KINDS: [
      'missing', 'extra', 'color', 'size', 'mirror', 'rotate',
      'count', 'pattern', 'label', 'shadow', 'shift', 'direction'
    ],
    KIND_LABELS: {
      missing: 'Missing', extra: 'Extra', color: 'Colour', size: 'Size',
      mirror: 'Mirrored', rotate: 'Rotated', count: 'Count',
      pattern: 'Pattern', label: 'Label', shadow: 'Shadow',
      shift: 'Shifted', direction: 'Direction'
    },
    HINTS_PER_SCENE: 3,
    // Seconds of lamp oil by tier (0..11). Higher tier = tighter clock.
    TIME_BY_TIER: [300, 290, 280, 270, 260, 250, 240, 230, 220, 210, 200, 190],
    GAP_START: 64,      // px between panels at crack = 1
    GAP_MIN: 10,        // px when the crack has healed
    GAP_MAX: 92,        // px after repeated mistakes
    CRACK_START: 1,
    OIL_MISS_PENALTY: 0.035,
    SCORE_HIT: 100,
    SCORE_MISS: -25,
    SCORE_HINT: -40
  };
  DP.CONFIG.baseTime = function (tier) {
    var t = DP.CONFIG.TIME_BY_TIER;
    return t[Math.max(0, Math.min(t.length - 1, tier | 0))];
  };

  // mulberry32: small deterministic PRNG. Same seed -> same scene, forever.
  DP.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  DP.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
  DP.lerp = function (a, b, t) { return a + (b - a) * t; };
  // Integer in [lo, hi] inclusive, drawn from rng function r.
  DP.randi = function (r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); };
  DP.pick = function (r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; };
  // "3:07" style clock for the lamp-oil readout.
  DP.formatTime = function (seconds) {
    var s = Math.max(0, Math.ceil(seconds));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  };
  DP.CONFIG.OIL_WARN = 0.25; // below this the lamp flickers / HUD warns
  DP.shuffle = function (r, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
})();
