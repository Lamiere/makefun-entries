// Dua Pasar — object catalogue: 36 drawable shapes x 4 honest variants = 144.
// Each variant has a unique name, its own hue/accent pair, and the settings
// where it belongs. The renderer draws by `shape`; hue/accent colour it.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});

  // [shape, display name, base hue, settings it fits]
  // Settings: 0 Night Market, 1 Harbour, 2 Rice Terraces, 3 Station,
  //           4 Coffee Stall, 5 Workshop, 6 City Park, 7 Dawn Pier
  var SHAPES = [
    ['lantern', 'Lantern', 18, [0, 4, 6, 7]],
    ['stall', 'Stall', 28, [0, 4, 1]],
    ['umbrella', 'Umbrella', 350, [0, 6, 2, 4]],
    ['crate', 'Crate', 32, [0, 1, 3, 5, 7]],
    ['barrel', 'Barrel', 24, [1, 5, 7, 0]],
    ['fish', 'Fish', 200, [1, 7, 0]],
    ['boat', 'Boat', 210, [1, 7, 2]],
    ['train', 'Train', 220, [3, 1]],
    ['cup', 'Cup', 40, [4, 0, 3]],
    ['kettle', 'Kettle', 210, [4, 0, 5]],
    ['wheel', 'Wheel', 260, [5, 3, 6]],
    ['gear', 'Gear', 45, [5, 3]],
    ['tree', 'Tree', 130, [6, 2, 0]],
    ['flower', 'Flower', 320, [6, 2, 0, 4]],
    ['bench', 'Bench', 30, [6, 3, 7]],
    ['lamp', 'Lamp', 48, [0, 3, 6, 7, 5]],
    ['kite', 'Kite', 280, [6, 2, 7]],
    ['basket', 'Basket', 36, [0, 2, 4, 1]],
    ['jar', 'Jar', 160, [0, 4, 5]],
    ['sign', 'Sign', 190, [0, 3, 4, 1, 5]],
    ['clock', 'Clock', 50, [3, 6, 0, 5]],
    ['bird', 'Bird', 205, [6, 2, 7, 1]],
    ['cat', 'Cat', 30, [0, 4, 6, 3]],
    ['flag', 'Flag', 355, [1, 3, 7, 6]],
    ['bridge', 'Bridge', 150, [2, 1, 6]],
    ['house', 'House', 20, [2, 6, 7]],
    ['mountain', 'Mountain', 170, [2, 7, 1]],
    ['sun', 'Sun', 46, [2, 7, 6]],
    ['moon', 'Moon', 52, [0, 7, 6]],
    ['star', 'Star', 50, [0, 7, 1]],
    ['drum', 'Drum', 10, [0, 6, 4, 5]],
    ['guitar', 'Guitar', 32, [0, 4, 6]],
    ['hat', 'Hat', 270, [0, 4, 6, 3, 5]],
    ['bottle', 'Bottle', 150, [4, 0, 5]],
    ['bicycle', 'Bicycle', 200, [3, 6, 0, 5]],
    ['anchor', 'Anchor', 215, [1, 7]]
  ];

  // Four variants per shape: name prefix + hue rotation + accent offset.
  var VARIANTS = [
    { prefix: 'Crimson', dh: 0, da: 45 },
    { prefix: 'Amber', dh: 42, da: -60 },
    { prefix: 'Teal', dh: 150, da: 70 },
    { prefix: 'Indigo', dh: 225, da: -120 }
  ];

  DP.SHAPES = SHAPES.map(function (s) { return s[0]; });
  DP.OBJECTS = [];
  SHAPES.forEach(function (s, si) {
    VARIANTS.forEach(function (v, vi) {
      var hue = ((s[2] + v.dh) % 360 + 360) % 360;
      DP.OBJECTS.push({
        id: si * VARIANTS.length + vi,
        name: v.prefix + ' ' + s[1],
        shape: s[0],
        variant: vi,
        hue: hue,
        accent: ((hue + v.da) % 360 + 360) % 360,
        settings: s[3].slice()
      });
    });
  });

  DP.objectById = function (id) {
    return DP.OBJECTS[((id % DP.OBJECTS.length) + DP.OBJECTS.length) % DP.OBJECTS.length];
  };
  // Objects that belong in a setting (used by scene generation), cached.
  var settingCache = {};
  DP.objectsForSetting = function (setting) {
    if (!settingCache[setting]) {
      settingCache[setting] = DP.OBJECTS.filter(function (o) {
        return o.settings.indexOf(setting) >= 0;
      });
    }
    return settingCache[setting];
  };
  DP.SETTING_OBJECT_COUNTS = DP.CONFIG.SETTINGS.map(function (_, i) {
    return DP.objectsForSetting(i).length;
  });
})();
