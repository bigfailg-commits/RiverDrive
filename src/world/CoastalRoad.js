import * as THREE from "three";

const MAIN_POINTS = [
  [0, 2.2, 180], [-24, 2.8, 70], [-62, 4.2, -60],
  [-34, 7.5, -180], [70, 11.5, -280], [155, 16, -390],
  [150, 18.5, -520], [70, 19.5, -630], [-45, 21, -735],
  [-140, 25, -860], [-165, 29, -990], [-100, 31, -1110],
  [20, 26, -1210], [150, 20, -1335], [235, 15, -1465],
  [215, 12, -1585], [115, 11, -1700], [-15, 15, -1810],
  [-130, 22, -1920], [-150, 27, -2050], [-50, 24, -2180],
  [90, 18, -2295], [185, 14, -2410]
];

const BRANCH_POINTS = [
  [
    [69, 11.5, -280], [28, 13, -330], [-45, 14, -353],
    [-88, 14, -310], [-72, 12, -250], [-12, 10.5, -210], [69, 11.5, -280]
  ],
  [
    [154, 16, -390], [220, 16, -438], [278, 15, -502],
    [255, 14, -565], [190, 15, -577], [139, 16, -520], [154, 16, -390]
  ],
  [
    [-140, 25, -860], [-222, 34, -908], [-286, 45, -1015],
    [-268, 51, -1123], [-190, 45, -1162], [-101, 31, -1110]
  ],
  [
    [115, 11, -1700], [190, 16, -1770], [254, 23, -1850],
    [224, 24, -1936], [145, 20, -1956], [-15, 15, -1810]
  ]
];

function createCurve(points, closed = false) {
  return new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    closed,
    "catmullrom",
    0.35
  );
}

function ribbon(curve, width, material, yOffset, segments, lateralOffset = 0) {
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
      uvs.push(sign * 0.5 + 0.5, t * 170);
    }

    if (index < segments) {
      const a = index * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const uv = new THREE.Float32BufferAttribute(uvs, 2);
  geometry.setAttribute("uv", uv);
  geometry.setAttribute("uv2", uv);
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

function addCentreMarkings(scene, curve) {
  const lineMaterial = new THREE.MeshStandardMaterial({
    color: 0xf0dfb8,
    roughness: 0.72,
    metalness: 0.02
  });
  const length = curve.getLength();
  for (let distance = 10; distance < length - 5; distance += 14) {
    const t = distance / length;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 4.2), lineMaterial);
    stripe.position.set(point.x, point.y + 0.245, point.z);
    stripe.rotation.y = Math.atan2(tangent.x, -tangent.z);
    stripe.receiveShadow = true;
    scene.add(stripe);
  }
}

function addRoadSurface(scene, curve, materials, detail = 1) {
  const segments = Math.max(420, Math.round(curve.getLength() / (detail > 0.7 ? 2.8 : 4.8)));
  scene.add(ribbon(curve, 14.8, materials.shoulder, 0.13, segments));
  scene.add(ribbon(curve, 11.8, materials.asphalt, 0.22, segments));

  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0xe7e2d5,
    roughness: 0.82
  });
  scene.add(ribbon(curve, 0.16, edgeMaterial, 0.25, segments, -5.35));
  scene.add(ribbon(curve, 0.16, edgeMaterial, 0.25, segments, 5.35));
  addCentreMarkings(scene, curve);
}

export function createCoastalRoad(scene, materials, profile = {}) {
  const curves = [
    { name: "Strada della Riviera", curve: createCurve(MAIN_POINTS), primary: true },
    ...BRANCH_POINTS.map((points, index) => ({
      name: ["Borgo Marina Loop", "Porto Vecchio Road", "Passo Alto Scenic Route", "Belvedere Ridge Road"][index],
      curve: createCurve(points),
      primary: false
    }))
  ];

  for (const entry of curves) addRoadSurface(scene, entry.curve, materials, profile.sceneryDensity || 1);

  const mainCurve = curves[0].curve;
  const samples = [];
  for (let index = 0; index <= 900; index += 1) {
    samples.push(mainCurve.getPointAt(index / 900));
  }

  const searchPoints = [];
  for (const entry of curves) {
    const count = Math.max(150, Math.ceil(entry.curve.getLength() / 2.5));
    const points = [];
    for (let index = 0; index <= count; index += 1) {
      points.push({ point: entry.curve.getPointAt(index / count), t: index / count, curve: entry.curve, name: entry.name });
    }
    searchPoints.push(...points);
  }

  function nearest(x, z) {
    let bestDistanceSquared = Infinity;
    let best = searchPoints[0];
    for (let index = 0; index < searchPoints.length; index += 1) {
      const sample = searchPoints[index];
      const dx = sample.point.x - x;
      const dz = sample.point.z - z;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared < bestDistanceSquared) {
        bestDistanceSquared = distanceSquared;
        best = sample;
      }
    }
    return {
      point: best.point,
      distance: Math.sqrt(bestDistanceSquared),
      t: best.t,
      curve: best.curve,
      roadName: best.name
    };
  }

  return {
    curve: mainCurve,
    curves: curves.map(entry => entry.curve),
    roads: curves,
    samples,
    length: mainCurve.getLength(),
    nearest
  };
}
