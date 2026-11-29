// The keyboard and the mouse: WASD and Space become a movement intent, the pointer lock turns hand
// motion into yaw and pitch, and clicks break and place blocks. Nothing here knows what a block is.

import { LOOK, PLAYER } from './config.js';

export class Input {
  /**
   * @param {HTMLCanvasElement} canvas the pointer-lock target
   * @param {{onBreak:Function,onPlace:Function,onSelect:Function,onWheel:Function,onRestart:Function,onLockChange:Function,onKey:Function}} handlers
   */
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.keys = new Set();
    this.yaw = 0;
    this.pitch = 0;
    this.locked = false;
    this.enabled = false;
    this.dragging = false;

    this.onKeyDown = this.keyDown.bind(this);
    this.onKeyUp = this.keyUp.bind(this);
    this.onMouseMove = this.mouseMove.bind(this);
    this.onMouseDown = this.mouseDown.bind(this);
    this.onMouseUp = () => { this.dragging = false; };
    this.onContextMenu = (event) => event.preventDefault();
    this.onWheel = this.wheel.bind(this);
    this.onLockChange = this.lockChange.bind(this);
    this.onPointerLockError = () => { this.locked = false; };

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('mousedown', this.onMouseDown);
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
  }

  requestLock() {
    if (document.pointerLockElement === this.canvas) return;
    const promise = this.canvas.requestPointerLock?.();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  }

  releaseLock() {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  lockChange() {
    this.locked = document.pointerLockElement === this.canvas;
    this.canvas.classList.toggle('locked', this.locked);
    if (!this.locked) this.keys.clear();
    this.handlers.onLockChange?.(this.locked);
  }

  keyDown(event) {
    if (event.repeat) {
      if (this.isGameKey(event.code)) event.preventDefault();
      return;
    }
    const code = event.code;
    // Movement is only recorded while the game is running: a key held over the title screen must
    // not make the player lurch as soon as STEP ASHORE is pressed.
    if (this.enabled) this.keys.add(code);
    if (this.isGameKey(code)) event.preventDefault();
    if (code === 'KeyR') this.handlers.onRestart?.();
    if (/^Digit[1-9]$/.test(code)) this.handlers.onSelect?.(Number(code.slice(5)) - 1);
    if (code === 'Space' && !this.locked && this.enabled) this.requestLock();
    this.handlers.onKey?.(code);
  }

  keyUp(event) {
    this.keys.delete(event.code);
  }

  isGameKey(code) {
    return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code);
  }

  mouseMove(event) {
    if (!this.locked) return;
    this.yaw -= event.movementX * LOOK.sensitivity;
    this.pitch -= event.movementY * LOOK.sensitivity;
    const limit = Math.PI / 2 - 0.02;
    this.pitch = Math.max(-limit, Math.min(limit, this.pitch));
  }

  mouseDown(event) {
    if (!this.enabled) return;
    if (!this.locked) {
      this.requestLock();
      return;
    }
    if (event.button === 0) this.handlers.onBreak?.();
    else if (event.button === 2) this.handlers.onPlace?.();
  }

  wheel(event) {
    if (!this.enabled) return;
    event.preventDefault();
    const dir = event.deltaY > 0 ? 1 : -1;
    this.handlers.onWheel?.(dir);
  }

  /** The movement the keys ask for this frame, in the camera's frame. */
  intent() {
    const forward = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0)
      - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const strafe = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0)
      - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    // three.js looks down -Z at yaw 0.
    const x = -sin * forward + cos * strafe;
    const z = -cos * forward - sin * strafe;
    const len = Math.hypot(x, z);
    return {
      x: len > 0 ? x / len : 0,
      z: len > 0 ? z / len : 0,
      jump: this.keys.has('Space'),
      run: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      any: forward !== 0 || strafe !== 0,
    };
  }

  syncAngles(yaw, pitch) {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.canvas.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
  }
}

export { PLAYER };