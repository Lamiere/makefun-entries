// Pos Udara Terakhir — dunia: 8 kepulauan, 48 pulau berlandasan, terrain & angin.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};

  // RNG deterministik (mulberry32) — dunia sama di setiap run.
  PUT.makeRng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  PUT.ARCHIPELAGOS = [
    { id: 'bara',    name: 'Kepulauan Bara',    theme: 'Gunung api muda, tanah hitam, kopi lereng', cx: -8200, cy: 6400 },
    { id: 'karang',  name: 'Kepulauan Karang',  theme: 'Atol dangkal, air sejernih kaca',           cx: -2600, cy: 7800 },
    { id: 'kabut',   name: 'Kepulauan Kabut',   theme: 'Puncak selalu berselimut awan',             cx: 3400,  cy: 7000 },
    { id: 'rempah',  name: 'Kepulauan Rempah',  theme: 'Pala, cengkeh, dan pelabuhan tua',          cx: 8600,  cy: 5200 },
    { id: 'ombak',   name: 'Kepulauan Ombak',   theme: 'Laut terbuka, angin tak pernah tidur',      cx: -8800, cy: -600 },
    { id: 'senja',   name: 'Kepulauan Senja',   theme: 'Tebing merah menghadap matahari terbenam',  cx: -3000, cy: -1800 },
    { id: 'nuri',    name: 'Kepulauan Nuri',    theme: 'Hutan lebat, burung warna-warni',           cx: 3000,  cy: -2600 },
    { id: 'samudra', name: 'Kepulauan Samudra', theme: 'Pulau terluar, dermaga terakhir',           cx: 8400,  cy: -4200 }
  ];

  // 48 nama pulau orisinal, 6 per kepulauan.
  var NAMES = [
    ['Bara Api', 'Lereng Hitam', 'Kawah Tua', 'Pasir Panas', 'Tanjung Asap', 'Bukit Belerang'],
    ['Karang Putih', 'Atol Biru', 'Pasir Timbul', 'Laguna Kecil', 'Batu Karang', 'Pantai Kerang'],
    ['Puncak Kabut', 'Lembah Awan', 'Hutan Basah', 'Sungai Dingin', 'Batu Lumut', 'Tebing Embun'],
    ['Pala Wangi', 'Cengkeh Tua', 'Pelabuhan Rempah', 'Kebun Kayu Manis', 'Tanjung Lada', 'Pasar Lama'],
    ['Ombak Besar', 'Angin Laut', 'Batu Pecah', 'Tanjung Badai', 'Selat Sempit', 'Mercusuar Tua'],
    ['Senja Merah', 'Tebing Jingga', 'Teluk Tenang', 'Bukit Terakhir', 'Pantai Emas', 'Kampung Nelayan'],
    ['Nuri Hijau', 'Hutan Rimbun', 'Sungai Lebar', 'Rawa Bakau', 'Bukit Kakatua', 'Danau Kecil'],
    ['Samudra Jauh', 'Dermaga Terakhir', 'Pulau Penjaga', 'Batu Perbatasan', 'Teluk Dalam', 'Ujung Dunia']
  ];
  var BIOMES = ['volcanic', 'jungle', 'dry', 'reef', 'mist', 'savanna'];

  PUT.ISLANDS = [];
  PUT.ARCHIPELAGOS.forEach(function (arch, ai) {
    var rng = PUT.makeRng(1000 + ai * 7919);
    for (var i = 0; i < 6; i++) {
      var ang = (i / 6) * Math.PI * 2 + rng() * 0.7;
      var dist = i === 0 ? 0 : 2400 + rng() * 1300;
      var x = Math.round(arch.cx + Math.cos(ang) * dist);
      var y = Math.round(arch.cy + Math.sin(ang) * dist * 0.82);
      var radius = Math.round(850 + rng() * 650);
      var height = Math.round(200 + rng() * 720);
      var heading = Math.round(rng() * 360);
      var runwayLen = Math.round(430 + rng() * 470);
      // Landasan di sisi landai dekat pantai, puncak gunung bergeser ke sisi lain.
      var coastAng = rng() * Math.PI * 2;
      var runwayX = Math.round(x + Math.cos(coastAng) * radius * 0.52);
      var runwayY = Math.round(y + Math.sin(coastAng) * radius * 0.52);
      PUT.ISLANDS.push({
        id: arch.id + '-' + (i + 1),
        name: NAMES[ai][i],
        arch: arch.id,
        archIndex: ai,
        x: x, y: y,
        radius: radius,
        height: height,
        peakX: Math.round(x - Math.cos(coastAng) * radius * 0.22),
        peakY: Math.round(y - Math.sin(coastAng) * radius * 0.22),
        runwayHeadingDeg: heading,
        runwayLenM: runwayLen,
        runwayX: runwayX,
        runwayY: runwayY,
        runwayAltM: 14,
        hasTower: i === 0 || rng() > 0.55,
        seed: 5000 + ai * 100 + i * 17,
        biome: BIOMES[(ai + i) % BIOMES.length]
      });
    }
  });

  PUT.islandById = function (id) {
    for (var i = 0; i < PUT.ISLANDS.length; i++) if (PUT.ISLANDS[i].id === id) return PUT.ISLANDS[i];
    return PUT.ISLANDS[0];
  };

  function distToSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy || 1;
    var t = ((px - ax) * dx + (py - ay) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    var cx = ax + t * dx, cy = ay + t * dy;
    return { d: Math.hypot(px - cx, py - cy), t: t };
  }

  PUT.runwayEnds = function (island) {
    var rad = island.runwayHeadingDeg * Math.PI / 180;
    var hx = Math.sin(rad), hy = Math.cos(rad); // heading 0 = utara (+y)
    var half = island.runwayLenM / 2;
    return {
      ax: island.runwayX - hx * half, ay: island.runwayY - hy * half,
      bx: island.runwayX + hx * half, by: island.runwayY + hy * half,
      hx: hx, hy: hy
    };
  };

  // Tinggi terrain (meter). 0 di laut; gunung di tengah pulau; landasan diratakan.
  PUT.terrainHeightAt = function (x, y) {
    var best = 0;
    for (var i = 0; i < PUT.ISLANDS.length; i++) {
      var isl = PUT.ISLANDS[i];
      var dx = x - isl.x, dy = y - isl.y;
      var dCenter = Math.hypot(dx, dy);
      if (dCenter > isl.radius * 1.25) continue;
      // Kerucut gunung dari puncak yang bergeser.
      var dPeak = Math.hypot(x - isl.peakX, y - isl.peakY);
      var cone = Math.max(0, 1 - dPeak / (isl.radius * 1.05));
      var h = isl.height * Math.pow(cone, 1.55);
      // Punggungan & tekstur deterministik supaya lereng tidak mulus membosankan.
      var ridge = Math.sin(Math.atan2(dy, dx) * 5 + isl.seed) * 0.5 +
                  Math.sin(x * 0.004 + isl.seed * 1.7) * Math.cos(y * 0.0035 - isl.seed);
      h += ridge * 26 * cone;
      // Pantai landai: di tepi radius tinggi mendekati nol.
      var shore = Math.max(0, Math.min(1, (isl.radius - dCenter) / (isl.radius * 0.35)));
      h = Math.min(h, 6 + shore * isl.height);
      if (dCenter < isl.radius) h = Math.max(h, 5 * shore + 1.5);
      // Ratakan sekitar landasan.
      var ends = PUT.runwayEnds(isl);
      var seg = distToSegment(x, y, ends.ax, ends.ay, ends.bx, ends.by);
      if (seg.d < 210) {
        var blend = Math.max(0, Math.min(1, (seg.d - 55) / 155));
        blend = blend * blend * (3 - 2 * blend);
        h = isl.runwayAltM * (1 - blend) + h * blend;
      }
      if (h > best) best = h;
    }
    // Koridor landasan selalu rata, mengalahkan terrain pulau tetangga yang tumpang tindih.
    for (var j = 0; j < PUT.ISLANDS.length; j++) {
      var isl2 = PUT.ISLANDS[j];
      if (Math.hypot(x - isl2.runwayX, y - isl2.runwayY) > isl2.runwayLenM + 900) continue;
      var ends2 = PUT.runwayEnds(isl2);
      // Koridor approach diperpanjang 800 m ke kedua ujung supaya final tidak menembus gunung.
      var seg2 = distToSegment(x, y,
        ends2.ax - ends2.hx * 800, ends2.ay - ends2.hy * 800,
        ends2.bx + ends2.hx * 800, ends2.by + ends2.hy * 800);
      if (seg2.d < 300) {
        var b2 = Math.max(0, Math.min(1, (seg2.d - 80) / 220));
        b2 = b2 * b2 * (3 - 2 * b2);
        best = isl2.runwayAltM * (1 - b2) + best * b2;
      }
    }
    return Math.max(0, best);
  };

  // Pulau bila titik berada di atas landasan (dan, bila altM diberi, cukup rendah).
  PUT.isOverRunway = function (x, y, altM) {
    for (var i = 0; i < PUT.ISLANDS.length; i++) {
      var isl = PUT.ISLANDS[i];
      if (Math.hypot(x - isl.runwayX, y - isl.runwayY) > isl.runwayLenM) continue;
      var ends = PUT.runwayEnds(isl);
      var seg = distToSegment(x, y, ends.ax, ends.ay, ends.bx, ends.by);
      if (seg.d <= 55 && seg.t > 0.02 && seg.t < 0.98) {
        if (altM === undefined || altM === null || altM <= isl.runwayAltM + 45) return isl;
      }
    }
    return null;
  };

  PUT.nearestIsland = function (x, y) {
    var best = null, bestD = Infinity;
    PUT.ISLANDS.forEach(function (isl) {
      var d = Math.hypot(x - isl.x, y - isl.y);
      if (d < bestD) { bestD = d; best = isl; }
    });
    return { island: best, distanceM: bestD };
  };

  // Angin: hembusan dasar + thermal di atas gunung + downdraft di sisi lee.
  PUT.windAt = function (x, y, altM, t) {
    t = t || 0;
    var baseAng = 0.8 + Math.sin(t * 0.01) * 0.35;
    var baseSpeed = 3.2 + Math.sin(t * 0.05 + x * 0.0002) * 1.4;
    var wx = Math.sin(baseAng) * baseSpeed;
    var wy = Math.cos(baseAng) * baseSpeed;
    var vertical = 0;
    for (var i = 0; i < PUT.ISLANDS.length; i++) {
      var isl = PUT.ISLANDS[i];
      var dx = x - isl.peakX, dy = y - isl.peakY;
      var d = Math.hypot(dx, dy);
      if (d > isl.radius * 1.6) continue;
      var heightFactor = Math.max(0, 1 - Math.abs((altM || 0) - isl.height * 0.75) / 900);
      // Thermal: udara naik di atas puncak yang hangat.
      var thermal = Math.max(0, 1 - d / (isl.radius * 0.85));
      vertical += thermal * thermal * 3.4 * heightFactor * (isl.height / 700);
      // Sisi lee (searah angin dari puncak): udara turun, berbahaya saat berat.
      var leeDot = d > 1 ? (dx * wx + dy * wy) / (d * (baseSpeed || 1)) : 0;
      if (leeDot > 0.35) {
        var lee = Math.max(0, 1 - d / (isl.radius * 1.35));
        vertical -= lee * leeDot * 2.6 * heightFactor;
      } else if (leeDot < -0.35) {
        var lift = Math.max(0, 1 - d / (isl.radius * 1.2));
        vertical += lift * (-leeDot) * 1.5 * heightFactor; // ridge lift sisi angin
      }
      // Turbulensi ringan dekat lereng.
      wx += Math.sin(t * 0.9 + isl.seed + y * 0.01) * thermal * 0.8;
      wy += Math.cos(t * 0.8 + isl.seed + x * 0.01) * thermal * 0.8;
    }
    return { x: wx, y: wy, vertical: vertical };
  };
})();
