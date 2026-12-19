// Pos Udara Terakhir — konfigurasi, kargo, pesawat, pencapaian.
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};

  PUT.CONFIG = {
    title: 'Pos Udara Terakhir',
    subtitle: 'Surat terakhir harus sampai sebelum badai.',
    worldSize: 24000,          // meter, dunia membentang -12000..12000
    gravity: 9.81,
    fuelKgPerL: 0.72,
    ringRadiusM: 300,
    ringAltToleranceM: 170,
    version: '1.0.0'
  };

  // 24 jenis kargo — beratnya beda nyata, dari surat 2 kg sampai mesin perahu 180 kg.
  // [id, nama, kg, warna, ikon, rapuh, deskripsi]
  var CARGO = [
    ['surat',        'Kantong Surat',        2,   '#e8dcc0', '✉', false, 'Surat kampung, ringan tapi tak ternilai.'],
    ['kartu-pos',    'Kartu Pos Bergambar',  3,   '#f2c14e', '▣', false, 'Kartu pos dari pelancong yang singgah.'],
    ['dokumen',      'Dokumen Desa',         5,   '#d9c9a3', '▤', false, 'Akta dan surat tanah untuk kantor kecamatan.'],
    ['obat',         'Kotak Obat',           8,   '#e4572e', '✚', true,  'Obat puskesmas, jangan diguncang keras.'],
    ['vaksin',       'Vaksin Dingin',       12,   '#7fb5b5', '❄', true,  'Harus tetap dingin, terbanglah cepat.'],
    ['buku',         'Buku Sekolah',        18,   '#4a7c59', '▦', false, 'Buku pelajaran untuk sekolah pulau seberang.'],
    ['benih',        'Benih Padi',          22,   '#a3b18a', '❧', false, 'Benih unggul musim tanam ini.'],
    ['kopi',         'Karung Kopi',         30,   '#6f4e37', '☕', false, 'Kopi robusta dari lereng gunung.'],
    ['rempah',       'Rempah Kering',       26,   '#bc6c25', '✿', false, 'Pala dan cengkeh, baunya memenuhi kokpit.'],
    ['ikan-asin',    'Ikan Asin',           34,   '#90a4ae', '><>', false, 'Hasil laut yang diawetkan nelayan.'],
    ['kamera',       'Kamera Udara',        15,   '#37474f', '◎', true,  'Kamera pemetaan, lensa mahal di dalamnya.'],
    ['radio',        'Radio Desa',          20,   '#5d4037', '♫', true,  'Radio satu-satunya penghubung kampung.'],
    ['penumpang',    'Penumpang',           68,   '#c1666b', '☺', false, 'Satu orang, satu koper kecil, banyak cerita.'],
    ['guru',         'Guru Keliling',       62,   '#4281a4', '✎', false, 'Guru yang mengajar bergilir antar pulau.'],
    ['bidan',        'Bidan Desa',          58,   '#d4a0a7', '♥', false, 'Dipanggil ke pulau seberang, jangan terlambat.'],
    ['semen',        'Semen',               50,   '#9e9e9e', '▩', false, 'Untuk fondasi dermaga baru.'],
    ['papan',        'Papan Kayu',          44,   '#a1887f', '═', false, 'Papan untuk perahu yang bocor.'],
    ['aki',          'Aki Generator',       38,   '#f9a825', 'ϟ', true,  'Berat dan penuh asam, ikat yang kuat.'],
    ['bahan-bakar',  'Jeriken Solar',       40,   '#ef6c00', '⛽', true,  'Solar untuk generator kampung.'],
    ['mesin-perahu', 'Mesin Perahu',       180,   '#263238', '⚙', false, 'Mesin tempel besar. Pesawat akan terasa sekali.'],
    ['jaring',       'Jaring Nelayan',      28,   '#546e7a', '≋', false, 'Jaring baru, masih bau pabrik.'],
    ['kelapa',       'Kelapa Kopra',        36,   '#795548', '●', false, 'Kopra siap jual ke kota.'],
    ['alat-medis',   'Alat Medis',          24,   '#eceff1', '✙', true,  'Peralatan operasi kecil untuk klinik pulau.'],
    ['surat-penting','Surat Kilat Khusus',   4,   '#b71c1c', '★', false, 'Segel merah. Apa pun isinya, ini mendesak.']
  ];
  PUT.CARGO_TYPES = CARGO.map(function (c) {
    return { id: c[0], name: c[1], kg: c[2], color: c[3], icon: c[4], fragile: c[5], desc: c[6] };
  });
  PUT.cargoById = function (id) {
    for (var i = 0; i < PUT.CARGO_TYPES.length; i++) if (PUT.CARGO_TYPES[i].id === id) return PUT.CARGO_TYPES[i];
    return PUT.CARGO_TYPES[0];
  };

  // 12 pesawat — statistik beda nyata, dibuka bertahap lewat misi selesai.
  // [id, nama, kosongKg, maxKargoKg, hp, cruiseKmh, stallKmh, fuelL, belokDeg/s, climbMs, bukaSetelahMisi, warna, aksen, bentangM, panjangM, deskripsi]
  var PLANES = [
    ['capung',    'Capung Pos',      420, 140,  85, 145, 62,  90, 26, 7.5, 0,  '#e4572e', '#f2c14e', 9.2, 6.8, 'Pesawat pos pertama, ringan dan pemaaf.'],
    ['layang',    'Layang Pagi',     460, 170,  95, 158, 65, 100, 25, 8.4, 2,  '#f2c14e', '#264653', 9.6, 7.1, 'Sayap panjang, melayang enak di thermal.'],
    ['ombak',     'Ombak Kecil',     520, 210, 110, 168, 68, 115, 24, 9.0, 4,  '#2a9d8f', '#e9c46a', 10.0, 7.4, 'Dibuat untuk angin laut yang iseng.'],
    ['kabut',     'Penembus Kabut',  560, 230, 125, 176, 70, 130, 23, 9.7, 6,  '#7fb5b5', '#264653', 10.4, 7.8, 'Lampu kabut terang, instrumen lengkap.'],
    ['karang',    'Karang Terbang',  610, 270, 140, 184, 72, 145, 22, 10.3, 9,  '#e76f51', '#f4f1de', 10.8, 8.1, 'Rangka kuat untuk landasan pendek berbatu.'],
    ['badai',     'Anak Badai',      650, 300, 160, 196, 75, 160, 21, 11.4, 12, '#264653', '#e9c46a', 11.2, 8.5, 'Berani terbang saat yang lain menunggu.'],
    ['nuri',      'Nuri Merah',      590, 260, 150, 205, 74, 140, 27, 11.0, 15, '#c1666b', '#f2c14e', 10.2, 7.9, 'Lincah, belokannya tajam seperti burung.'],
    ['gajah',     'Gajah Udara',     820, 460, 210, 188, 80, 220, 16, 8.8, 18, '#606c38', '#dda15e', 13.5, 10.2, 'Angkut mesin perahu pun masih sanggup.'],
    ['elang',     'Elang Gunung',    700, 330, 190, 218, 78, 180, 20, 13.4, 22, '#bc6c25', '#283618', 12.0, 9.0, 'Menanjak seperti tidak kenal gravitasi.'],
    ['senja',     'Senja Terakhir',  640, 310, 175, 226, 76, 170, 24, 12.3, 27, '#7f5539', '#f2c14e', 11.0, 8.6, 'Cepat, untuk surat yang tak bisa menunggu.'],
    ['samudra',   'Samudra Raya',    950, 560, 260, 232, 84, 300, 15, 11.9, 33, '#1d3557', '#a8dadc', 15.0, 11.4, 'Dua tangki besar, jangkauan antar kepulauan.'],
    ['legenda',   'Pos Legenda',     780, 430, 300, 258, 82, 260, 23, 15.8, 42, '#b71c1c', '#f2c14e', 12.6, 9.8, 'Pesawat yang diceritakan di setiap dermaga.']
  ];
  PUT.PLANES = PLANES.map(function (p) {
    return {
      id: p[0], name: p[1], emptyKg: p[2], maxCargoKg: p[3], engineHp: p[4],
      cruiseKmh: p[5], stallKmh: p[6], fuelL: p[7], turnDeg: p[8], climbMs: p[9],
      unlockMissions: p[10], color: p[11], accent: p[12], wingspanM: p[13],
      lengthM: p[14], desc: p[15]
    };
  });
  PUT.planeById = function (id) {
    for (var i = 0; i < PUT.PLANES.length; i++) if (PUT.PLANES[i].id === id) return PUT.PLANES[i];
    return PUT.PLANES[0];
  };

  // 36 pencapaian.
  var ACH = [
    ['first-flight', 'Terbang Pertama', 'Selesaikan misi pertamamu.', '✈'],
    ['first-letter', 'Surat Pertama', 'Antar kantong surat pertamamu.', '✉'],
    ['ten-missions', 'Sepuluh Sortie', 'Selesaikan 10 misi.', '✦'],
    ['twenty-five', 'Kurir Kepulauan', 'Selesaikan 25 misi.', '✦'],
    ['fifty', 'Setengah Jalan', 'Selesaikan 50 misi.', '★'],
    ['all-96', 'Pos Udara Terakhir', 'Selesaikan semua 96 misi.', '♛'],
    ['heavy-100', 'Seratus Kilo', 'Terbang dengan muatan 100 kg atau lebih.', '⚖'],
    ['heavy-200', 'Dua Ratus Kilo', 'Terbang dengan muatan 200 kg atau lebih.', '⚖'],
    ['heavy-400', 'Gajah Terbang', 'Terbang dengan muatan 400 kg atau lebih.', '🐘'],
    ['engine-run', 'Mesin Perahu', 'Antar satu mesin perahu dengan selamat.', '⚙'],
    ['soft-touch', 'Sentuhan Sutra', 'Mendarat dengan penurunan di bawah 1 m/s.', '🪶'],
    ['no-damage', 'Tanpa Goresan', 'Selesaikan misi tanpa kerusakan sama sekali.', '◇'],
    ['night-owl', 'Burung Malam', 'Selesaikan misi malam berkabut.', '☾'],
    ['storm-rider', 'Penunggang Badai', 'Selesaikan misi badai.', 'ϟ'],
    ['fog-cutter', 'Pembelah Kabut', 'Selesaikan misi berkabut.', '≋'],
    ['medic', 'Malaikat Obat', 'Antar obat atau vaksin 5 kali.', '✚'],
    ['passenger-10', 'Sopir Langit', 'Antar 10 penumpang dengan selamat.', '☺'],
    ['photo-5', 'Mata Elang', 'Selesaikan 5 misi foto udara.', '◎'],
    ['patrol-5', 'Penjaga Laut', 'Selesaikan 5 misi patroli.', '⚓'],
    ['kg-1000', 'Satu Ton', 'Antar total 1.000 kg kargo.', '▩'],
    ['kg-5000', 'Lima Ton', 'Antar total 5.000 kg kargo.', '▩'],
    ['kg-20000', 'Dua Puluh Ton', 'Antar total 20.000 kg kargo.', '▩'],
    ['fast-delivery', 'Lebih Cepat dari Par', 'Selesaikan misi di bawah waktu par.', '⏱'],
    ['fuel-saver', 'Hemat Bensin', 'Selesaikan misi dengan sisa bahan bakar di atas 60%.', '⛽'],
    ['low-fuel', 'Tetes Terakhir', 'Mendarat dengan bahan bakar di bawah 5%.', '⚠'],
    ['stall-recover', 'Lolos Stall', 'Pulih dari stall tanpa kerusakan.', '↗'],
    ['thermal-ride', 'Menunggang Thermal', 'Naik 100 m hanya dibantu thermal gunung.', '♨'],
    ['arch-visit', 'Delapan Kepulauan', 'Selesaikan misi di semua 8 kepulauan.', '🗺'],
    ['all-cargo', 'Semua Jenis Kargo', 'Antar 24 jenis kargo yang berbeda.', '▦'],
    ['all-planes', 'Hanggar Penuh', 'Buka semua 12 pesawat.', '✈'],
    ['score-10000', 'Sepuluh Ribu', 'Kumpulkan total skor 10.000.', '✦'],
    ['score-50000', 'Lima Puluh Ribu', 'Kumpulkan total skor 50.000.', '★'],
    ['gentle-fragile', 'Tangan Lembut', 'Antar kargo rapuh tanpa kerusakan.', '❄'],
    ['long-haul', 'Jarak Jauh', 'Selesaikan misi dengan par di atas 240 detik.', '➤'],
    ['dawn-patrol', 'Patroli Fajar', 'Selesaikan misi patroli tanpa kerusakan.', '☀'],
    ['legend', 'Legenda Dermaga', 'Selesaikan misi memakai Pos Legenda.', '♛']
  ];
  PUT.ACHIEVEMENTS = ACH.map(function (a) {
    return { id: a[0], name: a[1], desc: a[2], icon: a[3] };
  });
})();
