/* Dua Dermaga — run state: which screen, which scene, what is finished.
 * Stars reward a clean hunt: 3 for no mistakes, 2 for a few, 1 for a win
 * with the harbour thoroughly splashed.
 */
(function (global) {
  'use strict';
  var DD = global.DD;

  DD.Run = {
    create: function () {
      var run = {
        screen: 'hunt',
        sceneIndex: 0,
        hunt: null,
        completed: {},
        stars: {},
        totalScore: 0,
        hoverScene: -1,
        _recorded: {}
      };
      DD.Run.startScene(run, 0);
      return run;
    },

    startScene: function (run, index) {
      run.sceneIndex = DD.clamp(index, 0, DD.CONFIG.SCENES - 1);
      run.hunt = DD.Hunt.create(run.sceneIndex);
      run.screen = 'hunt';
      return run.hunt;
    },

    toScenes: function (run) {
      run.screen = 'scenes';
    },

    nextScene: function (run) {
      var next = (run.sceneIndex + 1) % DD.CONFIG.SCENES;
      return DD.Run.startScene(run, next);
    },

    restart: function (run) {
      return DD.Run.startScene(run, run.sceneIndex);
    },

    tick: function (run, dt) {
      if (run.screen !== 'hunt' || !run.hunt) return;
      var was = run.hunt.status;
      DD.Hunt.tick(run.hunt, dt);
      if (was === 'playing' && run.hunt.status === 'win') DD.Run._record(run);
    },

    _record: function (run) {
      var key = run.sceneIndex + ':' + run.hunt.scene.seed;
      if (run._recorded[key] === run.hunt) return;
      run._recorded[key] = run.hunt;
      run.completed[run.sceneIndex] = true;
      var stars = run.hunt.mistakes === 0 ? 3 : (run.hunt.mistakes <= 3 ? 2 : 1);
      if (!run.stars[run.sceneIndex] || stars > run.stars[run.sceneIndex]) {
        run.stars[run.sceneIndex] = stars;
      }
      run.totalScore += run.hunt.score;
    },

    completedCount: function (run) {
      return Object.keys(run.completed).length;
    },

    // Screenshot/demo hooks: ?demo=hunt|scenes|hard|win
    applyDemo: function (run, name) {
      if (name === 'scenes') {
        run.completed = { 0: true, 1: true, 2: true, 12: true, 24: true, 60: true };
        run.stars = { 0: 3, 1: 2, 2: 3, 12: 2, 24: 1, 60: 2 };
        DD.Run.toScenes(run);
      } else if (name === 'hard') {
        DD.Run.startScene(run, DD.CONFIG.SCENES - 1); // Lighthouse 12
        DD.Hunt.forceFound(run.hunt, 3);
        run.hunt.sun = 0.55;
        run.hunt.timeLeft = Math.round(run.hunt.timeTotal * 0.45);
        run.hunt.message = 'Tier 12 — the lies are finer here.';
      } else if (name === 'win') {
        DD.Run.startScene(run, 5);
        DD.Hunt.forceFound(run.hunt, 12);
        run.hunt.sun = 1;
        run.hunt.timeLeft = 74;
        run.hunt.score += 148; // time bonus, as a real win would add
        run.hunt.message = 'The tide is full and the harbours match.';
        DD.Run._record(run);
      } else { // hunt (cover): mid-hunt, tide half risen
        DD.Run.startScene(run, 5); // Dawn Pier 06
        DD.Hunt.forceFound(run.hunt, 6);
        run.hunt.sun = 0.42;
        run.hunt.timeLeft = Math.round(run.hunt.timeTotal * 0.58);
        run.hunt.message = 'Found — the tide rises. 6 to go.';
      }
      return run;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
