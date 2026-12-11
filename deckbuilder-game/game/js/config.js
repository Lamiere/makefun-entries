// Mercusuar Terakhir — konfigurasi inti
(function () {
  'use strict';
  window.MT = window.MT || {};
  MT.config = {
    title: 'Mercusuar Terakhir',
    subtitle: 'Penjaga terakhir di pantai berkabut',
    acts: [
      { name: 'Act I — Dermaga', sub: 'Papan basah, tali putus, dan sesuatu bergerak di bawah dermaga.' },
      { name: 'Act II — Tangga Kabut', sub: 'Seratus anak tangga spiral; kabut naik lebih cepat dari kakimu.' },
      { name: 'Act III — Ruang Lampu', sub: 'Lensa Fresnel retak. Jika lampunya padam, pantai ini hilang.' }
    ],
    playerMaxHp: 72,
    energyPerTurn: 3,
    handSize: 5,
    maxLight: 10,
    startGold: 99,
    fogAttackPerStack: 1, // tiap stack Kabut: serangan musuh +1
    revealCost: 1,        // spend 1 Cahaya untuk mengintip intent berikutnya
    // 12 kartu awal: 5 serangan, 4 bertahan, 3 cahaya/utility
    starterDeck: [
      'pukul_dayung', 'pukul_dayung', 'pukul_dayung', 'pukul_dayung',
      'senter_kuningan', 'senter_kuningan',
      'tahan_pintu', 'tahan_pintu', 'tahan_pintu', 'tahan_pintu',
      'nyalakan_sumbu', 'isi_minyak'
    ],
    suits: ['Api', 'Cahaya', 'Badai', 'Kaca'],
    suitIcons: { Api: '🔥', Cahaya: '✦', Badai: '≋', Kaca: '◇' },
    suitColors: { Api: '#ff9a3c', Cahaya: '#ffd94d', Badai: '#5ec8e6', Kaca: '#c9a7eb' }
  };
})();
