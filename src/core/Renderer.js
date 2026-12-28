import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export function createRenderer(container, scene, camera) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
  ssaoPass.kernelRadius = 12;
  ssaoPass.minDistance = 0.001;
  ssaoPass.maxDistance = 0.14;
  composer.addPass(ssaoPass);
  composer.addPass(new OutputPass());

  return {
    renderer,
    render: () => composer.render(),
    resize(width, height) {
      renderer.setSize(width, height);
      composer.setSize(width, height);
      ssaoPass.setSize(width, height);
    },
    setQuality(quality) {
      const high = quality === "High";
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 1.7 : 1));
      ssaoPass.kernelRadius = high ? 12 : 7;
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
    },
    setAmbientOcclusion(enabled) {
      ssaoPass.enabled = enabled;
    }
  };
}
