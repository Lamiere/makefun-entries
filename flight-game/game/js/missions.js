// Pos Udara Terakhir — 8 jenis misi, 96 misi (8 kepulauan x 12).
(function () {
  'use strict';
  var PUT = window.PUT = window.PUT || {};

  PUT.MISSION_TYPES = [
    { id: 'surat',     name: 'Antar Surat',      icon: '✉', desc: 'Kantong surat antar kampung. Ringan, tapi semua orang menunggu.' },
    { id: 'obat',      name: 'Antar Obat',       icon: '✚', desc: 'Obat dan vaksin untuk klinik pulau. Rapuh, terbanglah lembut.' },
    { id: 'foto',      name: 'Foto Udara',       icon: '◎', desc: 'Lewati ring di atas target untuk memotret dari udara.' },
    { id: 'patroli',   name: 'Patroli Laut',     icon: '⚓', desc: 'Periksa perairan sekitar pulau tujuan, lalu pulang mendarat.' },
    { id: 'penumpang', name: 'Antar Penumpang',  icon: '☺', desc: 'Orang sungguhan di kursi belakang. Mendaratlah selembut mungkin.' },
    { id: 'berat',     name: 'Kargo Berat',      icon: '⚙', desc: 'Muatan besar. Pesawat akan berat, stall lebih cepat, belok lebih lebar.' },
    { id: 'malam',     name: 'Malam Berkabut',   icon: '☾', desc: 'Terbang malam menembus kabut, ikuti lampu landasan.' },
    { id: 'badai',     name: 'Terobos Badai',    icon: 'ϟ', desc: 'Angin gunung dan downdraft. Hanya untuk yang berani dan sabar.' }
  ];

  // Kargo yang cocok per jenis misi: [cargoId, paketMin, paketMax]
  var CARGO_POOL = {
    surat:     [['surat', 4, 14], ['kartu-pos', 3, 9], ['dokumen', 2, 7], ['surat-penting', 1, 4], ['buku', 2, 6]],
    obat:      [['obat', 3, 10], ['vaksin', 2, 7], ['alat-medis', 2, 6]],
    foto:      [['kamera', 1, 2]],
    patroli:   [['radio', 1, 2], ['dokumen', 1, 3]],
    penumpang: [['penumpang', 1, 3], ['guru', 1, 2], ['bidan', 1, 1]],
    berat:     [['mesin-perahu', 1, 1], ['semen', 3, 7], ['papan', 3, 8], ['aki', 3, 6], ['bahan-bakar', 3, 6], ['kopi', 3, 8], ['kelapa', 3, 8]],
    malam:     [['surat', 3, 9], ['obat', 2, 6], ['radio', 1, 3], ['surat-penting', 1, 3]],
    badai:     [['obat', 2, 6], ['benih', 2, 6], ['jaring', 2, 5], ['rempah', 2, 6], ['ikan-asin', 2, 5]]
  };
  var WEATHER = {
    surat: 'clear', obat: 'clear', foto: 'clear', patroli: 'clear',
    penumpang: 'clear', berat: 'clear', malam: 'night', badai: 'storm'
  };
  var TITLE_TEMPLATES = {
    surat:     ['Surat untuk {to}', 'Kantong pos ke {to}', 'Kabar dari {from}', 'Pos pagi ke {to}'],
    obat:      ['Obat untuk klinik {to}', 'Vaksin ke {to}', 'Kotak obat {from}–{to}', 'Demi pasien di {to}'],
    foto:      ['Foto udara {to}', 'Petakan {to} dari langit', 'Potret {to} dan karangnya'],
    patroli:   ['Patroli perairan {to}', 'Jaga selat {to}', 'Periksa laut {from}–{to}'],
    penumpang: ['Penumpang ke {to}', 'Antar guru ke {to}', 'Kursi belakang ke {to}', 'Tamu untuk {to}'],
    berat:     ['Muatan berat ke {to}', 'Angkut besar {from}–{to}', 'Beban untuk {to}', 'Kargo dermaga {to}'],
    malam:     ['Malam berkabut ke {to}', 'Lampu landasan {to}', 'Terbang malam {from}–{to}'],
    badai:     ['Terobos badai ke {to}', 'Angin gunung {to}', 'Badai di atas {to}']
  };
  var BRIEF_TEMPLATES = {
    surat:     'Ambil {kg} kg surat di {from}, antar lewat ring di atas {to}, lalu mendarat. Ringan, tapi jangan remehkan angin gunung.',
    obat:      '{kg} kg obat rapuh dari {from} untuk klinik {to}. Landing keras bisa merusaknya — turunlah perlahan.',
    foto:      'Bawa kamera {kg} kg dari {from}, lewati ring foto di atas {to} pada ketinggian ring, lalu mendarat di mana saja yang aman.',
    patroli:   'Terbang dari {from}, periksa perairan {to} lewat ring patroli, dan kembali mendarat dengan selamat.',
    penumpang: 'Penumpang menunggu di {from} untuk ke {to}. Mendaratlah di landasan {to} — mereka akan menilai landing-mu.',
    berat:     '{kg} kg muatan dari {from} ke {to}. Pesawat berat: stall lebih cepat, menanjak lebih lambat, belok lebih lebar. Ambil ancang-ancang.',
    malam:     'Malam berkabut antara {from} dan {to}. Ikuti lampu, jaga kecepatan di atas stall, dan percaya instrumenmu.',
    badai:     'Badai di atas {to}, downdraft di sisi lee gunung. Muatan {kg} kg dari {from}. Sabar dengan throttle, jangan melawan angin.'
  };

  PUT.MISSIONS = [];
  var rng = PUT.makeRng(20261219);
  PUT.ARCHIPELAGOS.forEach(function (arch, ai) {
    var islands = PUT.ISLANDS.filter(function (i) { return i.archIndex === ai; });
    for (var n = 0; n < 12; n++) {
      // Campuran 8 jenis: 12 misi = 8 jenis + 4 pengulangan bergeser per kepulauan.
      var type = PUT.MISSION_TYPES[(n + ai) % 8];
      if (n >= 8) type = PUT.MISSION_TYPES[(n * 3 + ai + 1) % 8];
      var fromIdx = Math.floor(rng() * 6);
      var toIdx = Math.floor(rng() * 6);
      if (toIdx === fromIdx) toIdx = (toIdx + 1 + Math.floor(rng() * 5)) % 6;
      var from = islands[fromIdx], to = islands[toIdx];
      var pool = CARGO_POOL[type.id];
      var pick = pool[Math.floor(rng() * pool.length)];
      var cargo = PUT.cargoById(pick[0]);
      var packages = pick[1] + Math.floor(rng() * (pick[2] - pick[1] + 1));
      var kg = cargo.kg * packages;
      var distM = Math.hypot(to.runwayX - from.runwayX, to.runwayY - from.runwayY);
      var weather = WEATHER[type.id];
      if (weather === 'clear' && rng() > 0.82) weather = 'fog';
      var titles = TITLE_TEMPLATES[type.id];
      var title = titles[Math.floor(rng() * titles.length)]
        .replace('{from}', from.name).replace('{to}', to.name);
      var brief = BRIEF_TEMPLATES[type.id]
        .replace('{from}', from.name).replace('{to}', to.name).replace('{kg}', String(kg));
      PUT.MISSIONS.push({
        id: 'm' + (ai * 12 + n + 1),
        arch: arch.id,
        archIndex: ai,
        type: type.id,
        title: title,
        fromIsland: from.id,
        toIsland: to.id,
        cargoId: cargo.id,
        packages: packages,
        kg: kg,
        reward: Math.round(120 + distM * 0.045 + kg * 1.6 + (weather === 'storm' ? 260 : weather === 'night' ? 180 : weather === 'fog' ? 90 : 0)),
        parSec: Math.round(75 + distM / 42 + kg * 0.12),
        weather: weather,
        brief: brief,
        ringAltM: Math.round(to.height + 260 + rng() * 160),
        distanceM: Math.round(distM)
      });
    }
  });

  PUT.missionById = function (id) {
    for (var i = 0; i < PUT.MISSIONS.length; i++) if (PUT.MISSIONS[i].id === id) return PUT.MISSIONS[i];
    return PUT.MISSIONS[0];
  };
})();
