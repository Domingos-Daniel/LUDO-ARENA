import {
  GUARDIANS_MANIFEST,
  GUARDIAN_IDS,
  GuardianId,
  getAtlasJsonPath,
  normalizeGuardianId,
} from '../../game/board/guardians.config';

export interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LoadedGuardianAssets {
  showcaseImg: HTMLImageElement;
  heroImg: HTMLImageElement;
  baseImg: HTMLImageElement;
  baseFrames: Record<string, AtlasFrame>;
}

const assetCache = new Map<GuardianId, Promise<LoadedGuardianAssets>>();
const resolvedAssets = new Map<GuardianId, LoadedGuardianAssets>();

/** Relative path to the crisp 512x512 transparent WebP showcase render for each Guardian. */
export function getGuardianShowcaseImagePath(id: GuardianId): string {
  return `./assets/sprites/showcase/${id}.webp`;
}

/**
 * Load an image and await browser decode() before resolving so no low-res
 * or half-decoded placeholder is ever painted onto the canvas.
 */
function loadAndDecodeImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';

    const finalize = () => {
      if (img.naturalWidth > 0 && typeof img.decode === 'function') {
        img.decode().then(
          () => resolve(img),
          () => resolve(img)
        );
      } else {
        resolve(img);
      }
    };

    img.onload = finalize;
    img.onerror = () => resolve(img);
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      finalize();
    }
  });
}

