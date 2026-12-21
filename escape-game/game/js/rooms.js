// Dua belas kamar Losmen Melati dan keadaan tiap kamar pada 24 jam.
// Memutar jam mengubah ruangan: bayangan bergerak, radio bersiaran hanya
// pada jamnya, tamu hantu datang di jamnya, cermin memantulkan jam lain.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  // Deterministik: hash kecil dari string, tanpa Math.random.
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967296;
  }
  PUT.hash = hash;

  var ROOM_DEFS = [
    // no, nama, tamu terakhir, tema, warna dinding, jam hantu, jam radio
    [1, 'Kamar Melati', 'Bu Lastri, guru', 'bunga kering', '#7a6a4f', 21, 19],
    [2, 'Kamar Kenanga', 'Pak Wiryo, sopir', 'peta jalan', '#6b705c', 1, 22],
    [3, 'Kamar Anggrek', 'Nona Sari, penari', 'selendang', '#8a5a5b', 23, 20],
    [4, 'Kamar Cempaka', 'Pak Haji Umar', 'tasbih', '#5d6b73', 4, 5],
    [5, 'Kamar Flamboyan', 'Bang Kumis, preman', 'korek api', '#7d4f3a', 0, 23],
    [6, 'Kamar Kamboja', 'Bu Tini, bidan', 'botol obat', '#66755a', 2, 18],
    [7, 'Kamar Sedap Malam', 'Mas Bambang, musisi', 'gitar keroncong', '#5f5a72', 22, 21],
    [8, 'Kamar Tanjung', 'Pak Lurah Daman', 'stempel desa', '#75684a', 3, 6],
    [9, 'Kamar Wijaya Kusuma', 'Nenek Painem', 'daun sirih', '#5a6e63', 5, 17],
    [10, 'Kamar Bougenville', 'Tuan Chen, pedagang', 'sempoa', '#7a5c48', 20, 12],
    [11, 'Kamar Alamanda', 'Dik Rini, pelajar', 'buku harian', '#6e6250', 6, 16],
    [13, 'Kamar 13', 'Pemilik losmen', 'jam dinding besar', '#4f4a44', 3, 3]
  ];

  var rooms = ROOM_DEFS.map(function (d, i) {
    return {
      id: 'kamar-' + d[0],
      index: i,
      no: d[0],
      name: d[1],
      guest: d[2],
      theme: d[3],
      wall: d[4],
      ghostHour: d[5],
      radioHour: d[6],
      // Cermin memantulkan jam yang bergeser tetap dari jam sekarang.
      mirrorShift: 5 + (i % 7),
      // Laci hanya terbuka pada jam ini.
      drawerHour: (d[5] + 7) % 24,
      // Bayangan menunjuk clue tepat pada jam ini.
      shadowHour: (d[6] + 9) % 24
    };
  });

  // Keadaan ruangan pada satu jam. Ini jantung mekaniknya: benda, clue,
  // dan tamu yang ada berubah mengikuti jam.
  function stateAt(room, hour) {
    hour = ((hour % 24) + 24) % 24;
    var day = hour >= 6 && hour < 18;
    var dusk = hour === 5 || hour === 18 || hour === 19;
    // Sudut bayangan jarum jam di dinding, derajat.
    var shadowAngle = (hour * 30 + 140) % 360;
    var radioOn = hour === room.radioHour;
    var ghostHere = hour === room.ghostHour;
    var mirrorHour = (hour + room.mirrorShift) % 24;
    return {
      roomId: room.id,
      hour: hour,
      light: day ? 'siang' : dusk ? 'senja' : 'malam',
      // 0 gelap gulita .. 1 terang; tampilan memakai ini untuk palet.
      brightness: day ? 0.92 : dusk ? 0.55 : hour === 0 || hour === 3 ? 0.18 : 0.3,
      shadowAngle: shadowAngle,
      shadowPointsClue: hour === room.shadowHour,
      radioOn: radioOn,
      // Angka siaran radio: kode keypad kamar ini, hanya terdengar di jamnya.
      radioCode: radioOn ? PUT.Data.keypadCode(room) : null,
      ghostHere: ghostHere,
      ghostName: ghostHere ? room.guest : null,
      mirrorHour: mirrorHour,
      drawerOpen: hour === room.drawerHour,
      // Jendela: hujan hanya malam, suara kereta lewat tengah malam.
      rain: !day,
      trainPassing: hour === 0
    };
  }

  PUT.Rooms = {
    all: rooms,
    byId: function (id) {
      for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i];
      return null;
    },
    stateAt: stateAt,
    // Ringkasan 24 jam untuk papan kamar / auditor.
    dayTable: function (room) {
      var out = [];
      for (var h = 0; h < 24; h++) out.push(stateAt(room, h));
      return out;
    }
  };
})();
