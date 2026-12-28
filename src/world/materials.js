import * as THREE from "three";

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeTexture(data, size, colorSpace, renderer, repeat) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const image = context.createImageData(size, size);
  image.data.set(data);
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = colorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  texture.repeat.set(repeat[0], repeat[1]);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

function createPbrSet(renderer, hex, seed, options = {}) {
  const size = options.size || 512;
  const random = seededRandom(seed);
  const count = size * size;
  const height = new Float32Array(count);
  const colorData = new Uint8ClampedArray(count * 4);
  const normalData = new Uint8ClampedArray(count * 4);
  const roughData = new Uint8ClampedArray(count * 4);
  const aoData = new Uint8ClampedArray(count * 4);
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  const style = options.style || "stone";

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const grain = random() - 0.5;
      const broad = Math.sin(x * 0.031 + Math.sin(y * 0.017)) * 0.22 +
        Math.cos(y * 0.023 + x * 0.009) * 0.2;
      const fine = (random() - 0.5) * 0.34;
      let h = 0.5 + broad + fine;
      if (style === "asphalt") h += Math.sin(y * 0.15 + Math.sin(x * 0.025)) * 0.07;
      if (style === "plaster") h += Math.sin(x * 0.11) * 0.035;
      if (style === "wood") h += Math.sin(x * 0.055 + Math.sin(y * 0.01)) * 0.12;
      if (style === "grass") h += Math.sin(x * 0.09 + y * 0.07) * 0.08;
      height[index] = Math.max(0, Math.min(1, h));

      const variation = 0.78 + height[index] * 0.34 + grain * 0.08;
      const offset = index * 4;
      colorData[offset] = Math.min(255, r * variation);
      colorData[offset + 1] = Math.min(255, g * variation);
      colorData[offset + 2] = Math.min(255, b * variation);
      colorData[offset + 3] = 255;

      const rough = Math.max(0, Math.min(255, (options.roughness || 0.8) * 255 + grain * 25 + broad * 18));
      roughData[offset] = rough;
      roughData[offset + 1] = rough;
      roughData[offset + 2] = rough;
      roughData[offset + 3] = 255;

      const ao = Math.max(110, Math.min(255, 236 + broad * 22 + fine * 10));
      aoData[offset] = ao;
      aoData[offset + 1] = ao;
      aoData[offset + 2] = ao;
      aoData[offset + 3] = 255;
    }
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const left = height[y * size + (x + size - 1) % size];
      const right = height[y * size + (x + 1) % size];
      const up = height[((y + size - 1) % size) * size + x];
      const down = height[((y + 1) % size) * size + x];
      const nx = (left - right) * 1.8;
      const ny = (up - down) * 1.8;
      const length = Math.sqrt(nx * nx + ny * ny + 1);
      const offset = index * 4;
      normalData[offset] = (nx / length * 0.5 + 0.5) * 255;
      normalData[offset + 1] = (ny / length * 0.5 + 0.5) * 255;
      normalData[offset + 2] = (1 / length * 0.5 + 0.5) * 255;
      normalData[offset + 3] = 255;
    }
  }

  const repeat = options.repeat || [4, 4];
  return {
    map: makeTexture(colorData, size, THREE.SRGBColorSpace, renderer, repeat),
    normalMap: makeTexture(normalData, size, THREE.NoColorSpace, renderer, repeat),
    roughnessMap: makeTexture(roughData, size, THREE.NoColorSpace, renderer, repeat),
    aoMap: makeTexture(aoData, size, THREE.NoColorSpace, renderer, repeat),
    bumpMap: makeTexture(new Uint8ClampedArray(colorData), size, THREE.NoColorSpace, renderer, repeat)
  };
}

function pbrMaterial(renderer, hex, seed, options = {}) {
  const maps = createPbrSet(renderer, hex, seed, options);
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: maps.map,
    normalMap: maps.normalMap,
    normalScale: new THREE.Vector2(options.normalStrength || 0.65, options.normalStrength || 0.65),
    roughnessMap: maps.roughnessMap,
    roughness: options.roughness || 0.8,
    aoMap: maps.aoMap,
    aoMapIntensity: 0.8,
    bumpMap: maps.bumpMap,
    bumpScale: options.bumpStrength || 0.035,
    metalness: options.metalness || 0
  });
}

export function createSurfaceMaterials(renderer, profile = {}) {
  const size = profile.isMobile ? 256 : 512;
  const scale = profile.isMobile ? 0.55 : 1;
  return {
    asphalt: pbrMaterial(renderer, 0x48494a, 101, {
      size, style: "asphalt", roughness: 0.94, normalStrength: 0.52,
      bumpStrength: 0.03, repeat: [2, 95]
    }),
    shoulder: pbrMaterial(renderer, 0x777467, 202, {
      size, style: "stone", roughness: 0.96, normalStrength: 0.75,
      repeat: [7, 105]
    }),
    grass: pbrMaterial(renderer, 0x647b4c, 303, {
      size, style: "grass", roughness: 1, normalStrength: 1,
      bumpStrength: 0.065, repeat: [38 * scale, 48 * scale]
    }),
    cliff: pbrMaterial(renderer, 0x756d5d, 404, {
      size, style: "stone", roughness: 1, normalStrength: 1,
      repeat: [14 * scale, 14 * scale]
    }),
    sand: pbrMaterial(renderer, 0xc3b087, 505, {
      size, style: "stone", roughness: 0.98, repeat: [10 * scale, 30 * scale]
    }),
    plaster: pbrMaterial(renderer, 0xd0bfa1, 606, {
      size, style: "plaster", roughness: 0.9, normalStrength: 0.45,
      bumpStrength: 0.025, repeat: [2, 2]
    }),
    roof: pbrMaterial(renderer, 0x9b4936, 707, {
      size, style: "stone", roughness: 0.84, normalStrength: 0.8,
      repeat: [4, 4]
    }),
    stone: pbrMaterial(renderer, 0x77746b, 808, {
      size, style: "stone", roughness: 1, repeat: [5, 5]
    }),
    concrete: pbrMaterial(renderer, 0x88877d, 909, {
      size, style: "stone", roughness: 0.95, repeat: [8, 18]
    }),
    vehiclePaint: pbrMaterial(renderer, 0xe6e1d8, 1001, {
      size, style: "paint", roughness: 0.27, metalness: 0.5,
      normalStrength: 0.16, bumpStrength: 0.008, repeat: [3, 3]
    }),
    tire: pbrMaterial(renderer, 0x252728, 1102, {
      size, style: "rubber", roughness: 0.93, normalStrength: 0.82,
      bumpStrength: 0.045, repeat: [2, 4]
    }),
    leather: pbrMaterial(renderer, 0x3b302a, 1203, {
      size, style: "leather", roughness: 0.82, normalStrength: 0.42,
      bumpStrength: 0.025, repeat: [3, 3]
    }),
    carbon: pbrMaterial(renderer, 0x252a2c, 1304, {
      size, style: "carbon", roughness: 0.46, metalness: 0.22,
      normalStrength: 0.3, repeat: [6, 6]
    }),
    water: (() => {
      const maps = createPbrSet(renderer, 0x76aebd, 1405, {
        size, style: "water", roughness: 0.24, normalStrength: 0.35,
        repeat: [12 * scale, 16 * scale]
      });
      return new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: maps.map,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughnessMap: maps.roughnessMap,
        roughness: 0.22,
        aoMap: maps.aoMap,
        aoMapIntensity: 0.45,
        clearcoat: 0.8,
        clearcoatRoughness: 0.12,
        metalness: 0.08,
        envMapIntensity: 0.8
      });
    })()
  };
}
