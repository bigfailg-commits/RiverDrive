import * as THREE from "three";
import { createRenderer } from "./Renderer.js";
import { Input } from "./Input.js";
import { World } from "../world/World.js";
import { Vehicle } from "../vehicle/Vehicle.js";
import { VehicleController } from "../vehicle/VehicleController.js";
import { detectDeviceProfile, applyDeviceProfile } from "../platform/DeviceProfile.js";
import { MobileControls } from "../platform/MobileControls.js";

export class Game {
  constructor(container, uiRoot) {
    this.container = container;
    this.uiRoot = uiRoot;
    this.profile = detectDeviceProfile();
    applyDeviceProfile(this.profile);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9db8c0);
    this.camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 2600);

    this.pipeline = createRenderer(container, this.scene, this.camera, this.profile);
    this.world = new World(this.scene, this.pipeline.renderer, this.profile);
    this.vehicle = new Vehicle(this.scene, this.world.materials);
    this.input = new Input();
    this.controller = new VehicleController(this.vehicle, this.world, this.input);
    this.mobileControls = this.profile.isMobile
      ? new MobileControls(uiRoot, this.input, {
          onPause: () => this.pause(),
          onCamera: () => this.cycleCamera()
        })
      : null;

    this.clock = new THREE.Clock();
    this.state = "menu";
    this.cameraMode = "Chase";
    this.ui = null;
    this.cameraTarget = new THREE.Vector3();
    this.cameraDestination = new THREE.Vector3();
    this.cameraQuaternion = new THREE.Quaternion();
    this.frameHandle = 0;

    this.handleResize = () => this.resize();
    this.handleHotkeys = (event) => this.onHotkey(event);
    this.handleVisibility = () => {
      if (document.hidden) {
        this.input.clear();
        if (this.state === "driving") this.pause();
      }
    };
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleHotkeys);
    document.addEventListener("visibilitychange", this.handleVisibility);

    this.resetVehicle();
    this.updateCamera(1);
  }

  setUI(ui) {
    this.ui = ui;
    this.mobileControls?.setCallbacks({
      onPause: () => this.pause(),
      onCamera: () => this.cycleCamera()
    });
  }

  run() {
    const frame = () => {
      this.frameHandle = requestAnimationFrame(frame);
      const deltaTime = Math.min(this.clock.getDelta(), 0.033);
      let drivingData = null;

      if (this.state === "driving") {
        drivingData = this.controller.update(deltaTime);
      } else {
        this.controller.setIdle(deltaTime);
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
    this.mobileControls?.show(true);
  }

  pause() {
    if (this.state !== "driving") return;
    this.state = "paused";
    this.input.clear();
    this.mobileControls?.show(false);
    this.ui?.showPause();
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "driving";
    this.input.clear();
    this.mobileControls?.show(true);
  }

  showMainMenu() {
    this.state = "menu";
    this.input.clear();
    this.mobileControls?.show(false);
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

  cycleCamera() {
    const modes = ["Chase", "Cockpit", "Far"];
    const index = modes.indexOf(this.cameraMode);
    this.cameraMode = modes[(index + 1) % modes.length];
    this.ui?.notify("Camera · " + this.cameraMode);
  }

  onHotkey(event) {
    if (event.code === "Escape") {
      if (this.state === "driving") this.pause();
      else if (this.state === "paused") {
        this.resume();
        this.ui?.showDriving();
      }
    }

    if (this.state === "driving" && event.code === "KeyC") this.cycleCamera();
    if (this.state === "driving" && event.code === "KeyR") {
      this.resetVehicle();
      this.ui?.notify("Vehicle reset · Spawn point");
    }
  }

  updateCamera(deltaTime) {
    const vehiclePosition = this.vehicle.group.position;
    if (this.cameraMode === "Cockpit") {
      const anchor = this.vehicle.cameraAnchor;
      const desired = this.vehicle.group.localToWorld(anchor.position.clone());
      this.camera.position.lerp(desired, Math.min(1, deltaTime * 14));
      this.cameraQuaternion.copy(this.vehicle.group.quaternion).multiply(anchor.quaternion);
      this.camera.quaternion.slerp(this.cameraQuaternion, Math.min(1, deltaTime * 14));
      return;
    }

    const yaw = this.controller.yaw;
    const far = this.cameraMode === "Far";
    const distance = far ? 20 : 10.5;
    const height = far ? 8.5 : 4.8;

    this.cameraDestination.set(
      vehiclePosition.x - Math.sin(yaw) * distance,
      vehiclePosition.y + height,
      vehiclePosition.z + Math.cos(yaw) * distance
    );

    this.camera.position.lerp(
      this.cameraDestination,
      Math.min(1, deltaTime * 5.5)
    );
    this.cameraTarget.set(vehiclePosition.x, vehiclePosition.y + 1.05, vehiclePosition.z);
    this.camera.lookAt(this.cameraTarget);
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.pipeline.resize(window.innerWidth, window.innerHeight);
  }

  dispose() {
    cancelAnimationFrame(this.frameHandle);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleHotkeys);
    document.removeEventListener("visibilitychange", this.handleVisibility);
    this.input.dispose();
    this.mobileControls?.dispose();
    this.pipeline.dispose();
  }
}
