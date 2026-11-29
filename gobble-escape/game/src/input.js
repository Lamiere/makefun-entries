// Gobble Escape — keyboard + mouse/touch input. The world reads intents
// through a tiny queue API so a jump pressed a frame early is not lost.

const JUMP_KEYS = new Set(["ArrowUp", "KeyW", "Space"]);
const DUCK_KEYS = new Set(["ArrowDown", "KeyS"]);
const RESTART_KEYS = new Set(["KeyR", "Enter"]);
const MUTE_KEYS = new Set(["KeyM"]);

export class Input {
  constructor(canvas) {
    this.jumpQueue = 0;
    this.restartQueued = false;
    this.muteQueued = false;
    this.duckHeld = false;
    this.keys = new Set();
    this.onFirstGesture = null; // set by main.js: unlocks audio
    this._attach(canvas);
  }

  _attach(canvas) {
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (JUMP_KEYS.has(e.code)) {
        this.jumpQueue++;
        e.preventDefault();
        this._gesture();
      } else if (DUCK_KEYS.has(e.code)) {
        this.duckHeld = true;
        e.preventDefault();
      } else if (RESTART_KEYS.has(e.code)) {
        this.restartQueued = true;
      } else if (MUTE_KEYS.has(e.code)) {
        this.muteQueued = true;
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (DUCK_KEYS.has(e.code)) this.duckHeld = false;
    });
    // Mouse click / touch: a click on the canvas is a jump (and a restart
    // tap on an end screen). preventDefault stops double-firing on mobile.
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.jumpQueue++;
      this._gesture();
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.duckHeld = false;
    });
  }

  _gesture() {
    if (typeof this.onFirstGesture === "function") this.onFirstGesture();
  }

  // Take one queued jump, or 0 if none.
  consumeJump() {
    if (this.jumpQueue > 0) {
      this.jumpQueue--;
      return 1;
    }
    return 0;
  }

  isDucking() {
    return this.duckHeld;
  }

  consumeRestart() {
    if (this.restartQueued) {
      this.restartQueued = false;
      return true;
    }
    return false;
  }

  consumeMute() {
    if (this.muteQueued) {
      this.muteQueued = false;
      return true;
    }
    return false;
  }

  // The jump queue also counts as a restart tap on end screens, so a click
  // or Space restarts the run.
  consumeJumpAsRestart() {
    return this.consumeJump() > 0 || this.consumeRestart();
  }

  clearQueues() {
    this.jumpQueue = 0;
    this.restartQueued = false;
    this.muteQueued = false;
  }
}
