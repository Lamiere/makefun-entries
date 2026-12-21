// Data puzzle: 144 puzzle berantai antar-jam (12 per kamar), 72 benda,
// 36 clue tertulis, 24 catatan tamu, 48 pencapaian, dan kunci terakhir
// deduksi jam kematian pemilik losmen dari lima clue.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});
  var hash = PUT.hash;

  var ITEM_NAMES = [
    'kunci kuningan', 'kunci besi', 'obeng kecil', 'lilin', 'korek api',
    'baterai radio', 'antena patah', 'kaca pembesar', 'gunting', 'jarum jahit',
    'benang merah', 'koin perak', 'koin tembaga', 'tiket kereta', 'foto lama',
    'surat belum terkirim', 'botol minyak', 'sisir kayu', 'cermin saku',
    'jam saku rusak', 'pena tinta', 'buku catatan', 'paku payung', 'tali rafia',
    'sendok perak', 'gelas retak', 'piring seng', 'sapu lidi', 'ember kecil',
    'handuk lusuh', 'sarung', 'peci', 'selendang', 'kacamata', 'payung hitam',
    'tas kulit', 'dompet kosong', 'stempel', 'sempoa kecil', 'gitar mini',
    'kaset keroncong', 'piringan hitam', 'botol obat', 'perban', 'daun sirih',
    'kapur sirih', 'tembakau', 'pipa rokok', 'asbak', 'lampu minyak',
    'sumbu lampu', 'kunci pas', 'tang', 'palu kecil', 'sekrup', 'engsel pintu',
    'gembok kecil', 'rantai besi', 'kawat', 'magnet', 'kompas', 'peta Jakarta',
    'jadwal kereta', 'kar cis bioskop', 'undangan kawin', 'akta tanah',
    'kwitansi losmen', 'buku tamu sobek', 'cap pos', 'amplop cokelat',
    'meterai', 'tinta cap', 'penggaris kayu'
  ]; // 72

  var CLUE_TEXTS = [
    'Bayangan jarum menunjuk retakan di dinding.',
    'Radio hanya jujur pada jam siarannya.',
    'Tamu yang sudah pergi masih meninggalkan benda.',
    'Cermin di sini memantulkan jam lain.',
    'Laci hanya mau terbuka pada jamnya.',
    'Angka di kalender bukan tanggal, itu jam.',
    'Dengarkan kereta tengah malam, hitung gerbongnya.',
    'Foto lama: jam di dinding menunjukkan waktunya.',
    'Yang diambil malam hari dipakai pagi hari.',
    'Kunci terakhir tidak menerima tebakan.',
    'Lima kamar menyimpan lima potong jam kematian.',
    'Pemilik losmen selalu mengunci jamnya sendiri.'
  ];

  var NOTE_TEXTS = [
    'Menginap semalam, bayar di muka. — tamu',
    'Radio jangan dipindah, antenanya rapuh.',
    'Kalau dengar langkah jam tiga, jangan dibuka.',
    'Sarapan bubur jam enam, jangan telat.',
    'Kamar sebelah berisik tiap tengah malam.',
    'Titip kunci di meja depan, terima kasih.',
    'Air panas hanya sampai jam sembilan.',
    'Jangan putar jam dinding, itu jam pemilik.',
    'Hujan bocor di sudut, ember sudah disiapkan.',
    'Besok kereta pertama jam lima pagi.',
    'Mohon maaf, handuknya tinggal satu.',
    'Yang menemukan foto ini, tolong kembalikan.'
  ];

  var ACH_NAMES = [
    'Penjaga malam', 'Pemutar jam', 'Pendengar radio', 'Pembaca bayangan',
    'Tamu hantu pertama', 'Cermin pertama', 'Laci pertama', 'Keypad pertama',
    'Dial pertama', 'Kunci pertama', 'Kamar pertama bebas', 'Setengah losmen',
    'Semua kamar', 'Tanpa hint', 'Hint bijak', 'Kolektor benda',
    'Pembaca clue', 'Pembaca catatan', 'Deduksi benar', 'Jam kematian',
    'Pintu terakhir', 'Fajar di Melati', 'Hujan reda', 'Kereta lewat',
    'Lilin menyala', 'Radio jernih', 'Bayangan tepat', 'Cermin jernih',
    'Laci kosong', 'Saku penuh', 'Tangan ringan', 'Langkah pelan',
    'Napas ditahan', 'Berani jam tiga', 'Berani tengah malam', 'Pagi pertama',
    'Senja pertama', 'Siang bolong', 'Semua jam dicoba', 'Putaran penuh',
    'Mundur selangkah', 'Maju selangkah', 'Tepat waktu', 'Terlambat semenit',
    'Kunci kuningan', 'Kunci besi', 'Pintu berderit', 'Losmen bebas'
  ]; // 48

  var rooms = PUT.Rooms.all;
  var items = [], clues = [], notes = [], puzzles = [], achievements = [];

  // Kode keypad per kamar: empat angka deterministik dari id kamar.
  function keypadCode(room) {
    var n = Math.floor(hash(room.id + ':keypad') * 9000) + 1000;
    return String(n);
  }
  // Angka dial per kamar: 0..59.
  function dialNumber(room) {
    return Math.floor(hash(room.id + ':dial') * 60);
  }

  rooms.forEach(function (room, ri) {
    // 6 benda per kamar = 72. Benda hanya ada pada jam tertentu.
    for (var k = 0; k < 6; k++) {
      var item = {
        id: 'benda-' + ri + '-' + k,
        roomId: room.id,
        name: ITEM_NAMES[ri * 6 + k],
        // Jam benda ini bisa diambil; di jam lain benda tidak ada di ruangan.
        hour: (room.ghostHour + k * 4) % 24,
        spot: ['meja', 'laci', 'bawah bantal', 'lemari', 'jendela', 'cermin'][k]
      };
      items.push(item);
    }
    // 3 clue tertulis per kamar = 36.
    for (var c = 0; c < 3; c++) {
      clues.push({
        id: 'clue-' + ri + '-' + c,
        roomId: room.id,
        text: CLUE_TEXTS[(ri * 3 + c) % CLUE_TEXTS.length],
        hour: (room.shadowHour + c * 8) % 24
      });
    }
    // 2 catatan tamu per kamar = 24.
    for (var nI = 0; nI < 2; nI++) {
      notes.push({
        id: 'catatan-' + ri + '-' + nI,
        roomId: room.id,
        guest: room.guest,
        text: NOTE_TEXTS[(ri * 2 + nI) % NOTE_TEXTS.length]
      });
    }
  });

  // Rantai 12 puzzle per kamar. Urutan jenis tetap agar rantai bisa
  // dipikirkan: bayangan -> ambil -> radio -> keypad -> hantu -> pakai
  // -> cermin -> dial -> laci -> kunci -> catatan -> pintu.
  // Tiap langkah mensyaratkan langkah sebelumnya; benda diambil di satu
  // jam dan dipakai di jam lain.
  var CHAIN = ['bayangan', 'ambil', 'radio', 'keypad', 'hantu', 'pakai',
    'cermin', 'dial', 'laci', 'kunci', 'catatan', 'pintu'];
  rooms.forEach(function (room, ri) {
    var roomItems = items.filter(function (it) { return it.roomId === room.id; });
    var roomClues = clues.filter(function (cl) { return cl.roomId === room.id; });
    CHAIN.forEach(function (kind, step) {
      var p = {
        id: 'puzzle-' + ri + '-' + step,
        roomId: room.id,
        step: step,
        kind: kind,
        title: '',
        hour: null,          // jam syarat, null = jam berapa pun
        needsItem: null,     // id benda yang harus di inventory
        givesItem: null,     // id benda yang didapat
        givesClue: null,
        code: null,          // untuk keypad/dial
        requires: step > 0 ? 'puzzle-' + ri + '-' + (step - 1) : null,
        hints: []
      };
      switch (kind) {
        case 'bayangan':
          p.title = 'Ikuti bayangan jarum jam';
          p.hour = room.shadowHour;
          p.givesClue = roomClues[0].id;
          break;
        case 'ambil':
          p.title = 'Ambil ' + roomItems[0].name + ' di ' + roomItems[0].spot;
          p.hour = roomItems[0].hour;
          p.givesItem = roomItems[0].id;
          break;
        case 'radio':
          p.title = 'Dengarkan siaran radio ' + room.name;
          p.hour = room.radioHour;
          p.givesClue = roomClues[1].id;
          break;
        case 'keypad':
          p.title = 'Masukkan kode keypad brankas kecil';
          p.code = keypadCode(room);
          p.givesItem = roomItems[1].id;
          break;
        case 'hantu':
          p.title = 'Temui ' + room.guest + ' pada jamnya';
          p.hour = room.ghostHour;
          p.givesItem = roomItems[2].id;
          break;
        case 'pakai':
          p.title = 'Pakai ' + roomItems[2].name + ' di jam lain';
          p.hour = (room.ghostHour + 12) % 24;
          p.needsItem = roomItems[2].id;
          p.givesClue = roomClues[2].id;
          break;
        case 'cermin':
          p.title = 'Lihat cermin: kamar di jam ' + ((room.ghostHour + room.mirrorShift) % 24) + ':00';
          p.hour = room.ghostHour;
          p.givesItem = roomItems[3].id;
          break;
        case 'dial':
          p.title = 'Putar dial lemari ke angka clue';
          p.code = String(dialNumber(room));
          p.givesItem = roomItems[4].id;
          break;
        case 'laci':
          p.title = 'Buka laci pada jamnya';
          p.hour = room.drawerHour;
          p.givesItem = roomItems[5].id;
          break;
        case 'kunci':
          p.title = 'Buka kunci fisik rantai pintu';
          p.needsItem = roomItems[5].id;
          break;
        case 'catatan':
          p.title = 'Baca catatan ' + room.guest;
          break;
        case 'pintu':
          p.title = 'Buka pintu ' + room.name;
          break;
      }
      p.hints = [
        'Perhatikan jam dinding ' + room.name + '.',
        p.hour !== null
          ? 'Langkah ini hanya bekerja pada jam ' + p.hour + ':00.'
          : 'Langkah ini bekerja di jam berapa pun, asal urutannya benar.',
        'Putar jam ke ' + (p.hour !== null ? p.hour + ':00' : 'jam clue terakhir') +
          ', lalu coba lagi: ' + p.title + '.'
      ];
      puzzles.push(p);
    });
  });

  ACH_NAMES.forEach(function (name, i) {
    achievements.push({ id: 'pencapaian-' + i, name: name });
  });

  // Kunci terakhir: lima clue deduksi tersebar di lima kamar. Masing-masing
  // mempersempit jam kematian; gabungannya menunjuk tepat satu jam.
  var finalClues = [
    { id: 'deduksi-1', roomId: rooms[0].id, text: 'Bu Lastri: "Pemilik masih menyeduh kopi jam dua lewat."', narrows: 'setelah 02:00' },
    { id: 'deduksi-2', roomId: rooms[3].id, text: 'Pak Haji Umar: "Azan subuh belum, beliau sudah tiada."', narrows: 'sebelum 04:30' },
    { id: 'deduksi-3', roomId: rooms[5].id, text: 'Bu Tini: "Jam saku beliau berhenti tepat di angka tiga."', narrows: 'jarum di angka 3' },
    { id: 'deduksi-4', roomId: rooms[7].id, text: 'Pak Lurah: "Radio kamar 13 mati di siaran jam tiga."', narrows: 'siaran 03:00' },
    { id: 'deduksi-5', roomId: rooms[11].id, text: 'Buku tamu: baris terakhir ditulis 02:58, tinta masih basah.', narrows: 'menit sebelum 03:00' }
  ];

  PUT.Data = {
    items: items,
    clues: clues,
    notes: notes,
    puzzles: puzzles,
    achievements: achievements,
    counts: {
      rooms: rooms.length,
      puzzles: puzzles.length,
      items: items.length,
      clues: clues.length,
      notes: notes.length,
      achievements: achievements.length
    },
    keypadCode: keypadCode,
    dialNumber: dialNumber,
    itemById: function (id) {
      for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
      return null;
    },
    puzzleById: function (id) {
      for (var i = 0; i < puzzles.length; i++) if (puzzles[i].id === id) return puzzles[i];
      return null;
    },
    puzzlesOfRoom: function (roomId) {
      return puzzles.filter(function (p) { return p.roomId === roomId; });
    },
    finalLock: {
      clues: finalClues,
      answerHour: PUT.Config.deathHour,
      answerMinute: PUT.Config.deathMinute,
      // Hanya terbuka dengan jam deduksi yang benar DAN kelima clue dibaca.
      tryOpen: function (hour, minute, readClueIds) {
        var allRead = finalClues.every(function (c) {
          return readClueIds.indexOf(c.id) >= 0;
        });
        if (!allRead) return { open: false, reason: 'clue-belum-lengkap' };
        if (hour !== PUT.Config.deathHour || minute !== PUT.Config.deathMinute) {
          return { open: false, reason: 'jam-salah' };
        }
        return { open: true, reason: 'deduksi-benar' };
      }
    }
  };
})();
