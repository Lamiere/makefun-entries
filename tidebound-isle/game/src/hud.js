// The HUD and the screens: sunstones, hearts, the tide gauge, the hotbar, and the title, win and
// lose panels. All of it is DOM, so it stays crisp at any window size.

import { HOTBAR, nameOf, tileFor } from './blocks.js';
import { tileCanvas } from './textures.js';
import { PLAYER } from './config.js';

const PANELS = { title: 'panel-title', win: 'panel-win', lose: 'panel-lose' };

export class Hud {
  constructor(atlasCanvas) {
    this.atlas = atlasCanvas;
    this.el = {
      hud: byId('hud'),
      sun: byId('sun-count'),
      hearts: byId('hearts'),
      tideFill: byId('tide-fill'),
      tideTimer: byId('tide-timer'),
      tideStatus: byId('tide-status'),
      tidePanel: document.querySelector('.tide-panel'),
      hotbar: byId('hotbar'),
      toast: byId('toast'),
      overlay: byId('overlay'),
      winStats: byId('win-stats'),
      loseStats: byId('lose-stats'),
      crosshair: byId('crosshair'),
      hint: byId('hint'),
    };
    this.activeSlot = 0;
    this.toastTimer = 0;
    this.buildHearts();
    this.buildHotbar();
  }

  buildHearts() {
    this.el.hearts.innerHTML = '';
    this.heartEls = [];
    for (let i = 0; i < PLAYER.maxLives; i++) {
      const heart = document.createElement('div');
      heart.className = 'heart';
      this.el.hearts.appendChild(heart);
      this.heartEls.push(heart);
    }
  }

  buildHotbar() {
    this.el.hotbar.innerHTML = '';
    this.slotEls = [];
    HOTBAR.forEach((id, index) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.dataset.block = String(id);
      slot.title = nameOf(id);
      const key = document.createElement('span');
      key.className = 'key';
      key.textContent = String(index + 1);
      slot.appendChild(key);
      const icon = tileCanvas(this.atlas, tileFor(id, 0), 42);
      slot.appendChild(icon);
      this.el.hotbar.appendChild(slot);
      this.slotEls.push(slot);
    });
    this.setActiveSlot(0);
  }

  setActiveSlot(index) {
    const n = HOTBAR.length;
    this.activeSlot = ((index % n) + n) % n;
    this.slotEls.forEach((el, i) => el.classList.toggle('active', i === this.activeSlot));
  }

  setSunstones(count) {
    if (this.el.sun.textContent !== String(count)) {
      this.el.sun.textContent = String(count);
      this.el.sun.parentElement.animate?.(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }],
        { duration: 260, easing: 'ease-out' },
      );
    }
  }

  setLives(lives) {
    const left = Math.max(0, Math.min(PLAYER.maxLives, Math.round(lives)));
    this.heartEls.forEach((el, i) => el.classList.toggle('gone', i >= left));
    // The hearts are the only life readout, so keep their spoken label in step with them.
    this.el.hearts.setAttribute('aria-label', `${left} of ${PLAYER.maxLives} lives`);
  }

  /** @param {{level:number, phase:string, secondsLeft:number, danger:boolean}} tide */
  setTide(tide) {
    const pct = Math.round(12 + tide.level * 88);
    this.el.tideFill.style.width = `${pct}%`;
    const m = Math.floor(Math.max(0, tide.secondsLeft) / 60);
    const s = Math.floor(Math.max(0, tide.secondsLeft) % 60);
    this.el.tideTimer.textContent = `${m}:${String(s).padStart(2, '0')}`;
    let text = 'LOW TIDE · THE RIM IS SAFE';
    let cls = 'calm';
    if (tide.phase === 'rise') {
      text = 'THE TIDE IS RISING';
      cls = 'rising';
    } else if (tide.phase === 'high') {
      text = 'THE VOID TIDE TEARS THE RIM';
      cls = 'danger';
    } else if (tide.phase === 'ebb') {
      text = 'THE TIDE IS FALLING';
      cls = 'rising';
    }
    if (this.el.tideStatus.textContent !== text) this.el.tideStatus.textContent = text;
    this.el.tideStatus.className = `tide-status ${cls}`;
    this.el.tidePanel.classList.toggle('hot', tide.phase === 'high' || tide.phase === 'rise');
    this.el.tideFill.style.background = tide.phase === 'high'
      ? 'linear-gradient(90deg, #ff6f7d, #ffb36b)'
      : 'linear-gradient(90deg, #2fb9d6, #63e8ff)';
  }

  toast(text, bad = false, seconds = 2.6) {
    this.el.toast.textContent = text;
    this.el.toast.classList.toggle('bad', bad);
    this.el.toast.classList.add('show');
    this.toastTimer = seconds;
  }

  tickToast(dt) {
    if (this.toastTimer <= 0) return;
    this.toastTimer -= dt;
    if (this.toastTimer <= 0) this.el.toast.classList.remove('show');
  }

  showHud(show) {
    this.el.hud.classList.toggle('hidden', !show);
  }

  showPanel(name) {
    this.el.overlay.classList.remove('hidden');
    this.el.overlay.classList.remove('clear');
    for (const [key, id] of Object.entries(PANELS)) {
      byId(id).classList.toggle('hidden', key !== name);
    }
  }

  hidePanels() {
    this.el.overlay.classList.add('hidden');
  }

  clearOverlay() {
    this.el.overlay.classList.add('clear');
    this.el.overlay.classList.remove('hidden');
  }

  setWinStats(sun, lives) {
    this.el.winStats.textContent = `${sun} / ${PLAYER.sunstonesToWin} sunstones · ${lives} ${lives === 1 ? 'life' : 'lives'} left`;
  }

  setLoseStats(sun) {
    this.el.loseStats.textContent = `${sun} / ${PLAYER.sunstonesToWin} sunstones`;
  }

  showHint(show) {
    this.el.hint.classList.toggle('hidden', !show);
  }
}

function byId(id) {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`the page is missing #${id}`);
  return el;
}