import {
  GUARDIANS_MANIFEST,
  GUARDIAN_IDS,
  GUARDIAN_SHOWCASE_POSES,
  GuardianId,
  getAtlasJsonPath,
  normalizeGuardianId,
  toPieceStyleId,
} from '../../game/board/guardians.config';
import { getCreatureHeroPath } from '../../game/board/PieceCatalog';

export interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LoadedGuardianAssets {
  heroImg: HTMLImageElement;
  baseImg: HTMLImageElement;
  baseFrames: Record<string, AtlasFrame>;
}

const assetCache = new Map<GuardianId, Promise<LoadedGuardianAssets>>();
const resolvedAssets = new Map<GuardianId, LoadedGuardianAssets>();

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
  const idleThumbPath = getCreatureHeroPath(toPieceStyleId(guardianId));
  const promise = Promise.all([
    loadAndDecodeImage(idleThumbPath),
    loadAndDecodeImage(manifest.assets.baseAtlas),
    loadAtlasFrames(getAtlasJsonPath(manifest.assets.baseAtlas)),
  ]).then(([heroImg, baseImg, baseFrames]) => {
    const bundle: LoadedGuardianAssets = {
      heroImg,
      baseImg,
      baseFrames,
    };
    if (baseImg.naturalWidth > 0 && Object.keys(baseFrames).length > 0) {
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
      }, idx * 70);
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
  kind: 'orb' | 'spark' | 'shard';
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
 * Pure choreography sampler for the Guardian showcase jump-swap cycle.
 * Guarantees zero crossfade / zero double transparency: the sprite frame switches
 * instantaneously at the jump peak (`fNorm === 0.34` and `0.89`) with anticipation
 * squash, landing squash, and a brief burst flash.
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

  // 1. Anticipation crouch on idle pose (0..0.16)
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

  // 2. Takeoff upward toward jump peak on idle pose (0.16..0.34)
  if (fNorm < 0.34) {
    const p = (fNorm - 0.16) / 0.18;
    const arc = Math.sin((p * Math.PI) / 2);
    return {
      pose: 'idle',
      phase: 'rise',
      liftNorm: -0.12 * arc,
      scaleX: 1.11 - 0.18 * arc,
      scaleY: 0.89 + 0.21 * arc,
      flashAlpha: p > 0.72 ? (p - 0.72) / 0.28 * 0.3 : 0,
      justSwappedToHighlight: false,
    };
  }

  // 3. Peak swap -> highlight pose descends to landing (0.34..0.50)
  if (fNorm < 0.50) {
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

  // 4. Landing squash & hold on highlight pose (0.50..0.78)
  if (fNorm < 0.78) {
    const p = (fNorm - 0.50) / 0.28;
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

  // 5. Return mini-hop takeoff on highlight pose (0.78..0.89)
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

  // 6. Peak swap back to idle pose + soft landing squash (0.89..1.00)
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
 * High-DPI 60fps Canvas showcase stage for the Main Menu Guardian pedestal.
 * Uses the exact same crisp atlas for both idle and highlight poses, swaps poses
 * instantaneously at the jump peak (zero crossfade overlap) with squash & brief flash,
 * and waits for image decode() before painting.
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
  let flourishTime = -10;
  let nextAutoFlourish = 2.6;
  let burstSpawnedForFlourish = false;
  const particles: Particle[] = [];

  canvas.dataset.guardian = guardianId;
  canvas.dataset.pose = 'idle';
  canvas.dataset.ready = assets ? 'true' : 'false';

  const loadCurrent = () => {
    const target = guardianId;
    const cached = resolvedAssets.get(target);
    if (cached) {
      assets = cached;
      canvas.dataset.ready = 'true';
      preloadAllGuardianRenderAssets(target);
      return;
    }
    assets = null;
    canvas.dataset.ready = 'false';
    loadGuardianRenderAssets(target).then((loaded) => {
      if (destroyed || target !== guardianId) return;
      assets = loaded;
      canvas.dataset.ready = 'true';
      preloadAllGuardianRenderAssets(target);
    });
  };
  loadCurrent();

  const spawnElementalParticle = (w: number, h: number, burst = false) => {
    const manifest = GUARDIANS_MANIFEST[guardianId];
    const cx = w * 0.5;
    const cy = h * 0.54;
    const palette = [manifest.colors.vfx, manifest.colors.secondary, manifest.colors.primary, '#ffffff'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const angle = Math.random() * Math.PI * 2;
    const speed = burst ? 48 + Math.random() * 98 : 14 + Math.random() * 24;

    let kind: Particle['kind'] = 'orb';
    if (guardianId === 'astral-golem') kind = 'shard';
    else if (guardianId === 'chrono-scarab' || guardianId === 'shadow-oni') kind = 'spark';

    particles.push({
      x: cx + (Math.random() - 0.5) * (burst ? 30 : 90),
      y: cy + (Math.random() - 0.5) * (burst ? 26 : 50),
      vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 16,
      vy: burst ? Math.sin(angle) * speed - 18 : -16 - Math.random() * 26,
      size: burst ? 2.4 + Math.random() * 4.0 : 1.7 + Math.random() * 2.8,
      alpha: burst ? 0.92 : 0.68,
      life: 0,
      maxLife: burst ? 0.5 + Math.random() * 0.42 : 1.1 + Math.random() * 0.85,
      color,
      kind,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 6,
    });
  };

  const triggerFlourish = () => {
    if (!assets) return;
    const nowSec = (performance.now() - startTime) / 1000;
    flourishTime = nowSec;
    burstSpawnedForFlourish = false;
    nextAutoFlourish = nowSec + 3.6 + Math.random() * 1.1;
  };

  canvas.addEventListener('click', () => {
    triggerFlourish();
  });

  const drawAtlasFrame = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    frame: AtlasFrame,
    x: number,
    y: number,
    cellDrawSize: number,
    footOriginY: number,
    scaleX: number,
    scaleY: number,
    rotRad: number
  ) => {
    if (!img.complete || img.naturalWidth === 0) return;
    const dh = cellDrawSize;
    const dw = (frame.w / Math.max(1, frame.h)) * dh;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotRad);
    ctx.scale(scaleX, scaleY);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      -dw * 0.5,
      -dh * footOriginY,
      dw,
      dh
    );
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

    if (assets && elapsed >= nextAutoFlourish) {
      triggerFlourish();
    }

    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 240;
    const cssH = canvas.clientHeight || 210;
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

    const manifest = GUARDIANS_MANIFEST[guardianId];
    const poseSpec = GUARDIAN_SHOWCASE_POSES[guardianId];
    const cx = cssW * 0.5;
    const footY = cssH * 0.88;

    // Wait until decoded atlas assets are ready before rendering the Guardian
    if (!assets) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    if (particles.length < 20 && Math.random() < 0.32) {
      spawnElementalParticle(cssW, cssH, false);
    }

    const fAge = elapsed - flourishTime;
    const sample = sampleShowcaseFlourish(fAge, 1.35);

    if (sample.pose === 'highlight' && !burstSpawnedForFlourish) {
      burstSpawnedForFlourish = true;
      for (let i = 0; i < 16; i++) {
        spawnElementalParticle(cssW, cssH, true);
      }
    }

    canvas.dataset.pose = sample.pose;
    canvas.dataset.phase = sample.phase;

    const breath = Math.sin(elapsed * 3.0);
    const bob =
      guardianId === 'solar-phoenix' || guardianId === 'astral-golem'
        ? Math.sin(elapsed * 2.5) * (cssH * 0.022)
        : Math.sin(elapsed * 2.8) * (cssH * 0.01);
    const tilt = Math.sin(elapsed * 1.7) * 0.022;
    const flourishLift = sample.liftNorm * cssH;

    // Back-layer signature aura
    ctx.save();
    if (guardianId === 'chrono-scarab') {
      ctx.translate(cx, footY - cssH * 0.34);
      ctx.rotate(elapsed * 0.45);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.33, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-elapsed * 0.9);
      ctx.strokeStyle = 'rgba(99, 179, 237, 0.36)';
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.24, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === 'void-leviathan') {
      const rippleR = ((elapsed * 24) % 34) + 26;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - (rippleR - 26) / 34) * 0.42})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, footY - 2, rippleR * 1.4, rippleR * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === 'solar-phoenix') {
      const haloGrad = ctx.createRadialGradient(cx, footY - cssH * 0.38, 8, cx, footY - cssH * 0.38, cssH * 0.4);
      haloGrad.addColorStop(0, `rgba(250, 204, 21, ${0.26 + 0.08 * breath})`);
      haloGrad.addColorStop(0.55, 'rgba(234, 88, 12, 0.13)');
      haloGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, footY - cssH * 0.38, cssH * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (guardianId === 'shadow-oni') {
      const auraGrad = ctx.createRadialGradient(cx, footY - cssH * 0.34, 10, cx, footY - cssH * 0.34, cssH * 0.38);
      auraGrad.addColorStop(0, `rgba(168, 85, 247, ${sample.pose === 'highlight' ? 0.4 : 0.25})`);
      auraGrad.addColorStop(1, 'rgba(126, 34, 206, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, footY - cssH * 0.34, cssH * 0.38, 0, Math.PI * 2);
      ctx.fill();
    } else if (guardianId === 'astral-golem') {
      for (let i = 0; i < 3; i++) {
        const a = elapsed * 1.35 + (i * Math.PI * 2) / 3;
        const ox = cx + Math.cos(a) * (cssW * 0.26);
        const oy = footY - cssH * 0.36 + Math.sin(a) * (cssH * 0.1);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(elapsed * 2 + i);
        ctx.fillStyle = '#d8b4fe';
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(4, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (guardianId === 'venomous-wyrm') {
      const mist = ctx.createRadialGradient(cx, footY - 8, 8, cx, footY - 12, cssW * 0.32);
      mist.addColorStop(0, `rgba(74, 222, 128, ${0.22 + 0.06 * breath})`);
      mist.addColorStop(1, 'rgba(22, 163, 74, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.ellipse(cx, footY - 8, cssW * 0.32, cssH * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Ground contact shadow anchored cleanly to footY
    const liftFactor = Math.max(0.74, 1 - Math.abs(bob + flourishLift) * 0.012);
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 20, 0.56)';
    ctx.beginPath();
    ctx.ellipse(cx, footY + 3, cssW * 0.24 * liftFactor, 9.5 * liftFactor, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const cellDrawSize = cssH * 0.8;
    const drawY = footY + bob + flourishLift;
    const sx = (1 - breath * 0.022) * sample.scaleX;
    const sy = (1 + breath * 0.028) * sample.scaleY;

    const frameName = sample.pose === 'highlight' ? poseSpec.highlightFrame : poseSpec.idleFrame;
    const activeFrame = assets.baseFrames[frameName] || assets.baseFrames['idle_0'];

    if (activeFrame) {
      // Subtle ambient radial halo behind Guardian
      const coreGlow = ctx.createRadialGradient(
        cx,
        drawY - cellDrawSize * 0.45,
        8,
        cx,
        drawY - cellDrawSize * 0.45,
        cellDrawSize * 0.58
      );
      coreGlow.addColorStop(0, `${manifest.colors.vfx}${sample.pose === 'highlight' ? '42' : '24'}`);
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, drawY - cellDrawSize * 0.45, cellDrawSize * 0.58, 0, Math.PI * 2);
      ctx.fill();

      // Draw ONE single crisp frame at full opacity (zero overlapping/double transparency)
      drawAtlasFrame(
        ctx,
        assets.baseImg,
        activeFrame,
        cx,
        drawY,
        cellDrawSize,
        poseSpec.footOriginY,
        sx,
        sy,
        tilt
      );

      // Brief flash/glow burst right at jump-peak pose swap
      if (sample.flashAlpha > 0.02) {
        const flashCy = drawY - cellDrawSize * 0.48;
        const flashR = cellDrawSize * (0.48 + (1 - sample.flashAlpha) * 0.3);
        const flashGrad = ctx.createRadialGradient(cx, flashCy, 2, cx, flashCy, flashR);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${sample.flashAlpha * 0.55})`);
        flashGrad.addColorStop(0.45, `${manifest.colors.vfx}${Math.round(sample.flashAlpha * 165).toString(16).padStart(2, '0')}`);
        flashGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(cx, flashCy, flashR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 248, 220, ${sample.flashAlpha * 0.65})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, flashCy, flashR * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Foreground elemental particles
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
        ctx.lineTo(p.size * 0.7, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillRect(-p.size * 0.35, -p.size * 1.3, p.size * 0.7, p.size * 2.6);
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
      flourishTime = -10;
      nextAutoFlourish = (performance.now() - startTime) / 1000 + 2.2;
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
    },
  };
}
