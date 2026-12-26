const KEY_BINDINGS = {
  KeyA: "left", ArrowLeft: "left",
  KeyD: "right", ArrowRight: "right",
  KeyW: "throttle", ArrowUp: "throttle",
  KeyS: "brake", ArrowDown: "brake",
  Space: "handbrake"
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export class InputManager {
  constructor({ onCamera, onPause, onReset }) {
    this.held = new Set();
    this.pointers = new Map();
    this.actions = { left: 0, right: 0, throttle: 0, brake: 0, handbrake: 0 };
    this.onCamera = onCamera;
    this.onPause = onPause;
    this.onReset = onReset;
    this.connectedGamepad = false;
    this.previousGamepadButtons = new Set();
    this.bindKeyboard();
    this.bindTouch();
    this.bindWindowSafety();
    this.bindButtons();
  }

  bindKeyboard() {
    window.addEventListener("keydown", (event) => {
      const action = KEY_BINDINGS[event.code];
      if (action) {
        event.preventDefault();
        this.held.add(action);
      }
      if (!event.repeat && event.code === "KeyC") this.onCamera?.();
      if (!event.repeat && event.code === "Escape") this.onPause?.();
      if (!event.repeat && event.code === "KeyR") this.onReset?.();
    }, { passive: false });

    window.addEventListener("keyup", (event) => {
      const action = KEY_BINDINGS[event.code];
      if (action) {
        event.preventDefault();
        this.held.delete(action);
      }
    }, { passive: false });
  }

  bindTouch() {
    document.querySelectorAll("[data-action]").forEach((button) => {
      const action = button.dataset.action;
      const press = (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        this.pointers.set(event.pointerId, action);
        button.classList.add("active");
      };
      const release = (event) => {
        if (!this.pointers.has(event.pointerId)) return;
        event.preventDefault();
        this.pointers.delete(event.pointerId);
        if (![...this.pointers.values()].includes(action)) button.classList.remove("active");
      };
      button.addEventListener("pointerdown", press, { passive: false });
      button.addEventListener("pointerup", release, { passive: false });
      button.addEventListener("pointercancel", release, { passive: false });
      button.addEventListener("lostpointercapture", release, { passive: false });
    });
  }

  bindWindowSafety() {
    const clear = () => {
      this.held.clear();
      this.pointers.clear();
      document.querySelectorAll(".control.active").forEach((button) => button.classList.remove("active"));
    };
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });
  }

  bindButtons() {
    document.getElementById("camera-button").addEventListener("click", () => this.onCamera?.());
    document.getElementById("pause-button").addEventListener("click", () => this.onPause?.());
  }

  getFrame() {
    const gamepad = this.readGamepad();
    const has = (action) => this.held.has(action) || [...this.pointers.values()].includes(action);
    const axis = (value, deadzone = 0.15) => Math.abs(value) < deadzone ? 0 : Math.sign(value) * ((Math.abs(value) - deadzone) / (1 - deadzone));

    const leftButton = has("left");
    const rightButton = has("right");
    const keyboardSteer = (leftButton ? 1 : 0) - (rightButton ? 1 : 0);
    const steer = clamp(keyboardSteer || -gamepad.steer, -1, 1);

    return {
      steer,
      throttle: Math.max(has("throttle") ? 1 : 0, gamepad.throttle),
      brake: Math.max(has("brake") ? 1 : 0, gamepad.brake),
      handbrake: Math.max(has("handbrake") ? 1 : 0, gamepad.handbrake)
    };
  }

  readGamepad() {
    const pads = navigator.getGamepads?.() || [];
    const pad = [...pads].find((item) => item && item.connected && item.mapping === "standard");
    this.connectedGamepad = Boolean(pad);
    if (!pad) {
      this.previousGamepadButtons.clear();
      return { steer: 0, throttle: 0, brake: 0, handbrake: 0 };
    }

    const axis = (value, deadzone = 0.15) => Math.abs(value) < deadzone ? 0 : Math.sign(value) * ((Math.abs(value) - deadzone) / (1 - deadzone));
    const pressed = new Set(pad.buttons.map((button, index) => button?.pressed ? index : -1).filter((index) => index >= 0));
    const justPressed = (index) => pressed.has(index) && !this.previousGamepadButtons.has(index);
    if (justPressed(3)) this.onCamera?.();       // Y / Triangle
    if (justPressed(9)) this.onPause?.();        // Start / Options
    if (justPressed(1)) this.onReset?.();        // B / Circle
    this.previousGamepadButtons = pressed;

    const rightTrigger = pad.buttons[7]?.value ?? 0;
    const leftTrigger = pad.buttons[6]?.value ?? 0;
    return {
      steer: axis(pad.axes[0] ?? 0),
      throttle: rightTrigger,
      brake: leftTrigger,
      handbrake: pad.buttons[0]?.pressed ? 1 : 0
    };
  }
}
