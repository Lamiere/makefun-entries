/* Dua Dermaga — the 12 differences.
 * Every scene hides exactly one difference of each kind, each on its own
 * item, so a full hunt teaches all twelve ways the twin harbour can lie.
 * Changes are chunky at tier 1 and finer at tier 12, but always fair:
 * a whole object, a clear colourway, a readable label.
 */
(function (global) {
  'use strict';
  var DD = global.DD;

  var ALT_LABELS = { '12': '17', '7': '1', '25': '28', '3': '8', '18': '13',
                     '9': '6', '30': '36', '5': '2', 'IKAN': 'UDANG',
                     'GARAM': 'GULA', 'KOPI': 'TEH', 'BERAS': 'JAGUNG',
                     'TEH': 'KOPI', 'SAGU': 'UBI', 'KELAPA': 'PINANG',
                     'LADA': 'PALA' };

  function shuffled(rand, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function hitCircle(item) {
    return {
      x: item.x, y: item.y,
      r: DD.clamp(Math.max(item.w, item.h) * 0.62, 46, 86)
    };
  }

  // Build the diff of one kind aimed at one item (or an empty slot for extra).
  DD.makeDiff = function (scene, kind, item, rand) {
    var t = (scene.tier - 1) / (DD.CONFIG.TIERS - 1);
    var diff = { uid: 'df-' + kind, kind: kind, itemUid: item ? item.uid : null };
    switch (kind) {
      case 'missing':
        break;
      case 'color': {
        var step = t > 0.66 ? 1 : (1 + Math.floor(rand() * 3));
        diff.toVariant = (item.variant + step) % DD.CONFIG.VARIANTS;
        break;
      }
      case 'size':
        diff.factor = (rand() < 0.5 ? 1 : -1) * (0.4 - 0.2 * t);
        break;
      case 'mirror':
        break;
      case 'rotate':
        diff.deg = (rand() < 0.5 ? -1 : 1) * Math.round(20 - 11 * t);
        break;
      case 'count': {
        var delta = (1 + Math.floor(rand() * 2)) * (rand() < 0.5 ? -1 : 1);
        diff.toPips = DD.clamp(item.pips + delta, 1, 6);
        if (diff.toPips === item.pips) diff.toPips = item.pips === 6 ? 4 : item.pips + 2;
        break;
      }
      case 'pattern':
        diff.toPattern = (item.pattern + 1 + Math.floor(rand() * 3)) % 4;
        break;
      case 'label':
        diff.toLabel = ALT_LABELS[item.label] || '99';
        break;
      case 'shadow':
        break;
      case 'shift': {
        var dist = 32 - 16 * t;
        var ang = rand() * Math.PI * 2;
        diff.dx = Math.round(Math.cos(ang) * dist);
        diff.dy = Math.round(Math.sin(ang) * dist * 0.6);
        break;
      }
      case 'direction':
        break;
      case 'extra': {
        var empty = scene.slots.filter(function (s) { return !s.occupied; });
        var slot = empty[Math.floor(rand() * empty.length)];
        var pool = DD.SHAPES_BY_ROW[slot.row];
        var shape = pool[Math.floor(rand() * pool.length)];
        var variant = Math.floor(rand() * DD.CONFIG.VARIANTS);
        var obj = DD.objectFor(shape.id, variant);
        var w = Math.min(slot.maxW, slot.maxH * shape.aspect);
        var h = w / shape.aspect;
        if (h > slot.maxH) { h = slot.maxH; w = h * shape.aspect; }
        diff.extraItem = {
          uid: 'it-extra', slotId: slot.id, shape: shape.id, variant: variant,
          hue: obj.hue, accentHue: obj.accentHue, row: slot.row,
          x: slot.x, y: slot.y, w: Math.round(w), h: Math.round(h),
          flip: false, face: rand() < 0.5 ? -1 : 1, rot: 0,
          pattern: Math.floor(rand() * 4), pips: 1 + Math.floor(rand() * 6),
          label: '7', shadow: 1, hidden: false
        };
        diff.itemUid = 'it-extra';
        item = diff.extraItem;
        break;
      }
    }
    var c = hitCircle(item);
    diff.x = c.x; diff.y = c.y; diff.r = c.r;
    if (kind === 'shift') { diff.x += diff.dx / 2; diff.y += diff.dy / 2; }
    return diff;
  };

  DD.makeDiffs = function (scene) {
    var rand = DD.rng((scene.seed ^ 0x51AB3) >>> 0);
    var targets = shuffled(rand, scene.items);
    var diffs = [];
    var ti = 0;
    DD.DIFF_KINDS.forEach(function (kind) {
      if (kind.id === 'extra') {
        diffs.push(DD.makeDiff(scene, 'extra', null, rand));
      } else {
        diffs.push(DD.makeDiff(scene, kind.id, targets[ti++], rand));
      }
    });
    return diffs;
  };

  // Move a diff to a fresh item (the wave after a wrong click). The kind
  // stays; 'extra' simply reappears in another empty slot.
  DD.retargetDiff = function (scene, diff, takenUids, rand) {
    if (diff.kind === 'extra') return DD.makeDiff(scene, 'extra', null, rand);
    var free = scene.items.filter(function (it) {
      return takenUids.indexOf(it.uid) === -1;
    });
    if (!free.length) return diff;
    var item = free[Math.floor(rand() * free.length)];
    var moved = DD.makeDiff(scene, diff.kind, item, rand);
    moved.uid = diff.uid;
    return moved;
  };

  function cloneItem(item) {
    var c = {};
    for (var k in item) c[k] = item[k];
    return c;
  }

  // Right-panel items: the scene with all twelve lies applied.
  DD.rightItems = function (scene, diffs) {
    var byUid = {};
    var items = scene.items.map(function (item) {
      var c = cloneItem(item);
      byUid[c.uid] = c;
      return c;
    });
    diffs.forEach(function (diff) {
      if (diff.kind === 'extra') { items.push(cloneItem(diff.extraItem)); return; }
      var item = byUid[diff.itemUid];
      if (!item) return;
      switch (diff.kind) {
        case 'missing': item.hidden = true; break;
        case 'color': {
          var obj = DD.objectFor(item.shape, diff.toVariant);
          item.variant = diff.toVariant;
          item.hue = obj.hue; item.accentHue = obj.accentHue;
          break;
        }
        case 'size':
          item.w = Math.round(item.w * (1 + diff.factor));
          item.h = Math.round(item.h * (1 + diff.factor));
          break;
        case 'mirror': item.flip = !item.flip; break;
        case 'rotate': item.rot = diff.deg; break;
        case 'count': item.pips = diff.toPips; break;
        case 'pattern': item.pattern = diff.toPattern; break;
        case 'label': item.label = diff.toLabel; break;
        case 'shadow': item.shadow = -item.shadow; break;
        case 'shift': item.x += diff.dx; item.y += diff.dy; break;
        case 'direction': item.face = -item.face; break;
      }
    });
    return items;
  };

  DD.verifyDiffs = function (scene, diffs) {
    if (diffs.length !== DD.CONFIG.DIFFS_PER_SCENE) return false;
    var kinds = {};
    var targets = {};
    for (var i = 0; i < diffs.length; i++) {
      if (kinds[diffs[i].kind]) return false;
      kinds[diffs[i].kind] = true;
      if (targets[diffs[i].itemUid]) return false;
      targets[diffs[i].itemUid] = true;
    }
    return Object.keys(kinds).length === 12;
  };
})(typeof window !== 'undefined' ? window : globalThis);
