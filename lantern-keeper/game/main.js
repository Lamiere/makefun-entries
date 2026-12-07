/* main.js — bootstrap "The Lantern Keeper's Last Night".
   Buat engine dari GAME_DATA, pasang event mouse + keyboard, jalankan game loop.
   Kontrak engine (TERKUNCI): createEngine(GAME_DATA) -> { state, goScene(id),
   clickHotspot(id), useItemOn(itemId, hotspotId), talkTo(npcId), getLampProgress(),
   checkEnding() }. State: { scene, inventory, flags, solved, lampParts, selectedItem }.
   clickHotspot / useItemOn / talkTo / goScene mengembalikan SATU bentuk:
   objek { text, speaker } atau null — text adalah baris dialog/narasi yang
   harus tampil, speaker nama pembicara atau null untuk narasi. Item terpilih
   tinggal di state.selectedItem (bukan window). checkEnding() mengembalikan
   ending hanya setelah malam diputuskan (saklar lampu ditarik), selain itu null. */

(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var engine = createEngine(window.GAME_DATA);
  var state = engine.state;

  var hoverId = null;
  var dialogueOpen = false;
  var ended = false;

  function currentScene() {
    var scenes = (window.GAME_DATA && window.GAME_DATA.scenes) || [];
    for (var i = 0; i < scenes.length; i++) {
      if (scenes[i].id === state.scene) return scenes[i];
    }
    return scenes[0] || null;
  }

  function hotspotAt(x, y) {
    var sc = currentScene();
    if (!sc || !sc.hotspots) return null;
    for (var i = 0; i < sc.hotspots.length; i++) {
      var h = sc.hotspots[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function verbMode(h) {
    var v = (h && h.verb) || 'look';
    if (v === 'take' || v === 'talk' || v === 'use' || v === 'go') return v;
    return 'look';
  }

  function verbLabel(h) {
    var map = { look: 'Look', take: 'Take', talk: 'Talk', use: 'Use', go: 'Go' };
    return map[verbMode(h)] || 'Look';
  }

  function closeDialogue() {
    dialogueOpen = false;
    if (typeof hideDialogue === 'function') hideDialogue();
  }

  function handleResult(res) {
    // Satu bentuk hasil: { text, speaker } atau null.
    if (res && typeof res === 'object' && res.text) {
      showDialogue(res.text, res.speaker || '');
      dialogueOpen = true;
    }
    renderInventory(state);
    if (!ended && typeof engine.checkEnding === 'function') {
      var ending = engine.checkEnding();
      if (ending) {
        ended = true;
        showEnding(ending);
      }
    }
  }

  function canvasPos(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (canvas.width / r.width),
      y: (ev.clientY - r.top) * (canvas.height / r.height)
    };
  }

  canvas.addEventListener('mousemove', function (ev) {
    if (ended) return;
    var p = canvasPos(ev);
    var h = hotspotAt(p.x, p.y);
    hoverId = h ? h.id : null;
    if (h) {
      setCursor(verbMode(h), verbLabel(h) + ': ' + (h.label || ''), ev.clientX, ev.clientY);
    } else {
      setCursor('default', '', ev.clientX, ev.clientY);
    }
  });

  canvas.addEventListener('mouseleave', function () {
    hoverId = null;
    setCursor('default', '');
  });

  canvas.addEventListener('click', function (ev) {
    if (ended) return;
    if (dialogueOpen) { closeDialogue(); return; }
    var p = canvasPos(ev);
    var h = hotspotAt(p.x, p.y);
    if (!h) return;
    var res;
    if (state.selectedItem) {
      var item = state.selectedItem;
      state.selectedItem = null;
      if (typeof engine.useItemOn === 'function') {
        res = engine.useItemOn(item, h.id);
      }
    } else {
      res = engine.clickHotspot(h.id);
    }
    handleResult(res);
    renderInventory(state);
  });

  window.addEventListener('inventory-select', function (ev) {
    var id = ev.detail && ev.detail.id;
    if (!id) return;
    state.selectedItem = (state.selectedItem === id) ? null : id;
    renderInventory(state);
  });

  var dialogueBox = document.getElementById('dialogue');
  if (dialogueBox) {
    dialogueBox.addEventListener('click', function () { closeDialogue(); });
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      closeDialogue();
      state.selectedItem = null;
      renderInventory(state);
    }
    // Tombol 1-5: lompat antar scene (jalan pintas keyboard)
    if (/^[1-5]$/.test(ev.key) && !ended && !dialogueOpen) {
      var scenes = (window.GAME_DATA && window.GAME_DATA.scenes) || [];
      var target = scenes[parseInt(ev.key, 10) - 1];
      if (target && target.id !== state.scene && typeof engine.goScene === 'function') {
        engine.goScene(target.id);
        hoverId = null;
      }
    }
  });

  // Klik kanan: batalkan item yang sedang dipilih
  canvas.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
    if (state.selectedItem) {
      state.selectedItem = null;
      renderInventory(state);
    }
  });

  function loop() {
    drawScene(ctx, state.scene, state, hoverId);
    drawHUD(ctx, state);
    requestAnimationFrame(loop);
  }

  renderInventory(state);
  loop();
})();
