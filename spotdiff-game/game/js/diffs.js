// Dua Pasar — the 12 differences per scene: exactly one of each kind, so
// 96 scenes x 12 = 1,152 differences, every kind present in every scene.
// Mutations are stored on the diff (diff.mut) so rightItems() is pure and
// a relocated difference is just a fresh diff of the same kind.
(function () {
  'use strict';
  var DP = (window.DP = window.DP || {});
  var LABELS = ['3', '7', '12', 'A', 'K', '5', '9', 'B', '21', '4', '8', 'M', '6', '11', 'R', '2', '10', 'S'];

  function cloneItem(it) {
    var o = {}; for (var k in it) o[k] = it[k]; return o;
  }
  DP.cloneItem = cloneItem;

  function radiusFor(item) { return Math.max(34, Math.round(item.s * 0.66)); }

  // Pick n items spread across the panel (greedy max-min distance).
  function spreadTargets(r, items, n, excludeUids) {
    var pool = DP.shuffle(r, items.filter(function (it) {
      return !excludeUids || excludeUids.indexOf(it.uid) < 0;
    }));
    var chosen = [];
    var thresholds = [128, 112, 96, 80, 64, 0];
    for (var t = 0; t < thresholds.length && chosen.length < n; t++) {
      for (var i = 0; i < pool.length && chosen.length < n; i++) {
        var it = pool[i];
        if (chosen.indexOf(it) >= 0) continue;
        var ok = true;
        for (var j = 0; j < chosen.length; j++) {
          var dx = it.x - chosen[j].x, dy = it.y - chosen[j].y;
          if (Math.sqrt(dx * dx + dy * dy) < thresholds[t]) { ok = false; break; }
        }
        if (ok) chosen.push(it);
      }
    }
    return chosen;
  }

  // A brand-new item for the "extra" difference, placed in a clear spot.
  function makeExtraItem(scene, r, uid) {
    var best = null, bestScore = -1;
    for (var x = 56; x <= 504; x += 44) {
      for (var y = 56; y <= 504; y += 44) {
        var minD = 1e9;
        scene.items.forEach(function (it) {
          var dx = x - it.x, dy = y - it.y;
          minD = Math.min(minD, Math.sqrt(dx * dx + dy * dy));
        });
        var score = minD + r() * 36;
        if (score > bestScore) { bestScore = score; best = { x: x, y: y }; }
      }
    }
    var obj = DP.pick(r, DP.objectsForSetting(scene.setting));
    return {
      uid: uid, objId: obj.id,
      x: best.x + DP.randi(r, -8, 8), y: best.y + DP.randi(r, -8, 8),
      s: DP.randi(r, 48, 68), rot: Math.round((r() * 0.3 - 0.15) * 100) / 100,
      flip: r() < 0.5, hueShift: DP.randi(r, -12, 12),
      pattern: DP.randi(r, 0, 3), count: DP.randi(r, 1, 4),
      label: DP.pick(r, LABELS), dir: r() < 0.5 ? -1 : 1,
      shadow: DP.randi(r, 0, 2), expr: DP.randi(r, 0, 2)
    };
  }

  // Mutation parameters for one kind on one item; subtler at high tiers.
  function mutationFor(scene, r, kind, item) {
    var t = scene.tier / 11; // 0 easy -> 1 hard
    switch (kind) {
      case 'color': {
        var mag = Math.round(DP.lerp(130, 62, t) + r() * 30);
        return { dh: (r() < 0.5 ? -mag : mag) };
      }
      case 'size': {
        var up = DP.lerp(1.38, 1.22, t), down = DP.lerp(0.68, 0.82, t);
        return { factor: Math.round((r() < 0.5 ? up : down) * 100) / 100 };
      }
      case 'rotate': {
        var rad = DP.lerp(0.95, 0.38, t) + r() * 0.25;
        return { dr: Math.round((r() < 0.5 ? -rad : rad) * 100) / 100 };
      }
      case 'count': {
        var delta = DP.pick(r, [-2, -1, 1, 2]);
        var next = DP.clamp(item.count + delta, 1, 6);
        if (next === item.count) next = item.count >= 6 ? 4 : item.count + 1;
        return { count: next };
      }
      case 'pattern': return { pattern: (item.pattern + DP.randi(r, 1, 3)) % 4 };
      case 'label': {
        var lab = DP.pick(r, LABELS);
        if (lab === item.label) lab = LABELS[(LABELS.indexOf(lab) + 5) % LABELS.length];
        return { label: lab };
      }
      case 'shadow': return { shadow: (item.shadow + DP.randi(r, 1, 2)) % 3 };
      case 'shift': {
        var dist = Math.round(DP.lerp(34, 20, t) + r() * 8);
        var ang = r() * Math.PI * 2;
        var dx = Math.round(Math.cos(ang) * dist), dy = Math.round(Math.sin(ang) * dist);
        if (item.x + dx < 40 || item.x + dx > 520) dx = -dx;
        if (item.y + dy < 40 || item.y + dy > 520) dy = -dy;
        return { dx: dx, dy: dy };
      }
      case 'direction': return { expr: (item.expr + DP.randi(r, 1, 2)) % 3 };
      default: return {}; // missing / extra / mirror need no parameters
    }
  }

  function noteFor(kind, item) {
    var name = DP.objectById(item.objId).name;
    var notes = {
      missing: 'The ' + name + ' is missing',
      extra: 'An extra ' + name + ' appeared',
      color: 'The ' + name + ' changed colour',
      size: 'The ' + name + ' changed size',
      mirror: 'The ' + name + ' is mirrored',
      rotate: 'The ' + name + ' is rotated',
      count: 'The ' + name + ' count changed',
      pattern: 'The ' + name + ' pattern changed',
      label: 'The ' + name + ' label changed',
      shadow: 'The ' + name + ' shadow changed',
      shift: 'The ' + name + ' shifted place',
      direction: 'The ' + name + ' faces the other way'
    };
    return notes[kind] || name;
  }

  function buildDiff(scene, r, id, kind, item) {
    var mut = mutationFor(scene, r, kind, item);
    var cx = item.x, cy = item.y;
    if (kind === 'shift') { cx += mut.dx / 2; cy += mut.dy / 2; } // cover both panels
    var diff = {
      id: id, kind: kind, uid: item.uid,
      x: Math.round(cx), y: Math.round(cy),
      r: radiusFor(item) + (kind === 'shift' ? 14 : 0),
      mut: mut, note: noteFor(kind, item)
    };
    if (kind === 'extra') diff.extraItem = cloneItem(item);
    return diff;
  }

  DP.makeDiffs = function (scene) {
    var r = DP.rng(0x51AB3 ^ (scene.index * 2246822519));
    var kinds = DP.CONFIG.KINDS;
    var targets = spreadTargets(r, scene.items, kinds.length - 1, null); // 11 items
    var shuffledKinds = DP.shuffle(r, kinds.filter(function (k) { return k !== 'extra'; }));
    var byKind = {};
    shuffledKinds.forEach(function (kind, i) {
      byKind[kind] = buildDiff(scene, r, kinds.indexOf(kind), kind, targets[i]);
    });
    var extraItem = makeExtraItem(scene, r, 900 + kinds.indexOf('extra'));
    byKind.extra = buildDiff(scene, r, kinds.indexOf('extra'), 'extra', extraItem);
    return kinds.map(function (k) { return byKind[k]; }); // id order = kind order
  };

  // Right-panel items: clones of scene.items with every diff applied.
  // `relocated` may be an array of replacement diffs (or id->diff map)
  // that override entries of `diffs`; hunt state simply passes its diffs.
  DP.rightItems = function (scene, diffs, relocated) {
    var effective = diffs.slice();
    if (relocated) {
      var list = Array.isArray(relocated) ? relocated
        : Object.keys(relocated).map(function (k) { return relocated[k]; });
      list.forEach(function (d) { if (d) effective[d.id] = d; });
    }
    var byUid = {};
    var out = scene.items.map(function (it) { var c = cloneItem(it); byUid[c.uid] = c; return c; });
    effective.forEach(function (d) {
      if (d.kind === 'extra') { out.push(cloneItem(d.extraItem)); return; }
      var it = byUid[d.uid];
      if (!it) return;
      switch (d.kind) {
        case 'missing': it._gone = true; break;
        case 'color': it.hueShift += d.mut.dh; break;
        case 'size': it.s = Math.round(it.s * d.mut.factor); break;
        case 'mirror': it.flip = !it.flip; break;
        case 'rotate': it.rot = Math.round((it.rot + d.mut.dr) * 100) / 100; break;
        case 'count': it.count = d.mut.count; break;
        case 'pattern': it.pattern = d.mut.pattern; break;
        case 'label': it.label = d.mut.label; break;
        case 'shadow': it.shadow = d.mut.shadow; break;
        case 'shift': it.x += d.mut.dx; it.y += d.mut.dy; break;
        case 'direction': it.dir = -it.dir; it.expr = d.mut.expr; break;
      }
    });
    return out.filter(function (it) { return !it._gone; });
  };

  // Self-check used by tests/audits: 12 diffs, 12 kinds, unique target uids.
  DP.verifyDiffs = function (scene, diffs) {
    var kinds = diffs.map(function (d) { return d.kind; });
    var uids = diffs.map(function (d) { return d.uid; });
    return {
      count: diffs.length,
      uniqueKinds: kinds.filter(function (k, i) { return kinds.indexOf(k) === i; }).length,
      uniqueUids: uids.filter(function (u, i) { return uids.indexOf(u) === i; }).length,
      rightCount: DP.rightItems(scene, diffs).length,
      leftCount: scene.items.length
    };
  };

  // Wrong click penalty: the same kind of difference jumps to a new item
  // that is not already a target. rngState: function | number | undefined.
  DP.relocateDiff = function (scene, diffs, diffId, rngState) {
    var old = diffs[diffId];
    var r = typeof rngState === 'function' ? rngState
      : DP.rng((typeof rngState === 'number' ? rngState : 777) ^ (scene.index * 40503) ^ (diffId * 97));
    if (old.kind === 'extra') {
      var item = makeExtraItem(scene, r, old.uid);
      return buildDiff(scene, r, old.id, 'extra', item);
    }
    var taken = diffs.filter(function (d) { return d.id !== diffId; })
      .map(function (d) { return d.uid; });
    taken.push(old.uid); // must actually move
    var candidates = spreadTargets(r, scene.items, 1, taken);
    var target = candidates[0] || scene.items[0];
    return buildDiff(scene, r, old.id, old.kind, target);
  };
})();
