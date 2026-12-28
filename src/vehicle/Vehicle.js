import * as THREE from "three";

function addBox(parent, material, x, y, z, width, height, depth) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export class Vehicle {
  constructor(scene) {
    this.group = new THREE.Group();
    this.wheels = [];
    this.wheelRotation = 0;
    scene.add(this.group);
    this.createModel();
  }

  createModel() {
    const paint = new THREE.MeshStandardMaterial({
      color: 0xb52f25, metalness: 0.72, roughness: 0.25
    });
    const darkPaint = new THREE.MeshStandardMaterial({
      color: 0x191f22, metalness: 0.42, roughness: 0.36
    });
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0x152a32, metalness: 0.25, roughness: 0.12,
      clearcoat: 1, clearcoatRoughness: 0.08
    });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.94 });
    const rim = new THREE.MeshStandardMaterial({
      color: 0xb7bdbe, metalness: 0.86, roughness: 0.22
    });
    const headlamp = new THREE.MeshStandardMaterial({
      color: 0xffedcc, emissive: 0xffdca2, emissiveIntensity: 1.4, roughness: 0.2
    });
    const tailLamp = new THREE.MeshStandardMaterial({
      color: 0x8c1d16, emissive: 0x65140f, emissiveIntensity: 0.55
    });

    addBox(this.group, paint, 0, 0.78, 0, 2.05, 0.62, 4.35);
    addBox(this.group, paint, 0, 1.12, -0.35, 1.92, 0.38, 2.6);
    addBox(this.group, paint, 0, 1.08, 1.48, 2.02, 0.35, 1.3);
    addBox(this.group, darkPaint, 0, 1.39, -0.18, 1.63, 0.88, 1.9);
    addBox(this.group, glass, 0, 1.44, -0.18, 1.52, 0.68, 1.78);
    addBox(this.group, paint, 0, 1.88, -0.18, 1.72, 0.13, 1.95);
    addBox(this.group, darkPaint, 0, 0.52, -2.12, 1.88, 0.18, 0.2);

    for (const x of [-0.88, 0.88]) {
      for (const z of [-1.35, 1.42]) {
        const wheel = new THREE.Group();
        wheel.position.set(x, 0.48, z);
        this.group.add(wheel);

        const tire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.49, 0.49, 0.32, 24),
          rubber
        );
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wheel.add(tire);

        const rimMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.31, 0.31, 0.335, 12),
          rim
        );
        rimMesh.rotation.z = Math.PI / 2;
        wheel.add(rimMesh);

        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.105, 0.105, 0.35, 12),
          darkPaint
        );
        hub.rotation.z = Math.PI / 2;
        wheel.add(hub);

        for (let spokeIndex = 0; spokeIndex < 5; spokeIndex += 1) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.54, 0.055), rim);
          spoke.rotation.z = spokeIndex * Math.PI / 5;
          wheel.add(spoke);
        }

        this.wheels.push({ group: wheel, tire, front: z < 0 });
      }
    }

    for (const x of [-0.73, 0.73]) {
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.06), headlamp);
      front.position.set(x, 0.97, -2.19);
      this.group.add(front);

      const rear = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.06), tailLamp);
      rear.position.set(x, 0.92, 2.19);
      this.group.add(rear);
    }

    addBox(this.group, darkPaint, 0, 0.72, -2.2, 0.7, 0.19, 0.04);
    addBox(
      this.group,
      new THREE.MeshStandardMaterial({ color: 0xe9e5d7, roughness: 0.6 }),
      0, 0.51, -2.22, 0.62, 0.16, 0.035
    );

    const mirror = new THREE.MeshStandardMaterial({
      color: 0x181d20, metalness: 0.5, roughness: 0.3
    });
    for (const x of [-1.02, 1.02]) {
      addBox(this.group, mirror, x, 1.27, -0.55, 0.24, 0.18, 0.34);
    }
  }

  updateWheels(speed, deltaTime, steering) {
    this.wheelRotation -= speed * deltaTime / 0.49;
    for (const wheel of this.wheels) {
      wheel.tire.rotation.x = this.wheelRotation;
      wheel.group.rotation.y = wheel.front ? steering * 0.48 : 0;
    }
  }
}
