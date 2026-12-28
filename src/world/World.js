import * as THREE from "three";
import { createSurfaceMaterials } from "./materials.js";
import { createCoastalRoad } from "./CoastalRoad.js";
import { createEnvironment, terrainHeight } from "./Environment.js";

export class World {
  constructor(scene, renderer, profile = {}) {
    this.scene = scene;
    this.profile = profile;
    this.materials = createSurfaceMaterials(renderer, profile);
    this.configureLighting();
    this.road = createCoastalRoad(scene, this.materials, profile);
    createEnvironment(scene, this.road, this.materials, profile);
    this.spawnPoint = this.road.curve.getPointAt(0.018);
    this.spawnTangent = this.road.curve.getTangentAt(0.018);
    this.heightAt = terrainHeight;
  }

  configureLighting() {
    this.scene.background = new THREE.Color(0x91b4c3);
    this.scene.fog = new THREE.FogExp2(0x91b4c3, 0.00029);
    this.scene.add(new THREE.HemisphereLight(0xe4f1f3, 0x6a7556, 1.5));

    const sun = new THREE.DirectionalLight(0xffe6c6, 3.7);
    sun.position.set(-230, 320, 190);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.profile.shadowMapSize || 2048, this.profile.shadowMapSize || 2048);
    sun.shadow.camera.left = -430;
    sun.shadow.camera.right = 430;
    sun.shadow.camera.top = 430;
    sun.shadow.camera.bottom = -430;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 900;
    sun.shadow.bias = -0.00012;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xa6c9e6, 0.68);
    fill.position.set(260, 100, -350);
    this.scene.add(fill);

    const warmBounce = new THREE.DirectionalLight(0xf4c59b, 0.34);
    warmBounce.position.set(-250, 40, -1500);
    this.scene.add(warmBounce);
  }
}
