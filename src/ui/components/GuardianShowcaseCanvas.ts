import {
  GUARDIANS_MANIFEST,
  GuardianId,
  getAtlasJsonPath,
  normalizeGuardianId,
  toPieceStyleId,
} from '../../game/board/guardians.config';
import { getCreatureHeroPath } from '../../game/board/PieceCatalog';

interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LoadedGuardianAssets {
  heroImg: HTMLImageElement;
  baseImg: HTMLImageElement;
  baseFrames: Record<string, AtlasFrame>;
  fatalityImg: HTMLImageElement;
  fatalityFrames: Record<string, AtlasFrame>;
}

const assetCache = new Map<GuardianId, Promise<LoadedGuardianAssets>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(img);
    img.src = src;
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
  const heroPath = getCreatureHeroPath(toPieceStyleId(guardianId));
  const promise = Promise.all([
    loadImage(heroPath),
    loadImage(manifest.assets.baseAtlas),
    loadAtlasFrames(getAtlasJsonPath(manifest.assets.baseAtlas)),
    loadImage(manifest.assets.fatalitySheet),
    loadAtlasFrames(getAtlasJsonPath(manifest.assets.fatalitySheet)),
  ]).then(([heroImg, baseImg, baseFrames, fatalityImg, fatalityFrames]) => ({
    heroImg,
    baseImg,
    baseFrames,
    fatalityImg,
    fatalityFrames,
  }));

  assetCache.set(guardianId, promise);
  return promise;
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

