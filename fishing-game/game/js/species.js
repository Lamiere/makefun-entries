// Bagan Terakhir — 120 spesies teluk Indonesia: 15 keluarga x 8 varian bernama.
// Varian terakhir tiap keluarga ("Raja"/"Emas") adalah yang paling langka & mahal.
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  // depthBand: 0 permukaan .. 4 dasar. bite: pola ketukan saat umpan disambar.
  // value: koin dasar bentuk sedang. weight: kg dasar. len: cm. hue: warna sisik.
  var FAMILIES = [
    { family: 'Kembung', depthBand: 1, bite: 'double', value: 14, weight: 0.22, len: 24, hue: 205, rarity: 0.05,
      names: ['Kembung Lelaki', 'Kembung Perempuan', 'Kembung Banjar', 'Kembung Pesisir',
              'Kembung Pasir', 'Kembung Karang', 'Kembung Selat', 'Kembung Bulan'] },
    { family: 'Selar', depthBand: 1, bite: 'tap', value: 12, weight: 0.18, len: 22, hue: 48, rarity: 0.04,
      names: ['Selar Kuning', 'Selar Bentong', 'Selar Tengkek', 'Selar Pasir',
              'Selar Karang', 'Selar Punggung Biru', 'Selar Sirip Hitam', 'Selar Raja'] },
    { family: 'Tembang', depthBand: 0, bite: 'tap', value: 9, weight: 0.12, len: 18, hue: 190, rarity: 0.02,
      names: ['Tembang Minyak', 'Tembang Kuning', 'Tembang Pasir', 'Tembang Pesisir',
              'Tembang Karang', 'Tembang Sirip Merah', 'Tembang Bulan', 'Tembang Emas'] },
    { family: 'Belanak', depthBand: 0, bite: 'still', value: 16, weight: 0.4, len: 32, hue: 95, rarity: 0.08,
      names: ['Belanak Pasir', 'Belanak Muara', 'Belanak Kuning', 'Belanak Pesisir',
              'Belanak Karang', 'Belanak Sirip Merah', 'Belanak Bulan', 'Belanak Emas'] },
    { family: 'Baronang', depthBand: 2, bite: 'still', value: 34, weight: 0.55, len: 30, hue: 42, rarity: 0.18,
      names: ['Baronang Susu', 'Baronang Kuning', 'Baronang Pasir', 'Baronang Bintik',
              'Baronang Karang', 'Baronang Sirip Emas', 'Baronang Bulan', 'Baronang Raja'] },
    { family: 'Ekor Kuning', depthBand: 2, bite: 'double', value: 38, weight: 0.7, len: 36, hue: 52, rarity: 0.2,
      names: ['Ekor Kuning Pesisir', 'Ekor Kuning Pasir', 'Ekor Kuning Karang', 'Ekor Kuning Selat',
              'Ekor Kuning Sirip Biru', 'Ekor Kuning Bulan', 'Ekor Kuning Emas', 'Ekor Kuning Raja'] },
    { family: 'Tongkol', depthBand: 1, bite: 'surge', value: 46, weight: 1.6, len: 52, hue: 215, rarity: 0.22,
      names: ['Tongkol Lisong', 'Tongkol Komo', 'Tongkol Abu-abu', 'Tongkol Krai',
              'Tongkol Karang', 'Tongkol Selat', 'Tongkol Sirip Panjang', 'Tongkol Raja'] },
    { family: 'Layur', depthBand: 3, bite: 'drag', value: 30, weight: 0.8, len: 78, hue: 200, rarity: 0.16,
      names: ['Layur Putih', 'Layur Perak', 'Layur Pasir', 'Layur Karang',
              'Layur Selat', 'Layur Sirip Biru', 'Layur Bulan', 'Layur Raja'] },
    { family: 'Bawal', depthBand: 2, bite: 'still', value: 52, weight: 0.9, len: 34, hue: 210, rarity: 0.3,
      names: ['Bawal Putih', 'Bawal Hitam', 'Bawal Pasir', 'Bawal Pesisir',
              'Bawal Karang', 'Bawal Sirip Emas', 'Bawal Bulan', 'Bawal Raja'] },
    { family: 'Kuwe', depthBand: 2, bite: 'surge', value: 64, weight: 2.4, len: 58, hue: 175, rarity: 0.34,
      names: ['Kuwe Rambe', 'Kuwe Gerong', 'Kuwe Pasir', 'Kuwe Karang',
              'Kuwe Selat', 'Kuwe Sirip Biru', 'Kuwe Bulan', 'Kuwe Raja'] },
    { family: 'Kakap', depthBand: 3, bite: 'drag', value: 88, weight: 2.8, len: 62, hue: 8, rarity: 0.42,
      names: ['Kakap Putih', 'Kakap Kuning', 'Kakap Batu', 'Kakap Merah',
              'Kakap Karang', 'Kakap Sirip Hitam', 'Kakap Bulan', 'Kakap Emas'] },
    { family: 'Kerapu', depthBand: 4, bite: 'drag', value: 110, weight: 3.4, len: 58, hue: 28, rarity: 0.5,
      names: ['Kerapu Lumpur', 'Kerapu Tikus', 'Kerapu Bebek', 'Kerapu Macan',
              'Kerapu Karang', 'Kerapu Bintik Biru', 'Kerapu Sunu', 'Kerapu Raja'] },
    { family: 'Tenggiri', depthBand: 1, bite: 'surge', value: 96, weight: 3.8, len: 84, hue: 198, rarity: 0.46,
      names: ['Tenggiri Batang', 'Tenggiri Papan', 'Tenggiri Kembang', 'Tenggiri Karang',
              'Tenggiri Selat', 'Tenggiri Sirip Biru', 'Tenggiri Bulan', 'Tenggiri Raja'] },
    { family: 'Pari', depthBand: 4, bite: 'still', value: 72, weight: 4.6, len: 70, hue: 160, rarity: 0.44,
      names: ['Pari Pasir', 'Pari Lumpur', 'Pari Kembang', 'Pari Karang',
              'Pari Bintik Biru', 'Pari Selat', 'Pari Bulan', 'Pari Raja'] },
    { family: 'Cumi', depthBand: 2, bite: 'double', value: 44, weight: 0.6, len: 34, hue: 330, rarity: 0.26,
      names: ['Cumi Sotong', 'Cumi Pasir', 'Cumi Karang', 'Cumi Sirip Lebar',
              'Cumi Selat', 'Cumi Bulan', 'Cumi Emas', 'Cumi Raja'] }
  ];

  // Pola gigitan cadangan: sebagian varian menyimpang dari pola keluarganya,
  // supaya membaca ketukan tetap perlu walau keluarga sudah dikenal.
  var BITE_CYCLE = ['tap', 'double', 'drag', 'still', 'surge'];

  BT.SPECIES = [];
  FAMILIES.forEach(function (fam, fi) {
    fam.names.forEach(function (name, vi) {
      var t = vi / 7; // 0 varian umum .. 1 varian raja
      var bandShift = (vi === 3 || vi === 6) ? (fi % 2 === 0 ? 1 : -1) : 0;
      BT.SPECIES.push({
        id: fi * 8 + vi,
        name: name,
        family: fam.family,
        depthBand: BT.clamp(fam.depthBand + bandShift, 0, 4),
        bite: vi === 5 ? BITE_CYCLE[(BITE_CYCLE.indexOf(fam.bite) + 2) % 5] : fam.bite,
        baseValue: Math.round(fam.value * (1 + t * 2.6)),
        baseWeight: +(fam.weight * (1 + t * 0.9)).toFixed(2),
        hue: (fam.hue + vi * 7) % 360,
        len: Math.round(fam.len * (1 + t * 0.45)),
        rarity: BT.clamp(fam.rarity + t * 0.45, 0, 0.97)
      });
    });
  });

  // 120 spesies x 3 bentuk ukuran = 360 forms yang bisa terkumpul di log.
  BT.SIZE_FORMS = [
    { key: 'kecil', label: 'Kecil', mult: 0.6 },
    { key: 'sedang', label: 'Sedang', mult: 1 },
    { key: 'babon', label: 'Babon', mult: 1.9 }
  ];

  BT.speciesForm = function (sp, formIdx) {
    var form = BT.SIZE_FORMS[formIdx] || BT.SIZE_FORMS[1];
    return {
      name: sp.name + ' ' + form.key,
      weight: +(sp.baseWeight * form.mult).toFixed(2),
      value: Math.round(sp.baseValue * form.mult)
    };
  };

  BT.FAMILIES = FAMILIES.map(function (f) { return f.family; });
  // Warna khas tiap keluarga untuk siluet ikan & log (hue varian pertama).
  BT.FAMILY_HUE = {};
  FAMILIES.forEach(function (f) { BT.FAMILY_HUE[f.family] = f.hue; });
  BT.TOTAL_FORMS = BT.SPECIES.length * BT.SIZE_FORMS.length; // 360
})();
