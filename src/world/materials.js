import * as THREE from "three";

function createRandom(seed = 73421) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createNoiseTexture(renderer, baseColor, options = {}) {
  const random = options.random || createRandom();
  const size = options.size || 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  context.fillStyle = baseColor;
  context.fillRect(0, 0, size, size);

  for (let i = 0; i < (options.count || 18000); i += 1) {
    const extent = 0.3 + random() * (options.maxSize || 2.8);
    const alpha = 0.025 + random() * 0.12;
    context.fillStyle = random() > 0.5
      ? "rgba(255,255,255," + alpha + ")"
      : "rgba(0,0,0," + alpha + ")";
    context.fillRect(random() * size, random() * size, extent, extent);
  }

  if (options.streaks) {
    for (let i = 0; i < 350; i += 1) {
      context.strokeStyle = "rgba(255,255,255," + random() * 0.06 + ")";
      context.lineWidth = 0.4 + random() * 1.5;
      const x = random() * size;
      const y = random() * size;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + (random() - 0.5) * 55, y + random() * 4);
      context.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = options.colorTexture
    ? THREE.SRGBColorSpace
    : THREE.NoColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

export function createSurfaceMaterials(renderer) {
  const random = createRandom(98731);
  const colorTexture = (color, options = {}) => createNoiseTexture(
    renderer, color, { ...options, random, colorTexture: true }
  );
  const dataTexture = (color, options = {}) => createNoiseTexture(
    renderer, color, { ...options, random, colorTexture: false }
  );

  const asphaltMap = colorTexture("#34383a", {
    count: 33000, maxSize: 2, streaks: true
  });
  asphaltMap.repeat.set(2, 95);

  const grassMap = colorTexture("#687d52", {
    count: 24000, maxSize: 3
  });
  grassMap.repeat.set(28, 28);

  const plasterMap = colorTexture("#c9b99a", {
    count: 17000, maxSize: 3
  });
  plasterMap.repeat.set(2, 2);

  const roofMap = colorTexture("#9a4830", {
    count: 24000, maxSize: 3
  });
  roofMap.repeat.set(3, 3);

  const stoneMap = colorTexture("#77766a", {
    count: 20000, maxSize: 4
  });
  stoneMap.repeat.set(3, 3);

  const waterMap = colorTexture("#356d7d", {
    count: 13000, maxSize: 3, streaks: true
  });
  waterMap.repeat.set(8, 16);

  const bumpMap = dataTexture("#888888", {
    size: 256, count: 11000, maxSize: 2
  });
  bumpMap.repeat.set(3, 3);

  const roughnessMap = dataTexture("#999999", {
    size: 256, count: 8000, maxSize: 2
  });
  roughnessMap.repeat.set(3, 3);

  return {
    asphalt: new THREE.MeshStandardMaterial({
      map: asphaltMap, roughnessMap, bumpMap, bumpScale: 0.075, roughness: 0.94
    }),
    grass: new THREE.MeshStandardMaterial({
      map: grassMap, roughnessMap, bumpMap, bumpScale: 0.12, roughness: 1
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterMap, bumpMap, bumpScale: 0.045, roughness: 0.92
    }),
    roof: new THREE.MeshStandardMaterial({
      map: roofMap, bumpMap, bumpScale: 0.07, roughness: 0.83
    }),
    stone: new THREE.MeshStandardMaterial({
      map: stoneMap, bumpMap, bumpScale: 0.09, roughness: 1
    }),
    water: new THREE.MeshStandardMaterial({
      map: waterMap, color: 0x9abdc5, roughness: 0.32, metalness: 0.08
    })
  };
}
