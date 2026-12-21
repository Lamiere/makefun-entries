// HUD Losmen Melati: jam besar, inventory, clue, pesan, tombol hint
// yang hanya menyala setelah buntu.
(function () {
  'use strict';
  var PUT = (window.PUT = window.PUT || {});

  PUT.Hud = {
    buttons: [
      { id: 'rooms', x: 1018, y: 12, w: 118, h: 42, label: '12 kamar', action: { type: 'screen', screen: 'rooms' } },
      { id: 'hint', x: 1148, y: 12, w: 118, h: 42, label: 'hint', action: { type: 'hint' } }
    ],

    stalled: function (state) {
      return state.secondsSinceProgress >= PUT.Config.hintStallSeconds ||
        state.failsSinceProgress >= PUT.Config.hintStallFails;
    },

    drawTop: function (ctx, state) {
      ctx.fillStyle = '#1d150e';
      ctx.fillRect(0, 0, 1280, 64);
      ctx.fillStyle = '#f2c14e';
      ctx.font = 'bold 25px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText('Kamar Terakhir di Losmen Melati', 22, 41);
      ctx.fillStyle = '#c9b48a';
      ctx.font = '16px Georgia, serif';
      ctx.fillText(PUT.Config.proofLine + ' · 36 clue · 48 pencapaian', 470, 40);
      PUT.Hud.buttons.forEach(function (b) {
        var lit = b.id !== 'hint' || PUT.Hud.stalled(state);
        ctx.fillStyle = lit ? '#4a3520' : '#2a2118';
        PUT.rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
        ctx.strokeStyle = lit ? '#c9a24e' : '#57493a'; ctx.lineWidth = 2;
        PUT.rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
        ctx.fillStyle = lit ? '#f2e2b0' : '#8a7a64';
        ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText(b.id === 'hint' && !lit ? 'hint 🔒' : b.label, b.x + b.w / 2, b.y + 28);
      });
    },

    // Jam saat ini besar di kiri atas ruangan + keadaan jam ini.
    drawClockChip: function (ctx, state) {
      var rs = PUT.Run.roomState();
      ctx.fillStyle = 'rgba(24,17,11,0.86)';
      PUT.rr(ctx, 22, 78, 252, 58, 12); ctx.fill();
      ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 2;
      PUT.rr(ctx, 22, 78, 252, 58, 12); ctx.stroke();
      ctx.fillStyle = '#f2c14e';
      ctx.font = 'bold 38px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText(PUT.Clock.label(state.clock), 40, 121);
      ctx.fillStyle = '#e6dcc2'; ctx.font = '15px Georgia, serif';
      var tag = rs.ghostHere ? 'tamu hantu ada' : rs.radioOn ? 'radio bersiaran' :
        rs.drawerOpen ? 'laci terbuka' : rs.shadowPointsClue ? 'bayangan menunjuk' : rs.light;
      ctx.fillText(tag, 158, 104);
      ctx.fillStyle = '#a8946e'; ctx.font = '13px Georgia, serif';
      ctx.fillText('putar jam: ◀ ▶ / panah', 158, 124);
    },

    drawBottom: function (ctx, state) {
      ctx.fillStyle = '#1d150e';
      ctx.fillRect(0, 826, 1280, 74);
      // Inventory: benda yang sudah ditemukan ikut menyeberang jam.
      ctx.fillStyle = '#c9b48a'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText('saku:', 22, 850);
      var items = state.inv.items;
      if (!items.length) {
        ctx.fillStyle = '#8a7a64'; ctx.font = 'italic 15px Georgia, serif';
        ctx.fillText('kosong — benda hanya ada pada jamnya', 76, 850);
      }
      items.slice(0, 6).forEach(function (id, i) {
        var it = PUT.Data.itemById(id);
        var x = 76 + i * 128;
        ctx.fillStyle = '#33261a';
        PUT.rr(ctx, x, 832, 120, 40, 8); ctx.fill();
        ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 1.5;
        PUT.rr(ctx, x, 832, 120, 40, 8); ctx.stroke();
        ctx.fillStyle = '#f2e2b0'; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'center';
        var name = it ? it.name : id;
        if (name.length > 15) name = name.slice(0, 14) + '…';
        ctx.fillText(name, x + 60, 857);
      });
      // Clue + kemajuan rantai kamar ini.
      var prog = PUT.Run.progressOfRoom(state.roomId);
      ctx.fillStyle = '#c9b48a'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'right';
      ctx.fillText('clue ' + state.inv.clues.length + '/36 · rantai ' +
        prog.done + '/' + prog.total, 1258, 850);
      // Pesan ruangan.
      ctx.fillStyle = '#efe3c2'; ctx.font = 'italic 18px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText(state.message || '', 22, 888);
      var p = PUT.Run.nextPuzzle();
      if (p && state.screen === 'room') {
        ctx.fillStyle = '#a8946e'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'right';
        ctx.fillText('langkah berikut: ' + p.title, 1258, 888);
      }
    }
  };
})();
