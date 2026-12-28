import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function randomGenerator(seed = 73421) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function addUV2(geometry) {
  const uv = geometry.getAttribute("uv");
  if (uv && !geometry.getAttribute("uv2")) geometry.setAttribute("uv2", uv);
  return geometry;
}

function smoothstep(a, b, value) {
  const x = THREE.MathUtils.clamp((value - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

export function terrainHeight(x, z) {
  const westernRidge = 15 * Math.exp(-(((x + 310) / 360) ** 2 + ((z + 1040) / 780) ** 2));
  const easternRidge = 11 * Math.exp(-(((x - 470) / 390) ** 2 + ((z + 1880) / 690) ** 2));
  const inlandRidge = 8 * Math.exp(-(((x + 10) / 520) ** 2 + ((z + 1800) / 620) ** 2));
  const folds = 2.1 * Math.sin(x * 0.011 + z * 0.003) +
    1.6 * Math.cos(z * 0.008 - x * 0.007) +
    0.8 * Math.sin(x * 0.035 + z * 0.021);
  const inland = smoothstep(-470, -260, x);
  const coastSlope = -3.2 + 2.2 * inland;
  return coastSlope + (westernRidge + easternRidge + inlandRidge + folds) * inland;
}

function addTerrain(scene, materials, profile) {
  const segments = profile.terrainSegments || 200;
  const geometry = new THREE.PlaneGeometry(2500, 2900, segments, Math.round(segments * 1.12));
  geometry.rotateX(-Math.PI / 2);
  addUV2(geometry);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const grass = new THREE.Color(0x728a5b);
  const olive = new THREE.Color(0x596f49);
  const rock = new THREE.Color(0x827969);
  const dry = new THREE.Color(0xb2a17c);

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const z = positions.getZ(index) - 1120;
    const h = terrainHeight(x, z);
    positions.setY(index, h);

    const slope = Math.abs(
      terrainHeight(x + 2, z) - terrainHeight(x - 2, z) +
      terrainHeight(x, z + 2) - terrainHeight(x, z - 2)
    );
    let color = olive.clone().lerp(grass, smoothstep(-3, 10, h));
    color.lerp(rock, smoothstep(2.2, 6.5, slope) * 0.72);
    color.lerp(dry, (1 - smoothstep(-420, -340, x)) * 0.5);
    const variation = 0.92 + 0.08 * Math.sin(x * 0.018 + z * 0.012);
    const offset = index * 3;
    colors[offset] = color.r * variation;
    colors[offset + 1] = color.g * variation;
    colors[offset + 2] = color.b * variation;
  }

  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const terrainMaterial = materials.grass.clone();
  terrainMaterial.vertexColors = true;
  const terrain = new THREE.Mesh(geometry, terrainMaterial);
  terrain.position.z = -1120;
  terrain.receiveShadow = true;
  terrain.frustumCulled = true;
  scene.add(terrain);

  // The Mediterranean water has a broad, softly undulating surface.
  const seaGeometry = new THREE.PlaneGeometry(1850, 3100, 100, 150);
  seaGeometry.rotateX(-Math.PI / 2);
  addUV2(seaGeometry);
  const seaPositions = seaGeometry.attributes.position;
  for (let index = 0; index < seaPositions.count; index += 1) {
    const x = seaPositions.getX(index);
    const z = seaPositions.getZ(index);
    seaPositions.setY(index, 0.13 * Math.sin(x * 0.018 + z * 0.01));
  }
  seaGeometry.computeVertexNormals();
  const sea = new THREE.Mesh(seaGeometry, materials.water);
  sea.position.set(-1330, -6.3, -1120);
  sea.receiveShadow = false;
  scene.add(sea);

  // A sandy coastal shelf breaks up the water/land boundary.
  const beach = new THREE.Mesh(
    addUV2(new THREE.PlaneGeometry(130, 2650, 32, 90)),
    materials.sand
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(-485, -2.6, -1120);
  beach.receiveShadow = true;
  scene.add(beach);

  // Layered eroded cliffs along the water-facing edge.
  const cliffMaterial = materials.cliff;
  const rand = randomGenerator(3001);
  for (let i = 0; i < 50; i += 1) {
    const z = 220 - i * 57 + (rand() - 0.5) * 24;
    const radius = 15 + rand() * 32;
    const cliff = new THREE.Mesh(
      addUV2(new THREE.DodecahedronGeometry(radius, 1)),
      cliffMaterial
    );
    cliff.position.set(-420 - rand() * 85, 1 + radius * 0.2, z);
    cliff.scale.set(1.25, 1.15 + rand() * 0.65, 1.1 + rand() * 0.5);
    cliff.rotation.set(rand() * 0.6, rand() * 6.28, rand() * 0.4);
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    scene.add(cliff);
  }
}

function addRounded(parent, material, position, size, radius = 0.06) {
  const mesh = new THREE.Mesh(
    addUV2(new RoundedBoxGeometry(size[0], size[1], size[2], 3, radius)),
    material
  );
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBeam(parent, material, a, b, radius = 0.045) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start);
  const geometry = addUV2(new THREE.CylinderGeometry(radius, radius, delta.length(), 8));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(start.add(end).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addHouse(scene, materials, x, z, rotation, scale, tint, random) {
  const group = new THREE.Group();
  group.position.set(x, terrainHeight(x, z), z);
  group.rotation.y = rotation;
  group.scale.setScalar(scale);
  scene.add(group);

  const width = 8.5 + random() * 4.5;
  const depth = 7.5 + random() * 4.0;
  const wallHeight = 5.2 + random() * 2.2;
  const wallMaterial = materials.plaster.clone();
  wallMaterial.color.setHex(tint);
  addRounded(group, wallMaterial, [0, wallHeight * 0.5, 0], [width, wallHeight, depth], 0.16);

  // Pitched tile roof, ridge caps and fascia boards.
  const roofMaterial = materials.roof;
  const roofVertices = [
    -width * 0.57, wallHeight, -depth * 0.58,
    0, wallHeight + 2.65, -depth * 0.58,
    width * 0.57, wallHeight, -depth * 0.58,
    -width * 0.57, wallHeight, depth * 0.58,
    0, wallHeight + 2.65, depth * 0.58,
    width * 0.57, wallHeight, depth * 0.58
  ];
  const roofGeometry = new THREE.BufferGeometry();
  roofGeometry.setAttribute("position", new THREE.Float32BufferAttribute(roofVertices, 3));
  roofGeometry.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  const roofUV = new Float32Array([0,0,0.5,1,1,0,0,0,0.5,1,1,0]);
  roofGeometry.setAttribute("uv", new THREE.BufferAttribute(roofUV, 2));
  roofGeometry.setAttribute("uv2", roofGeometry.attributes.uv);
  roofGeometry.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);
  addBeam(group, materials.stone, [-width * 0.57, wallHeight, -depth * 0.58], [-width * 0.57, wallHeight, depth * 0.58], 0.08);
  addBeam(group, materials.stone, [width * 0.57, wallHeight, -depth * 0.58], [width * 0.57, wallHeight, depth * 0.58], 0.08);

  const dark = new THREE.MeshStandardMaterial({ color: 0x38403d, roughness: 0.84 });
  const windowGlass = new THREE.MeshPhysicalMaterial({
    color: 0x263e45, roughness: 0.22, metalness: 0.12,
    clearcoat: 0.8, clearcoatRoughness: 0.16
  });
  const shutter = new THREE.MeshStandardMaterial({ color: 0x44685d, roughness: 0.75 });
  const door = new THREE.MeshStandardMaterial({ color: 0x4b3426, roughness: 0.7 });

  addRounded(group, door, [0, 1.25, depth * 0.5 + 0.08], [1.05, 2.5, 0.12], 0.08);
  for (const windowX of [-width * 0.29, width * 0.29]) {
    addRounded(group, dark, [windowX, wallHeight * 0.62, depth * 0.5 + 0.085], [1.48, 1.42, 0.14], 0.09);
    addRounded(group, windowGlass, [windowX, wallHeight * 0.62, depth * 0.5 + 0.17], [1.18, 1.13, 0.045], 0.035);
    for (const side of [-1, 1]) {
      addRounded(group, shutter, [windowX + side * 0.83, wallHeight * 0.62, depth * 0.5 + 0.19], [0.26, 1.3, 0.1], 0.025);
    }
    addRounded(group, materials.stone, [windowX, wallHeight * 0.62 + 0.78, depth * 0.5 + 0.2], [1.7, 0.12, 0.16], 0.04);
    // Small wrought-iron balcony and railing.
    addRounded(group, dark, [windowX, wallHeight * 0.48, depth * 0.5 + 0.35], [1.85, 0.1, 0.58], 0.035);
    for (let post = -3; post <= 3; post += 1) {
      addBeam(group, dark,
        [windowX + post * 0.25, wallHeight * 0.48, depth * 0.5 + 0.59],
        [windowX + post * 0.25, wallHeight * 0.48 + 0.6, depth * 0.5 + 0.59], 0.025);
    }
    addBeam(group, dark,
      [windowX - 0.88, wallHeight * 0.48 + 0.6, depth * 0.5 + 0.59],
      [windowX + 0.88, wallHeight * 0.48 + 0.6, depth * 0.5 + 0.59], 0.035);
  }

  // Street-facing awning, chimney, roof details and corner quoins.
  if (random() > 0.35) {
    const awning = new THREE.MeshStandardMaterial({ color: random() > 0.5 ? 0xb64d38 : 0xe7d8b8, roughness: 0.9 });
    addRounded(group, awning, [0, wallHeight * 0.43, depth * 0.5 + 0.45], [3.8, 0.12, 1.2], 0.04);
  }
  addRounded(group, materials.roof, [width * 0.28, wallHeight + 3.2, -depth * 0.25], [0.75, 1.8, 0.8], 0.08);
  for (const corner of [-1, 1]) {
    addRounded(group, materials.stone, [corner * width * 0.48, wallHeight * 0.5, depth * 0.5 + 0.05], [0.3, wallHeight, 0.22], 0.035);
  }
}

function offsetFromRoad(curve, t, sideDistance, sideSign) {
  const point = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t);
  const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  return {
    x: point.x + side.x * sideDistance * sideSign,
    z: point.z + side.z * sideDistance * sideSign,
    rotation: Math.atan2(tangent.x, -tangent.z)
  };
}

function addVillages(scene, road, materials, random, density) {
  const palette = [0xd5c3a2, 0xcbb99a, 0xe0d2b7, 0xc7a789, 0xd8c8ad, 0xbfae8f];
  for (let roadIndex = 0; roadIndex < road.roads.length; roadIndex += 1) {
    const entry = road.roads[roadIndex];
    const count = roadIndex === 0 ? Math.round(23 * density) : Math.round(5 * density);
    for (let index = 0; index < count; index += 1) {
      const t = 0.05 + random() * 0.9;
      const side = random() > 0.5 ? 1 : -1;
      const location = offsetFromRoad(entry.curve, t, 28 + random() * 52, side);
      addHouse(
        scene, materials, location.x, location.z,
        location.rotation + (side < 0 ? Math.PI : 0),
        0.72 + random() * 0.38,
        palette[Math.floor(random() * palette.length)],
        random
      );
    }
  }
}

function addInstancedTrees(scene, road, random, density) {
  const count = Math.round(480 * density);
  const cypressGeometry = addUV2(new THREE.ConeGeometry(1, 8.2, 9, 3));
  const cypressMaterial = new THREE.MeshStandardMaterial({
    color: 0x31543d, roughness: 1
  });
  const cypress = new THREE.InstancedMesh(cypressGeometry, cypressMaterial, count);
  cypress.castShadow = true;
  cypress.receiveShadow = true;

  const trunkGeometry = addUV2(new THREE.CylinderGeometry(0.12, 0.26, 2.4, 8));
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x624b35, roughness: 1 });
  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, count);
  trunks.castShadow = true;

  const oliveGeometry = addUV2(new THREE.IcosahedronGeometry(1, 1));
  const oliveMaterial = new THREE.MeshStandardMaterial({ color: 0x66804d, roughness: 1 });
  const oliveCrowns = new THREE.InstancedMesh(oliveGeometry, oliveMaterial, count);
  oliveCrowns.castShadow = true;

  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  let cypressCount = 0;
  let oliveCount = 0;
  let trunkCount = 0;

  for (let index = 0; index < count; index += 1) {
    let x = -410 + random() * 1080;
    let z = 260 - random() * 2720;
    if (random() < 0.76) {
      const roadEntry = road.roads[Math.floor(random() * road.roads.length)];
      const t = 0.04 + random() * 0.92;
      const sideSign = random() > 0.5 ? 1 : -1;
      const offset = offsetFromRoad(roadEntry.curve, t, 18 + random() * 76, sideSign);
      x = offset.x;
      z = offset.z;
    }
    if (road.nearest(x, z).distance < 15) continue;
    const y = terrainHeight(x, z);
    const isCypress = random() > 0.35;
    const treeScale = 0.75 + random() * 1.1;
    position.set(x, y + (isCypress ? 4.0 : 2.4) * treeScale, z);
    quaternion.setFromAxisAngle(up, random() * Math.PI * 2);
    if (isCypress) {
      scale.set(0.75 * treeScale, treeScale, 0.75 * treeScale);
      matrix.compose(position, quaternion, scale);
      cypress.setMatrixAt(cypressCount++, matrix);
      position.y = y + 1.2 * treeScale;
      scale.set(0.7 * treeScale, treeScale, 0.7 * treeScale);
      matrix.compose(position, quaternion, scale);
      trunks.setMatrixAt(trunkCount++, matrix);
    } else {
      scale.set(1.9 * treeScale, 1.25 * treeScale, 1.7 * treeScale);
      matrix.compose(position, quaternion, scale);
      oliveCrowns.setMatrixAt(oliveCount++, matrix);
      position.y = y + 1.2 * treeScale;
      scale.set(0.3 * treeScale, 1.2 * treeScale, 0.3 * treeScale);
      matrix.compose(position, quaternion, scale);
      trunks.setMatrixAt(trunkCount++, matrix);
    }
  }

  cypress.count = cypressCount;
  oliveCrowns.count = oliveCount;
  trunks.count = trunkCount;
  scene.add(cypress, trunks, oliveCrowns);
}

