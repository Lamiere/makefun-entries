// Kamar Terakhir di Losmen Melati — konfigurasi inti.
// Losmen tua Jakarta 1974. Kamu penjaga malam terkunci di kamar 13.
// Mekanik dominan: jam dinding bisa diputar; tiap jam mengubah ruangan.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  PUT.Config = {
    title: 'Kamar Terakhir di Losmen Melati',
    year: 1974,
    proofLine: '12 kamar · 144 puzzle · 72 benda',
    roomCount: 12,
    puzzlesPerRoom: 12,
    itemCount: 72,
    clueCount: 36,
    noteCount: 24,
    achievementCount: 48,
    // Jam kematian pemilik losmen — jawaban kunci terakhir, dideduksi dari
    // lima clue yang tersebar di kamar-kamar. Bukan untuk dicoba-coba:
    // kunci terakhir hanya menerima satu putaran, salah = jam terkunci
    // sampai semua lima clue dibaca ulang.
    deathHour: 3,
    deathMinute: 0,
    startHour: 23,
    // Jenis kunci yang terlihat di tiap kamar.
    lockKinds: ['keypad', 'dial', 'kunci-fisik'],
    // Jenis puzzle dalam rantai antar-jam.
    puzzleKinds: [
      'bayangan',   // bayangan jam menunjuk clue di jam tertentu
      'radio',      // radio menyiarkan angka hanya pada jam siaran
      'hantu',      // tamu hantu muncul di jam tertentu, meninggalkan benda
      'cermin',     // cermin memantulkan kamar di jam lain
      'ambil',      // ambil benda yang hanya ada di jam tertentu
      'pakai',     // pakai benda dari jam lain
      'keypad',     // masukkan kode dari clue/radio
      'dial',       // putar dial ke angka clue
      'kunci',      // buka kunci fisik dengan kunci benda
      'catatan',    // baca catatan tamu, urutan clue
      'laci',      // laci terkunci jam: hanya terbuka di jam tertentu
      'pintu'       // pintu kamar: langkah terakhir rantai
    ],
    // Hint hanya muncul setelah buntu: sekian detik tanpa kemajuan
    // atau sekian aksi gagal, mana yang lebih dulu.
    hintStallSeconds: 45,
    hintStallFails: 8,
    hintTiers: 3
  };
})();