export interface GuardianShowcaseController {
  canvas: HTMLCanvasElement;
  setGuardian: (idOrStyle: string) => void;
  triggerFlourish: () => void;
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

/**
 * High-DPI 60fps Canvas showcase stage for the Main Menu Guardian pedestal.
 * Combines continuous organic breathing, dynamic shadow, subtle weight-shift,
 * periodic smooth battle-stance flourishes, and guardian-specific elemental VFX.
 */
export function createGuardianShowcaseCanvas(initialIdOrStyle: string): GuardianShowcaseController {
  const canvas = document.createElement('canvas');
  canvas.className = 'guardian-showcase-canvas';
  canvas.setAttribute('aria-label', 'Animação em tempo real do Guardião');

  let guardianId = normalizeGuardianId(initialIdOrStyle);
  let assets: LoadedGuardianAssets | null = null;
  let rafId = 0;
  let paused = false;
  let destroyed = false;
  let lastTime = performance.now();
  let startTime = lastTime;
  let flourishTime = -10; // Elapsed seconds when last battle flourish started
  let nextAutoFlourish = 2.6;
  const particles: Particle[] = [];

  const loadCurrent = () => {
    const target = guardianId;
    loadGuardianRenderAssets(target).then((loaded) => {
      if (destroyed || target !== guardianId) return;
      assets = loaded;
    });
  };
  loadCurrent();

  const spawnElementalParticle = (w: number, h: number, burst = false) => {
    const manifest = GUARDIANS_MANIFEST[guardianId];
    const cx = w * 0.5;
    const cy = h * 0.58;
    const palette = [manifest.colors.vfx, manifest.colors.secondary, manifest.colors.primary, '#ffffff'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const angle = Math.random() * Math.PI * 2;
    const speed = burst ? 45 + Math.random() * 95 : 14 + Math.random() * 26;

    let kind: Particle['kind'] = 'orb';
    if (guardianId === 'astral-golem') kind = 'shard';
    else if (guardianId === 'chrono-scarab' || guardianId === 'shadow-oni') kind = 'spark';

    particles.push({
      x: cx + (Math.random() - 0.5) * (burst ? 34 : 96),
      y: cy + (Math.random() - 0.5) * (burst ? 28 : 54),
      vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 18,
      vy: burst ? Math.sin(angle) * speed - 18 : -18 - Math.random() * 28,
      size: burst ? 2.5 + Math.random() * 4.5 : 1.8 + Math.random() * 3.2,
      alpha: burst ? 0.95 : 0.72,
      life: 0,
      maxLife: burst ? 0.55 + Math.random() * 0.45 : 1.1 + Math.random() * 0.9,
      color,
      kind,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 6,
    });
  };

  const triggerFlourish = () => {
    const nowSec = (performance.now() - startTime) / 1000;
    flourishTime = nowSec;
    nextAutoFlourish = nowSec + 3.4 + Math.random() * 1.2;
    const w = canvas.clientWidth || 240;
    const h = canvas.clientHeight || 210;
    for (let i = 0; i < 16; i++) {
      spawnElementalParticle(w, h, true);
    }
  };

  canvas.addEventListener('click', () => {
    triggerFlourish();
  });

  const drawFrame = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    frame: AtlasFrame | null,
    x: number,
    y: number,
    targetH: number,
    scaleX: number,
    scaleY: number,
    rotRad: number,
    alpha: number
  ) => {
    if (!img.complete || img.naturalWidth === 0 || alpha <= 0.01) return;
    const sw = frame ? frame.w : img.naturalWidth;
    const sh = frame ? frame.h : img.naturalHeight;
    const sx = frame ? frame.x : 0;
    const sy = frame ? frame.y : 0;
    const ratio = targetH / Math.max(1, sh);
    const dw = sw * ratio;
    const dh = sh * ratio;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rotRad);
    ctx.scale(scaleX, scaleY);
    // Anchor near feet so breathing & squash feel grounded
    ctx.drawImage(img, sx, sy, sw, sh, -dw * 0.5, -dh * 0.88, dw, dh);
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

    if (elapsed >= nextAutoFlourish) {
      triggerFlourish();
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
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
    const cx = cssW * 0.5;
    const footY = cssH * 0.85;

    // Ambient elemental emitters
    if (particles.length < 22 && Math.random() < 0.35) {
      spawnElementalParticle(cssW, cssH, false);
    }

    // Flourish progress (0..1.15s interactive battle stance flare)
    const fAge = elapsed - flourishTime;
    const inFlourish = fAge >= 0 && fAge < 1.15;
    const fNorm = inFlourish ? fAge / 1.15 : 0;

    // Continuous 60fps breathing + gentle hover + weight shift
    const breath = Math.sin(elapsed * 3.1);
    const bob =
      guardianId === 'solar-phoenix' || guardianId === 'astral-golem'
        ? Math.sin(elapsed * 2.6) * 5.5
        : Math.sin(elapsed * 2.9) * 2.6;
    const tilt = Math.sin(elapsed * 1.8) * 0.028;

    let flourishLift = 0;
    let flourishScaleX = 1;
    let flourishScaleY = 1;
    let flourishBlend = 0;

    if (inFlourish) {
      if (fNorm < 0.18) {
        // Anticipation crouch
        const p = fNorm / 0.18;
        flourishScaleX = 1 + 0.1 * p;
        flourishScaleY = 1 - 0.1 * p;
        flourishLift = 3 * p;
      } else if (fNorm < 0.65) {
        // Spring upward battle stance
        const p = (fNorm - 0.18) / 0.47;
        const arc = Math.sin(p * Math.PI);
        flourishLift = -14 * arc;
        flourishScaleX = 1 + 0.08 * arc;
        flourishScaleY = 1 + 0.1 * arc;
        flourishBlend = Math.min(1, p * 2.2);
      } else {
        // Smooth settle back to idle
        const p = (fNorm - 0.65) / 0.35;
        flourishBlend = 1 - p;
        flourishScaleX = 1 + 0.04 * (1 - p);
        flourishScaleY = 1 - 0.03 * Math.sin(p * Math.PI);
      }
    }

    // Back-layer guardian signature aura (clockwork rings, ripples, sun crown, orbiting gems)
    ctx.save();
    if (guardianId === 'chrono-scarab') {
      ctx.translate(cx, footY - cssH * 0.36);
      ctx.rotate(elapsed * 0.45);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-elapsed * 0.9);
      ctx.strokeStyle = 'rgba(99, 179, 237, 0.38)';
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.25, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === 'void-leviathan') {
      const rippleR = ((elapsed * 26) % 36) + 28;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - (rippleR - 28) / 36) * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, footY - 2, rippleR * 1.45, rippleR * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === 'solar-phoenix') {
      const haloGrad = ctx.createRadialGradient(cx, footY - cssH * 0.4, 8, cx, footY - cssH * 0.4, cssH * 0.42);
      haloGrad.addColorStop(0, `rgba(250, 204, 21, ${0.28 + 0.08 * breath})`);
      haloGrad.addColorStop(0.55, 'rgba(234, 88, 12, 0.14)');
      haloGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, footY - cssH * 0.4, cssH * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (guardianId === 'shadow-oni') {
      const auraGrad = ctx.createRadialGradient(cx, footY - cssH * 0.34, 10, cx, footY - cssH * 0.34, cssH * 0.4);
      auraGrad.addColorStop(0, `rgba(168, 85, 247, ${0.28 + flourishBlend * 0.2})`);
      auraGrad.addColorStop(1, 'rgba(126, 34, 206, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, footY - cssH * 0.34, cssH * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (guardianId === 'astral-golem') {
      for (let i = 0; i < 3; i++) {
        const a = elapsed * 1.4 + (i * Math.PI * 2) / 3;
        const ox = cx + Math.cos(a) * (cssW * 0.27);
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
      const mist = ctx.createRadialGradient(cx, footY - 8, 8, cx, footY - 12, cssW * 0.34);
      mist.addColorStop(0, `rgba(74, 222, 128, ${0.22 + 0.06 * breath})`);
      mist.addColorStop(1, 'rgba(22, 163, 74, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.ellipse(cx, footY - 8, cssW * 0.34, cssH * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Ground contact shadow pulsing smoothly with height
    const liftFactor = Math.max(0.76, 1 - Math.abs(bob + flourishLift) * 0.015);
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 20, 0.56)';
    ctx.beginPath();
    ctx.ellipse(cx, footY + 4, cssW * 0.25 * liftFactor, 11 * liftFactor, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Main Living Guardian Sprite
    const sx = (1 - breath * 0.025) * flourishScaleX;
    const sy = (1 + breath * 0.032) * flourishScaleY;
    const spriteH = cssH * 0.80;
    const drawY = footY + bob + flourishLift;

    if (assets) {
      const baseIdle = assets.baseFrames['idle_0'] || null;
      const flareFrame =
        assets.baseFrames['allyJubilee_1'] ||
        assets.baseFrames['victoryCenter_1'] ||
        assets.baseFrames['idle_1'] ||
        baseIdle;

      const heroImg = assets.heroImg;
      const atlasImg = assets.baseImg;

      // Fast radial aura glow behind character (10x faster than Canvas2D shadowBlur)
      const coreGlow = ctx.createRadialGradient(
        cx,
        drawY - spriteH * 0.45,
        8,
        cx,
        drawY - spriteH * 0.45,
        spriteH * 0.62
      );
      coreGlow.addColorStop(0, `${manifest.colors.vfx}${flourishBlend > 0.1 ? '44' : '26'}`);
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, drawY - spriteH * 0.45, spriteH * 0.62, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (flourishBlend > 0.02 && flareFrame && atlasImg.complete && atlasImg.naturalWidth > 0) {
        // Crossfade seamlessly between Hero/Idle and expressive battle pose at 60fps
        if (heroImg.complete && heroImg.naturalWidth > 0) {
          drawFrame(ctx, heroImg, null, cx, drawY, spriteH, sx, sy, tilt, 1 - flourishBlend);
        } else if (baseIdle) {
          drawFrame(ctx, atlasImg, baseIdle, cx, drawY, spriteH, sx, sy, tilt, 1 - flourishBlend);
        }
        drawFrame(ctx, atlasImg, flareFrame, cx, drawY, spriteH, sx * 1.04, sy * 1.04, tilt * 1.3, flourishBlend);
      } else if (heroImg.complete && heroImg.naturalWidth > 0) {
        drawFrame(ctx, heroImg, null, cx, drawY, spriteH, sx, sy, tilt, 1);
      } else if (baseIdle && atlasImg.complete && atlasImg.naturalWidth > 0) {
        drawFrame(ctx, atlasImg, baseIdle, cx, drawY, spriteH, sx, sy, tilt, 1);
      }
      ctx.restore();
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
      particles.length = 0;
      loadCurrent();
      triggerFlourish();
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