function addCoastalRocks(scene, road, materials, random, density) {
  const count = Math.round(190 * density);
  const geometry = addUV2(new THREE.DodecahedronGeometry(1, 1));
  const rocks = new THREE.InstancedMesh(geometry, materials.stone, count);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();

  let written = 0;
  for (let index = 0; index < count; index += 1) {
    const x = -510 + random() * 1100;
    const z = 260 - random() * 2720;
    if (road.nearest(x, z).distance < 20) continue;
    const radius = 1.5 + random() * 8;
    position.set(x, terrainHeight(x, z) + radius * 0.25, z);
    scale.set(radius * 1.4, radius * (0.6 + random() * 0.9), radius);
    quaternion.setFromEuler(new THREE.Euler(random(), random() * 6, random()));
    matrix.compose(position, quaternion, scale);
    rocks.setMatrixAt(written++, matrix);
  }
  rocks.count = written;
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  scene.add(rocks);
}

function addGuardrails(scene, road) {
  const metal = new THREE.MeshStandardMaterial({
    color: 0x8c999b, metalness: 0.72, roughness: 0.32
  });
  for (let roadIndex = 0; roadIndex < road.roads.length; roadIndex += 1) {
    const curve = road.roads[roadIndex].curve;
    const railRanges = roadIndex === 0 ? [[0.08, 0.26], [0.43, 0.62], [0.72, 0.9]] : [[0.2, 0.42]];
    for (const range of railRanges) {
      for (const sideSign of [-1, 1]) {
        const points = [];
        const count = 55;
        for (let index = 0; index <= count; index += 1) {
          const t = range[0] + (range[1] - range[0]) * index / count;
          const location = offsetFromRoad(curve, t, 7.55, sideSign);
          points.push(new THREE.Vector3(location.x, curve.getPointAt(t).y + 1.12, location.z));
          if (index % 4 === 0) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.18, 8), metal);
            post.position.copy(points[points.length - 1]);
            post.position.y -= 0.52;
            post.castShadow = true;
            scene.add(post);
          }
        }
        const railCurve = new THREE.CatmullRomCurve3(points);
        const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 120, 0.095, 8, false), metal);
        rail.castShadow = true;
        scene.add(rail);
      }
    }
  }
}

