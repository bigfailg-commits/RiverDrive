import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function roundedBox(parent, material, position, size, radius = 0.07) {
  const geometry = new RoundedBoxGeometry(size[0], size[1], size[2], 4, radius);
  const uv = geometry.getAttribute("uv");
  if (uv) geometry.setAttribute("uv2", uv);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addQuad(parent, material, vertices) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBeam(parent, material, start, end, radius, sides = 8) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const delta = b.clone().sub(a);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, delta.length(), sides),
    material
  );
  mesh.position.copy(a.add(b).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeMaterial(color, roughness, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export class Vehicle {
  constructor(scene, surfaceMaterials = {}) {
    this.surfaceMaterials = surfaceMaterials;
    this.group = new THREE.Group();
    this.group.name = "Riviera GT vehicle";
    this.wheels = [];
    this.wheelRotation = 0;
    this.steeringWheelPivot = new THREE.Group();
    this.bodyVisual = new THREE.Group();
    this.group.add(this.bodyVisual);
    scene.add(this.group);
    this.createModel();
  }

  createModel() {
    const paintMaps = this.surfaceMaterials.vehiclePaint;
    const paint = new THREE.MeshPhysicalMaterial({
      color: 0x9e2019,
      map: paintMaps?.map,
      normalMap: paintMaps?.normalMap,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughnessMap: paintMaps?.roughnessMap,
      aoMap: paintMaps?.aoMap,
      aoMapIntensity: 0.65,
      bumpMap: paintMaps?.bumpMap,
      bumpScale: 0.008,
      metalness: 0.78,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.12
    });
    const darkPaint = makeMaterial(0x171d20, 0.34, 0.58);
    const carbon = this.surfaceMaterials.carbon?.clone() || makeMaterial(0x101416, 0.46, 0.35);
    const rubber = this.surfaceMaterials.tire?.clone() || makeMaterial(0x17191a, 0.91);
    const tireSide = this.surfaceMaterials.tire?.clone() || makeMaterial(0x25292a, 0.84);
    const chrome = makeMaterial(0xc5c9c7, 0.2, 0.92);
    const brushed = makeMaterial(0x717c80, 0.38, 0.82);
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0x18323b,
      metalness: 0.18,
      roughness: 0.12,
      transmission: 0.16,
      transparent: true,
      opacity: 0.9,
      clearcoat: 1
    });
    const headlamp = new THREE.MeshPhysicalMaterial({
      color: 0xe9f1ed,
      emissive: 0xcfe8ff,
      emissiveIntensity: 0.7,
      roughness: 0.16,
      metalness: 0.08
    });
    const tailLamp = new THREE.MeshStandardMaterial({
      color: 0xd01812,
      emissive: 0x8c0906,
      emissiveIntensity: 1.5,
      roughness: 0.24
    });
    const interior = makeMaterial(0x17191a, 0.88);
    const leather = this.surfaceMaterials.leather?.clone() || makeMaterial(0x292321, 0.78);
    const stitch = makeMaterial(0xb78d63, 0.72);
    const display = new THREE.MeshStandardMaterial({
      color: 0x142a33,
      emissive: 0x2d99b6,
      emissiveIntensity: 0.65,
      roughness: 0.25
    });

    // Sculpted lower body, bonnet, rear deck and dark undertray.
    roundedBox(this.bodyVisual, darkPaint, [0, 0.57, 0.02], [2.02, 0.34, 4.12], 0.18);
    roundedBox(this.bodyVisual, paint, [0, 0.81, 0.02], [2.08, 0.55, 4.42], 0.2);
    roundedBox(this.bodyVisual, paint, [0, 0.96, -1.38], [1.94, 0.34, 1.48], 0.15);
    roundedBox(this.bodyVisual, paint, [0, 0.94, 1.47], [1.98, 0.32, 1.2], 0.14);
    roundedBox(this.bodyVisual, carbon, [0, 0.54, -2.13], [1.82, 0.22, 0.2], 0.045);
    roundedBox(this.bodyVisual, carbon, [0, 0.53, 2.17], [1.92, 0.2, 0.18], 0.045);

    // Low roof and cabin. The glass panes are angled quads rather than a solid box.
    roundedBox(this.bodyVisual, paint, [0, 1.72, 0.02], [1.55, 0.16, 1.74], 0.16);
    const glassMaterial = glass.clone();
    glassMaterial.side = THREE.DoubleSide;
    addQuad(this.bodyVisual, glassMaterial, [
      -0.73, 1.13, -1.03, 0.73, 1.13, -1.03,
      0.65, 1.69, -0.67, -0.65, 1.69, -0.67
    ]);
    addQuad(this.bodyVisual, glassMaterial, [
      0.65, 1.69, 0.69, -0.65, 1.69, 0.69,
      -0.73, 1.13, 1.04, 0.73, 1.13, 1.04
    ]);
    for (const side of [-1, 1]) {
      addQuad(this.bodyVisual, glassMaterial, [
        side * 0.79, 1.18, -0.65,
        side * 0.79, 1.18, 0.56,
        side * 0.69, 1.66, 0.45,
        side * 0.69, 1.66, -0.53
      ]);
      addBeam(this.bodyVisual, paint,
        [side * 0.79, 1.12, -0.72],
        [side * 0.69, 1.72, -0.64], 0.045);
      addBeam(this.bodyVisual, paint,
        [side * 0.79, 1.12, 0.84],
        [side * 0.69, 1.72, 0.73], 0.045);
    }

    // Window surrounds, door seams, handles, side skirts and wheel arches.
    for (const side of [-1, 1]) {
      roundedBox(this.bodyVisual, darkPaint, [side * 0.96, 0.63, 0.02], [0.12, 0.2, 2.15], 0.05);
      roundedBox(this.bodyVisual, chrome, [side * 0.99, 0.95, 0.42], [0.035, 0.035, 0.22], 0.015);
      roundedBox(this.bodyVisual, darkPaint, [side * 1.015, 1.2, -0.54], [0.25, 0.13, 0.33], 0.07);
      const mirrorGlass = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), glassMaterial);
      mirrorGlass.position.set(side * 1.08, 1.22, -0.56);
      mirrorGlass.scale.set(0.25, 0.65, 1.15);
      this.bodyVisual.add(mirrorGlass);
      for (const z of [-1.34, 1.38]) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.055, 8, 28, Math.PI), darkPaint);
        arch.rotation.y = Math.PI / 2;
        arch.rotation.z = Math.PI;
        arch.position.set(side * 0.9, 0.48, z);
        this.bodyVisual.add(arch);
      }
    }

    // Front details: split grille, air intakes, splitter and distinct LED lamps.
    roundedBox(this.bodyVisual, carbon, [0, 0.68, -2.22], [1.1, 0.22, 0.07], 0.07);
    roundedBox(this.bodyVisual, darkPaint, [0, 0.72, -2.265], [0.52, 0.12, 0.025], 0.025);
    for (const side of [-1, 1]) {
      roundedBox(this.bodyVisual, headlamp, [side * 0.72, 1.0, -2.18], [0.44, 0.13, 0.11], 0.06);
      roundedBox(this.bodyVisual, carbon, [side * 0.72, 0.7, -2.23], [0.4, 0.16, 0.08], 0.035);
      roundedBox(this.bodyVisual, tailLamp, [side * 0.7, 0.97, 2.18], [0.49, 0.14, 0.07], 0.045);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.13, 16), chrome);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(side * 0.65, 0.55, 2.25);
      this.bodyVisual.add(exhaust);
    }

    // Rear diffuser, deck lip and subtle aero wing.
    roundedBox(this.bodyVisual, carbon, [0, 0.55, 2.16], [1.58, 0.15, 0.18], 0.035);
    addBeam(this.bodyVisual, carbon, [-0.69, 1.47, 1.82], [-0.69, 1.58, 1.96], 0.035);
    addBeam(this.bodyVisual, carbon, [0.69, 1.47, 1.82], [0.69, 1.58, 1.96], 0.035);
    roundedBox(this.bodyVisual, carbon, [0, 1.59, 1.97], [1.72, 0.09, 0.34], 0.04);

    // Cabin interior with seats, bolsters, seat belts, console and dashboard.
    roundedBox(this.bodyVisual, interior, [0, 0.95, -0.15], [1.48, 0.19, 1.95], 0.07);
    for (const x of [-0.43, 0.43]) {
      roundedBox(this.bodyVisual, leather, [x, 1.04, 0.4], [0.57, 0.18, 0.63], 0.1);
      roundedBox(this.bodyVisual, leather, [x, 1.42, 0.73], [0.58, 0.68, 0.22], 0.12);
      roundedBox(this.bodyVisual, leather, [x, 1.78, 0.76], [0.34, 0.24, 0.18], 0.07);
      roundedBox(this.bodyVisual, stitch, [x - 0.245, 1.42, 0.74], [0.025, 0.52, 0.12], 0.01);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.74, 0.035), stitch);
      belt.position.set(x + (x < 0 ? 0.16 : -0.16), 1.4, 0.68);
      belt.rotation.z = x < 0 ? -0.18 : 0.18;
      this.bodyVisual.add(belt);
    }

    roundedBox(this.bodyVisual, interior, [0, 1.16, -0.83], [1.62, 0.25, 0.42], 0.08);
    roundedBox(this.bodyVisual, darkPaint, [0, 1.1, -0.61], [0.58, 0.12, 0.5], 0.05);
    roundedBox(this.bodyVisual, display, [0.22, 1.31, -0.84], [0.42, 0.17, 0.025], 0.02);
    roundedBox(this.bodyVisual, darkPaint, [-0.44, 1.31, -0.84], [0.45, 0.15, 0.04], 0.025);

    // Instrument cluster and steering assembly. Steering wheel rotates with front wheels.
    this.steeringWheelPivot.position.set(-0.43, 1.33, -0.54);
    this.bodyVisual.add(this.steeringWheelPivot);
    const steeringRimGeometry = new THREE.TorusGeometry(0.225, 0.028, 10, 32);
    const steeringRimUV = steeringRimGeometry.getAttribute("uv");
    if (steeringRimUV) steeringRimGeometry.setAttribute("uv2", steeringRimUV);
    const steeringRim = new THREE.Mesh(steeringRimGeometry, leather);
    this.steeringWheelPivot.add(steeringRim);
    const steeringHub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 16), chrome);
    steeringHub.rotation.x = Math.PI / 2;
    this.steeringWheelPivot.add(steeringHub);
    for (let spoke = 0; spoke < 3; spoke += 1) {
      const spokeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.21, 0.035), chrome);
      spokeMesh.position.y = 0.085;
      spokeMesh.rotation.z = spoke * (Math.PI * 2 / 3);
      this.steeringWheelPivot.add(spokeMesh);
    }
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.38, 10), darkPaint);
    column.position.set(-0.43, 1.22, -0.39);
    column.rotation.x = -0.95;
    this.bodyVisual.add(column);

    roundedBox(this.bodyVisual, interior, [0, 1.08, 0.0], [0.34, 0.11, 0.7], 0.08);
    const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.19, 10), chrome);
    shifter.position.set(0.12, 1.22, -0.06);
    this.bodyVisual.add(shifter);
    const shifterKnobGeometry = new THREE.SphereGeometry(0.065, 12, 10);
    const shifterKnobUV = shifterKnobGeometry.getAttribute("uv");
    if (shifterKnobUV) shifterKnobGeometry.setAttribute("uv2", shifterKnobUV);
    const shifterKnob = new THREE.Mesh(shifterKnobGeometry, leather);
    shifterKnob.position.set(0.12, 1.33, -0.06);
    this.bodyVisual.add(shifterKnob);

    // Driver eye point for the true cockpit camera.
    this.cameraAnchor = new THREE.Object3D();
    this.cameraAnchor.position.set(-0.42, 1.5, -0.12);
    this.cameraAnchor.rotation.y = 0;
    this.group.add(this.cameraAnchor);

    // Four detailed wheel assemblies with tread, brakes, calipers and split-spoke rims.
    for (const x of [-0.91, 0.91]) {
      for (const z of [-1.38, 1.42]) {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(x, 0.46, z);
        this.group.add(steerPivot);

        const spinGroup = new THREE.Group();
        steerPivot.add(spinGroup);

        const tireGeometry = new THREE.CylinderGeometry(0.435, 0.435, 0.31, 40, 1);
        const tireUV = tireGeometry.getAttribute("uv");
        if (tireUV) tireGeometry.setAttribute("uv2", tireUV);
        const tire = new THREE.Mesh(tireGeometry, rubber);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        tire.receiveShadow = true;
        spinGroup.add(tire);

        const sidewallGeometry = new THREE.TorusGeometry(0.345, 0.07, 8, 36);
        const sidewallUV = sidewallGeometry.getAttribute("uv");
        if (sidewallUV) sidewallGeometry.setAttribute("uv2", sidewallUV);
        const sidewall = new THREE.Mesh(sidewallGeometry, tireSide);
        sidewall.rotation.y = Math.PI / 2;
        sidewall.position.x = 0.16;
        spinGroup.add(sidewall);
        const outerSidewall = sidewall.clone();
        outerSidewall.position.x = -0.16;
        spinGroup.add(outerSidewall);

        // Tread ribs make the tyre read as rubber rather than a plain cylinder.
        for (let tread = 0; tread < 34; tread += 1) {
          const angle = tread / 34 * Math.PI * 2;
          const ribGeometry = new THREE.BoxGeometry(0.325, 0.025, 0.035);
          const ribUV = ribGeometry.getAttribute("uv");
          if (ribUV) ribGeometry.setAttribute("uv2", ribUV);
          const rib = new THREE.Mesh(ribGeometry, tireSide);
          rib.position.set(0, Math.sin(angle) * 0.426, Math.cos(angle) * 0.426);
          rib.rotation.x = angle;
          spinGroup.add(rib);
        }

        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.045, 32), brushed);
        disc.rotation.z = Math.PI / 2;
        disc.position.x = 0.09;
        spinGroup.add(disc);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.35, 18), chrome);
        hub.rotation.z = Math.PI / 2;
        spinGroup.add(hub);

        for (let spoke = 0; spoke < 10; spoke += 1) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.27, 8), chrome);
          bar.position.set(0.18, 0.145, 0);
          bar.rotation.x = spoke * Math.PI / 5;
          spinGroup.add(bar);
        }

        const caliper = roundedBox(spinGroup, new THREE.MeshStandardMaterial({ color: 0x9b271d, roughness: 0.6 }), [0.12, 0.19, 0.15], [0.1, 0.2, 0.15], 0.03);
        caliper.castShadow = false;

        this.wheels.push({ steerPivot, spinGroup, tire, front: z < 0 });
      }
    }

    // Functional lighting and reflective mirrors.
    this.headlights = [];
    for (const side of [-1, 1]) {
      const light = new THREE.SpotLight(0xd9edff, 0, 42, Math.PI / 7, 0.5, 1.1);
      light.position.set(side * 0.65, 1.02, -2.08);
      light.target.position.set(side * 0.7, 0.4, -18);
      this.group.add(light, light.target);
      this.headlights.push(light);
    }
    this.group.traverse(object => {
      if (object.isMesh) object.frustumCulled = true;
    });
  }

  updateWheels(speed, deltaTime, steering) {
    this.wheelRotation -= speed * deltaTime / 0.435;
    for (const wheel of this.wheels) {
      wheel.spinGroup.rotation.x = this.wheelRotation;
      wheel.steerPivot.rotation.y = wheel.front ? steering * 0.5 : 0;
    }
    this.steeringWheelPivot.rotation.z = -steering * 0.62;
  }

  setHeadlights(enabled) {
    for (const light of this.headlights) light.intensity = enabled ? 2.6 : 0;
  }
}
