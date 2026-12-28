import * as THREE from "three";
import { createSurfaceMaterials } from "./materials.js";
import { createCoastalRoad } from "./CoastalRoad.js";
import { createEnvironment, terrainHeight } from "./Environment.js";

export class World {
  constructor(scene, renderer) {
    this.scene = scene;
    this.materials = createSurfaceMaterials(renderer);
    this.configureLighting();
    this.road = createCoastalRoad(scene, this.materials);
    createEnvironment(scene, this.road, this.materials);
    this.spawnPoint = this.road.curve.getPointAt(0.025);
    this.spawnTangent = this.road.curve.getTangentAt(0.025);
    this.heightAt = terrainHeight;
  }

  configureLighting() {
    this.scene.background = new THREE.Color(0x9bb7c0);
    this.scene.fog = new THREE.FogExp2(0x9bb7c0, 0.00072);

    this.scene.add(new THREE.HemisphereLight(0xdce9ed, 0x64704f, 1.55));

    const sun = new THREE.DirectionalLight(0xffe6bd, 3.2);
    sun.position.set(-180, 260, 100);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -260;
    sun.shadow.camera.right = 260;
    sun.shadow.camera.top = 260;
    sun.shadow.camera.bottom = -260;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 650;
    sun.shadow.bias = -0.00015;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xabc8e2, 0.65);
    fill.position.set(100, 80, -220);
    this.scene.add(fill);
  }
}
