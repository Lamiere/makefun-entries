// Kampung Kickoff — input.js
// Keyboard + mouse. Classic script: `Input` global dibaca players.js
// dan main.js; `initInput(canvas, cb)` dipanggil sekali dari main.js.
//
// Kontrol:
//   WASD / panah ......... gerak pemain aktif
//   Klik mouse ........... pass ke arah klik (ke rekan searah)
//   Space tahan .......... charge shoot, lepas = tembak
//   Shift ................ sprint (pakai stamina)
//   X .................... tackle lunge
//   1 / 2 / 3 ............ pilih taktik di menu
//   Enter / klik ......... mulai (menu) / main lagi (fulltime)
//   R .................... main lagi di fulltime

var Input = { x: 0, y: 0, sprint: false, charging: false, charge: 0 };

var _keys = {};
var _cb = null;

function _recomputeMove() {
  var x = 0, y = 0;
  if (_keys['KeyA'] || _keys['ArrowLeft']) x -= 1;
  if (_keys['KeyD'] || _keys['ArrowRight']) x += 1;
  if (_keys['KeyW'] || _keys['ArrowUp']) y -= 1;
  if (_keys['KeyS'] || _keys['ArrowDown']) y += 1;
  Input.x = x;
  Input.y = y;
}

function initInput(canvas, cb) {
  _cb = cb || {};

  window.addEventListener('keydown', function (e) {
    // Cegah scroll halaman oleh Space / panah.
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
    if (e.repeat) return;
    _keys[e.code] = true;

    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') Input.sprint = true;

    // Charge shoot: mulai saat Space ditekan (hanya saat main).
    if (e.code === 'Space') {
      if (!_cb.canShoot || _cb.canShoot()) {
        Input.charging = true;
        Input.charge = 0;
      }
    }
    if (e.code === 'KeyX') {
      if (_cb.onTackle) _cb.onTackle();
    }
    if (e.code === 'Digit1') { if (_cb.onTactic) _cb.onTactic('attack'); }
    if (e.code === 'Digit2') { if (_cb.onTactic) _cb.onTactic('balanced'); }
    if (e.code === 'Digit3') { if (_cb.onTactic) _cb.onTactic('defend'); }
    if (e.code === 'Enter') {
      if (_cb.onConfirm) _cb.onConfirm();
    }
    if (e.code === 'KeyR') {
      if (_cb.onRestart) _cb.onRestart();
    }
    _recomputeMove();
  });

  window.addEventListener('keyup', function (e) {
    _keys[e.code] = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') Input.sprint = false;
    // Lepas Space = tembak dengan power hasil charge.
    if (e.code === 'Space' && Input.charging) {
      Input.charging = false;
      var power = Input.charge;
      Input.charge = 0;
      if (_cb.onShoot) _cb.onShoot(power);
    }
    _recomputeMove();
  });

  // Klik mouse di canvas: koordinat game (canvas 1280x800, skala
  // mengikuti ukuran tampilannya di layar).
  canvas.addEventListener('click', function (e) {
    var rect = canvas.getBoundingClientRect();
    var gx = (e.clientX - rect.left) * (CANVAS_W / rect.width);
    var gy = (e.clientY - rect.top) * (CANVAS_H / rect.height);
    if (_cb.onClick) _cb.onClick(gx, gy);
  });

  // Lepas fokus window = reset semua tombol (anti macet).
  window.addEventListener('blur', function () {
    _keys = {};
    Input.x = 0; Input.y = 0;
    Input.sprint = false;
    Input.charging = false; Input.charge = 0;
  });
}
