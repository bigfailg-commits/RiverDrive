const MOVEMENT_KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Space"
]);

export class Input {
  constructor() {
    this.keys = new Set();
    this.handleKeyDown = (event) => {
      if (MOVEMENT_KEYS.has(event.code)) event.preventDefault();
      this.keys.add(event.code);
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

  clear() {
    this.keys.clear();
  }

  dispose() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.clear();
  }
}
