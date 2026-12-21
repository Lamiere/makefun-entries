// Jam dinding Losmen Melati: diputar maju/mundur, ruangan berubah.
// Jarum menit bisa diatur untuk kunci terakhir (deduksi jam kematian).
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  function wrapHour(h) { return ((h % 24) + 24) % 24; }

  PUT.Clock = {
    create: function (hour, minute) {
      return { hour: wrapHour(hour || 0), minute: minute || 0, turns: 0 };
    },
    // Putar jam sejumlah jam (boleh negatif). Mengembalikan jam baru.
    turn: function (clock, deltaHours) {
      clock.hour = wrapHour(clock.hour + deltaHours);
      clock.turns += Math.abs(deltaHours);
      return clock.hour;
    },
    setMinute: function (clock, minute) {
      clock.minute = ((minute % 60) + 60) % 60;
      return clock.minute;
    },
    // Sudut jarum untuk tampilan, derajat searah jarum jam dari atas.
    angles: function (clock) {
      return {
        hourHand: (clock.hour % 12) * 30 + clock.minute * 0.5,
        minuteHand: clock.minute * 6
      };
    },
    label: function (clock) {
      var h = clock.hour < 10 ? '0' + clock.hour : '' + clock.hour;
      var m = clock.minute < 10 ? '0' + clock.minute : '' + clock.minute;
      return h + ':' + m;
    },
    // Keadaan ruangan saat ini menurut jam.
    roomState: function (clock, room) {
      return PUT.Rooms.stateAt(room, clock.hour);
    }
  };
})();
