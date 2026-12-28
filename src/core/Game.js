import * as THREE from "three";
import { createRenderer } from "./Renderer.js";
import { Input } from "./Input.js";
import { World } from "../world/World.js";
import { Vehicle } from "../vehicle/Vehicle.js";
import { VehicleController } from "../vehicle/VehicleController.js";

export class Game {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      65, window.innerWidth / window.innerHeight, 0.1, 1800
    );

    this.pipeline = createRenderer(container, this.scene, this.camera);
    this.world = new World(this.scene, this.pipeline.renderer);
    this.vehicle = new Vehicle(this.scene);
    this.input = new Input();
    this.controller = new VehicleController(this.vehicle, this.world, this.input);

    this.clock = new THREE.Clock();
    this.state = "menu";
    this.cameraMode = "Chase";
    this.ui = null;
    this.cameraTarget = new THREE.Vector3();
    this.cameraDestination = new THREE.Vector3();

    this.handleResize = () => this.resize();
    this.handleHotkeys = (event) => this.onHotkey(event);
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleHotkeys);

    this.resetVehicle();
    this.updateCamera(1);
  }

  setUI(ui) {
    this.ui = ui;
  }

  run() {
    const frame = () => {
      requestAnimationFrame(frame);
      const deltaTime = Math.min(this.clock.getDelta(), 0.04);
      let drivingData = null;

      if (this.state === "driving") {
        drivingData = this.controller.update(deltaTime);
      }

      this.updateCamera(deltaTime);

      if (drivingData && this.ui) {
        this.ui.update({
          ...drivingData,
          vehicle: this.vehicle,
          road: this.world.road
        });
      }

      this.pipeline.render();
    };

    frame();
  }

  start() {
    this.resetVehicle();
    this.state = "driving";
    this.input.clear();
  }

  pause() {
    if (this.state !== "driving") return;
    this.state = "paused";
    this.input.clear();
    this.ui?.showPause();
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "driving";
    this.input.clear();
  }

  showMainMenu() {
    this.state = "menu";
    this.input.clear();
  }

  resetVehicle() {
    this.controller.reset();
  }

  setQuality(quality) {
    this.pipeline.setQuality(quality);
  }

  setAmbientOcclusion(enabled) {
    this.pipeline.setAmbientOcclusion(enabled);
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
  }

  onHotkey(event) {
    if (event.code === "Escape") {
      if (this.state === "driving") {
        this.pause();
      } else if (this.state === "paused") {
        this.resume();
        this.ui?.showDriving();
      }
    }

    if (this.state === "driving" && event.code === "KeyC") {
      this.setCameraMode(this.cameraMode === "Chase" ? "Far" : "Chase");
      this.ui?.notify(this.cameraMode === "Far" ? "Wide camera" : "Chase camera");
    }

    if (this.state === "driving" && event.code === "KeyR") {
      this.resetVehicle();
      this.ui?.notify("Vehicle reset · Spawn point");
    }
  }

  updateCamera(deltaTime) {
    const position = this.vehicle.group.position;
    const yaw = this.controller.yaw;
    const far = this.cameraMode === "Far";
    const distance = far ? 17 : 10;
    const height = far ? 7.2 : 4.4;

    this.cameraDestination.set(
      position.x - Math.sin(yaw) * distance,
      position.y + height,
      position.z + Math.cos(yaw) * distance
    );

    this.camera.position.lerp(
      this.cameraDestination,
      Math.min(1, deltaTime * 7.5)
    );
    this.cameraTarget.set(position.x, position.y + 1.05, position.z);
    this.camera.lookAt(this.cameraTarget);
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.pipeline.resize(window.innerWidth, window.innerHeight);
  }

  dispose() {
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleHotkeys);
    this.input.dispose();
    this.pipeline.renderer.dispose();
  }
}
