// Dua Pasar — deterministic scene generation.
// Layout of the 96 scenes: index = setting * 12 + tier.
//   setting = floor(index / 12)  (0..7, the eight places)
//   tier    = index % 12         (0..11, difficulty rises inside each place)
// Scene 95 (Dawn Pier, tier 11) is therefore the hardest scene in the game.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});
  var LABELS = ['3', '7', '12', 'A', 'K', '5', '9', 'B', '21', '4', '8', 'M', '6', '11', 'R', '2'];

  DP.sceneMeta = function (index) {
    var i = DP.clamp(index | 0, 0, DP.CONFIG.SCENE_COUNT - 1);
    var setting = Math.floor(i / 12);
    var tier = i % 12;
    return {
      index: i,
      setting: setting,
      settingName: DP.CONFIG.SETTINGS[setting],
      tier: tier,
      title: DP.CONFIG.SETTINGS[setting] + ' ' + ('0' + (tier + 1)).slice(-2),
      difficulty: tier / 11
    };
  };
  DP.ALL_SCENES_META = [];
  for (var m = 0; m < DP.CONFIG.SCENE_COUNT; m++) DP.ALL_SCENES_META.push(DP.sceneMeta(m));

  DP.buildScene = function (index) {
    var meta = DP.sceneMeta(index);
    var r = DP.rng(0x9E3779B9 ^ (meta.index * 2654435761));
    var tier = meta.tier;
    var count = 40 + tier; // 40 items at tier 0 -> 51 at tier 11 (denser = harder)

    // Grid-jitter placement: one item per shuffled cell, so nothing stacks.
    var cols = 8, rows = 7;
    var cells = [];
    for (var gy = 0; gy < rows; gy++)
      for (var gx = 0; gx < cols; gx++) cells.push({ gx: gx, gy: gy });
    cells = DP.shuffle(r, cells).slice(0, count);
    // Back rows first so the renderer can paint in array order.
    cells.sort(function (a, b) { return a.gy - b.gy || a.gx - b.gx; });

    var pool = DP.shuffle(r, DP.objectsForSetting(meta.setting));
    var items = cells.map(function (cell, i) {
      var depth = cell.gy / (rows - 1); // 0 = far skyline, 1 = front row
      var obj = pool[i % pool.length];
      return {
        uid: i,
        objId: obj.id,
        x: Math.round(42 + cell.gx * 68 + (r() * 28 - 14)),
        y: Math.round(52 + cell.gy * 72 + (r() * 24 - 12)),
        s: Math.round(DP.lerp(36, 78, depth) * (0.85 + r() * 0.35)),
        rot: Math.round((r() * 0.36 - 0.18) * 100) / 100,
        flip: r() < 0.5,
        hueShift: DP.randi(r, -18, 18),
        pattern: DP.randi(r, 0, 3),
        count: DP.randi(r, 1, 5),
        label: DP.pick(r, LABELS),
        dir: r() < 0.5 ? -1 : 1,
        shadow: DP.randi(r, 0, 2),
        expr: DP.randi(r, 0, 2)
      };
    });

    // Backdrop palette per place, deepening slightly with tier, so the
    // renderer can paint sky/ground/silhouette without inventing colours.
    var SKY = [262, 205, 150, 222, 32, 24, 140, 28];
    var backdrop = {
      skyHue: SKY[meta.setting],
      groundHue: (SKY[meta.setting] + 70) % 360,
      darkness: Math.round((0.25 + tier * 0.03) * 100) / 100,
      silhouette: ['roofs', 'masts', 'terraces', 'arches', 'awnings', 'beams', 'canopy', 'piles'][meta.setting]
    };

    return {
      backdrop: backdrop,
      index: meta.index,
      setting: meta.setting,
      settingName: meta.settingName,
      tier: tier,
      title: meta.title,
      difficulty: meta.difficulty,
      seed: meta.index,
      items: items
    };
  };
})();
