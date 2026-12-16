/* Dua Dermaga — deterministic scene builder.
 * 144 scenes = 12 settings x 12 tiers. Each scene fills 18-25 of 26 big
 * slots (sky / back / deck / water rows) with row-appropriate shapes, so
 * every panel reads as one harbour picture, not a grid of icons. The same
 * seed always builds the same scene, on both panels and every run.
 */
(function (global) {
  'use strict';
  var DD = global.DD;

  // Slot template in panel space (560x640): [row, centreX, centreY, maxW, maxH]
  var SLOT_ROWS = [
    ['sky',   84,  104, [66, 172, 280, 388, 494], 96],
    ['back',  224, 152, [50, 142, 234, 326, 418, 510], 88],
    ['deck',  398, 152, [44, 122, 200, 278, 356, 434, 512], 76],
    ['water', 552, 118, [42, 108, 174, 240, 306, 372, 438, 508], 64]
  ];

  DD.SLOTS = [];
  SLOT_ROWS.forEach(function (row) {
    row[3].forEach(function (x, i) {
      DD.SLOTS.push({
        id: row[0] + '-' + i, row: row[0],
        x: x, y: row[1], maxW: row[4], maxH: row[2]
      });
    });
  });

  var LABELS = ['12', '7', '25', '3', '18', '9', '30', '5',
                'IKAN', 'GARAM', 'KOPI', 'BERAS', 'TEH', 'SAGU', 'KELAPA', 'LADA'];

  DD.sceneMeta = function (index) {
    var setting = Math.floor(index / DD.CONFIG.TIERS);
    var tier = (index % DD.CONFIG.TIERS) + 1;
    return {
      index: index,
      setting: setting,
      tier: tier,
      name: DD.SETTINGS[setting].label + ' ' + (tier < 10 ? '0' : '') + tier
    };
  };

  DD.ALL_SCENES_META = [];
  for (var i = 0; i < DD.CONFIG.SCENES; i++) DD.ALL_SCENES_META.push(DD.sceneMeta(i));

  function shuffled(rand, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  DD.buildScene = function (index) {
    var meta = DD.sceneMeta(index);
    var seed = (0x9E3779B9 ^ Math.imul(index + 1, 2654435761)) >>> 0;
    var rand = DD.rng(seed);
    var t = (meta.tier - 1) / (DD.CONFIG.TIERS - 1); // difficulty 0..1

    var count = Math.min(25,
      DD.CONFIG.MIN_ITEMS + Math.round(t * 4) + Math.floor(rand() * 5));
    var chosen = shuffled(rand, DD.SLOTS).slice(0, count);
    // The tide must have something to lift and something to drown: guarantee
    // at least two water slots and two deck slots in every scene.
    ['water', 'deck'].forEach(function (row) {
      var have = chosen.filter(function (s) { return s.row === row; }).length;
      var pool = shuffled(rand, DD.SLOTS.filter(function (s) {
        return s.row === row && chosen.indexOf(s) === -1;
      }));
      while (have < 2 && pool.length) {
        var swapOut = chosen.findIndex(function (s) {
          return s.row !== 'water' && s.row !== 'deck';
        });
        if (swapOut === -1) break;
        chosen[swapOut] = pool.pop();
        have++;
      }
    });
    var chosenIds = {};
    chosen.forEach(function (s) { chosenIds[s.id] = true; });

    // One shape per slot, no repeats within a row until the row pool runs out.
    var usedByRow = { sky: [], back: [], deck: [], water: [] };
    var items = chosen.map(function (slot, n) {
      var pool = DD.SHAPES_BY_ROW[slot.row].filter(function (s) {
        return usedByRow[slot.row].indexOf(s.id) === -1;
      });
      if (!pool.length) pool = DD.SHAPES_BY_ROW[slot.row];
      var shape = pool[Math.floor(rand() * pool.length)];
      usedByRow[slot.row].push(shape.id);

      var variant = Math.floor(rand() * DD.CONFIG.VARIANTS);
      var obj = DD.objectFor(shape.id, variant);
      var scale = 0.9 + rand() * 0.14;
      var w = Math.min(slot.maxW, slot.maxH * shape.aspect) * scale;
      var h = w / shape.aspect;
      if (h > slot.maxH) { h = slot.maxH * scale; w = h * shape.aspect; }

      return {
        uid: 'it' + n,
        slotId: slot.id,
        shape: shape.id,
        variant: variant,
        hue: obj.hue,
        accentHue: obj.accentHue,
        row: slot.row,
        x: slot.x + (rand() - 0.5) * 10,
        y: slot.y + (rand() - 0.5) * 8,
        w: Math.round(w),
        h: Math.round(h),
        flip: false,
        face: rand() < 0.5 ? -1 : 1,
        rot: 0,
        pattern: Math.floor(rand() * 4),
        pips: 1 + Math.floor(rand() * 6),
        label: LABELS[Math.floor(rand() * LABELS.length)],
        shadow: rand() < 0.5 ? -1 : 1,
        hidden: false
      };
    });

    var stars = [];
    for (var s = 0; s < 26; s++) {
      stars.push({ x: rand() * DD.CONFIG.PANEL_W, y: rand() * 190, r: 0.8 + rand() * 1.6 });
    }

    return {
      index: index,
      setting: meta.setting,
      tier: meta.tier,
      name: meta.name,
      seed: seed,
      backdrop: {
        sunX: 90 + rand() * 380,
        stars: stars,
        lightSag: 26 + rand() * 22,
        hillSeed: Math.floor(rand() * 100000)
      },
      slots: DD.SLOTS.map(function (slot) {
        return { id: slot.id, row: slot.row, x: slot.x, y: slot.y,
                 maxW: slot.maxW, maxH: slot.maxH,
                 occupied: !!chosenIds[slot.id] };
      }),
      items: items
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
