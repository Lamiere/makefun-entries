// Mercusuar Terakhir II — generator peta: 21 node per act (7 baris x 3 kolom).
// Baris 0 (bawah) combat, baris 6 (atas) boss di tengah; semua jalur ke boss.
var MT2 = window.MT2 || (window.MT2 = {});

MT2.MapGen = {
  ROWS: 7,
  COLS: 3,

  generate: function (act, rng) {
    var r = rng || Math.random;
    var nodes = [];
    var row, col, i;

    // Tipe baris tengah: campuran combat/elite/event/shop/rest yang diacak,
    // dengan jaminan minimal 1 shop, 1 rest, 2 event per act.
    var middle = [
      'combat', 'combat', 'event',   // baris 1
      'combat', 'elite', 'event',    // baris 2
      'shop', 'combat', 'rest',      // baris 3
      'combat', 'event', 'elite',    // baris 4
      'rest', 'combat', 'elite'      // baris 5
    ];
    // Acak di dalam tiap baris saja supaya ritme act tetap masuk akal.
    for (row = 0; row < 5; row++) {
      var slice = middle.slice(row * 3, row * 3 + 3);
      MT2.util.shuffle(slice, r);
      for (col = 0; col < 3; col++) middle[row * 3 + col] = slice[col];
    }

    for (row = 0; row < MT2.MapGen.ROWS; row++) {
      for (col = 0; col < MT2.MapGen.COLS; col++) {
        var type;
        if (row === 0) type = 'combat';
        else if (row === 6) type = col === 1 ? 'boss' : (col === 0 ? 'elite' : 'rest');
        else type = middle[(row - 1) * 3 + col];

        var jitterX = Math.round((r() - 0.5) * 70);
        var jitterY = Math.round((r() - 0.5) * 26);
        nodes.push({
          id: 'a' + act + 'r' + row + 'c' + col,
          row: row,
          col: col,
          type: type,
          x: MT2.util.clamp(240 + col * 400 + jitterX, 240, 1040),
          y: MT2.util.clamp(760 - row * 102 + jitterY, 150, 760),
          links: [],
          visited: false,
          available: row === 0
        });
      }
    }

    function nodeAt(rr, cc) { return nodes[rr * 3 + cc]; }

    // Links ke baris berikutnya (col-1..col+1), minimal 1, kadang 2 cabang.
    for (row = 0; row < 6; row++) {
      for (col = 0; col < 3; col++) {
        var from = nodeAt(row, col);
        var targets = [];
        for (var dc = -1; dc <= 1; dc++) {
          var tc = col + dc;
          if (tc >= 0 && tc <= 2) targets.push(tc);
        }
        MT2.util.shuffle(targets, r);
        var count = r() < 0.45 ? 2 : 1;
        for (i = 0; i < Math.min(count, targets.length); i++) {
          from.links.push(nodeAt(row + 1, targets[i]).id);
        }
      }
    }

    // Node samping baris boss (elite/rest) bermuara ke boss di tengah.
    nodeAt(6, 0).links.push(nodeAt(6, 1).id);
    nodeAt(6, 2).links.push(nodeAt(6, 1).id);

    // Jaminan: tiap node baris > 0 punya >= 1 link masuk.
    for (row = 1; row < 7; row++) {
      for (col = 0; col < 3; col++) {
        var target = nodeAt(row, col);
        var hasIncoming = nodes.some(function (n) {
          return n.links.indexOf(target.id) >= 0;
        });
        if (!hasIncoming) {
          var srcCol = MT2.util.clamp(col + (r() < 0.5 ? -1 : 1), 0, 2);
          nodeAt(row - 1, srcCol).links.push(target.id);
        }
      }
    }

    // Boss harus bisa dicapai dari semua node baris 5 (jalur langsung atau
    // lewat elite/rest samping): tambahkan link langsung bila belum ada.
    var bossId = nodeAt(6, 1).id;
    for (col = 0; col < 3; col++) {
      var n5 = nodeAt(5, col);
      var reaches = n5.links.some(function (id) {
        if (id === bossId) return true;
        var via = nodes.filter(function (n) { return n.id === id; })[0];
        return via && via.links.indexOf(bossId) >= 0;
      });
      if (!reaches) n5.links.push(bossId);
    }

    // Bersihkan link ganda yang mungkin lahir dari jaminan link-masuk.
    nodes.forEach(function (n) {
      n.links = n.links.filter(function (id, idx) {
        return n.links.indexOf(id) === idx;
      });
    });

    return { act: act, nodes: nodes, currentId: null };
  },

  nodeById: function (map, id) {
    if (!map) return null;
    for (var i = 0; i < map.nodes.length; i++) {
      if (map.nodes[i].id === id) return map.nodes[i];
    }
    return null;
  }
};
