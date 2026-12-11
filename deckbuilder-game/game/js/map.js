// Mercusuar Terakhir — peta branching 3 act, 7 baris per act
(function () {
  'use strict';
  window.MT = window.MT || {};
  // Pola tipe per baris (row 0..5); row 6 selalu boss tunggal.
  var ROW_PATTERNS = [
    ['combat','combat'],
    ['combat','event','combat'],
    ['elite','combat','shop'],
    ['event','combat','elite'],
    ['shop','event','combat'],
    ['rest','rest']
  ];
  MT.generateMap = function (act) {
    var nodes = [];
    var rows = [];
    for (var r = 0; r < 7; r++) {
      var types;
      if (r === 6) types = ['boss'];
      else {
        types = ROW_PATTERNS[r].slice();
        // Act lebih tinggi: sesekali ubah satu combat jadi elite
        if (act >= 2 && r === 1) types[2] = 'elite';
        if (act >= 3 && r === 0) types[1] = 'event';
        types = MT.shuffle(types);
      }
      var rowNodes = [];
      for (var col = 0; col < types.length; col++) {
        var node = {
          id: 'a' + act + 'r' + r + 'c' + col,
          row: r, col: col, type: types[col],
          done: false, current: false,
          available: r === 0,
          links: []
        };
        rowNodes.push(node);
        nodes.push(node);
      }
      rows.push(rowNodes);
    }
    // Links: tiap node terhubung ke 1-2 node terdekat di baris berikutnya.
    for (var rr = 0; rr < 6; rr++) {
      var cur = rows[rr], nxt = rows[rr + 1];
      cur.forEach(function (node, idx) {
        var center = nxt.length === 1 ? 0 : Math.round(idx * (nxt.length - 1) / Math.max(1, cur.length - 1));
        var targets = [center];
        if (nxt.length > 1 && MT.rng() < 0.55) {
          var alt = center + (MT.rng() < 0.5 ? -1 : 1);
          if (alt >= 0 && alt < nxt.length && targets.indexOf(alt) < 0) targets.push(alt);
        }
        node.links = targets.map(function (t) { return nxt[t].id; });
      });
      // Pastikan setiap node baris berikut punya minimal satu jalur masuk.
      nxt.forEach(function (nn, ni) {
        var hasIn = cur.some(function (cn) { return cn.links.indexOf(nn.id) >= 0; });
        if (!hasIn) {
          var from = cur[Math.min(cur.length - 1, ni)];
          from.links.push(nn.id);
        }
      });
    }
    return { nodes: nodes };
  };
  MT.mapNode = function (id) {
    if (!MT.state || !MT.state.map) return null;
    var nodes = MT.state.map.nodes;
    for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) return nodes[i];
    return null;
  };
  MT.nodeIcon = function (type) {
    return { combat:'⚔', elite:'☠', event:'?', shop:'🪙', rest:'🔥', boss:'🌑' }[type] || '•';
  };
  MT.mapRows = function () {
    var rows = [[], [], [], [], [], [], []];
    if (MT.state && MT.state.map) {
      MT.state.map.nodes.forEach(function (n) { rows[n.row].push(n); });
      rows.forEach(function (row) { row.sort(function (a, b) { return a.col - b.col; }); });
    }
    return rows;
  };
  MT.nodeLabel = function (type) {
    return { combat:'Combat', elite:'Elite', event:'Event', shop:'Toko', rest:'Istirahat', boss:'BOSS' }[type] || type;
  };
})();
