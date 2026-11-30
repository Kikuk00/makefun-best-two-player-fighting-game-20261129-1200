// EMBER CLASH — keyboard and mouse input.
// Two players share one keyboard. Player 1 plays on the left cluster,
// Player 2 on the right cluster plus the arrow keys. A small input buffer
// (6 frames) holds a pressed attack so it still comes out if the fighter
// is a few frames from being free — inputs should land when you mean them.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', upper: 'KeyH', super: 'KeyR',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyK', heavy: 'KeyL', upper: 'KeyO', super: 'KeyP',
};

const BUFFER_FRAMES = 6;

/** One player's live key state plus a press buffer for attacks. */
export class PlayerInput {
  constructor(keyMap) {
    this.keys = keyMap;
    this.held = new Set();
    this.buffer = []; // { action, frame } — presses waiting for their turn
    this.frame = 0;
  }

  press(code) {
    if (this.held.has(code)) return;
    this.held.add(code);
    const action = this.actionFor(code);
    if (action) this.buffer.push({ action, frame: this.frame });
  }

  release(code) {
    this.held.delete(code);
  }

  actionFor(code) {
    const k = this.keys;
    if (code === k.jab) return 'jab';
    if (code === k.heavy) return 'heavy';
    if (code === k.upper) return 'upper';
    if (code === k.super) return 'super';
    if (code === k.jump) return 'jump';
    return null;
  }

  tick() {
    this.frame += 1;
    while (this.buffer.length > 0 && this.frame - this.buffer[0].frame > BUFFER_FRAMES) {
      this.buffer.shift();
    }
  }

  /** Take the oldest buffered attack press, if any. */
  takeBufferedAction() {
    const next = this.buffer.shift();
    return next ? next.action : null;
  }

  /** A held direction, -1 / 0 / 1, already flipped for the fighter's facing. */
  moveDirection(facing) {
    const left = this.held.has(this.keys.left);
    const right = this.held.has(this.keys.right);
    const raw = (right ? 1 : 0) - (left ? 1 : 0);
    return raw * facing;
  }

  isBlocking() {
    return this.held.has(this.keys.block);
  }

  isJumpHeld() {
    return this.held.has(this.keys.jump);
  }

  /** Sweep is crouch + heavy: block held while the heavy press arrives. */
  sweepQueued() {
    return this.isBlocking() && this.buffer.some((b) => b.action === 'heavy');
  }

  consumeSweep() {
    const i = this.buffer.findIndex((b) => b.action === 'heavy');
    if (i >= 0) this.buffer.splice(i, 1);
  }
}

/** Wires window key/mouse events into two PlayerInputs and a click list. */
export class InputManager {
  constructor() {
    this.p1 = new PlayerInput(P1_KEYS);
    this.p2 = new PlayerInput(P2_KEYS);
    this.clicks = []; // { x, y } in canvas pixels, consumed by the UI
    this.anyKeyPressed = false;
    this.muted = false;
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
  }

  onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    this.anyKeyPressed = true;
    if (event.code === 'KeyM') this.muted = !this.muted;
    this.p1.press(event.code);
    this.p2.press(event.code);
  }

  onKeyUp(event) {
    this.p1.release(event.code);
    this.p2.release(event.code);
  }

  onMouseDown(event) {
    const canvas = document.getElementById('game');
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    this.clicks.push({ x, y });
    this.anyKeyPressed = true;
  }

  /** Take and clear the clicks since the last frame. */
  takeClicks() {
    const taken = this.clicks;
    this.clicks = [];
    return taken;
  }

  tick() {
    this.p1.tick();
    this.p2.tick();
  }
}
