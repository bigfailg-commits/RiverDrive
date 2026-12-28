const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile|Tablet/i;

export function detectDeviceProfile() {
  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const narrowViewport = Math.min(window.innerWidth, window.innerHeight) < 820;
  const mobileUserAgent = MOBILE_UA.test(navigator.userAgent || "");
  const isMobile = coarsePointer || (mobileUserAgent && narrowViewport);
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const lowPower = cores <= 4 || memory <= 4;

  return Object.freeze({
    isMobile,
    isTablet: isMobile && Math.min(window.innerWidth, window.innerHeight) >= 600,
    isLowPower: lowPower,
    maxPixelRatio: isMobile ? (lowPower ? 1 : 1.35) : 1.7,
    shadowMapSize: isMobile ? 1024 : 2048,
    terrainSegments: isMobile ? 145 : 230,
    sceneryDensity: isMobile ? 0.48 : 1,
    defaultQuality: isMobile || lowPower ? "Performance" : "High"
  });
}

export function applyDeviceProfile(profile) {
  document.documentElement.dataset.device = profile.isMobile ? "mobile" : "desktop";
  document.documentElement.dataset.performance = profile.isLowPower ? "low" : "standard";
  document.documentElement.classList.toggle("is-mobile", profile.isMobile);
  document.documentElement.classList.toggle("is-desktop", !profile.isMobile);
}
