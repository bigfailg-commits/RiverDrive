import * as THREE from "three";

const ROAD_POINTS = [
  [0, 1.2, 100], [-3, 1.4, 35], [18, 2, -45],
  [65, 4, -112], [110, 8, -190], [92, 11, -260],
  [28, 8, -330], [-48, 6, -400], [-105, 9, -480],
  [-118, 13, -555], [-68, 14, -625], [12, 11, -690],
  [95, 8, -760], [130, 7, -830]
];

function buildRibbon(curve, width, material, yOffset, segments, lateralOffset = 0) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

    for (const sign of [-1, 1]) {
      const offset = lateralOffset + sign * width * 0.5;
      positions.push(
        point.x + side.x * offset,
        point.y + yOffset,
        point.z + side.z * offset
      );
      uvs.push(sign * 0.5 + 0.5, t * 120);
    }

    if (index < segments) {
      const a = index * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

function addRoadMarkings(scene, curve, segments) {
  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0xe7e1d3,
    roughness: 0.82
  });
  scene.add(buildRibbon(curve, 0.16, edgeMaterial, 0.245, segments, -6.05));
  scene.add(buildRibbon(curve, 0.16, edgeMaterial, 0.245, segments, 6.05));

  const centreMaterial = new THREE.MeshStandardMaterial({
    color: 0xe1d5b6,
    roughness: 0.8
  });

  for (let distance = 8; distance < curve.getLength(); distance += 22) {
    const t = distance / curve.getLength();
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.025, 7),
      centreMaterial
    );
    stripe.position.set(point.x, point.y + 0.255, point.z);
    stripe.rotation.y = Math.atan2(tangent.x, -tangent.z);
    scene.add(stripe);
  }
}

export function createCoastalRoad(scene, materials) {
  const points = ROAD_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.35);
  const segments = 900;
  const samples = [];

  for (let index = 0; index <= segments; index += 1) {
    samples.push(curve.getPointAt(index / segments));
  }

  scene.add(buildRibbon(curve, 13, materials.asphalt, 0.22, segments));
  addRoadMarkings(scene, curve, segments);

  function nearest(x, z) {
    let bestDistanceSquared = Infinity;
    let bestIndex = 0;

    for (let index = 0; index < samples.length; index += 2) {
      const point = samples[index];
      const dx = point.x - x;
      const dz = point.z - z;
      const distanceSquared = dx * dx + dz * dz;

      if (distanceSquared < bestDistanceSquared) {
        bestDistanceSquared = distanceSquared;
        bestIndex = index;
      }
    }

    return {
      point: samples[bestIndex],
      distance: Math.sqrt(bestDistanceSquared),
      index: bestIndex,
      t: bestIndex / segments
    };
  }

  return { curve, samples, length: curve.getLength(), nearest };
}