function addRoadFurniture(scene, road, random, density) {
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x697477, metalness: 0.65, roughness: 0.42 });
  const signMaterial = new THREE.MeshStandardMaterial({ color: 0x275b4b, roughness: 0.65 });
  const signFace = new THREE.MeshStandardMaterial({ color: 0xe7e2d4, roughness: 0.75 });
  const main = road.curve;
  const count = Math.round(25 * density);
  for (let index = 0; index < count; index += 1) {
    const t = 0.04 + random() * 0.92;
    const point = main.getPointAt(t);
    const tangent = main.getTangentAt(t);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const sign = random() > 0.5 ? 1 : -1;
    const x = point.x + side.x * 9.5 * sign;
    const z = point.z + side.z * 9.5 * sign;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.25, 8), poleMaterial);
    pole.position.set(x, point.y + 1.12, z);
    pole.castShadow = true;
    scene.add(pole);

    const signBoard = new THREE.Mesh(
      addUV2(new RoundedBoxGeometry(1.45, 0.82, 0.12, 3, 0.06)),
      signMaterial
    );
    signBoard.position.set(x, point.y + 2.25, z);
    signBoard.rotation.y = Math.atan2(tangent.x, -tangent.z) + Math.PI / 2;
    signBoard.castShadow = true;
    scene.add(signBoard);

    const inset = new THREE.Mesh(
      addUV2(new RoundedBoxGeometry(1.26, 0.64, 0.03, 3, 0.04)),
      signFace
    );
    inset.position.copy(signBoard.position);
    inset.position.z += 0.07;
    inset.rotation.copy(signBoard.rotation);
    scene.add(inset);
  }
}

function addBridgePiers(scene, road) {
  const concrete = new THREE.MeshStandardMaterial({ color: 0xaaa79a, roughness: 0.92 });
  const curve = road.curve;
  for (let t = 0.49; t <= 0.56; t += 0.012) {
    const point = curve.getPointAt(t);
    for (const side of [-1, 1]) {
      const tangent = curve.getTangentAt(t);
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const pier = new THREE.Mesh(
        addUV2(new RoundedBoxGeometry(0.9, Math.max(2, point.y + 2), 1.1, 3, 0.12)),
        concrete
      );
      pier.position.set(point.x + normal.x * side * 5.0, point.y / 2 - 1, point.z + normal.z * side * 5.0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      scene.add(pier);
    }
  }
}

export function createEnvironment(scene, road, materials, profile = {}) {
  const random = randomGenerator(73421);
  const density = profile.sceneryDensity || 1;
  addTerrain(scene, materials, profile);
  addVillages(scene, road, materials, random, density);
  addInstancedTrees(scene, road, random, density);
  addCoastalRocks(scene, road, materials, random, density);
  addGuardrails(scene, road);
  addRoadFurniture(scene, road, random, density);
  addBridgePiers(scene, road);
}
