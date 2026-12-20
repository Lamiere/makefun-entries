// Dunia Punggung Angin: 12 wilayah pegunungan, 72 desa berlandasan,
// garis punggungan (ridge) per wilayah dengan angin wilayah yang
// meniup melintasinya. Sisi hadap angin = angkat (ridge lift),
// sisi belakang (lee) = sink + turbulensi. Semua deterministik.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util, C = PUT.Config;

  var REGION_NAMES = [
    'Barisan Kapur', 'Lembah Sunyi', 'Puncak Berkabut', 'Tebing Angin',
    'Hutan Tinggi', 'Danau Kaca', 'Jurang Merah', 'Padang Awan',
    'Sungai Terjun', 'Bukit Belerang', 'Celah Timur', 'Ujung Senja'
  ];
  var VILLAGE_A = ['Kampung', 'Dusun', 'Desa', 'Pos', 'Bukit', 'Lereng'];
  var VILLAGE_B = [
    'Pinus', 'Kopi', 'Sagu', 'Batu', 'Embun', 'Sarang', 'Kapas', 'Rusa',
    'Madu', 'Cengkeh', 'Tembaga', 'Sutra', 'Arang', 'Padi', 'Karang', 'Lada'
  ];

  var rand = U.rng(20261220);
  var regionW = C.worldSizeM / C.regionCols;
  var regionH = C.worldSizeM / C.regionRows;

  // --- Wilayah + punggungan -------------------------------------------
  // Tiap wilayah punya 2 garis punggungan (segmen) dan satu angin
  // wilayah yang meniup kira-kira tegak lurus punggungan utama.
  var regions = [];
  var ridges = [];
  for (var r = 0; r < 12; r++) {
    var col = r % C.regionCols, row = Math.floor(r / C.regionCols);
    var cx = -C.worldSizeM / 2 + regionW * (col + 0.5);
    var cz = -C.worldSizeM / 2 + regionH * (row + 0.5);
    // Arah sumbu punggungan utama (derajat bearing).
    var axis = Math.floor(rand() * 180);
    // Angin datang dari sisi mana: tegak lurus sumbu, sisi acak.
    var windFrom = (axis + 90 + (rand() < 0.5 ? 0 : 180) + (rand() * 36 - 18) + 360) % 360;
    var windSpeed = 6 + rand() * 7; // m/s
    var region = {
      id: r, name: REGION_NAMES[r], col: col, row: row,
      cx: cx, cz: cz, axisDeg: axis,
      windFromDeg: Math.round(windFrom),
      windSpeedMs: Math.round(windSpeed * 10) / 10,
      baseAltM: 700 + Math.floor(rand() * 900)
    };
    regions.push(region);

    for (var k = 0; k < 2; k++) {
      var a = U.deg2rad(axis + (k ? 24 - rand() * 48 : 0));
      var len = regionW * (k ? 0.55 : 0.92);
      var ox = cx + (rand() * 2 - 1) * regionW * 0.16;
      var oz = cz + (rand() * 2 - 1) * regionH * 0.16;
      var dx = Math.sin(a), dz = -Math.cos(a);
      ridges.push({
        id: ridges.length, regionId: r,
        ax: ox - dx * len / 2, az: oz - dz * len / 2,
        bx: ox + dx * len / 2, bz: oz + dz * len / 2,
        peakM: region.baseAltM + 650 + rand() * 750,
        widthM: 1500 + rand() * 1100
      });
    }
  }

  // Titik terdekat pada segmen + jarak bertanda terhadap normal hadap angin.
  function ridgeFrame(ridge, x, z) {
    var abx = ridge.bx - ridge.ax, abz = ridge.bz - ridge.az;
    var len2 = abx * abx + abz * abz;
    var t = U.clamp(((x - ridge.ax) * abx + (z - ridge.az) * abz) / len2, 0, 1);
    var px = ridge.ax + abx * t, pz = ridge.az + abz * t;
    return { px: px, pz: pz, t: t, dist: U.dist2d(x, z, px, pz) };
  }

  // Ketinggian terrain: dasar wilayah + tonjolan Gaussian tiap punggungan
  // + riak bukit deterministik. Dipakai tampilan untuk mesh dan fisika
  // untuk tabrakan tanah.
  function terrainHeight(x, z) {
    var h = 420;
    for (var i = 0; i < ridges.length; i++) {
      var rg = ridges[i];
      var f = ridgeFrame(rg, x, z);
      var fall = Math.exp(-(f.dist * f.dist) / (rg.widthM * rg.widthM));
      var along = 0.72 + 0.28 * Math.sin(f.t * Math.PI); // puncak di tengah
      h = Math.max(h, 420 + (rg.peakM - 420) * fall * along);
    }
    h += 90 * Math.sin(x * 0.00042 + 1.7) * Math.cos(z * 0.00037 - 0.6);
    h += 45 * Math.sin(x * 0.0016) * Math.sin(z * 0.0013 + 2.1);
    return h;
  }

  // --- Desa / landasan --------------------------------------------------
  // 6 desa per wilayah, ditaruh di lereng/lembah (terrain tidak terlalu
  // tinggi), masing-masing punya landasan dengan heading dan panjang.
  var villages = [];
  regions.forEach(function (region) {
    var placed = 0, guard = 0;
    while (placed < C.villagesPerRegion && guard++ < 400) {
      var x = region.cx + (rand() * 2 - 1) * regionW * 0.42;
      var z = region.cz + (rand() * 2 - 1) * regionH * 0.42;
      var h = terrainHeight(x, z);
      if (h > region.baseAltM + 620) continue; // jangan di puncak
      var tooClose = villages.some(function (v) {
        return U.dist2d(x, z, v.x, v.z) < 2600;
      });
      if (tooClose) continue;
      villages.push({
        id: villages.length,
        name: VILLAGE_A[Math.floor(rand() * VILLAGE_A.length)] + ' ' +
              VILLAGE_B[Math.floor(rand() * VILLAGE_B.length)],
        regionId: region.id,
        x: Math.round(x), z: Math.round(z),
        altM: Math.round(h),
        stripHeadingDeg: Math.floor(rand() * 180),
        stripLenM: 420 + Math.floor(rand() * 480),
        population: 80 + Math.floor(rand() * 2400)
      });
      placed++;
    }
  });

  // --- Angin + lift ------------------------------------------------------
  function regionAt(x, z) {
    var col = U.clamp(Math.floor((x + C.worldSizeM / 2) / regionW), 0, C.regionCols - 1);
    var row = U.clamp(Math.floor((z + C.worldSizeM / 2) / regionH), 0, C.regionRows - 1);
    return regions[row * C.regionCols + col];
  }

  // Vektor angin (ke arah mana angin meniup) di suatu titik.
  function windVector(x, z) {
    var reg = regionAt(x, z);
    var to = U.deg2rad((reg.windFromDeg + 180) % 360);
    return {
      x: Math.sin(to) * reg.windSpeedMs,
      z: -Math.cos(to) * reg.windSpeedMs,
      fromDeg: reg.windFromDeg, speedMs: reg.windSpeedMs, region: reg
    };
  }

  // Inti mekanik: angkat punggungan.
  // Untuk punggungan terdekat, jarak bertanda s diukur sepanjang normal
  // yang menunjuk ke arah datangnya angin (windward). s > 0: sisi hadap
  // angin, udara dipaksa naik lereng -> lift. s < 0: lee, udara jatuh
  // -> sink + turbulensi. Kekuatan diskala komponen angin tegak lurus
  // punggungan dan memudar dengan ketinggian di atas puncak.
  function ridgeAir(x, z, y) {
    var best = null;
    for (var i = 0; i < ridges.length; i++) {
      var rg = ridges[i];
      var f = ridgeFrame(rg, x, z);
      if (f.dist > 4200) continue;
      var reg = regions[rg.regionId];
      var wTo = U.deg2rad((reg.windFromDeg + 180) % 360);
      var wx = Math.sin(wTo), wz = -Math.cos(wTo); // arah tiup (satuan)
      // Normal windward = melawan arah tiup.
      var nx = -wx, nz = -wz;
      var s = (x - f.px) * nx + (z - f.pz) * nz;
      // Komponen angin tegak lurus sumbu punggungan (0..1).
      var abx = rg.bx - rg.ax, abz = rg.bz - rg.az;
      var abl = Math.sqrt(abx * abx + abz * abz);
      var cross = Math.abs((abx / abl) * wz - (abz / abl) * wx);
      var windFactor = U.clamp(reg.windSpeedMs / 11, 0.35, 1.25) * cross;
      var heightFade = Math.exp(-Math.max(0, y - rg.peakM) / 620);
      var lift = 0, sink = 0, turb = 0;
      if (s >= 0) {
        lift = C.ridgeLiftPeak * windFactor * heightFade *
               Math.exp(-s / C.ridgeBandM);
      } else {
        var lee = Math.exp(s / C.leeBandM); // s negatif
        sink = C.leeSinkPeak * windFactor * heightFade * lee;
        turb = U.clamp(lee * windFactor, 0, 1);
      }
      var total = lift - sink;
      if (!best || Math.abs(total) > Math.abs(best.verticalMs)) {
        best = {
          verticalMs: total, liftMs: lift, sinkMs: sink,
          turbulence: turb, signedDistM: Math.round(s),
          ridgeId: rg.id, regionId: rg.regionId,
          side: s >= 0 ? 'windward' : 'lee'
        };
      }
    }
    return best || { verticalMs: 0, liftMs: 0, sinkMs: 0, turbulence: 0,
                     signedDistM: 9999, ridgeId: -1, regionId: -1, side: 'none' };
  }

  // Thermal: kolom naik di atas desa/lereng cerah, deterministik per desa.
  function thermalAt(x, z, y) {
    var best = 0;
    for (var i = 0; i < villages.length; i++) {
      var v = villages[i];
      var d = U.dist2d(x, z, v.x, v.z);
      if (d > 900) continue;
      var strength = C.thermalPeak * Math.exp(-(d * d) / (520 * 520)) *
                     Math.exp(-Math.max(0, y - v.altM - 900) / 800);
      if (strength > best) best = strength;
    }
    return best;
  }

  PUT.World = {
    regions: regions,
    ridges: ridges,
    villages: villages,
    regionAt: regionAt,
    windVector: windVector,
    terrainHeight: terrainHeight,
    ridgeAir: ridgeAir,
    thermalAt: thermalAt,
    villageById: function (id) { return villages[id]; },
    // Desa tujuan ring/antar terdekat dari titik (untuk HUD).
    nearestVillage: function (x, z) {
      var best = null, bd = Infinity;
      villages.forEach(function (v) {
        var d = U.dist2d(x, z, v.x, v.z);
        if (d < bd) { bd = d; best = v; }
      });
      return { village: best, distM: Math.round(bd) };
    }
  };
})();
