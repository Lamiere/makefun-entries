'use strict';
/* Input — keyboard state for both players, with per-frame edge detection. */

const P1_KEYS = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS', punch: 'KeyF', kick: 'KeyG', fireball: 'KeyQ' };
const P2_KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', fireball: 'KeyP' };
const GAME_CODES = new Set([
  ...Object.values(P1_KEYS), ...Object.values(P2_KEYS),
  'Enter', 'Space', 'KeyR', 'ArrowUp', 'ArrowDown',
]);

const Input = {
  keys: Object.create(null),
  edge: Object.create(null),

  init() {
    window.addEventListener('keydown', (e) => {
      if (GAME_CODES.has(e.code)) e.preventDefault();
      if (!e.repeat) this.edge[e.code] = true;
      this.keys[e.code] = true;
      AudioSys.ensure();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = Object.create(null); });
  },

  /* Held + just-pressed state for one player (1 or 2). */
  player(n) {
    const map = n === 1 ? P1_KEYS : P2_KEYS;
    return {
      left: !!this.keys[map.left],
      right: !!this.keys[map.right],
      down: !!this.keys[map.down],
      jump: !!this.edge[map.jump],
      punch: !!this.edge[map.punch],
      kick: !!this.edge[map.kick],
      fireball: !!this.edge[map.fireball],
    };
  },

  confirmPressed() { return !!this.edge.Enter || !!this.edge.Space; },
  rematchPressed() { return !!this.edge.KeyR || !!this.edge.Enter || !!this.edge.Space; },

  endFrame() { this.edge = Object.create(null); },
};
