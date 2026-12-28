import * as THREE from "three";

function createRandom(seed = 73421) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function terrainHeight(x, z) {
  const hills =
    10 * Math.exp(-(((x + 190) / 170) ** 2 + ((z + 250) / 260) ** 2)) +
    13 * Math.exp(-(((x - 245) / 190) ** 2 + ((z + 590) / 210) ** 2)) +
    7 * Math.exp(-(((x + 300) / 180) ** 2 + ((z - 80) / 230) ** 2));
  const waves =
    1.5 * Math.sin(x * 0.012 + z * 0.004) +
    1.1 * Math.cos(z * 0.009 - x * 0.006);
  return -3.4 + hills + waves;
}

function addTerrain(scene, materials) {
  const geometry = new THREE.PlaneGeometry(1500, 1700, 170, 190);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;

  for (let index = 0; index < positions.count; index += 1) {
    const worldX = positions.getX(index) + 30;
    const worldZ = positions.getZ(index) - 350;
    positions.setY(index, terrainHeight(worldX, worldZ));
  }
  geometry.computeVertexNormals();

  const terrain = new THREE.Mesh(geometry, materials.grass);
  terrain.position.set(30, 0, -350);
  terrain.receiveShadow = true;
  scene.add(terrain);

  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1250, 1900),
    materials.water
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-900, -7, -350);
  scene.add(sea);

  const shoreline = new THREE.Mesh(
    new THREE.BoxGeometry(15, 1, 1700),
    new THREE.MeshStandardMaterial({ color: 0xbda77f, roughness: 1 })
  );
  shoreline.position.set(-280, -2.8, -350);
  shoreline.receiveShadow = true;
  scene.add(shoreline);
}

function addDistantHills(scene, random) {
  for (let index = 0; index < 18; index += 1) {
    const radius = 80 + random() * 125;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshStandardMaterial({
        color: random() > 0.5 ? 0x71836b : 0x8a927c,
        roughness: 1
      })
    );
    hill.position.set(
      -330 + random() * 750,
      -15 + radius * 0.15,
      -920 + random() * 1150
    );
    hill.scale.set(radius * 0.95, radius * 0.45, radius * 1.3);
    hill.castShadow = true;
    hill.receiveShadow = true;
    scene.add(hill);
  }
}

function addBox(parent, material, x, y, z, width, height, depth) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addHouse(scene, materials, x, z, width, depth, height, rotation, tint) {
  const group = new THREE.Group();
  group.position.set(x, terrainHeight(x, z), z);
  group.rotation.y = rotation;
  scene.add(group);

  const walls = materials.plaster.clone();
  walls.color.setHex(tint);
  addBox(group, walls, 0, height / 2, 0, width, height, depth);

  const vertices = [
    -width * 0.62, height, -depth * 0.6,
    width * 0.62, height, -depth * 0.6,
    0, height + height * 0.48, -depth * 0.6,
    -width * 0.62, height, depth * 0.6,
    width * 0.62, height, depth * 0.6,
    0, height + height * 0.48, depth * 0.6
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4]);
  geometry.computeVertexNormals();

  const roof = new THREE.Mesh(geometry, materials.roof);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const door = new THREE.MeshStandardMaterial({ color: 0x554536, roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x42616a, metalness: 0.15, roughness: 0.24
  });
  const shutters = new THREE.MeshStandardMaterial({ color: 0x557268, roughness: 0.84 });

  addBox(group, door, 0, 0.85, depth / 2 + 0.012, 0.8, 1.7, 0.06);

  for (const windowX of [-width * 0.28, width * 0.28]) {
    addBox(group, glass, windowX, height * 0.62, depth / 2 + 0.02, 0.68, 0.78, 0.05);
    for (const side of [-1, 1]) {
      addBox(group, shutters, windowX + side * 0.43, height * 0.62, depth / 2 + 0.05, 0.16, 0.9, 0.09);
    }
  }
}

function addVillage(scene, materials) {
  const houses = [
    [-25, 68, 13, 11, 8, -0.12, 0xd0bea1],
    [27, 57, 15, 12, 9, 0.12, 0xd8c6a9],
    [-42, 30, 11, 10, 7, 0.28, 0xc3b28e],
    [46, 27, 12, 10, 8, -0.2, 0xd0bda0],
    [-32, -2, 10, 9, 7, -0.15, 0xd2c3a9],
    [33, -18, 13, 10, 8, 0.28, 0xcab99c],
    [63, 5, 9, 10, 7, -0.35, 0xd7c9b1],
    [-68, 92, 14, 12, 9, 0.25, 0xc4b49b]
  ];

  for (const house of houses) addHouse(scene, materials, ...house);
}

