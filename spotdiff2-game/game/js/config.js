/* Dua Dermaga — twin-harbour spot-the-difference.
 *
 * API CONTRACT for the display builder (render/panels/hud/audio/effects).
 * Load order: config, objects, scenes, diffs, hunt, run,
 *             [audio, effects, panels, hud, render], main.
 * Everything hangs off the single global namespace DD.
 *
 * DATA
 *   DD.CONFIG            constants below (panel space, quotas, timings).
 *   DD.SETTINGS          12 settings [{id, label, sky:[top,bottom], water}].
 *   DD.DIFF_KINDS        12 kinds [{id, label}] in canonical order.
 *   DD.SHAPES            48 shapes [{id, label, row, aspect}] row: sky|back|deck|water.
 *   DD.OBJECTS           192 objects (48 shapes x 4 colourways)
 *                        [{id, shape, variant, hue, accentHue, name}].
 *   DD.ALL_SCENES_META   144 entries [{index, setting, tier, name}].
 *   DD.sceneMeta(i)      meta for scene i (0..143).
 *   DD.buildScene(i)     deterministic scene {index, setting, tier, seed,
 *                        backdrop:{sunX, stars, lights, hills}, slots, items}.
 *   Item (panel space 560x640, x/y = centre):
 *     {uid, slotId, shape, variant, hue, accentHue, row,
 *      x, y, w, h, flip, face, rot, pattern, pips, label, shadow, hidden}
 *     flip: whole item mirrored. face: -1|1 facing side (eye/beak/door side).
 *     rot: degrees. pattern: 0..3 weave. pips: 1..6 count marks.
 *     label: short text/number tag. shadow: -1|0|1 cast direction.
 *   DD.makeDiffs(scene)  12 diffs, one per kind:
 *     {uid, kind, itemUid, x, y, r}  (x/y/r = hit circle, panel space)
 *   DD.panelItems(state, side)  items to draw; side 'left'|'right'.
 *     Left = scene as built. Right = same items with the 12 diffs applied
 *     (hidden/moved/recoloured/...). Cached per state.version.
 *
 * HUNT STATE  (DD.Hunt.create(sceneIndex))
 *   {scene, diffs, found:[bool x12], foundCount, tide:0..1 (=foundCount/12),
 *    timeLeft, timeTotal, sun:0..1 (timer progress), hintsLeft,
 *    hint:{diffUid, x, y, r, startedAt} | null, mistakes, score,
 *    status:'playing'|'win'|'lose', message, waveAt, relocatedCount,
 *    lastFound:{x,y,at}|null, version}
 *   DD.Hunt.click(state, panel, x, y) -> {result:'hit'|'miss'|'ignored', diff}
 *     panel 'left'|'right', x/y in panel space. Hit: tide rises one step.
 *     Miss: wave (state.waveAt=now), one unfound diff relocates to another
 *     item, timeLeft -= CONFIG.MISS_TIME_PENALTY.
 *   DD.Hunt.hint(state) -> diff|null  area hint (circle, not exact point),
 *     limited to CONFIG.HINTS_PER_SCENE; state.hint.r shrinks over time
 *     via DD.Hunt.hintRadius(state, now).
 *   DD.Hunt.tick(state, dtSeconds)    timer/sun; lose at 0.
 *   DD.Hunt.remaining(state)          unfound count for the big counter.
 *
 * TIDE / SUN RENDERING
 *   Waterline y = CONFIG.WATER_Y - state.tide * CONFIG.TIDE_RISE.
 *   Water-row items float up with the tide (y -= tide*CONFIG.FLOAT_RISE);
 *   deck-row bottoms submerge as the waterline passes them. Draw the
 *   waterline + translucent water over both panels identically.
 *   Sky lightens with state.sun; sun disc rises from horizon to CONFIG.SUN_TOP.
 *
 * RUN STATE  (DD.Run.create())
 *   {screen:'hunt'|'scenes', sceneIndex, hunt, completed:{}, stars:{},
 *    totalScore, hoverScene}
 *   DD.Run.startScene(run, i) / DD.Run.toScenes(run) / DD.Run.nextScene(run)
 *   DD.Run.applyDemo(run, name)  name: hunt|scenes|hard|win (from ?demo=).
 *     hunt: mid-hunt, 6/12 found, tide 0.5. scenes: picker.
 *     hard: scene 144 (tier 12), 3/12 found. win: 12/12, tide 1, sun 1.
 *   DD.Run.tick(run, dt)  forwards to hunt, records completion/stars.
 *
 * DISPLAY PROVIDES (used by main.js, all optional-guarded):
 *   DD.Layout.panelAt(cx, cy) -> {panel:'left'|'right', x, y} | null
 *     (canvas coords -> panel space; null outside both panels)
 *   DD.Layout.buttonAt(cx, cy, run) -> 'hint'|'scenes'|'restart'|'next'|null
 *   DD.Layout.sceneTileAt(cx, cy) -> scene index 0..143 | null
 *   DD.Render.draw(ctx, app)  app = {run, hover:{panel,x,y}|null,
 *     aim:{panel,x,y,visible}, now}
 *   DD.Audio.play(name)  names: click, hit, miss, hint, win, lose, wave.
 *   DD.Effects.onFind(x, y, panel) / onMiss(panel)  optional flourishes.
 *
 * CONTROLS (main.js): mouse click marks; arrows move aim reticle;
 *   Enter marks at aim; Tab switches aim panel; H hint; S scenes; R restart.
 */
