import { Game } from "./core/Game.js";
import { Menu } from "./ui/Menu.js";

const gameElement = document.querySelector("#game");
const uiElement = document.querySelector("#ui-layer");

if (!gameElement || !uiElement) {
  throw new Error("Riviera Drive could not find its mount elements.");
}

try {
  const game = new Game(gameElement, uiElement);
  const menu = new Menu(uiElement, {
    onStart: () => game.start(),
    onResume: () => game.resume(),
    onReset: () => game.resetVehicle(),
    onMainMenu: () => game.showMainMenu(),
    onQualityChange: (quality) => game.setQuality(quality),
    onAOChange: (enabled) => game.setAmbientOcclusion(enabled),
    onCameraChange: (mode) => game.setCameraMode(mode)
  }, game.profile);

  game.setUI(menu);
  game.run();
  window.rivieraDrive = game;
} catch (error) {
  console.error("Riviera Drive failed to initialise:", error);
  uiElement.innerHTML = [
    '<div class="fatal-error">',
      '<h1>Riviera Drive could not start</h1>',
      '<p>Your browser may not support WebGL, or a graphics module failed to load.</p>',
      '<pre></pre>',
      '<p>Open the browser console for the full error.</p>',
    '</div>'
  ].join("");
  uiElement.querySelector("pre").textContent = error?.stack || String(error);
}
