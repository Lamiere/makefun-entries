// Dua Pasar — progress persistence. All 96 scenes are open from the start
// (judges and players roam freely); completion and stars are remembered.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});
  var KEY = 'dua-pasar-progress-v1';

  DP.starsFor = function (state) {
    if (!state || state.status !== 'win') return 0;
    if (state.mistakes === 0 && state.hintsUsed === 0) return 3;
    if (state.mistakes <= 2 && state.hintsUsed <= 1) return 2;
    return 1;
  };

  DP.Run = {
    unlocked: DP.CONFIG.SCENE_COUNT, // every scene open, no gating
    completed: {},
    stars: {},
    totalFound: 0,
    bestScore: 0,

    load: function () {
      try {
        var raw = window.localStorage && window.localStorage.getItem(KEY);
        if (raw) {
          var data = JSON.parse(raw);
          this.completed = data.completed || {};
          this.stars = data.stars || {};
          this.totalFound = data.totalFound || 0;
          this.bestScore = data.bestScore || 0;
        }
      } catch (e) { /* storage unavailable: play without saving */ }
      return this;
    },
    save: function () {
      try {
        if (window.localStorage) {
          window.localStorage.setItem(KEY, JSON.stringify({
            completed: this.completed, stars: this.stars,
            totalFound: this.totalFound, bestScore: this.bestScore
          }));
        }
      } catch (e) { /* ignore */ }
      return this;
    },
    recordWin: function (sceneIndex, stars, score) {
      var first = !this.completed[sceneIndex];
      this.completed[sceneIndex] = true;
      this.stars[sceneIndex] = Math.max(this.stars[sceneIndex] || 0, stars || 0);
      if (first) this.totalFound += DP.CONFIG.DIFFS_PER_SCENE;
      if (score) this.bestScore = Math.max(this.bestScore, score);
      this.save();
      return { first: first, stars: this.stars[sceneIndex] };
    },
    isCompleted: function (sceneIndex) { return !!this.completed[sceneIndex]; },
    reset: function () {
      this.completed = {}; this.stars = {}; this.totalFound = 0; this.bestScore = 0;
      return this.save();
    },
    completedCount: function () { return Object.keys(this.completed).length; },
    starCount: function () {
      var self = this;
      return Object.keys(this.stars).reduce(function (a, k) { return a + self.stars[k]; }, 0);
    }
  };
})();
