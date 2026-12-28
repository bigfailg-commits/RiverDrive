import { HUD } from "./HUD.js";

export class Menu {
  constructor(root, callbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.settingsReturn = "main";
    this.quality = "High";
    this.ambientOcclusion = true;
    this.cameraMode = "Chase";

    this.hud = new HUD(root);
    this.root.insertAdjacentHTML("beforeend", [
      '<div id="overlay">',
        '<section class="menu-shell" id="main-menu">',
          '<div class="hero-copy">',
            '<div class="eyebrow">A free-roam driving experience</div>',
            '<h1 class="brand">RIVIERA<br><em>DRIVE.</em></h1>',
            '<p class="intro">Sun-warmed asphalt, cliffside villages and the long blue edge of the Mediterranean. Take the wheel and explore an original Italian coast road, built for the joy of the drive.</p>',
          '</div>',
          '<div class="menu-card">',
            '<div class="card-label">Select your experience</div>',
            '<button class="primary" data-action="start">Start driving&nbsp; ↗</button>',
            '<button class="secondary" data-action="main-settings">Graphics &amp; settings</button>',
            '<div class="menu-meta"><span>Free roam · Solo</span><span>Build 0.2</span></div>',
            '<div class="controls">',
              '<div class="control-item"><span class="keycap">W</span><span>Accelerate</span></div>',
              '<div class="control-item"><span class="keycap">S</span><span>Brake / reverse</span></div>',
              '<div class="control-item"><span class="keycap">A D</span><span>Steer</span></div>',
              '<div class="control-item"><span class="keycap">SPACE</span><span>Handbrake</span></div>',
            '</div>',
          '</div>',
        '</section>',
        '<section class="menu-card compact-panel" id="pause-menu">',
          '<div class="eyebrow">Riviera Drive · Paused</div>',
          '<h2 class="panel-title">Take a breather.</h2>',
          '<button class="primary" data-action="resume">Resume drive</button>',
          '<button class="secondary" data-action="reset">Reset vehicle</button>',
          '<button class="secondary" data-action="pause-settings">Graphics &amp; settings</button>',
          '<button class="secondary" data-action="main-menu">Main menu</button>',
        '</section>',
        '<section class="menu-card compact-panel" id="settings-panel">',
          '<div class="eyebrow">Display preferences</div>',
          '<h2 class="panel-title">Graphics &amp; settings</h2>',
          '<div class="setting-row"><span>Render quality</span><button data-action="quality">High</button></div>',
          '<div class="setting-row"><span>Ambient occlusion</span><button data-action="ao">Enabled</button></div>',
          '<div class="setting-row"><span>Camera view</span><button data-action="camera">Chase</button></div>',
          '<button class="secondary" data-action="back-settings">Back</button>',
        '</section>',
      '</div>',
      '<div class="footer"><span>Riviera Drive · Italia</span><span>Explore at your own pace</span></div>',
      '<div id="toast" role="status" aria-live="polite"></div>'
    ].join(""));

    this.overlay = this.root.querySelector("#overlay");
    this.mainMenu = this.root.querySelector("#main-menu");
    this.pauseMenu = this.root.querySelector("#pause-menu");
    this.settingsPanel = this.root.querySelector("#settings-panel");
    this.toastElement = this.root.querySelector("#toast");
    this.bindActions();
    this.showMain();
  }

  bindActions() {
    this.root.addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (!button) return;

      switch (button.dataset.action) {
        case "start":
          this.callbacks.onStart();
          this.showDriving();
          this.notify("Enjoy the coast · Drive safe");
          break;
        case "resume":
          this.callbacks.onResume();
          this.showDriving();
          break;
        case "reset":
          this.callbacks.onReset();
          this.callbacks.onResume();
          this.showDriving();
          this.notify("Vehicle reset · Spawn point");
          break;
        case "main-menu":
          this.callbacks.onMainMenu();
          this.showMain();
          break;
        case "main-settings":
          this.showSettings("main");
          break;
        case "pause-settings":
          this.showSettings("pause");
          break;
        case "back-settings":
          if (this.settingsReturn === "main") this.showMain();
          else this.showPause();
          break;
        case "quality":
          this.quality = this.quality === "High" ? "Performance" : "High";
          button.textContent = this.quality;
          this.callbacks.onQualityChange(this.quality);
          this.notify("Graphics · " + this.quality);
          break;
        case "ao":
          this.ambientOcclusion = !this.ambientOcclusion;
          button.textContent = this.ambientOcclusion ? "Enabled" : "Disabled";
          this.callbacks.onAOChange(this.ambientOcclusion);
          this.notify("Ambient occlusion · " + (this.ambientOcclusion ? "On" : "Off"));
          break;
        case "camera":
          this.cameraMode = this.cameraMode === "Chase" ? "Far" : "Chase";
          button.textContent = this.cameraMode;
          this.callbacks.onCameraChange(this.cameraMode);
          this.notify(this.cameraMode === "Far" ? "Wide camera" : "Chase camera");
          break;
        default:
          break;
      }
    });
  }

  showMain() {
    this.overlay.classList.remove("hidden");
    this.mainMenu.style.display = "grid";
    this.pauseMenu.style.display = "none";
    this.settingsPanel.style.display = "none";
    this.hud.show(false);
  }

  showDriving() {
    this.overlay.classList.add("hidden");
    this.hud.show(true);
  }

  showPause() {
    this.overlay.classList.remove("hidden");
    this.mainMenu.style.display = "none";
    this.pauseMenu.style.display = "block";
    this.settingsPanel.style.display = "none";
    this.hud.show(false);
  }

  showSettings(returnTo = "pause") {
    this.settingsReturn = returnTo;
    this.overlay.classList.remove("hidden");
    this.mainMenu.style.display = "none";
    this.pauseMenu.style.display = "none";
    this.settingsPanel.style.display = "block";
    this.hud.show(false);
  }

  update(data) {
    this.hud.update(data);
  }

  notify(message) {
    this.toastElement.textContent = message;
    this.toastElement.classList.add("show");
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastElement.classList.remove("show");
    }, 1900);
  }
}
