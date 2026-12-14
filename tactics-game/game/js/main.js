// Barisan Bambu — main.js
// Pengkabelan masukan: keyboard (panah/WASD, Enter, Tab, E, Esc, M, R)
// dan mouse (klik petak lewat pemetaan koordinat dari tampilan),
// plus demo hooks ?demo=battle|missions|roster|victory.
'use strict';

BT.booted = false;

BT.boot = function () {
  if (BT.booted) return;
  BT.booted = true;

  document.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (BT.state.screen === 'missions') {
      if (k === 'Enter') { BT.startMission(0); ev.preventDefault(); }
      if (k === 'r' || k === 'R') BT.toRoster();
      return;
    }
    if (BT.state.screen === 'roster' || BT.state.screen === 'victory' ||
        BT.state.screen === 'defeat') {
      if (k === 'Escape' || k === 'Enter' || k === 'm' || k === 'M') BT.toMissions();
      return;
    }
    // Layar pertempuran.
    switch (k) {
      case 'ArrowLeft': case 'a': case 'A': BT.cursorMove(-1, 0); ev.preventDefault(); break;
      case 'ArrowRight': case 'd': case 'D': BT.cursorMove(1, 0); ev.preventDefault(); break;
      case 'ArrowUp': case 'w': case 'W': BT.cursorMove(0, -1); ev.preventDefault(); break;
      case 'ArrowDown': case 's': case 'S': BT.cursorMove(0, 1); ev.preventDefault(); break;
      case 'Enter': case ' ': BT.confirmCursor(); ev.preventDefault(); break;
      case 'Tab': BT.nextUnit(); ev.preventDefault(); break;
      case 'e': case 'E': BT.endTurn(); break;
      case 'Escape': BT.cancel(); break;
      case 'm': case 'M': BT.toMissions(); break;
      case 'r': case 'R': BT.toRoster(); break;
      case '1': case '2': BT.skillHotkey(+k - 1); break;
      case 'q': case 'Q': BT.skillHotkey(0); break;
      case 'f': case 'F': BT.skillHotkey(1); break;
    }
  });

  // Klik mouse: tampilan menyediakan BT.cellFromEvent(ev) -> {x, y} | null
  // (board.js tahu geometri kanvasnya). Tanpa itu, klik diabaikan aman.
  document.addEventListener('click', function (ev) {
    if (typeof BT.cellFromEvent !== 'function') return;
    if (BT.state.screen !== 'battle') return;
    var cell = BT.cellFromEvent(ev);
    if (!cell) return;
    BT.state.cursor = { x: cell.x, y: cell.y };
    BT.updatePreview();
    BT.confirmCursor();
    BT.emit();
  });

  document.addEventListener('mousemove', function (ev) {
    if (typeof BT.cellFromEvent !== 'function') return;
    if (BT.state.screen !== 'battle') return;
    var cell = BT.cellFromEvent(ev);
    if (!cell) return;
    if (cell.x !== BT.state.cursor.x || cell.y !== BT.state.cursor.y) {
      BT.state.cursor = { x: cell.x, y: cell.y };
      BT.updatePreview();
      BT.emit();
    }
  });

  // Demo hook untuk screenshot; tanpa parameter mulai di pilih misi.
  var params = new URLSearchParams(window.location.search);
  var demo = params.get('demo');
  if (demo) {
    BT.demo(demo);
  } else {
    BT.toMissions();
  }
  BT.emit();
};

// Tombol 1/2: pakai skill aktif unit terpilih ke sasaran di kursor
// (musuh untuk strike, kawan/diri untuk heal/buff).
BT.skillHotkey = function (slot) {
  var unit = BT.unitById(BT.state.selectedId);
  if (!unit || !unit.skills[slot]) { BT.sfx('deny'); return; }
  var skill = BT.skillById(unit.skills[slot]);
  if (!skill || skill.kind === 'passive') { BT.sfx('deny'); return; }
  var occupant = BT.unitAt(BT.state.cursor.x, BT.state.cursor.y);
  var targetId = occupant ? occupant.id : unit.id;
  BT.useSkill(skill.id, targetId);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', BT.boot);
} else {
  BT.boot();
}