function addTree(scene, x, z, scale, pine, random) {
  const group = new THREE.Group();
  group.position.set(x, terrainHeight(x, z), z);
  group.scale.setScalar(scale);
  scene.add(group);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.25, 3, 7),
    new THREE.MeshStandardMaterial({ color: 0x65503a, roughness: 1 })
  );
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  group.add(trunk);

  if (pine) {
    for (let layer = 0; layer < 4; layer += 1) {
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.55 - layer * 0.22, 2.1, 8),
        new THREE.MeshStandardMaterial({
          color: layer % 2 ? 0x385b43 : 0x42674b,
          roughness: 1
        })
      );
      crown.position.y = 3 + layer * 0.82;
      crown.castShadow = true;
      group.add(crown);
    }
  } else {
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 9, 8),
      new THREE.MeshStandardMaterial({
        color: random() > 0.5 ? 0x55744b : 0x66834f,
        roughness: 1
      })
    );
    crown.position.y = 3.25;
    crown.scale.set(1.15, 0.85, 1);
    crown.castShadow = true;
    group.add(crown);
  }
}

function addVegetationAndRocks(scene, road, materials, random) {
  for (let index = 0; index < 150; index += 1) {
    const x = -260 + random() * 590;
    const z = -900 + random() * 1150;
    if (road.nearest(x, z).distance > 19) {
      addTree(scene, x, z, 0.7 + random() * 0.95, random() > 0.58, random);
    }
  }

  for (let index = 0; index < 24; index += 1) {
    const x = -90 + random() * 180;
    const z = 25 + random() * 110;
    if (road.nearest(x, z).distance > 10) {
      addTree(scene, x, z, 0.8 + random() * 0.6, true, random);
    }
  }

  for (let index = 0; index < 85; index += 1) {
    const x = -280 + random() * 620;
    const z = -900 + random() * 1100;
    if (road.nearest(x, z).distance < 17) continue;

    const radius = 1 + random() * 4;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius, 0),
      materials.stone
    );
    rock.position.set(x, terrainHeight(x, z) + radius * 0.45, z);
    rock.scale.set(1.4, 0.65, 1);
    rock.rotation.set(random(), random() * 3, random());
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }
}

function addRoadsideDetails(scene, road) {
  const metal = new THREE.MeshStandardMaterial({
    color: 0x858f91, metalness: 0.72, roughness: 0.34
  });

  for (const range of [[0.16, 0.33], [0.48, 0.65], [0.77, 0.91]]) {
    for (const sideSign of [-1, 1]) {
      const points = [];

      for (let index = 0; index <= 90; index += 1) {
        const t = range[0] + (range[1] - range[0]) * index / 90;
        const point = road.curve.getPointAt(t);
        const tangent = road.curve.getTangentAt(t);
        const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
        const railPoint = new THREE.Vector3(
          point.x + side.x * sideSign * 7.2,
          point.y + 1.05,
          point.z + side.z * sideSign * 7.2
        );
        points.push(railPoint);

        if (index % 5 === 0) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.25, 0.18), metal);
          post.position.copy(railPoint);
          post.position.y -= 0.5;
          post.castShadow = true;
          scene.add(post);
        }
      }

      const railCurve = new THREE.CatmullRomCurve3(points);
      const rail = new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 160, 0.11, 7, false),
        metal
      );
      rail.castShadow = true;
      scene.add(rail);
    }
  }

  for (let index = 0; index < 9; index += 1) {
    const point = road.curve.getPointAt(0.015 + index * 0.009);
    const tangent = road.curve.getTangentAt(0.015 + index * 0.009);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const x = point.x + side.x * 9.5;
    const z = point.z + side.z * 9.5;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5, 8), metal);
    pole.position.set(x, point.y + 2.5, z);
    pole.castShadow = true;
    scene.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), metal);
    arm.position.set(x + 0.55, point.y + 4.8, z);
    scene.add(arm);

    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffe2a8, emissive: 0xffc56b, emissiveIntensity: 0.7
      })
    );
    lamp.position.set(x + 1.12, point.y + 4.7, z);
    scene.add(lamp);
  }
}

export function createEnvironment(scene, road, materials) {
  const random = createRandom(73421);
  addTerrain(scene, materials);
  addDistantHills(scene, random);
  addVillage(scene, materials);
  addVegetationAndRocks(scene, road, materials, random);
  addRoadsideDetails(scene, road);
}
