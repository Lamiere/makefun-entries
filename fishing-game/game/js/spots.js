// Bagan Terakhir — 24 spot (8 lokasi x 3 pita kedalaman) & 36 event malam.
// effect: biteRate (pengali peluang sambaran), rareBoost (0..1 dorongan langka),
// tensionEase (pengali kenaikan tegangan, <1 = tali lebih forgiving).
(function () {
  'use strict';
  var BT = window.BT = window.BT || {};

  var LOCATIONS = [
    { name: 'Ujung Bagan', depth: 14, current: 0.25, bonus: 0.05, note: 'Di bawah lampu utama' },
    { name: 'Karang Dangkal', depth: 9, current: 0.15, bonus: 0.12, note: 'Baronang & kerapu muda' },
    { name: 'Muara Sungai', depth: 7, current: 0.35, bonus: 0.02, note: 'Belanak saat pasang' },
    { name: 'Palung Tengah', depth: 32, current: 0.3, bonus: 0.2, note: 'Kakap & pari besar' },
    { name: 'Tepi Mangrove', depth: 6, current: 0.1, bonus: 0.06, note: 'Tenang, ikan kecil rapat' },
    { name: 'Bangkai Kapal', depth: 24, current: 0.2, bonus: 0.28, note: 'Sarang kerapu raja' },
    { name: 'Arus Selat', depth: 20, current: 0.85, bonus: 0.16, note: 'Tongkol & tenggiri lewat' },
    { name: 'Laguna Tenang', depth: 11, current: 0.05, bonus: 0.09, note: 'Cumi berkumpul di cahaya' }
  ];
  var BANDS = [
    { suffix: 'Dangkal', depthMult: 0.55, bonusAdd: 0 },
    { suffix: 'Tengah', depthMult: 1, bonusAdd: 0.04 },
    { suffix: 'Dalam', depthMult: 1.6, bonusAdd: 0.1 }
  ];

  BT.SPOTS = [];
  LOCATIONS.forEach(function (loc, li) {
    BANDS.forEach(function (band, bi) {
      BT.SPOTS.push({
        id: li * 3 + bi,
        name: loc.name + ' · ' + band.suffix,
        location: loc.name,
        depth: Math.round(loc.depth * band.depthMult),
        current: BT.clamp(loc.current + bi * 0.08, 0, 1),
        bonus: +(loc.bonus + band.bonusAdd).toFixed(2),
        note: loc.note
      });
    });
  });

  function ev(id, name, desc, biteRate, rareBoost, tensionEase) {
    return { id: id, name: name, desc: desc,
             effect: { biteRate: biteRate, rareBoost: rareBoost, tensionEase: tensionEase } };
  }

  BT.EVENTS = [
    // Bulan & cahaya (6)
    ev('purnama', 'Bulan Purnama', 'Cahaya bulan menyaingi lampu bagan; ikan menyebar.', 0.85, 0.15, 1),
    ev('bulan-sabit', 'Bulan Sabit Tipis', 'Gelap pas; lampu bagan jadi satu-satunya cahaya.', 1.25, 0.05, 1),
    ev('tanpa-bulan', 'Malam Tanpa Bulan', 'Plankton dan ikan kecil merapat ke lampu.', 1.4, 0.1, 1),
    ev('bulan-merah', 'Bulan Merah Rendah', 'Predator besar berani naik ke tengah.', 1.1, 0.3, 1.05),
    ev('bintang-jatuh', 'Hujan Bintang Kecil', 'Langit bersih, air seperti kaca.', 1.15, 0.2, 0.95),
    ev('awan-bulan', 'Awan Menutup Bulan', 'Cahaya lampu makin pekat di air.', 1.3, 0.05, 1),
    // Cuaca (8)
    ev('gerimis', 'Gerimis Tipis', 'Permukaan beriak; sambaran terasa samar.', 1.2, 0.05, 1),
    ev('hujan-lebat', 'Hujan Lebat Sebentar', 'Ikan turun ke bawah, gigitan melambat.', 0.7, 0.1, 0.9),
    ev('angin-darat', 'Angin Darat', 'Bau mangrove terbawa; belanak aktif.', 1.2, 0, 1),
    ev('angin-laut', 'Angin Laut Kencang', 'Bagan bergoyang; tegangan tali naik-turun.', 0.95, 0.1, 1.2),
    ev('kabut-tipis', 'Kabut Tipis di Air', 'Lampu berpendar; cumi mendekat.', 1.25, 0.15, 1),
    ev('petir-jauh', 'Petir di Kejauhan', 'Ikan gelisah, menyambar cepat.', 1.35, 0.1, 1.1),
    ev('udara-dingin', 'Udara Dingin Turun', 'Ikan dasar malas bergerak.', 0.8, 0.2, 0.9),
    ev('malam-lembap', 'Malam Lembap Tenang', 'Kondisi standar nelayan bagan.', 1.1, 0.05, 1),
    // Pasang & arus (6)
    ev('pasang-naik', 'Pasang Naik', 'Air masuk membawa ikan muara.', 1.3, 0.05, 1),
    ev('pasang-turun', 'Pasang Turun', 'Arus keluar menarik ikan ke selat.', 1.15, 0.15, 1.05),
    ev('air-tenang', 'Air Mati (Slack)', 'Arus berhenti; umpan menggantung sempurna.', 1.2, 0.1, 0.85),
    ev('arus-kuat', 'Arus Kuat Lewat', 'Umpan terseret; ikan pelagis berpesta.', 1.1, 0.2, 1.15),
    ev('ombak-kecil', 'Ombak Kecil Beraturan', 'Bagan berayun pelan seperti buaian.', 1.05, 0.05, 0.95),
    ev('pusaran-kecil', 'Pusaran Kecil di Tiang', 'Ikan kecil berputar di bawah bagan.', 1.3, 0.05, 1),
    // Plankton & kehidupan laut (8)
    ev('plankton', 'Plankton Menyala', 'Air berpendar biru; seluruh rantai makanan bangun.', 1.55, 0.35, 1),
    ev('gerombolan-teri', 'Gerombolan Teri Lewat', 'Predator mengintai di tepi cahaya.', 1.4, 0.25, 1.05),
    ev('cumi-naik', 'Cumi Naik ke Permukaan', 'Mata cumi memantulkan lampu di mana-mana.', 1.3, 0.15, 1),
    ev('ubur-ubur', 'Ubur-ubur Bercahaya', 'Indah, tapi ikan menjaga jarak.', 0.85, 0.2, 1),
    ev('lumba-jauh', 'Lumba-lumba di Kejauhan', 'Ikan kecil panik merapat ke bagan.', 1.25, 0.1, 1),
    ev('penyu-lewat', 'Penyu Lewat Pelan', 'Pertanda baik kata orang bagan.', 1.1, 0.3, 0.9),
    ev('ikan-terbang', 'Ikan Terbang Melompat', 'Ada yang mengejar di bawah permukaan.', 1.2, 0.2, 1.05),
    ev('kepiting-naik', 'Kepiting Naik ke Tiang', 'Umpan dasar disambut ramai.', 1.15, 0.05, 1),
    // Suasana bagan (4)
    ev('lampu-redup', 'Lampu Meredup Sebentar', 'Generator batuk; ikan menyebar lalu kembali.', 0.75, 0.1, 1),
    ev('lampu-terang', 'Lampu Baru Diganti', 'Cahaya putih bersih menembus air.', 1.35, 0.1, 1),
    ev('kopi-nelayan', 'Kopi & Gorengan Naik', 'Semangat pulih, tangan lebih sabar.', 1.05, 0.05, 0.85),
    ev('radio-pelan', 'Radio Pelan dari Darat', 'Lagu lama, malam terasa panjang.', 1.05, 0.1, 0.9),
    // Langka (4)
    ev('arus-emas', 'Arus Emas', 'Air hangat membawa ikan-ikan raja.', 1.2, 0.6, 1.1),
    ev('malam-seribu-bintang', 'Malam Seribu Bintang', 'Semua terasa mungkin malam ini.', 1.3, 0.45, 0.95),
    ev('bayangan-besar', 'Bayangan Besar di Bawah', 'Sesuatu yang besar berputar di tepi cahaya…', 1.05, 0.7, 1.15),
    ev('hening-total', 'Hening Total', 'Tidak ada angin, tidak ada ombak. Menunggu.', 0.9, 0.4, 0.85)
  ];

  // Label arus untuk HUD spot: pemain membaca kondisi sebelum melempar.
  BT.currentLabel = function (spot) {
    if (spot.current < 0.2) return 'arus tenang';
    if (spot.current < 0.5) return 'arus sedang';
    if (spot.current < 0.75) return 'arus kuat';
    return 'arus sangat kuat';
  };
})();
