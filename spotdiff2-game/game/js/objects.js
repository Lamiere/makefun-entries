/* Dua Dermaga — object catalogue: 48 big silhouettes x 4 colourways = 192.
 * Shapes are grouped by the scene row they belong to, so a gull never sits
 * in the water and a ferry never hangs in the sky. The display builder
 * draws each shape id with its own silhouette; hue/accentHue carry colour.
 */
(function (global) {
  'use strict';
  var DD = global.DD;

  // [id, label, row, aspect w/h, base hue]
  var SHAPE_ROWS = [
    // sky (8)
    ['gull', 'Gull', 'sky', 1.7, 210],
    ['kite', 'Kite', 'sky', 0.9, 350],
    ['sky-lantern', 'Sky Lantern', 'sky', 0.8, 36],
    ['flag', 'Flag', 'sky', 1.3, 0],
    ['cloud', 'Cloud', 'sky', 2.0, 205],
    ['balloon', 'Balloon', 'sky', 0.85, 280],
    ['crane-bird', 'Crane', 'sky', 1.5, 190],
    ['pennant', 'Pennant', 'sky', 1.6, 130],
    // back (14)
    ['hut', 'Hut', 'back', 1.25, 28],
    ['mast', 'Mast', 'back', 0.45, 24],
    ['lighthouse-tower', 'Lighthouse', 'back', 0.5, 355],
    ['palm', 'Palm', 'back', 0.9, 130],
    ['signpost', 'Signpost', 'back', 0.7, 40],
    ['warehouse', 'Warehouse', 'back', 1.5, 18],
    ['harbour-crane', 'Harbour Crane', 'back', 1.1, 48],
    ['windmill', 'Windmill', 'back', 0.85, 90],
    ['watchtower', 'Watchtower', 'back', 0.65, 32],
    ['tiled-roof', 'Tiled Roof', 'back', 1.6, 12],
    ['chimney', 'Chimney', 'back', 0.55, 8],
    ['water-tank', 'Water Tank', 'back', 0.9, 200],
    ['bridge-arch', 'Bridge Arch', 'back', 1.8, 44],
    ['hill-house', 'Hill House', 'back', 1.15, 262],
    // deck (14)
    ['kiosk', 'Kiosk', 'deck', 1.2, 16],
    ['crate-stack', 'Crate Stack', 'deck', 1.0, 34],
    ['cart', 'Cart', 'deck', 1.45, 96],
    ['barrel', 'Barrel', 'deck', 0.8, 26],
    ['fish-basket', 'Fish Basket', 'deck', 1.25, 52],
    ['umbrella', 'Umbrella', 'deck', 1.5, 330],
    ['net-rack', 'Net Rack', 'deck', 1.35, 170],
    ['salt-sack', 'Salt Sack', 'deck', 0.85, 46],
    ['market-scale', 'Market Scale', 'deck', 0.8, 210],
    ['stool', 'Stool', 'deck', 0.9, 22],
    ['cooking-pot', 'Cooking Pot', 'deck', 1.05, 14],
    ['bicycle', 'Bicycle', 'deck', 1.6, 222],
    ['lantern-post', 'Lantern Post', 'deck', 0.5, 38],
    ['drying-rack', 'Drying Rack', 'deck', 1.4, 186],
    // water (12)
    ['sailboat', 'Sailboat', 'water', 1.15, 202],
    ['rowboat', 'Rowboat', 'water', 1.8, 20],
    ['ferry', 'Ferry', 'water', 1.9, 214],
    ['buoy', 'Buoy', 'water', 0.75, 4],
    ['raft', 'Raft', 'water', 1.7, 36],
    ['anchor-post', 'Anchor Post', 'water', 0.7, 230],
    ['net-float', 'Net Float', 'water', 1.3, 158],
    ['canoe', 'Canoe', 'water', 2.0, 30],
    ['tugboat', 'Tugboat', 'water', 1.5, 356],
    ['pier-post', 'Pier Post', 'water', 0.55, 28],
    ['crab-trap', 'Crab Trap', 'water', 1.2, 110],
    ['market-boat', 'Market Boat', 'water', 1.6, 44]
  ];

  DD.SHAPES = SHAPE_ROWS.map(function (r) {
    return { id: r[0], label: r[1], row: r[2], aspect: r[3], baseHue: r[4] };
  });

  DD.SHAPE_BY_ID = {};
  DD.SHAPES.forEach(function (s) { DD.SHAPE_BY_ID[s.id] = s; });

  DD.SHAPES_BY_ROW = { sky: [], back: [], deck: [], water: [] };
  DD.SHAPES.forEach(function (s) { DD.SHAPES_BY_ROW[s.row].push(s); });

  var HUE_OFFSETS = [0, 90, 180, 270];

  DD.OBJECTS = [];
  DD.SHAPES.forEach(function (shape) {
    for (var v = 0; v < DD.CONFIG.VARIANTS; v++) {
      var hue = (shape.baseHue + HUE_OFFSETS[v]) % 360;
      DD.OBJECTS.push({
        id: shape.id + '-' + v,
        shape: shape.id,
        variant: v,
        hue: hue,
        accentHue: (hue + 42) % 360,
        name: DD.COLOURWAYS[v] + ' ' + shape.label
      });
    }
  });

  DD.ROW_LABELS = { sky: 'Sky', back: 'Shore', deck: 'Deck', water: 'Water' };

  DD.objectFor = function (shapeId, variant) {
    var shape = DD.SHAPE_BY_ID[shapeId];
    var hue = (shape.baseHue + HUE_OFFSETS[variant]) % 360;
    return {
      id: shapeId + '-' + variant,
      shape: shapeId,
      variant: variant,
      hue: hue,
      accentHue: (hue + 42) % 360,
      name: DD.COLOURWAYS[variant] + ' ' + shape.label
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
