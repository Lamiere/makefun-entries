// Data permainan: 144 misi (12 wilayah x 12 jenis), 36 jenis kargo,
// 16 pesawat, 48 pencapaian. Dibangkitkan kombinatorial dari templat
// dengan RNG deterministik — angka di judul jujur dan terhitung.
(function () {
  'use strict';
  var PUT = window.PUT;
  var U = PUT.Util;
  var rand = U.rng(77120);

  // --- 36 jenis kargo ---------------------------------------------------
  var CARGO_DEFS = [
    ['Surat pos', 18], ['Paket obat', 24], ['Vaksin dingin', 31],
    ['Bibit kopi', 90], ['Karung beras', 120], ['Tabung oksigen', 68],
    ['Suku cadang radio', 42], ['Buku sekolah', 76], ['Panel surya', 145],
    ['Baterai tower', 132], ['Tenda darurat', 88], ['Selimut wol', 54],
    ['Kopi sangrai', 110], ['Cengkeh kering', 64], ['Madu hutan', 47],
    ['Ikan asap', 58], ['Telur ayam kampung', 36], ['Susu bubuk', 82],
    ['Alat bedah', 29], ['Kantong darah', 22], ['Peta tambang', 12],
    ['Film dokumenter', 16], ['Kamera udara', 27], ['Drone pemetaan', 34],
    ['Mesin jahit', 71], ['Kompor minyak', 49], ['Genset kecil', 168],
    ['Pipa air', 154], ['Semen 2 sak', 100], ['Besi beton', 176],
    ['Kaca jendela', 63], ['Cat tembok', 57], ['Benang tenun', 39],
    ['Rempah campur', 44], ['Cokelat blok', 95], ['Surat wasiat', 3]
  ];
  var cargo = CARGO_DEFS.map(function (d, i) {
    return { id: i, name: d[0], kg: d[1],
             fragile: i % 5 === 2, urgent: i % 4 === 1 };
  });

  // --- 16 pesawat ---------------------------------------------------------
  var PLANE_DEFS = [
    // nama, kosong kg, kargo maks, mesin kW, cruise km/j, stall km/j,
    // bahan bakar kg, belok deg/dtk, climb m/dtk
    ['Capung Pos', 420, 140, 74, 138, 58, 90, 27, 6.4],
    ['Burung Gereja', 455, 165, 82, 146, 60, 100, 26, 6.9],
    ['Layangan', 480, 120, 66, 128, 52, 80, 30, 5.8],
    ['Kutilang', 510, 190, 95, 158, 63, 115, 25, 7.6],
    ['Elang Muda', 560, 210, 118, 176, 67, 130, 24, 8.8],
    ['Rusa Terbang', 610, 260, 132, 182, 70, 150, 22, 9.1],
    ['Kancil Udara', 590, 230, 121, 171, 66, 140, 26, 8.4],
    ['Banteng Kecil', 720, 340, 164, 188, 74, 185, 20, 9.6],
    ['Gajah Udara', 880, 460, 205, 196, 79, 230, 18, 10.2],
    ['Samudra Raya', 1020, 560, 248, 214, 84, 280, 16, 11.4],
    ['Pelari Awan', 640, 200, 176, 228, 72, 150, 28, 10.8],
    ['Penari Angin', 520, 150, 104, 164, 57, 105, 33, 8.1],
    ['Kuda Besi', 790, 390, 188, 191, 76, 210, 19, 9.9],
    ['Merpati Pos', 465, 175, 88, 152, 61, 108, 27, 7.2],
    ['Garuda Kecil', 950, 500, 232, 207, 82, 260, 17, 11.0],
    ['Pos Legenda', 860, 430, 219, 202, 80, 240, 21, 10.6]
  ];
  var planes = PLANE_DEFS.map(function (d, i) {
    return {
      id: i, name: d[0], emptyKg: d[1], maxCargoKg: d[2], engineKw: d[3],
      cruiseKmh: d[4], stallKmh: d[5], fuelKg: d[6],
      turnDegPerSec: d[7], climbMs: d[8],
      unlockMissions: i * 6
    };
  });

  // --- 12 jenis misi -------------------------------------------------------
  var MISSION_TYPES = [
    { kind: 'deliver', label: 'Antar surat', weather: 'clear' },
    { kind: 'deliver', label: 'Antar obat', weather: 'clear' },
    { kind: 'photo', label: 'Foto udara', weather: 'clear' },
    { kind: 'patrol', label: 'Patroli punggungan', weather: 'clear' },
    { kind: 'deliver', label: 'Kargo berat', weather: 'clear' },
    { kind: 'ridge', label: 'Ikut garis lift', weather: 'clear' },
    { kind: 'lee', label: 'Potong sisi lee', weather: 'fog' },
    { kind: 'deliver', label: 'Malam berkabut', weather: 'night' },
    { kind: 'deliver', label: 'Badai gunung', weather: 'storm' },
    { kind: 'thermal', label: 'Naik thermal', weather: 'clear' },
    { kind: 'rescue', label: 'Evakuasi desa', weather: 'fog' },
    { kind: 'deliver', label: 'Antar penumpang', weather: 'clear' }
  ];

  var villages = PUT.World.villages;
  var missions = [];
  PUT.World.regions.forEach(function (region) {
    var local = villages.filter(function (v) { return v.regionId === region.id; });
    MISSION_TYPES.forEach(function (type, ti) {
      var from = local[Math.floor(rand() * local.length)];
      var to = local[Math.floor(rand() * local.length)];
      if (to.id === from.id) to = local[(local.indexOf(to) + 1) % local.length];
      // Sebagian misi lintas wilayah tetangga agar rute lebih panjang.
      if (ti >= 9) {
        var far = villages[Math.floor(rand() * villages.length)];
        if (far.id !== from.id) to = far;
      }
      var cargoItem = cargo[Math.floor(rand() * cargo.length)];
      var kg = type.kind === 'photo' || type.kind === 'patrol'
        ? 8 + Math.floor(rand() * 20)
        : Math.min(cargoItem.kg, 40 + Math.floor(rand() * 320));
      var distM = Math.round(U.dist2d(from.x, from.z, to.x, to.z));
      missions.push({
        id: missions.length,
        regionId: region.id,
        regionName: region.name,
        typeIndex: ti,
        kind: type.kind,
        label: type.label,
        title: type.label + ' ke ' + to.name,
        fromId: from.id, toId: to.id,
        fromName: from.name, toName: to.name,
        cargoId: cargoItem.id, cargoName: cargoItem.name, cargoKg: kg,
        distM: distM,
        parSec: Math.round(distM / 42) + 150,
        reward: 120 + Math.round(distM / 55) + kg,
        weather: type.weather,
        windFromDeg: region.windFromDeg,
        windSpeedMs: region.windSpeedMs
      });
    });
  });

  // --- 48 pencapaian -------------------------------------------------------
  var ACH_BASE = [
    ['Pengantar Pertama', 'Selesaikan 1 misi'],
    ['Kurir Lereng', 'Selesaikan 10 misi'],
    ['Kurir Punggungan', 'Selesaikan 40 misi'],
    ['Legenda Pos Udara', 'Selesaikan 100 misi'],
    ['Penunggang Lift', 'Naik 300 m hanya dengan ridge lift'],
    ['Sahabat Angin', 'Terbang 5 menit di garis lift'],
    ['Penantang Lee', 'Lewati sisi lee tanpa kehilangan 200 m'],
    ['Hemat Bensin', 'Selesaikan misi dengan sisa bahan bakar 70%'],
    ['Mendarat Halus', '10 pendaratan di bawah 1 m/dtk'],
    ['Muatan Penuh', 'Antar kargo di atas 400 kg'],
    ['Penjelajah', 'Kunjungi 24 desa'],
    ['Semua Wilayah', 'Terbang di 12 wilayah'],
    ['Burung Malam', 'Selesaikan 5 misi malam'],
    ['Badai Lewat', 'Selesaikan misi badai tanpa kerusakan'],
    ['Foto Sempurna', 'Selesaikan 8 misi foto udara'],
    ['Penyelamat', 'Selesaikan 6 misi evakuasi']
  ];
  var achievements = [];
  for (var tier = 0; tier < 3; tier++) {
    ACH_BASE.forEach(function (a, i) {
      achievements.push({
        id: achievements.length,
        name: a[0] + (tier ? ' ' + ['II', 'III'][tier - 1] : ''),
        desc: a[1],
        tier: tier + 1,
        points: 10 * (tier + 1) + i
      });
    });
  }

  PUT.Data = {
    cargo: cargo,
    planes: planes,
    missions: missions,
    missionTypes: MISSION_TYPES,
    achievements: achievements,
    missionById: function (id) { return missions[id]; },
    planeById: function (id) { return planes[id]; },
    counts: {
      missions: missions.length,
      villages: villages.length,
      cargo: cargo.length,
      planes: planes.length,
      achievements: achievements.length,
      regions: PUT.World.regions.length
    }
  };
})();
