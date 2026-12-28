import "./styles/main.css";
import { Game } from "./core/Game.js";
import { Menu } from "./ui/Menu.js";

const gameElement = document.querySelector("#game");
const uiElement = document.querySelector("#ui-layer");

if (!gameElement || !uiElement) {
  throw new Error("Riviera Drive could not find its mount elements.");
}

const game = new Game(gameElement);
const menu = new Menu(uiElement, {
  onStart: () => game.start(),
  onResume: () => game.resume(),
  onReset: () => game.resetVehicle(),
  onMainMenu: () => game.showMainMenu(),
  onQualityChange: (quality) => game.setQuality(quality),
  onAOChange: (enabled) => game.setAmbientOcclusion(enabled),
  onCameraChange: (mode) => game.setCameraMode(mode)
});

game.setUI(menu);
game.run();

if (import.meta.env.DEV) {
  window.rivieraDrive = game;
}
