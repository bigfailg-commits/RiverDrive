const MOVEMENT_KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Space"
]);

export class Input {
  constructor() {
    this.keys = new Set();
    this.virtual = new Set();
    this.handleKeyDown = (event) => {
      if (MOVEMENT_KEYS.has(event.code)) event.preventDefault();
      if (!event.repeat || MOVEMENT_KEYS.has(event.code)) this.keys.add(event.code);
    };
    this.handleKeyUp = (event) => this.keys.delete(event.code);
    this.handleBlur = () => this.clear();

    window.addEventListener("keydown", this.handleKeyDown, { passive: false });
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }

  down(code) {
    return this.keys.has(code);
  }

  virtualDown(control) {
    return this.virtual.has(control);
  }

  setVirtual(control, pressed) {
    if (pressed) this.virtual.add(control);
    else this.virtual.delete(control);
  }

  clearVirtual() {
    this.virtual.clear();
  }

  clear() {
    this.keys.clear();
    this.clearVirtual();
  }

  dispose() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.clear();
  }
}
