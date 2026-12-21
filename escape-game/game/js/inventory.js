// Inventory dan tiga kunci: keypad, dial, kunci fisik.
// Benda hanya bisa diambil pada jamnya; sekali di saku, benda ikut
// menyeberang jam — itulah cara rantai antar-jam bekerja.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  PUT.Inventory = {
    create: function () {
      return { items: [], clues: [], notes: [], readDeduction: [] };
    },
    has: function (inv, itemId) { return inv.items.indexOf(itemId) >= 0; },
    // Ambil benda: hanya berhasil bila jam sekarang = jam benda itu ada.
    take: function (inv, item, hour) {
      if (PUT.Inventory.has(inv, item.id)) return { ok: false, reason: 'sudah-diambil' };
      if (item.hour !== hour) return { ok: false, reason: 'tidak-ada-di-jam-ini', itemHour: item.hour };
      inv.items.push(item.id);
      return { ok: true, item: item };
    },
    give: function (inv, itemId) {
      if (!PUT.Inventory.has(inv, itemId)) inv.items.push(itemId);
    },
    addClue: function (inv, clueId) {
      if (inv.clues.indexOf(clueId) < 0) inv.clues.push(clueId);
    },
    addNote: function (inv, noteId) {
      if (inv.notes.indexOf(noteId) < 0) inv.notes.push(noteId);
    },
    readDeduction: function (inv, clueId) {
      if (inv.readDeduction.indexOf(clueId) < 0) inv.readDeduction.push(clueId);
    },
    // Keypad brankas: kode empat angka dari siaran radio.
    tryKeypad: function (room, entered) {
      return entered === PUT.Data.keypadCode(room);
    },
    // Dial lemari: angka 0..59 dari clue cermin.
    tryDial: function (room, entered) {
      return Number(entered) === PUT.Data.dialNumber(room);
    },
    // Kunci fisik rantai pintu: butuh benda kunci di inventory.
    tryPhysicalKey: function (inv, itemId) {
      return PUT.Inventory.has(inv, itemId);
    }
  };
})();
