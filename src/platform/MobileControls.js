export class MobileControls {
  constructor(root, input, callbacks = {}) {
    this.root = root;
    this.input = input;
    this.callbacks = callbacks;
    this.visible = false;
    this.activePointers = new Map();

    this.root.insertAdjacentHTML("beforeend", [
      '<div class="mobile-controls" id="mobile-controls" aria-label="Touch driving controls">',
        '<div class="mobile-actions">',
          '<button class="mobile-action" data-mobile-action="camera" aria-label="Change camera">CAM</button>',
          '<button class="mobile-action" data-mobile-action="pause" aria-label="Pause game">Ⅱ</button>',
        '</div>',
        '<div class="mobile-steering">',
          '<button class="mobile-pad" data-control="left" aria-label="Steer left">◀</button>',
          '<button class="mobile-pad" data-control="right" aria-label="Steer right">▶</button>',
        '</div>',
        '<div class="mobile-pedals">',
          '<button class="mobile-pedal brake" data-control="brake" aria-label="Brake and reverse">BRAKE</button>',
          '<button class="mobile-pedal throttle" data-control="throttle" aria-label="Accelerate">THROTTLE</button>',
          '<button class="mobile-handbrake" data-control="handbrake" aria-label="Handbrake">HB</button>',
        '</div>',
      '</div>'
    ].join(""));

    this.element = this.root.querySelector("#mobile-controls");
    this.handlePointerDown = (event) => this.pointerDown(event);
    this.handlePointerEnd = (event) => this.pointerEnd(event);
    this.handleAction = (event) => this.action(event);

    this.element.addEventListener("pointerdown", this.handlePointerDown);
    this.element.addEventListener("pointerup", this.handlePointerEnd);
    this.element.addEventListener("pointercancel", this.handlePointerEnd);
    this.element.addEventListener("lostpointercapture", this.handlePointerEnd);
    this.element.addEventListener("click", this.handleAction);
    this.element.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  setCallbacks(callbacks) {
    this.callbacks = callbacks;
  }

  pointerDown(event) {
    const button = event.target.closest("[data-control]");
    if (!button || !this.visible) return;
    event.preventDefault();
    const control = button.dataset.control;
    this.activePointers.set(event.pointerId, { control, button });
    this.input.setVirtual(control, true);
    button.classList.add("pressed");
    try {
      button.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail after a browser has already cancelled a touch.
    }
  }

  pointerEnd(event) {
    const active = this.activePointers.get(event.pointerId);
    if (!active) return;
    this.activePointers.delete(event.pointerId);
    const stillHeld = [...this.activePointers.values()].some(item => item.control === active.control);
    if (!stillHeld) this.input.setVirtual(active.control, false);
    active.button.classList.remove("pressed");
  }

  action(event) {
    const button = event.target.closest("[data-mobile-action]");
    if (!button || !this.visible) return;
    const action = button.dataset.mobileAction;
    if (action === "pause") this.callbacks.onPause?.();
    if (action === "camera") this.callbacks.onCamera?.();
  }

  show(visible) {
    this.visible = visible;
    this.element.classList.toggle("visible", visible);
    if (!visible) this.releaseAll();
  }

  releaseAll() {
    for (const active of this.activePointers.values()) {
      active.button.classList.remove("pressed");
    }
    this.activePointers.clear();
    this.input.clearVirtual();
  }

  dispose() {
    this.releaseAll();
    this.element.removeEventListener("pointerdown", this.handlePointerDown);
    this.element.removeEventListener("pointerup", this.handlePointerEnd);
    this.element.removeEventListener("pointercancel", this.handlePointerEnd);
    this.element.removeEventListener("lostpointercapture", this.handlePointerEnd);
    this.element.removeEventListener("click", this.handleAction);
    this.element.remove();
  }
}