(function (global) {
  'use strict';
  var DD = global.DD = global.DD || {};

  DD.CONFIG = {
    PANEL_W: 560,
    PANEL_H: 640,
    WATER_Y: 486,          // waterline at tide 0, panel space
    TIDE_RISE: 150,        // waterline travel from tide 0 to 1
    FLOAT_RISE: 54,        // how far water-row items float up at tide 1
    SUN_TOP: 92,           // sun disc y at sun=1
    SCENES: 144,
    SETTINGS_COUNT: 12,
    TIERS: 12,
    DIFFS_PER_SCENE: 12,
    TOTAL_DIFFS: 1728,
    SHAPES_COUNT: 48,
    VARIANTS: 4,
    OBJECTS_COUNT: 192,
    MIN_ITEMS: 18,
    MAX_ITEMS: 26,
    HINTS_PER_SCENE: 3,
    HINT_RADIUS_START: 150,
    HINT_RADIUS_END: 64,
    HINT_SECONDS: 3.2,
    MISS_TIME_PENALTY: 8,
    MISS_SCORE_PENALTY: 25,
    WAVE_SECONDS: 0.9,     // how long the wrong-click wave animation lasts
    FIND_SCORE: 100,
    TIME_EASY: 300,        // seconds at tier 1
    TIME_HARD: 190         // seconds at tier 12
  };

  DD.SETTINGS = [
    { id: 'dawn-pier',     label: 'Dawn Pier',     sky: [28, 46],  water: 196 },
    { id: 'fish-market',   label: 'Fish Market',   sky: [32, 50],  water: 188 },
    { id: 'shipyard',      label: 'Shipyard',      sky: [24, 42],  water: 200 },
    { id: 'fish-ponds',    label: 'Fish Ponds',    sky: [38, 56],  water: 172 },
    { id: 'river-mouth',   label: 'River Mouth',   sky: [30, 48],  water: 182 },
    { id: 'ferry-port',    label: 'Ferry Port',    sky: [26, 44],  water: 204 },
    { id: 'fisher-village',label: 'Fisher Village',sky: [34, 52],  water: 190 },
    { id: 'salt-warehouse',label: 'Salt Warehouse',sky: [40, 58],  water: 178 },
    { id: 'bamboo-bridge', label: 'Bamboo Bridge', sky: [36, 54],  water: 186 },
    { id: 'waterside-stall',label: 'Waterside Stall', sky: [30, 50], water: 194 },
    { id: 'coconut-grove', label: 'Coconut Grove', sky: [42, 60],  water: 176 },
    { id: 'lighthouse',    label: 'Lighthouse',    sky: [22, 40],  water: 208 }
  ];

  DD.DIFF_KINDS = [
    { id: 'missing',   label: 'Missing' },
    { id: 'extra',     label: 'Extra' },
    { id: 'color',     label: 'Colour' },
    { id: 'size',      label: 'Size' },
    { id: 'mirror',    label: 'Mirror' },
    { id: 'rotate',    label: 'Tilt' },
    { id: 'count',     label: 'Count' },
    { id: 'pattern',   label: 'Pattern' },
    { id: 'label',     label: 'Label' },
    { id: 'shadow',    label: 'Shadow' },
    { id: 'shift',     label: 'Shifted' },
    { id: 'direction', label: 'Facing' }
  ];

  DD.COLOURWAYS = ['Dawn', 'Reef', 'Ember', 'Plum'];

  // Deterministic RNG shared by scenes/diffs (mulberry32).
  DD.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  DD.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
})(typeof window !== 'undefined' ? window : globalThis);