async function loadAtlasFrames(jsonUrl: string): Promise<Record<string, AtlasFrame>> {
  try {
    const res = await fetch(jsonUrl);
    if (!res.ok) return {};
    const data = (await res.json()) as {
      frames?: Record<string, { frame: AtlasFrame }>;
    };
    const out: Record<string, AtlasFrame> = {};
    if (data.frames) {
      for (const [k, v] of Object.entries(data.frames)) {
        if (v && v.frame) out[k] = v.frame;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function loadGuardianRenderAssets(guardianId: GuardianId): Promise<LoadedGuardianAssets> {
  const existing = assetCache.get(guardianId);
  if (existing) return existing;

  const manifest = GUARDIANS_MANIFEST[guardianId];
  const promise = Promise.all([
    loadAndDecodeImage(getGuardianShowcaseImagePath(guardianId)),
    loadAndDecodeImage(manifest.assets.baseAtlas),
    loadAtlasFrames(getAtlasJsonPath(manifest.assets.baseAtlas)),
  ]).then(([showcaseImg, baseImg, baseFrames]) => {
    const bundle: LoadedGuardianAssets = {
      showcaseImg,
      heroImg: showcaseImg,
      baseImg,
      baseFrames,
    };
    if (showcaseImg.naturalWidth > 0) {
      resolvedAssets.set(guardianId, bundle);
    }
    return bundle;
  });

  assetCache.set(guardianId, promise);
  return promise;
}

export function preloadAllGuardianRenderAssets(priorityId?: GuardianId): void {
  const ordered = priorityId
    ? [priorityId, ...GUARDIAN_IDS.filter((id) => id !== priorityId)]
    : GUARDIAN_IDS;
  ordered.forEach((gid, idx) => {
    if (idx === 0) {
      void loadGuardianRenderAssets(gid);
    } else if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        void loadGuardianRenderAssets(gid);
      }, idx * 50);
    }
  });
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'orb' | 'spark' | 'shard' | 'ring';
  angle: number;
  spin: number;
}

export type ShowcasePoseKind = 'idle' | 'highlight';

export interface ShowcaseFlourishPoseSample {
  pose: ShowcasePoseKind;
  phase: 'idle' | 'crouch' | 'rise' | 'highlight' | 'land' | 'return-rise' | 'return-land';
  liftNorm: number;
  scaleX: number;
  scaleY: number;
  flashAlpha: number;
  justSwappedToHighlight: boolean;
}

/**
 * Pure choreography sampler preserved for tests and pose timing.
 */
export function sampleShowcaseFlourish(fAgeSec: number, durationSec: number = 1.35): ShowcaseFlourishPoseSample {
  if (fAgeSec < 0 || fAgeSec >= durationSec) {
    return {
      pose: 'idle',
      phase: 'idle',
      liftNorm: 0,
      scaleX: 1,
      scaleY: 1,
      flashAlpha: 0,
      justSwappedToHighlight: false,
    };
  }

  const fNorm = fAgeSec / durationSec;

  if (fNorm < 0.16) {
    const p = fNorm / 0.16;
    const ease = Math.sin((p * Math.PI) / 2);
    return {
      pose: 'idle',
      phase: 'crouch',
      liftNorm: 0.015 * ease,
      scaleX: 1 + 0.11 * ease,
      scaleY: 1 - 0.11 * ease,
      flashAlpha: 0,
      justSwappedToHighlight: false,
    };
  }

  if (fNorm < 0.34) {
    const p = (fNorm - 0.16) / 0.18;
    const arc = Math.sin((p * Math.PI) / 2);
    return {
      pose: 'idle',
      phase: 'rise',
      liftNorm: -0.12 * arc,
      scaleX: 1.11 - 0.18 * arc,
      scaleY: 0.89 + 0.21 * arc,
      flashAlpha: p > 0.72 ? ((p - 0.72) / 0.28) * 0.3 : 0,
      justSwappedToHighlight: false,
    };
  }

  if (fNorm < 0.5) {
    const p = (fNorm - 0.34) / 0.16;
    const fall = 1 - Math.cos((p * Math.PI) / 2);
    const flash = Math.max(0, 1 - p * 1.45);
    return {
      pose: 'highlight',
      phase: 'highlight',
      liftNorm: -0.12 * (1 - fall),
      scaleX: 0.94 + 0.14 * fall,
      scaleY: 1.09 - 0.16 * fall,
      flashAlpha: flash * 0.85,
      justSwappedToHighlight: p < 0.25,
    };
  }

  if (fNorm < 0.78) {
    const p = (fNorm - 0.5) / 0.28;
    const squashDecay = p < 0.38 ? Math.sin((p / 0.38) * Math.PI) : 0;
    return {
      pose: 'highlight',
      phase: p < 0.38 ? 'land' : 'highlight',
      liftNorm: 0.01 * squashDecay,
      scaleX: 1 + 0.13 * squashDecay,
      scaleY: 1 - 0.12 * squashDecay,
      flashAlpha: 0,
      justSwappedToHighlight: false,
    };
  }

  if (fNorm < 0.89) {
    const p = (fNorm - 0.78) / 0.11;
    const arc = Math.sin((p * Math.PI) / 2);
    return {
      pose: 'highlight',
      phase: 'return-rise',
      liftNorm: -0.07 * arc,
      scaleX: 1 - 0.06 * arc,
      scaleY: 1 + 0.08 * arc,
      flashAlpha: 0,
      justSwappedToHighlight: false,
    };
  }

  const p = (fNorm - 0.89) / 0.11;
  const descend = p < 0.5 ? p / 0.5 : 1;
  const squash = p >= 0.45 ? Math.sin(((p - 0.45) / 0.55) * Math.PI) : 0;
  return {
    pose: 'idle',
    phase: 'return-land',
    liftNorm: -0.07 * (1 - descend) + 0.008 * squash,
    scaleX: 1 + 0.08 * squash,
    scaleY: 1 - 0.08 * squash,
    flashAlpha: Math.max(0, 1 - p * 2.2) * 0.45,
    justSwappedToHighlight: false,
  };
}

export interface GuardianShowcaseController {
  canvas: HTMLCanvasElement;
  setGuardian: (idOrStyle: string) => void;
  triggerFlourish: () => void;
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

/**
 * High-DPI 60fps hero showcase pedestal for the Main Menu.
 * Renders unified 512x512 transparent WebP Guardian artwork with silky floating/breathing,
 * signature elemental back-auras, periodic masked specular light sweeps, and energetic
 * shockwave bursts on tap/switch — zero abrupt low-res cutout swaps.
 */
export function createGuardianShowcaseCanvas(initialIdOrStyle: string): GuardianShowcaseController {
  const canvas = document.createElement('canvas');
  canvas.className = 'guardian-showcase-canvas';
  canvas.setAttribute('aria-label', 'Animação em tempo real do Guardião');

  let guardianId = normalizeGuardianId(initialIdOrStyle);
  let assets: LoadedGuardianAssets | null = resolvedAssets.get(guardianId) ?? null;
  let rafId = 0;
  let paused = false;
  let destroyed = false;
  let lastTime = performance.now();
  let startTime = lastTime;
  let burstStartTime = -10;
  let enterTime = lastTime;
  const particles: Particle[] = [];

  // Pause RAF when page hidden to save battery
  const handleVisibilityChange = () => {
    if (document.hidden) {
      paused = true;
      if (rafId) cancelAnimationFrame(rafId);
    } else {
      paused = false;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  // Reusable offscreen buffer for crisp masked specular gleam sweep
  const gleamCanvas = document.createElement('canvas');
  gleamCanvas.width = 512;
  gleamCanvas.height = 512;

  // Offscreen radial glow cache so drawSignatureAura never allocates CanvasGradient 60x/sec
  const glowCacheCanvas = document.createElement('canvas');
  let cachedGlowKey = '';

  const ensureGlowSprite = (gId: GuardianId, radiusPx: number, active: boolean): HTMLCanvasElement => {
    const bucketR = Math.max(48, Math.round(radiusPx));
    const key = `${gId}:${bucketR}:${active ? 1 : 0}`;
    if (cachedGlowKey === key && glowCacheCanvas.width === bucketR * 2) {
      return glowCacheCanvas;
    }
    cachedGlowKey = key;
    const size = bucketR * 2;
    glowCacheCanvas.width = size;
    glowCacheCanvas.height = size;
    const gctx = glowCacheCanvas.getContext('2d');
    if (gctx) {
      const m = GUARDIANS_MANIFEST[gId];
      const grad = gctx.createRadialGradient(bucketR, bucketR, 4, bucketR, bucketR, bucketR);
      grad.addColorStop(0, `${m.colors.vfx}${active ? '58' : '34'}`);
      grad.addColorStop(0.52, `${m.colors.primary}${active ? '2e' : '1c'}`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gctx.clearRect(0, 0, size, size);
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, size, size);
    }
    return glowCacheCanvas;
  };

  canvas.dataset.guardian = guardianId;
  canvas.dataset.pose = 'idle';
  canvas.dataset.ready = assets ? 'true' : 'false';

  const loadCurrent = () => {
    const target = guardianId;
    const cached = resolvedAssets.get(target);
    if (cached) {
      assets = cached;
      enterTime = performance.now();
      canvas.dataset.ready = 'true';
      preloadAllGuardianRenderAssets(target);
      return;
    }
    assets = null;
    canvas.dataset.ready = 'false';
    loadGuardianRenderAssets(target).then((loaded) => {
      if (destroyed || target !== guardianId) return;
      assets = loaded;
      enterTime = performance.now();
      canvas.dataset.ready = 'true';
      preloadAllGuardianRenderAssets(target);
    });
  };
  loadCurrent();

  const spawnElementalParticle = (w: number, h: number, burst = false) => {
    const manifest = GUARDIANS_MANIFEST[guardianId];
    const cx = w * 0.5;
    const cy = h * 0.52;
    const palette = [manifest.colors.vfx, manifest.colors.secondary, manifest.colors.primary, '#fef3c7'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const angle = Math.random() * Math.PI * 2;
    const speed = burst ? 60 + Math.random() * 115 : 9 + Math.random() * 20;

    let kind: Particle['kind'] = 'orb';
    if (guardianId === 'astral-golem') kind = 'shard';
    else if (guardianId === 'chrono-scarab' || guardianId === 'shadow-oni' || guardianId === 'solar-phoenix') {
      kind = Math.random() < 0.5 ? 'spark' : 'orb';
    }

    particles.push({
      x: cx + (Math.random() - 0.5) * (burst ? 22 : w * 0.54),
      y: cy + (Math.random() - 0.5) * (burst ? 22 : h * 0.46),
      vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 12,
      vy: burst ? Math.sin(angle) * speed - 14 : -12 - Math.random() * 24,
      size: burst ? 2.2 + Math.random() * 3.8 : 1.4 + Math.random() * 2.4,
      alpha: burst ? 0.9 : 0.65,
      life: 0,
      maxLife: burst ? 0.5 + Math.random() * 0.34 : 1.35 + Math.random() * 1.1,
      color,
      kind,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 4.5,
    });
  };

  const triggerFlourish = () => {
    if (!assets) return;
    burstStartTime = (performance.now() - startTime) / 1000;
    const w = canvas.clientWidth || 240;
    const h = canvas.clientHeight || 210;
    const burstCount = w <= 260 ? 12 : 16;
    for (let i = 0; i < burstCount; i++) {
      spawnElementalParticle(w, h, true);
    }
  };

  canvas.addEventListener('click', () => {
    triggerFlourish();
  });

  const drawSignatureAura = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    footY: number,
    cssW: number,
    cssH: number,
    elapsed: number,
    energy: number
  ) => {
    const manifest = GUARDIANS_MANIFEST[guardianId];
    const centerY = footY - cssH * 0.42;

    // Cached deep atmospheric backdrop glow matching each Guardian's realm
    const glowR = cssH * (0.44 + energy * 0.08);
    const glowSprite = ensureGlowSprite(guardianId, glowR, energy > 0.15);
    ctx.drawImage(glowSprite, cx - glowR, centerY - glowR, glowR * 2, glowR * 2);

    // Pedestal glowing arcane rune ring beneath feet
    ctx.save();
    ctx.translate(cx, footY + 1);
    ctx.scale(1, 0.27);
    ctx.rotate(elapsed * 0.4);
    ctx.strokeStyle = `${manifest.colors.vfx}84`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, cssW * 0.3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-elapsed * 0.84);
    ctx.strokeStyle = `${manifest.colors.secondary}62`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, cssW * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Unique realm motion accents behind the hero silhouette
    ctx.save();
    if (guardianId === 'chrono-scarab') {
      ctx.translate(cx, centerY);
      ctx.rotate(elapsed * 0.5);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
      ctx.lineWidth = 1.7;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.37, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-elapsed * 1.08);
      ctx.strokeStyle = 'rgba(99, 179, 237, 0.38)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.29, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === 'void-leviathan') {
      for (let i = 0; i < 2; i++) {
        const phase = ((elapsed * 0.62 + i * 0.5) % 1);
        const r = cssW * (0.18 + phase * 0.22);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - phase) * 0.46})`;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(cx, footY, r, r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (guardianId === 'solar-phoenix') {
      // Rotating golden sunbeams softly radiating behind wings
      ctx.translate(cx, centerY - cssH * 0.06);
      ctx.rotate(elapsed * 0.2);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.07 + energy * 0.055})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, cssH * 0.46, a - 0.06, a + 0.06);
        ctx.closePath();
        ctx.fill();
      }
    } else if (guardianId === 'shadow-oni') {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.0);
      ctx.translate(cx, centerY);
      ctx.rotate(-elapsed * 0.32);
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.22 + pulse * 0.16 + energy * 0.22})`;
      ctx.lineWidth = 1.7;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.36, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === 'astral-golem') {
      for (let i = 0; i < 4; i++) {
        const a = elapsed * 1.15 + (i * Math.PI) / 2;
        const ox = cx + Math.cos(a) * (cssW * 0.31);
        const oy = centerY + Math.sin(a) * (cssH * 0.11);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(elapsed * 2.0 + i);
        ctx.fillStyle = Math.sin(a) > 0 ? '#e9d5ff' : '#a855f7';
        ctx.beginPath();
        ctx.moveTo(0, -5.2);
        ctx.lineTo(4, 0);
        ctx.lineTo(0, 5.2);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (guardianId === 'venomous-wyrm') {
      for (let i = 0; i < 2; i++) {
        const phase = ((elapsed * 0.44 + i * 0.5) % 1);
        const r = cssW * (0.2 + phase * 0.18);
        ctx.strokeStyle = `rgba(74, 222, 128, ${(1 - phase) * 0.36})`;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.ellipse(cx, footY - 2, r, r * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const drawMaskedGleam = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    sweepProgress: number
  ) => {
    if (sweepProgress < 0 || sweepProgress > 1) return;
    const gctx = gleamCanvas.getContext('2d');
    if (!gctx) return;
    const gw = gleamCanvas.width;
    const gh = gleamCanvas.height;

    gctx.clearRect(0, 0, gw, gh);
    gctx.globalCompositeOperation = 'source-over';
    gctx.drawImage(img, 0, 0, gw, gh);

    gctx.globalCompositeOperation = 'source-atop';
    const bandX = -gw * 0.4 + sweepProgress * (gw * 1.8);
    const grad = gctx.createLinearGradient(bandX - 65, 0, bandX + 65, gh * 0.5);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, 'rgba(255,250,220,0.42)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, gw, gh);

    gctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    ctx.drawImage(gleamCanvas, dx, dy, dw, dh);
    ctx.restore();
  };

  const tick = (now: number) => {
    if (destroyed || paused) return;
    if (!canvas.isConnected && now - startTime > 1200) {
      destroyed = true;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const elapsed = (now - startTime) / 1000;

    const cssW = canvas.clientWidth || 240;
    const cssH = canvas.clientHeight || 210;
    const isCompact = cssW <= 260;
    const dpr = Math.min(isCompact ? 1.75 : 2.25, window.devicePixelRatio || 1);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    if (!assets || !assets.showcaseImg.complete || assets.showcaseImg.naturalWidth === 0) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const maxParticles = isCompact ? 16 : 22;
    if (particles.length < maxParticles && Math.random() < 0.3) {
      spawnElementalParticle(cssW, cssH, false);
    }

    const manifest = GUARDIANS_MANIFEST[guardianId];
    const cx = cssW * 0.5;
    const footY = cssH * 0.9;

    // Smooth entry pop when switching Guardians
    const enterAge = Math.min(1, Math.max(0, (now - enterTime) / 280));
    const enterEase = 1 - Math.pow(1 - enterAge, 3);

    // Tap / flourish energy pulse (0..1 -> smooth decay, zero ugly cutout jump!)
    const bAge = elapsed - burstStartTime;
    const burstNorm = bAge >= 0 && bAge < 0.72 ? bAge / 0.72 : -1;
    const energy = burstNorm >= 0 ? Math.sin(burstNorm * Math.PI) : 0;
    const burstLift = burstNorm >= 0 ? -Math.sin(burstNorm * Math.PI) * (cssH * 0.05) : 0;

    canvas.dataset.pose = energy > 0.2 ? 'highlight' : 'idle';
    canvas.dataset.phase = energy > 0.2 ? 'highlight' : 'idle';

    // Silky harmonic levitation / breathing (tailored subtly per Guardian silhouette)
    const isHovering =
      guardianId === 'solar-phoenix' || guardianId === 'astral-golem' || guardianId === 'chrono-scarab';
    const isSerpentine = guardianId === 'venomous-wyrm';
    const floatAmp = isHovering ? cssH * 0.032 : isSerpentine ? cssH * 0.008 : cssH * 0.014;
    const bob = Math.sin(elapsed * (isHovering ? 2.1 : 1.85)) * floatAmp;
    const breath = Math.sin(elapsed * 2.3);
    const sway = Math.sin(elapsed * 1.15) * (isHovering ? 0.02 : isSerpentine ? 0.024 : 0.012);

    drawSignatureAura(ctx, cx, footY, cssW, cssH, elapsed, energy);

    // Ground contact shadow breathing smoothly with elevation
    const shadowScale = Math.max(0.76, 1 - Math.abs(bob + burstLift) * 0.014);
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 18, 0.58)';
    ctx.beginPath();
    ctx.ellipse(cx, footY + 3, cssW * 0.25 * shadowScale, 8.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Expanding shockwave ring on tap/switch flourish
    if (burstNorm >= 0) {
      const ringR = cssH * (0.16 + burstNorm * 0.42);
      const ringA = (1 - burstNorm) * 0.72;
      ctx.save();
      ctx.strokeStyle = `${manifest.colors.vfx}${Math.round(ringA * 255).toString(16).padStart(2, '0')}`;
      ctx.lineWidth = 3 * (1 - burstNorm * 0.6);
      ctx.beginPath();
      ctx.arc(cx, footY - cssH * 0.42 + burstLift, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp full-resolution 512x512 Guardian render with smooth breathing & rim glow
    const drawSize = cssH * 0.94 * (0.9 + 0.1 * enterEase);
    const drawY = footY + bob + burstLift + (1 - enterEase) * 14;
    const sx = (1 - breath * 0.012) * (1 + energy * 0.045);
    const sy = (1 + breath * 0.016) * (1 + energy * 0.045);
    const footAnchor = 0.935;

    ctx.save();
    ctx.globalAlpha = enterEase;
    ctx.translate(cx, drawY);
    ctx.rotate(sway);
    ctx.scale(sx, sy);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const dx = -drawSize * 0.5;
    const dy = -drawSize * footAnchor;
    ctx.drawImage(assets.showcaseImg, dx, dy, drawSize, drawSize);

    // Periodic masked diagonal light sweep (every ~4.0s)
    const sweepCycle = elapsed % 4.0;
    if (sweepCycle < 0.85) {
      drawMaskedGleam(ctx, assets.showcaseImg, dx, dy, drawSize, drawSize, sweepCycle / 0.85);
    }
    ctx.restore();

    // Foreground elemental motes/sparks/shards
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      const t = p.life / p.maxLife;
      const a = Math.sin(t * Math.PI) * p.alpha;

      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      if (p.kind === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.72, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillRect(-p.size * 0.3, -p.size * 1.4, p.size * 0.6, p.size * 2.8);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return {
    canvas,
    setGuardian: (idOrStyle: string) => {
      guardianId = normalizeGuardianId(idOrStyle);
      canvas.dataset.guardian = guardianId;
      canvas.dataset.pose = 'idle';
      particles.length = 0;
      loadCurrent();
      if (assets) {
        triggerFlourish();
      }
    },
    triggerFlourish,
    setPaused: (nextPaused: boolean) => {
      if (paused === nextPaused || destroyed) return;
      paused = nextPaused;
      if (paused) {
        cancelAnimationFrame(rafId);
      } else {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    },
  };
}
