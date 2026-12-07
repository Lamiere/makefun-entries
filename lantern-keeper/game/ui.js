/* ui.js — dialogue box, inventory strip, kursor + label, layar ending.
   Ekspor: showDialogue(text, speaker), renderInventory(state), setCursor(mode, label),
   showEnding(ending). Plus hideDialogue() kecil (tambahan, dipakai main.js). */

var CURSORS = {
  look: 'help',
  take: 'pointer',
  talk: 'pointer',
  use: 'copy',
  go: 'pointer',
  default: 'default'
};

function el(id) { return document.getElementById(id); }

function showDialogue(text, speaker) {
  var box = el('dialogue');
  if (!box) return;
  var sp = el('dialogue-speaker');
  var tx = el('dialogue-text');
  if (sp) sp.textContent = speaker || 'Mira';
  if (tx) tx.textContent = text || '';
  box.classList.remove('hidden');
}

function hideDialogue() {
  var box = el('dialogue');
  if (box) box.classList.add('hidden');
}

function renderInventory(state) {
  var strip = el('inventory');
  if (!strip) return;
  var items = (window.GAME_DATA && window.GAME_DATA.items) || [];
  var owned = (state && Array.isArray(state.inventory)) ? state.inventory : [];
  var selected = (state && state.selectedItem) || null;
  strip.innerHTML = '';
  var lab = document.createElement('span');
  lab.className = 'inv-label';
  lab.textContent = "Mira's pack:";
  strip.appendChild(lab);
  for (var i = 0; i < items.length; i++) {
    (function (item) {
      var has = owned.indexOf(item.id) !== -1;
      var slot = document.createElement('div');
      slot.className = 'inv-slot' + (has ? ' owned' : ' locked') + ((selected === item.id) ? ' selected' : '');
      slot.setAttribute('data-item-id', item.id);
      slot.title = item.name + (item.desc ? ' — ' + item.desc : '');
      var icon = document.createElement('span');
      icon.className = 'inv-icon';
      icon.textContent = item.icon || '•';
      var name = document.createElement('span');
      name.className = 'inv-name';
      name.textContent = item.name;
      slot.appendChild(icon);
      slot.appendChild(name);
      slot.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (!has) return;
        window.dispatchEvent(new CustomEvent('inventory-select', { detail: { id: item.id } }));
      });
      strip.appendChild(slot);
    })(items[i]);
  }
}

function setCursor(mode, label, x, y) {
  var canvas = el('game');
  if (canvas) canvas.style.cursor = CURSORS[mode] || 'default';
  var lab = el('hotspot-label');
  if (!lab) return;
  if (label) {
    lab.textContent = label;
    lab.classList.remove('hidden');
    if (typeof x === 'number' && typeof y === 'number') {
      var stage = el('stage');
      var rect = stage ? stage.getBoundingClientRect() : { left: 0, top: 0 };
      lab.style.left = (x - rect.left + 16) + 'px';
      lab.style.top = (y - rect.top + 16) + 'px';
    }
  } else {
    lab.classList.add('hidden');
  }
}

function showEnding(ending) {
  var ov = el('ending');
  if (!ov) return;
  var t = el('ending-title');
  var x = el('ending-text');
  if (t) t.textContent = (ending && ending.name) || 'The End';
  if (x) x.textContent = (ending && ending.text) || '';
  ov.classList.remove('hidden');
  hideDialogue();
}
