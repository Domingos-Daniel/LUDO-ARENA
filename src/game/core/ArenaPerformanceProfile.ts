export type ArenaPerformanceTier = 'full' | 'mobile_balanced';

export interface ArenaPerformanceContext {
  viewportWidth: number;
  viewportHeight?: number;
  userAgent?: string;
  maxTouchPoints?: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

export interface ArenaPerformanceProfile {
  tier: ArenaPerformanceTier;
  /** Keep true so Phaser WebGL uses LINEAR texture filtering instead of pixelated NEAREST sampling. */
  antialias: boolean;
  /** Controls hardware MSAA on the WebGL backbuffer without degrading texture filtering. */
  antialiasGL: boolean;
  maxCanvasDpr: number;
  transparentCanvas: boolean;
  animateIdleYardPieces: boolean;
  animateIdleFinishedPieces: boolean;
  animateNonActiveBoardPieces: boolean;
  animateActiveBoardSprites: boolean;
  ambientBoardMotesCount: number;
  pulseCourtyardGlow: boolean;
  pulseTerrainMarkers: boolean;
  pulseCenterSanctum: boolean;
  pulseDecals: boolean;
  stepDustCount: number;
  stepDustHeavyCount: number;
  entryBurstMotesCount: number;
  prewarmFatalityOnEnter: boolean;
  liteWebAudioMusic: boolean;
}

const FULL_PROFILE: ArenaPerformanceProfile = {
  tier: 'full',
  antialias: true,
  antialiasGL: true,
  maxCanvasDpr: 2,
  transparentCanvas: true,
  animateIdleYardPieces: true,
  animateIdleFinishedPieces: true,
  animateNonActiveBoardPieces: true,
  animateActiveBoardSprites: true,
  ambientBoardMotesCount: 8,
  pulseCourtyardGlow: true,
  pulseTerrainMarkers: true,
  pulseCenterSanctum: true,
  pulseDecals: true,
  stepDustCount: 4,
  stepDustHeavyCount: 7,
  entryBurstMotesCount: 10,
  prewarmFatalityOnEnter: true,
  liteWebAudioMusic: false,
};

const MOBILE_BALANCED_PROFILE: ArenaPerformanceProfile = {
  tier: 'mobile_balanced',
  antialias: true,
  antialiasGL: false,
  maxCanvasDpr: 1.75,
  transparentCanvas: false,
  animateIdleYardPieces: false,
  animateIdleFinishedPieces: false,
  animateNonActiveBoardPieces: false,
  animateActiveBoardSprites: true,
  ambientBoardMotesCount: 0,
  pulseCourtyardGlow: false,
  pulseTerrainMarkers: false,
  pulseCenterSanctum: false,
  pulseDecals: false,
  stepDustCount: 2,
  stepDustHeavyCount: 3,
  entryBurstMotesCount: 5,
  prewarmFatalityOnEnter: false,
  liteWebAudioMusic: true,
};

export function resolveArenaPerformanceProfile(ctx: ArenaPerformanceContext): ArenaPerformanceProfile {
  const width = Number.isFinite(ctx.viewportWidth) ? ctx.viewportWidth : 1024;
  const height =
    typeof ctx.viewportHeight === 'number' && Number.isFinite(ctx.viewportHeight) ? ctx.viewportHeight : width;
  const ua = (ctx.userAgent ?? '').toLowerCase();
  const isAndroidOrMobileUa = /android|iphone|ipad|ipod|mobile|wv\b/.test(ua);
  const shortestEdge = Math.min(width, height);
  const isTouchCompact = (ctx.maxTouchPoints ?? 0) > 0 && shortestEdge < 900;
  const isLowSpecDevice =
    (typeof ctx.deviceMemory === 'number' && ctx.deviceMemory <= 4) ||
    (typeof ctx.hardwareConcurrency === 'number' && ctx.hardwareConcurrency <= 6 && isTouchCompact);

  if (width < 700 || isAndroidOrMobileUa || isTouchCompact || isLowSpecDevice) {
    return { ...MOBILE_BALANCED_PROFILE };
  }

  return { ...FULL_PROFILE };
}

export function getRuntimeArenaPerformanceProfile(): ArenaPerformanceProfile {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { ...FULL_PROFILE };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return resolveArenaPerformanceProfile({
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
  });
}
