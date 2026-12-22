/* Roda Copot — 16 kart, 36 item, 48 pencapaian.
   Setiap item mengubah keadaan saat dipakai; item posisi belakang
   (comeback) bertier lebih kuat. Handler per kind ada di race.js. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};

  /* top = kecepatan puncak px/dtk, accel px/dtk^2, grip pengali belok,
     weight = ketahanan tabrakan, leanBonus = seberapa besar kemiringan
     membayar di tikungan searah. */
  var KART_ROWS = [
    ['melati',   'Melati Miring',    'Sari',   '#e4572e', '#ffd166', 312, 225, 0.98, 1.00, 1.15],
    ['gerobak',  'Gerobak Balap',    'Bambang', '#2a9d8f', '#fefae0', 298, 205, 1.05, 1.25, 0.85],
    ['lampion',  'Lampion Merah',    'Mei',    '#c0392b', '#f6e3b4', 326, 215, 0.90, 0.90, 1.25],
    ['odong',    'Odong-Odong',      'Dedi',   '#f4a261', '#264653', 290, 245, 1.00, 1.10, 0.95],
    ['bianglala','Bianglala',        'Rina',   '#ef476f', '#ffffff', 318, 230, 0.94, 0.85, 1.35],
    ['sate',     'Sate Madura',      'Hasan',  '#8d5a2b', '#ffd166', 305, 255, 0.96, 1.05, 1.00],
    ['kerupuk',  'Kerupuk Udang',    'Tini',   '#f2c14e', '#9c6644', 334, 200, 0.86, 0.80, 1.40],
    ['esteh',    'Es Teh Manis',     'Agus',   '#e9c46a', '#2a9d8f', 300, 220, 1.08, 0.95, 0.90],
    ['parkir',   'Tukang Parkir',    'Joko',   '#457b9d', '#f1faee', 294, 235, 1.10, 1.15, 0.80],
    ['layangan', 'Layangan Putus',   'Bima',   '#6a994e', '#f2e8cf', 322, 210, 0.92, 0.82, 1.30],
    ['bakso',    'Bakso Urat',       'Slamet', '#bc4749', '#f2e8cf', 296, 215, 1.02, 1.30, 0.75],
    ['cendol',   'Cendol Dawet',     'Ayu',    '#386641', '#a7c957', 308, 240, 1.00, 0.92, 1.05],
    ['martabak', 'Martabak Telur',   'Rudi',   '#dda15e', '#606c38', 302, 228, 0.99, 1.18, 0.88],
    ['kembang',  'Kembang Api',      'Laras',  '#9d0208', '#ffba08', 340, 195, 0.84, 0.78, 1.45],
    ['becak',    'Becak Turbo',      'Parman', '#577590', '#f9c74f', 288, 250, 1.06, 1.22, 0.82],
    ['copot',    'Roda Copot Asli',  'Dapin',  '#22223b', '#f2c14e', 316, 238, 0.97, 1.00, 1.50]
  ];
  RC.KARTS = KART_ROWS.map(function (r) {
    return { id: r[0], name: r[1], driver: r[2], color: r[3], accent: r[4],
             top: r[5], accel: r[6], grip: r[7], weight: r[8], leanBonus: r[9] };
  });
  RC.kartById = function (id) {
    for (var i = 0; i < RC.KARTS.length; i++) if (RC.KARTS[i].id === id) return RC.KARTS[i];
    return RC.KARTS[0];
  };

  /* kind: boost shield oil magnet repair projectile spin slow swaplean
     ghost wave spring tighten swapplace (14 handler di race.js).
     tier 1 = posisi depan, tier 3 = comeback posisi belakang. */
  var ITEM_ROWS = [
    ['cabai',      'Cabai Rawit',        '🌶', 'boost',     1, 1.0, 'Boost pedas singkat. Lidah terbakar, kart melesat.'],
    ['sambal',     'Sambal Botol',       'S!', 'boost',     2, 1.7, 'Boost lebih lama. Tuang semua, jangan sisakan.'],
    ['roket',      'Roket Kembang Api',  '🚀', 'boost',     3, 2.6, 'Boost comeback terkuat. Pegangan yang erat.'],
    ['tudung',     'Tudung Saji',        '◠',  'shield',    1, 3.0, 'Perisai tudung saji 3 detik. Lalat pun mental.'],
    ['payung',     'Payung Pasar',       '☂',  'shield',    2, 5.0, 'Perisai 5 detik, hujan dan proyektil lewat saja.'],
    ['tenda',      'Tenda Bongkar',      '⛺', 'shield',    3, 8.0, 'Perisai 8 detik. Satu lap hampir aman.'],
    ['minyak',     'Minyak Goreng',      '🛢', 'oil',       1, 1.0, 'Tumpahan oli di belakang. Yang kena berputar sekali.'],
    ['jelantah',   'Jelantah Bekas',     'J!', 'oil',       2, 1.6, 'Oli lebih licin, genangan lebih lebar.'],
    ['oli-mesin',  'Oli Mesin Tumpah',   'O!', 'oil',       3, 2.4, 'Dua genangan sekaligus. Bengkel menyesal.'],
    ['magnet-kecil','Magnet Kulkas',     '🧲', 'magnet',    1, 1.0, 'Menarik roda copot terdekat kembali, atau menarik lawan mendekat.'],
    ['magnet-roda','Magnet Roda',        'M!', 'magnet',    2, 1.6, 'Roda copot kembali DAN terpasang. Lawan terseret.'],
    ['magnet-raksasa','Magnet Raksasa',  '🧲', 'magnet',    3, 2.4, 'Semua roda copot di trek terbang pulang.'],
    ['kunci-pas',  'Kunci Pas',          '🔧', 'repair',    1, 1.0, 'Roda terburuk dikencangkan 1 tingkat, sambil jalan.'],
    ['kunci-inggris','Kunci Inggris',    'K!', 'repair',    2, 2.0, 'Roda terburuk dikencangkan 2 tingkat.'],
    ['bengkel',    'Bengkel Keliling',   '🛠', 'repair',    3, 4.0, 'Roda terburuk seperti baru, roda copot terpasang lagi.'],
    ['sandal',     'Sandal Jepit',       '🩴', 'projectile',1, 1.0, 'Lempar sandal ke depan. Kena = berputar sekali.'],
    ['kelapa',     'Kelapa Muda',        '🥥', 'projectile',2, 1.6, 'Kelapa meluncur lurus dan berat.'],
    ['durian',     'Durian Montong',     'D!', 'projectile',3, 2.4, 'Durian: berputar, plus satu roda longgar.'],
    ['klakson',    'Klakson Telolet',    '📣', 'spin',      1, 1.0, 'Telolet! Lawan terdekat kaget dan berputar sekali.'],
    ['petasan',    'Petasan Banting',    '🧨', 'spin',      2, 1.6, 'Dua lawan terdekat berputar sekali.'],
    ['meriam',     'Meriam Bambu',       '💥', 'spin',      3, 2.4, 'Semua lawan dalam jangkauan berputar sekali.'],
    ['lumpur',     'Lumpur Sawah',       'L!', 'slow',      1, 2.0, 'Lawan di depan melambat 2 detik.'],
    ['pasir',      'Pasir Pantai',       '🏖', 'slow',      2, 3.5, 'Lawan di depan melambat lebih lama.'],
    ['banjir',     'Banjir Kiriman',     '🌊', 'slow',      3, 5.0, 'Semua lawan di depan terendam dan melambat.'],
    ['tukar-miring','Tukar Miring',      '⇄',  'swaplean',  1, 1.0, 'Kemiringanmu pindah sisi. Tikungan lain yang jadi cepat.'],
    ['cermin',     'Cermin Spion',       '🪞', 'swaplean',  2, 1.6, 'Tukar miring plus boost kecil.'],
    ['dunia-terbalik','Dunia Terbalik',  '↺',  'swaplean',  3, 2.4, 'Tukar miring, dan lawan terdekat ikut tertukar miringnya.'],
    ['kain-putih', 'Kain Putih',         '👻', 'ghost',     1, 2.5, 'Jadi hantu 2,5 detik: tembus kart dan rumput tanpa melambat.'],
    ['kuntilanak', 'Tawa Kuntilanak',    'H!', 'ghost',     2, 4.0, 'Hantu 4 detik. Lawan minggir sendiri.'],
    ['genderuwo',  'Genderuwo',          'G!', 'ghost',     3, 6.0, 'Hantu 6 detik plus boost. Pasar malam minggir.'],
    ['ombak',      'Ombak Kecil',        '~',  'wave',      2, 1.6, 'Gelombang mendorong lawan di sekitar menjauh dan melambat.'],
    ['tsunami',    'Ombak Pasar',        '≈',  'wave',      3, 2.4, 'Gelombang besar menyapu semua lawan di dekatmu.'],
    ['pegas',      'Pegas Kasur',        '🌀', 'spring',    2, 1.6, 'Melompat ke depan melewati kerumunan.'],
    ['ketapel',    'Ketapel Raksasa',    'Y!', 'spring',    3, 2.4, 'Terlempar jauh ke depan, mendarat dengan boost.'],
    ['kencang-semua','Kencangkan Semua', '⚙',  'tighten',   2, 1.0, 'Semua roda dikencangkan 1 tingkat sekaligus.'],
    ['tukar-posisi','Tukar Posisi',      '⇅',  'swapplace', 3, 1.0, 'Bertukar tempat dengan kart tepat di depanmu.']
  ];
  RC.ITEMS = ITEM_ROWS.map(function (r) {
    return { id: r[0], name: r[1], short: r[2], kind: r[3], tier: r[4], power: r[5], desc: r[6] };
  });
  RC.itemById = function (id) {
    for (var i = 0; i < RC.ITEMS.length; i++) if (RC.ITEMS[i].id === id) return RC.ITEMS[i];
    return null;
  };

  /* check = ekspresi statistik "kunci>=n" yang dievaluasi run.js.
     Semua kunci benar-benar dihitung dari balapan sungguhan. */
  var ACH_ROWS = [
    ['start-1', 'Gas Pertama', 'Menyelesaikan balapan pertamamu.', 'races>=1'],
    ['start-10', 'Langganan Pasar', 'Menyelesaikan 10 balapan.', 'races>=10'],
    ['start-25', 'Anak Pasar Malam', 'Menyelesaikan 25 balapan.', 'races>=25'],
    ['start-50', 'Penjaga Lampion', 'Menyelesaikan 50 balapan.', 'races>=50'],
    ['win-1', 'Juara Satu', 'Menang balapan pertamamu.', 'wins>=1'],
    ['win-5', 'Raja Tikungan', 'Menang 5 balapan.', 'wins>=5'],
    ['win-15', 'Legenda Melati', 'Menang 15 balapan.', 'wins>=15'],
    ['podium-1', 'Naik Podium', 'Finis 3 besar pertama kali.', 'podiums>=1'],
    ['podium-10', 'Wajah Podium', 'Finis 3 besar 10 kali.', 'podiums>=10'],
    ['cup-1', 'Piala Pertama', 'Menyelesaikan satu piala penuh.', 'cupsDone>=1'],
    ['cup-win', 'Angkat Piala', 'Menjuarai satu piala.', 'cupsWon>=1'],
    ['cup-6', 'Kolektor Piala', 'Menyelesaikan 6 piala.', 'cupsDone>=6'],
    ['drift-1', 'Drift Pertama', 'Drift sampai boost menyala.', 'drifts>=1'],
    ['drift-25', 'Tukang Drift', '25 kali drift-boost.', 'drifts>=25'],
    ['drift-100', 'Asap Ban', '100 kali drift-boost.', 'drifts>=100'],
    ['boost-10', 'Pad Melompat', 'Menginjak 10 boost pad.', 'boostPads>=10'],
    ['boost-50', 'Pad Langganan', 'Menginjak 50 boost pad.', 'boostPads>=50'],
    ['item-1', 'Kotak Pertama', 'Mengambil dan memakai item pertama.', 'itemsUsed>=1'],
    ['item-25', 'Kolektor Item', 'Memakai 25 item.', 'itemsUsed>=25'],
    ['item-100', 'Gudang Pasar', 'Memakai 100 item.', 'itemsUsed>=100'],
    ['crash-1', 'Senggolan Pertama', 'Tabrakan pertama yang melonggarkan roda.', 'crashes>=1'],
    ['crash-25', 'Bodi Penyok', '25 tabrakan melonggarkan roda.', 'crashes>=25'],
    ['lean-1', 'Miring Pertama', 'Mencapai kemiringan besar pertama kali.', 'bigLeans>=1'],
    ['lean-corner-5', 'Miring Itu Cepat', '5 tikungan searah miring dengan bonus penuh.', 'leanCorners>=5'],
    ['lean-corner-25', 'Penari Miring', '25 tikungan searah miring.', 'leanCorners>=25'],
    ['lean-corner-75', 'Satu Roda di Udara', '75 tikungan searah miring.', 'leanCorners>=75'],
    ['wheel-off-1', 'Copot!', 'Satu rodamu lepas total pertama kali.', 'wheelsOff>=1'],
    ['wheel-off-10', 'Kolektor Roda', '10 roda lepas total sepanjang karier.', 'wheelsOff>=10'],
    ['wheel-hit', 'Roda Menyerang', 'Roda copotmu menabrak lawan sampai berputar.', 'wheelHits>=1'],
    ['pit-1', 'Pit Pertama', 'Pit stop pertamamu.', 'pitStops>=1'],
    ['pit-10', 'Pit Langganan', '10 kali pit stop.', 'pitStops>=10'],
    ['pit-comeback', 'Pit Lalu Podium', 'Pit stop lalu tetap finis 3 besar.', 'pitPodiums>=1'],
    ['shortcut-1', 'Jalan Tikus', 'Melewati shortcut pertama kali.', 'shortcuts>=1'],
    ['shortcut-20', 'Hafal Gang', 'Melewati shortcut 20 kali.', 'shortcuts>=20'],
    ['spin-foe-5', 'Pemutar Lawan', 'Membuat lawan berputar 5 kali.', 'spinsCaused>=5'],
    ['spin-foe-25', 'Badai Pasar', 'Membuat lawan berputar 25 kali.', 'spinsCaused>=25'],
    ['comeback-1', 'Comeback', 'Menang setelah sempat posisi 6 atau lebih belakang.', 'comebacks>=1'],
    ['photo', 'Foto Finis', 'Menang dengan selisih di bawah 1 detik.', 'photoFinishes>=1'],
    ['clean', 'Tanpa Senggolan', 'Finis tanpa satu pun roda longgar.', 'cleanRaces>=1'],
    ['lean-win', 'Menang Sambil Miring', 'Menang dengan kemiringan besar di lap terakhir.', 'leanWins>=1'],
    ['tracks-6', 'Keliling Enam Kota', 'Balapan di 6 trek berbeda.', 'tracksRaced>=6'],
    ['tracks-24', 'Semua Trek', 'Balapan di seluruh 24 trek.', 'tracksRaced>=24'],
    ['karts-8', 'Ganti-ganti Kart', 'Balapan dengan 8 kart berbeda.', 'kartsUsed>=8'],
    ['karts-16', 'Semua Kart', 'Balapan dengan seluruh 16 kart.', 'kartsUsed>=16'],
    ['rain-win', 'Juara Hujan', 'Menang di cuaca Hujan Pasar.', 'rainWins>=1'],
    ['weather-4', 'Segala Cuaca', 'Balapan di 4 cuaca berbeda.', 'weathersRaced>=4'],
    ['career-24', 'Karier Seperempat', 'Menyelesaikan 24 balapan karier.', 'careerRaces>=24'],
    ['career-96', 'Karier Tamat', 'Menyelesaikan 96 balapan karier.', 'careerRaces>=96']
  ];
  RC.ACHIEVEMENTS = ACH_ROWS.map(function (r) {
    return { id: r[0], name: r[1], desc: r[2], check: r[3] };
  });
})();
