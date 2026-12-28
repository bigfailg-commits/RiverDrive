import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export function createRenderer(container, scene, camera, profile) {
  const renderer = new THREE.WebGLRenderer({
    antialias: !profile.isMobile,
    powerPreference: "high-performance",
    alpha: false,
    stencil: false
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.info.autoReset = true;
  container.appendChild(renderer.domElement);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
  ssaoPass.kernelRadius = profile.isMobile ? 6 : 14;
  ssaoPass.minDistance = 0.002;
  ssaoPass.maxDistance = 0.18;
  ssaoPass.enabled = !profile.isMobile && !profile.isLowPower;
  composer.addPass(ssaoPass);
  composer.addPass(new OutputPass());

  return {
    renderer,
    ssaoPass,
    render: () => composer.render(),
    resize(width, height) {
      renderer.setSize(width, height);
      composer.setSize(width, height);
      ssaoPass.setSize(width, height);
    },
    setQuality(quality) {
      const high = quality === "High";
      const cap = high ? profile.maxPixelRatio : Math.min(profile.maxPixelRatio, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      ssaoPass.kernelRadius = high ? (profile.isMobile ? 8 : 14) : 5;
      renderer.shadowMap.enabled = high || !profile.isMobile;
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
    },
    setAmbientOcclusion(enabled) {
      ssaoPass.enabled = Boolean(enabled) && !profile.isMobile;
    },
    dispose() {
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
