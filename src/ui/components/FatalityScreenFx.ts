import type { GuardianId } from '../../game/board/guardians.config';

interface GlowSprites {
  emberYellow: HTMLCanvasElement;
  emberOrange: HTMLCanvasElement;
  emberRed: HTMLCanvasElement;
  acidFume: HTMLCanvasElement;
  violetSpark: HTMLCanvasElement;
  seaMist: HTMLCanvasElement;
  sandPlume: HTMLCanvasElement;
  ashSmoke: HTMLCanvasElement;
  flameTongue: HTMLCanvasElement;
  causticShaft: HTMLCanvasElement;
}

let cachedGlowSprites: GlowSprites | null = null;
const cachedFullFrames = new Map<string, HTMLCanvasElement>();

function getCachedFullFrame(
  key: string,
  w: number,
  h: number,
  painter: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const fullKey = `${key}:${w}x${h}`;
  let canvas = cachedFullFrames.get(fullKey);
  if (!canvas) {
    if (cachedFullFrames.size > 16) cachedFullFrames.clear();
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const cctx = canvas.getContext('2d');
    if (cctx) painter(cctx, w, h);
    cachedFullFrames.set(fullKey, canvas);
  }
  return canvas;
}

function makeGlowSprite(size: number, stops: Array<[number, string]>): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const r = size * 0.5;
    const grad = gctx.createRadialGradient(r, r, 0.5, r, r, r);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
  }
  return c;
}

function makeFlameTongueSprite(): HTMLCanvasElement {
  const w = 96;
  const h = 180;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const gctx = c.getContext('2d');
  if (gctx) {
    const bx = w * 0.5;
    const by = h;
    const width = w * 0.86;
    const height = h * 0.94;
    const half = width * 0.5;

    const outerGrad = gctx.createLinearGradient(bx, by, bx, by - height);
    outerGrad.addColorStop(0, 'rgba(249, 115, 22, 0.72)');
    outerGrad.addColorStop(0.45, 'rgba(220, 38, 38, 0.56)');
    outerGrad.addColorStop(0.82, 'rgba(153, 27, 27, 0.22)');
    outerGrad.addColorStop(1, 'rgba(69, 10, 10, 0)');
    gctx.fillStyle = outerGrad;
    gctx.beginPath();
    gctx.moveTo(bx - half, by);
    gctx.bezierCurveTo(
      bx - half * 1.15,
      by - height * 0.32,
      bx - half * 0.25,
      by - height * 0.72,
      bx,
      by - height
    );
    gctx.bezierCurveTo(
      bx + half * 0.45,
      by - height * 0.66,
      bx + half * 1.1,
      by - height * 0.28,
      bx + half,
      by
    );
    gctx.closePath();
    gctx.fill();

    const innerH = height * 0.62;
    const innerW = width * 0.46;
    const innerGrad = gctx.createLinearGradient(bx, by, bx, by - innerH);
    innerGrad.addColorStop(0, 'rgba(255, 251, 235, 0.78)');
    innerGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.52)');
    innerGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    gctx.fillStyle = innerGrad;
    gctx.beginPath();
    gctx.moveTo(bx - innerW * 0.5, by);
    gctx.bezierCurveTo(
      bx - innerW * 0.7,
      by - innerH * 0.36,
      bx,
      by - innerH * 0.74,
      bx,
      by - innerH
    );
    gctx.bezierCurveTo(
      bx + innerW * 0.35,
      by - innerH * 0.7,
      bx + innerW * 0.68,
      by - innerH * 0.3,
      bx + innerW * 0.5,
      by
    );
    gctx.closePath();
    gctx.fill();
  }
  return c;
}

function makeCausticShaftSprite(): HTMLCanvasElement {
  const w = 96;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const gctx = c.getContext('2d');
  if (gctx) {
    const rayX = gctx.createLinearGradient(0, 0, w, 0);
    rayX.addColorStop(0, 'rgba(56, 189, 248, 0)');
    rayX.addColorStop(0.28, 'rgba(125, 211, 252, 0.065)');
    rayX.addColorStop(0.5, 'rgba(224, 242, 254, 0.13)');
    rayX.addColorStop(0.72, 'rgba(56, 189, 248, 0.055)');
    rayX.addColorStop(1, 'rgba(14, 116, 144, 0)');
    gctx.fillStyle = rayX;
    gctx.fillRect(0, 0, w, h);

    gctx.globalCompositeOperation = 'destination-out';
    const fadeY = gctx.createLinearGradient(0, h * 0.45, 0, h);
    fadeY.addColorStop(0, 'rgba(0, 0, 0, 0)');
    fadeY.addColorStop(1, 'rgba(0, 0, 0, 1)');
    gctx.fillStyle = fadeY;
    gctx.fillRect(0, h * 0.45, w, h * 0.55);
  }
  return c;
}

function getGlowSprites(): GlowSprites | null {
  if (typeof document === 'undefined') return null;
  if (!cachedGlowSprites) {
    cachedGlowSprites = {
      emberYellow: makeGlowSprite(48, [
        [0, '#fffbeb'],
        [0.24, '#fde047'],
        [0.58, 'rgba(249, 115, 22, 0.35)'],
        [1, 'rgba(234, 88, 12, 0)'],
      ]),
      emberOrange: makeGlowSprite(48, [
        [0, '#fff7ed'],
        [0.28, '#fb923c'],
        [0.64, 'rgba(194, 65, 12, 0.32)'],
        [1, 'rgba(154, 52, 18, 0)'],
      ]),
      emberRed: makeGlowSprite(48, [
        [0, '#fee2e2'],
        [0.28, '#ef4444'],
        [0.64, 'rgba(127, 29, 29, 0.34)'],
        [1, 'rgba(69, 10, 10, 0)'],
      ]),
      acidFume: makeGlowSprite(72, [
        [0, 'rgba(190, 242, 100, 0.32)'],
        [0.36, 'rgba(101, 163, 13, 0.2)'],
        [0.72, 'rgba(40, 68, 18, 0.1)'],
        [1, 'rgba(18, 32, 8, 0)'],
      ]),
      violetSpark: makeGlowSprite(42, [
        [0, '#ffffff'],
        [0.28, 'rgba(216, 180, 254, 0.78)'],
        [0.68, 'rgba(147, 51, 234, 0.26)'],
        [1, 'rgba(88, 28, 135, 0)'],
      ]),
      seaMist: makeGlowSprite(72, [
        [0, 'rgba(240, 249, 255, 0.56)'],
        [0.34, 'rgba(186, 230, 253, 0.26)'],
        [0.68, 'rgba(56, 189, 248, 0.08)'],
        [1, 'rgba(12, 74, 110, 0)'],
      ]),
      sandPlume: makeGlowSprite(84, [
        [0, 'rgba(234, 198, 130, 0.22)'],
        [0.45, 'rgba(180, 130, 62, 0.12)'],
        [1, 'rgba(92, 58, 20, 0)'],
      ]),
      ashSmoke: makeGlowSprite(72, [
        [0, 'rgba(28, 18, 16, 0.42)'],
        [0.5, 'rgba(42, 22, 18, 0.18)'],
        [1, 'rgba(12, 6, 6, 0)'],
      ]),
      flameTongue: makeFlameTongueSprite(),
      causticShaft: makeCausticShaftSprite(),
    };
  }
  return cachedGlowSprites;
}

const WAVE_STEPS = 40;
const waveBufX = new Float32Array(WAVE_STEPS + 1);
const waveBufY = new Float32Array(WAVE_STEPS + 1);
const waveBufCrest = new Float32Array(WAVE_STEPS + 1);

const ACID_SEGS = 10;
const acidLeftX = new Float32Array(ACID_SEGS + 1);
const acidLeftY = new Float32Array(ACID_SEGS + 1);
const acidRightX = new Float32Array(ACID_SEGS + 1);
const acidRightY = new Float32Array(ACID_SEGS + 1);

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  life: number;
  alpha: number;
  color: string;
  extra?: number;
}

interface AcidDrip {
  xRatio: number;
  width: number;
  baseLen: number;
  maxLen: number;
  speed: number;
  phase: number;
  bulb: number;
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
  width: number;
}

/**
 * Full-viewport (or preview-canvas) atmospheric cinematic VFX takeover:
 * - void-leviathan: layered pelagic surge, breaking whitewater foam sheets, mist & caustics
 * - venomous-wyrm: etched scorched corrosion rims, organic tapered acid rivulets & sulfur vapor
 * - chrono-scarab: volumetric desert sandstorm veil, beveled bronze gears, astrolabe & grit streaks
 * - solar-phoenix: billowing tapered flame tongues, ash plumes & velocity-aligned incandescent embers
 * - shadow-oni: fractal midpoint lightning, deep-etched basalt fissures & faceted rock splinters
 * - astral-golem: chromatic gravitational lensing rings, inward star streaks & dual-facet crystal shards
 */
export function renderElementalTakeover(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  guardianId: GuardianId,
  progress: number, // 0..1 across entire fatality
  timeSec: number,
  reduced: boolean,
  particles: Particle[],
  acidDrips: AcidDrip[],
  preserveCenterClear: boolean = false
): void {
  const p = Math.max(0, Math.min(1, progress));
  const fadeIn = Math.min(1, p / 0.16);
  const fadeOut = p > 0.84 ? Math.max(0, 1 - (p - 0.84) / 0.16) : 1;
  const intensity = fadeIn * fadeOut * (reduced ? 0.5 : 0.92);
  if (intensity <= 0.005) return;

  ctx.save();

  switch (guardianId) {
    case 'void-leviathan':
      drawTsunamiFlood(ctx, w, h, p, timeSec, intensity, particles);
      break;
    case 'venomous-wyrm':
      drawAcidMelt(ctx, w, h, p, timeSec, intensity, particles, acidDrips);
      break;
    case 'chrono-scarab':
      drawSandstormDust(ctx, w, h, p, timeSec, intensity, particles);
      break;
    case 'solar-phoenix':
      drawInfernoFire(ctx, w, h, p, timeSec, intensity, particles);
      break;
    case 'shadow-oni':
      drawSeismicLightning(ctx, w, h, p, timeSec, intensity, particles);
      break;
    case 'astral-golem':
      drawCosmicSingularity(ctx, w, h, p, timeSec, intensity, particles);
      break;
  }

  // Carve a soft spotlight window over the center duel zone on the full-screen overlay
  // so atmospheric FX frame the action without obscuring the kill sprites.
  if (preserveCenterClear) {
    const cx = w * 0.5;
    const cy = h * 0.49;
    const clearR = Math.min(w, h) * 0.44;
    const cutoutCanvas = getCachedFullFrame('cutout', w, h, (cctx, cw, ch) => {
      const mCx = cw * 0.5;
      const mCy = ch * 0.49;
      const mR = Math.min(cw, ch) * 0.44;
      const cutout = cctx.createRadialGradient(mCx, mCy, mR * 0.18, mCx, mCy, mR);
      cutout.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      cutout.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
      cutout.addColorStop(1, 'rgba(0, 0, 0, 0)');
      cctx.fillStyle = cutout;
      cctx.fillRect(0, 0, cw, ch);
    });
    if (cutoutCanvas) {
      const sx = Math.max(0, Math.floor(cx - clearR));
      const sy = Math.max(0, Math.floor(cy - clearR));
      const sw = Math.min(w - sx, Math.ceil(clearR * 2 + 2));
      const sh = Math.min(h - sy, Math.ceil(clearR * 2 + 2));
      if (sw > 0 && sh > 0) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(cutoutCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
      }
    }
  }

  ctx.restore();
}

function drawTsunamiFlood(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  t: number,
  intensity: number,
  particles: Particle[]
): void {
  const sprites = getGlowSprites();
  const surge = p < 0.54 ? easeOutCubic(p / 0.54) : Math.max(0.14, 1 - easeInCubic((p - 0.54) / 0.46) * 0.86);
  const waterline = h * (1.0 - surge * 0.46);

  // Pelagic abyssal atmosphere darkening outer edges with cold teal rim (cached)
  const vigCanvas = getCachedFullFrame('vig-leviathan', w, h, (cctx, cw, ch) => {
    const vig = cctx.createRadialGradient(cw * 0.5, ch * 0.46, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.76);
    vig.addColorStop(0, 'rgba(6, 78, 102, 0.03)');
    vig.addColorStop(0.58, 'rgba(5, 42, 68, 0.34)');
    vig.addColorStop(1, 'rgba(2, 16, 30, 0.68)');
    cctx.fillStyle = vig;
    cctx.fillRect(0, 0, cw, ch);
  });
  if (vigCanvas) {
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.drawImage(vigCanvas, 0, 0);
    ctx.restore();
  }

  // Soft horizontally feathered underwater caustic shafts descending diagonally
  if (sprites?.causticShaft) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = intensity;
    for (let i = 0; i < 6; i++) {
      const bx = ((i + 0.35) / 6) * w + Math.sin(t * 0.9 + i * 1.45) * w * 0.04;
      const beamW = 58 + (i % 3) * 34;
      const beamH = h * (0.62 + (i % 2) * 0.24);
      const angle = 0.24 + Math.sin(t * 0.45 + i) * 0.04;
      ctx.save();
      ctx.translate(bx, -20);
      ctx.rotate(-angle);
      ctx.drawImage(sprites.causticShaft, -beamW * 0.5, 0, beamW, beamH);
      ctx.restore();
    }
    ctx.restore();
  }

  // Four layered asymmetric breaking ocean swells (zero per-frame array/point GC)
  const layers = [
    { offsetY: -h * 0.055, amp: h * 0.028, freq: 2.3, speed: 2.8, alpha: 0.42, top: 'rgba(14, 116, 144, 0.52)', mid: 'rgba(6, 56, 86, 0.72)', bot: 'rgba(2, 20, 38, 0.85)' },
    { offsetY: -h * 0.012, amp: h * 0.036, freq: 1.75, speed: 3.9, alpha: 0.56, top: 'rgba(20, 148, 178, 0.56)', mid: 'rgba(7, 68, 98, 0.78)', bot: 'rgba(2, 22, 42, 0.9)' },
    { offsetY: h * 0.028, amp: h * 0.03, freq: 2.6, speed: 5.0, alpha: 0.62, top: 'rgba(34, 168, 198, 0.58)', mid: 'rgba(5, 52, 78, 0.82)', bot: 'rgba(2, 16, 34, 0.94)' },
    { offsetY: h * 0.068, amp: h * 0.02, freq: 3.4, speed: 6.1, alpha: 0.58, top: 'rgba(13, 148, 136, 0.46)', mid: 'rgba(4, 38, 60, 0.86)', bot: 'rgba(1, 12, 26, 0.96)' },
  ];

  layers.forEach((layer, lIdx) => {
    for (let i = 0; i <= WAVE_STEPS; i++) {
      const rx = i / WAVE_STEPS;
      const x = rx * w;
      const baseWave = Math.sin(rx * Math.PI * layer.freq + t * layer.speed + lIdx * 1.1);
      const sharpPeak = Math.sign(baseWave) * Math.pow(Math.abs(baseWave), 0.78);
      const chop = Math.sin(rx * Math.PI * (layer.freq * 3.1) - t * layer.speed * 0.85) * 0.24;
      const micro = Math.cos(rx * Math.PI * (layer.freq * 6.2) + t * layer.speed * 1.4) * 0.09;
      const tilt = (0.5 - rx) * h * 0.08 * Math.sin(p * Math.PI);
      waveBufX[i] = x;
      waveBufY[i] = waterline + layer.offsetY + (sharpPeak + chop + micro) * layer.amp + tilt;
      waveBufCrest[i] = Math.max(0, -(sharpPeak + chop));
    }

    ctx.save();
    ctx.globalAlpha = intensity * layer.alpha;
    ctx.beginPath();
    ctx.moveTo(0, h + 20);
    for (let i = 0; i <= WAVE_STEPS; i++) ctx.lineTo(waveBufX[i], waveBufY[i]);
    ctx.lineTo(w, h + 20);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, waterline - 48, 0, h);
    grad.addColorStop(0, layer.top);
    grad.addColorStop(0.28, layer.mid);
    grad.addColorStop(1, layer.bot);
    ctx.fillStyle = grad;
    ctx.fill();

    // Directional underwater current streaks inside the wave body
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.14 * intensity})`;
    ctx.lineWidth = 1.2;
    for (let s = 0; s < 5; s++) {
      const sy = waterline + layer.offsetY + 26 + s * (h * 0.055);
      if (sy > h) continue;
      const sx = ((t * (180 + lIdx * 45 + s * 22) + s * 170) % (w + 260)) - 130;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 55, sy + Math.sin(t * 3 + s) * 5, sx + 120, sy + 2);
      ctx.stroke();
    }

    // Feathered seafoam mist sheets along breaking crests
    if (sprites?.seaMist) {
      for (let i = 1; i < WAVE_STEPS; i += 2) {
        const crestFactor = waveBufCrest[i];
        const strength = 0.22 + crestFactor * 0.68;
        const rMist = (16 + crestFactor * 28) * (lIdx === 0 ? 0.85 : 1.05);
        ctx.globalAlpha = intensity * Math.min(0.85, strength * (lIdx === 2 ? 0.88 : 0.62));
        ctx.drawImage(sprites.seaMist, waveBufX[i] - rMist, waveBufY[i] - rMist * 0.55, rMist * 2, rMist * 1.15);
      }
    }

    // Razor-fine translucent whitewater crest rim
    ctx.globalAlpha = intensity * 0.55;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.76)';
    ctx.lineWidth = lIdx === 2 ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.moveTo(waveBufX[0], waveBufY[0]);
    for (let i = 1; i <= WAVE_STEPS; i++) ctx.lineTo(waveBufX[i], waveBufY[i]);
    ctx.stroke();
    ctx.restore();
  });

  // Directional sea-spray mist & wind-whipped water streaks (no round cartoon bubbles!)
  ctx.save();
  for (const pt of particles) {
    const a = pt.alpha * intensity;
    if (pt.extra === 1 && sprites?.seaMist) {
      const r = pt.size * 2.2;
      ctx.globalAlpha = a * 0.42;
      ctx.drawImage(sprites.seaMist, pt.x - r, pt.y - r * 0.72, r * 2, r * 1.44);
    } else {
      // Fine motion-blurred water droplet streak aligned to velocity vector
      const spd = Math.hypot(pt.vx, pt.vy) || 1;
      const nx = pt.vx / spd;
      const ny = pt.vy / spd;
      const len = Math.max(4, Math.min(20, spd * 0.065));
      ctx.globalAlpha = a * 0.78;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(0.9, pt.size * 0.28);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x - nx * len, pt.y - ny * len);
      ctx.lineTo(pt.x + nx * 2, pt.y + ny * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAcidMelt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  t: number,
  intensity: number,
  particles: Particle[],
  acidDrips: AcidDrip[]
): void {
  const sprites = getGlowSprites();

  // Corrosive dark olive-charcoal atmosphere around outer rim (cached)
  const washCanvas = getCachedFullFrame('vig-wyrm', w, h, (cctx, cw, ch) => {
    const washGrad = cctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.78);
    washGrad.addColorStop(0, 'rgba(60, 92, 16, 0.02)');
    washGrad.addColorStop(0.58, 'rgba(28, 48, 10, 0.3)');
    washGrad.addColorStop(1, 'rgba(10, 20, 6, 0.68)');
    cctx.fillStyle = washGrad;
    cctx.fillRect(0, 0, cw, ch);
  });
  if (washCanvas) {
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.drawImage(washCanvas, 0, 0);
    ctx.restore();
  }

  const meltProgress = p < 0.74 ? easeOutCubic(p / 0.74) : 1 - ((p - 0.74) / 0.26) * 0.32;
  const topBand = h * (0.028 + meltProgress * 0.052);

  // Organic feathered dark corrosion seam melting downward from upper edge (no hard flat bar)
  ctx.save();
  ctx.globalAlpha = intensity * 0.92;
  const topFade = ctx.createLinearGradient(0, 0, 0, topBand * 2.1);
  topFade.addColorStop(0, 'rgba(12, 22, 6, 0.92)');
  topFade.addColorStop(0.45, 'rgba(42, 68, 12, 0.54)');
  topFade.addColorStop(1, 'rgba(63, 98, 18, 0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, w, topBand * 2.1);

  // Subtle creeping acid fume clouds along the upper edge where corrosion boils
  if (sprites?.acidFume) {
    for (let i = 0; i < 8; i++) {
      const fx = ((i + 0.5) / 8) * w + Math.sin(t * 0.9 + i * 2.1) * 26;
      const fy = topBand * (0.45 + 0.35 * Math.sin(t * 1.2 + i));
      const fr = 48 + (i % 3) * 24;
      ctx.globalAlpha = intensity * 0.36;
      ctx.drawImage(sprites.acidFume, fx - fr, fy - fr * 0.65, fr * 2, fr * 1.3);
    }
  }
  ctx.globalAlpha = intensity * 0.92;

  // Irregular sinuous corrosive venom rivulets using reusable buffers
  for (const drip of acidDrips) {
    const dx = drip.xRatio * w;
    const isOuter = drip.xRatio < 0.28 || drip.xRatio > 0.72;
    const reach =
      topBand * 0.65 +
      (drip.baseLen + drip.maxLen * meltProgress * (0.86 + 0.14 * Math.sin(t * drip.speed + drip.phase))) * h;
    const halfTop = Math.max(4.5, drip.bulb * 0.95);

    for (let s = 0; s <= ACID_SEGS; s++) {
      const u = s / ACID_SEGS;
      const y = Math.max(0, u * reach);
      const wobble =
        Math.sin(u * 9.5 + drip.phase * 1.7 + t * 1.15) * (isOuter ? 4.2 : 2.6) * u +
        Math.cos(u * 17 - drip.phase) * 1.1 * u;
      const taper =
        u < 0.76
          ? Math.pow(1 - u * 0.82, 1.35)
          : u < 0.92
            ? 0.24 + Math.sin(((u - 0.76) / 0.16) * Math.PI) * 0.18
            : Math.max(0.02, (1 - u) * 2.8);
      const hw = halfTop * taper;
      acidLeftX[s] = dx + wobble - hw;
      acidLeftY[s] = y;
      acidRightX[s] = dx + wobble + hw;
      acidRightY[s] = y;
    }

    // Soft burnt halo diffusing outward into the dark surface
    ctx.save();
    ctx.globalAlpha = intensity * 0.44;
    ctx.fillStyle = 'rgba(10, 20, 4, 0.75)';
    ctx.beginPath();
    ctx.moveTo(acidLeftX[0] - 5, 0);
    for (let s = 1; s <= ACID_SEGS; s++) ctx.lineTo(acidLeftX[s] - 4 * (1 - (s / ACID_SEGS) * 0.5), acidLeftY[s]);
    for (let s = ACID_SEGS; s >= 0; s--) ctx.lineTo(acidRightX[s] + 4 * (1 - (s / ACID_SEGS) * 0.5), acidRightY[s]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Organic venom body
    const rivGrad = ctx.createLinearGradient(dx, 0, dx, reach);
    rivGrad.addColorStop(0, 'rgba(28, 48, 8, 0.88)');
    rivGrad.addColorStop(0.32, 'rgba(63, 98, 18, 0.82)');
    rivGrad.addColorStop(0.76, 'rgba(132, 204, 22, 0.78)');
    rivGrad.addColorStop(1, 'rgba(217, 249, 157, 0.88)');
    ctx.fillStyle = rivGrad;
    ctx.beginPath();
    ctx.moveTo(acidLeftX[0], 0);
    for (let s = 1; s <= ACID_SEGS; s++) ctx.lineTo(acidLeftX[s], acidLeftY[s]);
    for (let s = ACID_SEGS; s >= 0; s--) ctx.lineTo(acidRightX[s], acidRightY[s]);
    ctx.closePath();
    ctx.fill();

    // Soft acid vapor glow near the dripping tip
    if (sprites?.acidFume && isOuter) {
      const tipX = acidLeftX[ACID_SEGS];
      const tipY = acidLeftY[ACID_SEGS];
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = intensity * 0.28;
      ctx.drawImage(sprites.acidFume, tipX - 18, tipY - 18, 36, 36);
      ctx.restore();
    }

    // Detached falling venomous micro-streak along outer columns (gradient-free fast tapered drop)
    if (isOuter) {
      const dropPhase = (t * drip.speed * 0.62 + drip.phase) % 1;
      const tipX = (acidLeftX[ACID_SEGS] + acidRightX[ACID_SEGS]) * 0.5;
      const dropY = reach + dropPhase * h * 0.24;
      if (dropY < h) {
        const dropAlpha = 1 - dropPhase;
        ctx.fillStyle = `rgba(163, 230, 53, ${dropAlpha * 0.72})`;
        ctx.beginPath();
        ctx.moveTo(tipX, dropY - 12);
        ctx.quadraticCurveTo(tipX + 2.2, dropY, tipX, dropY + 2.6);
        ctx.quadraticCurveTo(tipX - 2.2, dropY, tipX, dropY - 12);
        ctx.fill();
        ctx.fillStyle = `rgba(236, 252, 203, ${dropAlpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(tipX, dropY + 0.6, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // Organic simmering corrosive basin rising softly from the bottom edge (no hard outline stroke)
  const poolH = h * (0.06 + meltProgress * 0.11);
  const botGrad = ctx.createLinearGradient(0, h - poolH * 1.4, 0, h);
  botGrad.addColorStop(0, 'rgba(101, 163, 13, 0)');
  botGrad.addColorStop(0.32, `rgba(77, 124, 15, ${0.32 * intensity})`);
  botGrad.addColorStop(0.68, `rgba(38, 62, 10, ${0.78 * intensity})`);
  botGrad.addColorStop(1, `rgba(10, 20, 4, ${0.95 * intensity})`);
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, h - poolH * 1.4, w, poolH * 1.4);

  // Soft undulating glowing vapor hugging the simmering bottom pool
  if (sprites?.acidFume) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 12; i++) {
      const rx = (i + 0.3 + Math.sin(t * 0.8 + i) * 0.15) / 12;
      const vx = rx * w;
      const vy = h - poolH * (0.55 + 0.35 * Math.sin(t * 1.6 + i * 1.9));
      const vr = 54 + (i % 3) * 26;
      ctx.globalAlpha = intensity * (0.24 + 0.12 * Math.sin(t * 2.2 + i));
      ctx.drawImage(sprites.acidFume, vx - vr, vy - vr * 0.6, vr * 2, vr * 1.2);
    }
    ctx.restore();
  }

  // Translucent drifting sulfur-acid vapor plumes framing outer sides only
  const fumeSprite = sprites?.acidFume;
  ctx.save();
  for (const pt of particles) {
    ctx.globalAlpha = pt.alpha * intensity * 0.56;
    if (fumeSprite) {
      const rx = pt.size * 2.1;
      const ry = pt.size * 2.9;
      ctx.drawImage(fumeSprite, pt.x - rx, pt.y - ry, rx * 2, ry * 2);
    }
  }
  ctx.restore();
}

function drawToothedGear(
  ctx: CanvasRenderingContext2D,
  radius: number,
  teeth: number,
  strokeStyle: string,
  fillStyle: string
): void {
  const innerR = radius * 0.84;
  const outerR = radius * 1.06;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const base = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    ctx.lineTo(Math.cos(base) * innerR, Math.sin(base) * innerR);
    ctx.lineTo(Math.cos(base + step * 0.18) * outerR, Math.sin(base + step * 0.18) * outerR);
    ctx.lineTo(Math.cos(base + step * 0.46) * outerR, Math.sin(base + step * 0.46) * outerR);
    ctx.lineTo(Math.cos(base + step * 0.64) * innerR, Math.sin(base + step * 0.64) * innerR);
  }
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(0.9, radius * 0.08);
  ctx.stroke();

  // Inner machined cutout ring
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.46, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSandstormDust(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  t: number,
  intensity: number,
  particles: Particle[]
): void {
  const sprites = getGlowSprites();

  // Warm atmospheric twilight desert haze framing perimeter (cached)
  const stormCanvas = getCachedFullFrame('vig-scarab', w, h, (cctx, cw, ch) => {
    const stormGrad = cctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.2, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.78);
    stormGrad.addColorStop(0, 'rgba(180, 128, 48, 0.02)');
    stormGrad.addColorStop(0.56, 'rgba(161, 98, 7, 0.24)');
    stormGrad.addColorStop(1, 'rgba(68, 38, 10, 0.58)');
    cctx.fillStyle = stormGrad;
    cctx.fillRect(0, 0, cw, ch);
  });
  if (stormCanvas) {
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.drawImage(stormCanvas, 0, 0);
    ctx.restore();
  }

  // Crisp engraved brushed-gold astrolabe rings with precision degree ticks
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(t * 0.42);
  ctx.globalAlpha = 0.24 * intensity;
  const r = Math.min(w, h) * 0.44;
  ctx.strokeStyle = '#e5be58';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.91, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    const r0 = major ? r * 0.87 : r * 0.91;
    ctx.lineWidth = major ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();

  // Layered volumetric sand-haze sheets sweeping horizontally along top & bottom margins
  if (sprites?.sandPlume) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const isTop = i < 2;
      const laneY = isTop ? h * (0.08 + i * 0.1) : h * (0.78 + (i - 2) * 0.12);
      const y = laneY + Math.sin(t * 2.1 + i * 1.6) * 8;
      const x = ((t * (260 + i * 48) + i * 270) % (w + 460)) - 230;
      const rx = Math.max(w, h) * 0.28;
      const ry = Math.max(48, h * 0.09);
      ctx.globalAlpha = intensity * (0.48 + (i % 2) * 0.16);
      ctx.drawImage(sprites.sandPlume, x - rx, y - ry, rx * 2, ry * 2);
    }
    ctx.restore();
  }

  // Beveled clockwork gears & sharp wind-sheared desert grit streaks
  for (const pt of particles) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    if (pt.extra === 1) {
      ctx.globalAlpha = pt.alpha * intensity * 0.62;
      drawToothedGear(ctx, pt.size, 8, 'rgba(253, 230, 138, 0.78)', 'rgba(120, 82, 24, 0.28)');
    } else if (pt.extra === 2) {
      const len = Math.max(12, pt.size * 4.5);
      ctx.lineCap = 'round';
      ctx.globalAlpha = pt.alpha * intensity * 0.34;
      ctx.strokeStyle = 'rgba(217, 166, 62, 0.85)';
      ctx.lineWidth = Math.max(0.8, pt.size * 0.24);
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.globalAlpha = pt.alpha * intensity * 0.84;
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.94)';
      ctx.lineWidth = Math.max(0.7, pt.size * 0.16);
      ctx.beginPath();
      ctx.moveTo(-len * 0.35, 0);
      ctx.lineTo(len * 0.65, 0);
      ctx.stroke();
    } else if (sprites?.sandPlume) {
      ctx.globalAlpha = pt.alpha * intensity * 0.45;
      const rx = pt.size * 1.9;
      const ry = pt.size * 0.75;
      ctx.drawImage(sprites.sandPlume, -rx, -ry, rx * 2, ry * 2);
    }
    ctx.restore();
  }

  if (p > 0.62 && p < 0.84) {
    const beamPulse = Math.sin(((p - 0.62) / 0.22) * Math.PI);
    ctx.fillStyle = `rgba(254, 240, 138, ${0.075 * beamPulse * intensity})`;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawFlameTongue(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  width: number,
  height: number,
  sway: number,
  alpha: number,
  flameSprite: HTMLCanvasElement
): void {
  const hSafe = Math.max(16, height);
  ctx.save();
  ctx.translate(bx, by);
  ctx.transform(1, 0, -sway / hSafe, 1, 0, 0);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(flameSprite, -width * 0.56, -height, width * 1.12, height);
  ctx.restore();
}

function drawInfernoFire(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  t: number,
  intensity: number,
  particles: Particle[]
): void {
  const sprites = getGlowSprites();

  // Deep volcanic smoky heat frame around perimeter (cached)
  const bgCanvas = getCachedFullFrame('vig-phoenix', w, h, (cctx, cw, ch) => {
    const bg = cctx.createRadialGradient(cw * 0.5, ch * 0.46, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.78);
    bg.addColorStop(0, 'rgba(234, 88, 12, 0.02)');
    bg.addColorStop(0.58, 'rgba(154, 52, 18, 0.28)');
    bg.addColorStop(1, 'rgba(38, 8, 6, 0.68)');
    cctx.fillStyle = bg;
    cctx.fillRect(0, 0, cw, ch);
  });
  if (bgCanvas) {
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.drawImage(bgCanvas, 0, 0);
    ctx.restore();
  }

  // Subtle dark ash smoke curls at outer corners behind the flames
  if (sprites?.ashSmoke) {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? 0 : 1;
      const sx = side === 0 ? w * (0.04 + (i % 3) * 0.08) : w * (0.96 - (i % 3) * 0.08);
      const sy = h * (0.28 + ((i * 0.23 + t * 0.09) % 0.62));
      const r = Math.max(w, h) * 0.13;
      ctx.globalAlpha = intensity * 0.5;
      ctx.drawImage(sprites.ashSmoke, sx - r, sy - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // Irregular layered organic fire plumes along bottom & flanks
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Soft wide incandescent heat haze grounding the fire bed so flames melt together seamlessly
  if (sprites) {
    for (let i = 0; i < 10; i++) {
      const gx = ((i + 0.5) / 10) * w + Math.sin(t * 2.2 + i) * 18;
      const gy = h * (0.94 + Math.cos(t * 2.8 + i * 1.3) * 0.03);
      const gr = Math.max(w, h) * 0.14;
      ctx.globalAlpha = intensity * 0.34;
      ctx.drawImage(sprites.emberOrange, gx - gr, gy - gr * 0.72, gr * 2, gr * 1.44);
    }

    const baseCount = 15;
    for (let i = 0; i < baseCount; i++) {
      const jitter = Math.sin(i * 4.71 + 0.8) * 0.35;
      const rx = (i + 0.5 + jitter) / baseCount;
      const edgeBias = Math.pow(Math.abs(rx - 0.5) * 2, 1.55);
      const flicker = 0.68 + 0.32 * Math.sin(t * (7.4 + (i % 4) * 1.8) + i * 2.3);
      const flameH = h * (0.09 + 0.13 * Math.sin(p * Math.PI) + edgeBias * 0.32) * flicker * (0.72 + (i % 3) * 0.24);
      const flameW = (w / baseCount) * (1.75 + (i % 3) * 0.55 + edgeBias * 0.45);
      const sway = Math.sin(t * 6.4 + i * 1.9) * (20 + edgeBias * 18) + Math.cos(t * 3.1 + i) * 12;
      drawFlameTongue(ctx, rx * w, h + 16, flameW, flameH, sway, intensity * (0.48 + edgeBias * 0.24), sprites.flameTongue);
    }

    // Side climbing irregular fire wisps framing left and right flanks
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const bx = side < 0 ? w * (0.01 + k * 0.034) : w * (0.99 - k * 0.034);
        const fh = h * (0.28 + ((k * 17) % 10) * 0.025) * (0.78 + 0.22 * Math.sin(t * 9.2 + k * 2.7 + side));
        const fw = Math.max(36, w * (0.075 + (k % 2) * 0.028));
        const sway = -side * (20 + Math.sin(t * 8.1 + k * 1.4) * 22);
        drawFlameTongue(ctx, bx, h + 14, fw, fh, sway, intensity * 0.56, sprites.flameTongue);
      }
    }
  }

  // Controlled bottom molten glow bed
  const floorFire = ctx.createLinearGradient(0, h, 0, h * 0.72);
  floorFire.addColorStop(0, `rgba(254, 240, 138, ${0.38 * intensity})`);
  floorFire.addColorStop(0.36, `rgba(249, 115, 22, ${0.26 * intensity})`);
  floorFire.addColorStop(1, 'rgba(153, 27, 27, 0)');
  ctx.fillStyle = floorFire;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  // Brief solar climax flare
  if (p > 0.54) {
    const flare = Math.sin(Math.min(1, (p - 0.54) / 0.42) * Math.PI);
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, Math.max(w, h) * (0.36 + flare * 0.34));
    rad.addColorStop(0, `rgba(255, 251, 235, ${0.32 * flare * intensity})`);
    rad.addColorStop(0.4, `rgba(251, 146, 60, ${0.18 * flare * intensity})`);
    rad.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  }

  // Tapered incandescent spark trails (fast two-stroke sparks, zero per-particle gradient allocs)
  ctx.lineCap = 'round';
  for (const pt of particles) {
    const spd = Math.hypot(pt.vx, pt.vy) || 1;
    const nx = pt.vx / spd;
    const ny = pt.vy / spd;
    const tailLen = Math.max(10, Math.min(34, spd * 0.11));
    const tx = pt.x - nx * tailLen;
    const ty = pt.y - ny * tailLen;
    const hx = pt.x + nx * 2;
    const hy = pt.y + ny * 2;
    const isRed = pt.color === '#ef4444';

    ctx.strokeStyle = isRed ? '#ef4444' : '#fb923c';
    ctx.lineWidth = Math.max(2.2, pt.size * 0.75);
    ctx.globalAlpha = pt.alpha * intensity * 0.34;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = isRed ? '#fed7aa' : '#fffbeb';
    ctx.lineWidth = Math.max(0.9, pt.size * 0.28);
    ctx.globalAlpha = pt.alpha * intensity * 0.96;
    ctx.beginPath();
    ctx.moveTo(pt.x - nx * tailLen * 0.55, pt.y - ny * tailLen * 0.55);
    ctx.lineTo(hx, hy);
    ctx.stroke();
  }
  ctx.restore();
}

function generateFractalBolt(x1: number, y1: number, x2: number, y2: number, seed: number): BoltSegment[] {
  let pts: Array<{ x: number; y: number }> = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
  let amp = Math.hypot(x2 - x1, y2 - y1) * 0.14;
  for (let pass = 0; pass < 3; pass++) {
    const next: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const jitter = Math.sin(seed * 19.3 + pass * 11.7 + i * 7.1) * amp;
      next.push(a, { x: mx - (dy / len) * jitter, y: my + (dx / len) * jitter });
    }
    next.push(pts[pts.length - 1]);
    pts = next;
    amp *= 0.52;
  }
  const segs: BoltSegment[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segs.push({
      x1: pts[i].x,
      y1: pts[i].y,
      x2: pts[i + 1].x,
      y2: pts[i + 1].y,
      alpha: 0.96 - (i / pts.length) * 0.18,
      width: Math.max(1.2, 3.6 - (i / pts.length) * 1.8),
    });
  }
  return segs;
}

function drawSeismicLightning(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  t: number,
  intensity: number,
  particles: Particle[]
): void {
  const sprites = getGlowSprites();

  // Ionized storm-indigo vignette framing perimeter (cached)
  const vigCanvas = getCachedFullFrame('vig-oni', w, h, (cctx, cw, ch) => {
    const vig = cctx.createRadialGradient(cw * 0.5, ch * 0.48, Math.min(cw, ch) * 0.16, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.74);
    vig.addColorStop(0, 'rgba(68, 22, 118, 0.06)');
    vig.addColorStop(0.58, 'rgba(26, 12, 48, 0.46)');
    vig.addColorStop(1, 'rgba(8, 4, 18, 0.8)');
    cctx.fillStyle = vig;
    cctx.fillRect(0, 0, cw, ch);
  });
  if (vigCanvas) {
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.drawImage(vigCanvas, 0, 0);
    ctx.restore();
  }

  // Impact slam: fractured basalt fissure cracks with glowing ionized violet core + dust shockwave ring
  if (p >= 0.4 && p <= 0.76) {
    const slam = Math.pow(Math.sin(((p - 0.4) / 0.36) * Math.PI), 0.7);
    const cx = w * 0.5;
    const cy = h * 0.54;

    ctx.fillStyle = `rgba(216, 180, 254, ${0.18 * slam * intensity})`;
    ctx.fillRect(0, 0, w, h);

    // Expanding shockwave halo ring
    ctx.save();
    ctx.strokeStyle = `rgba(216, 180, 254, ${0.42 * (1 - Math.max(0, (p - 0.44) / 0.3)) * intensity})`;
    ctx.lineWidth = Math.max(2, slam * 8);
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(w, h) * (0.12 + (p - 0.4) * 1.15), Math.max(w, h) * (0.06 + (p - 0.4) * 0.6), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Deep-etched basalt cracks radiating from impact
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.16;
      const len = Math.max(w, h) * (0.28 + (i % 3) * 0.08) * slam;
      const segs = generateFractalBolt(
        cx + Math.cos(a) * 34,
        cy + Math.sin(a) * 34,
        cx + Math.cos(a) * (34 + len),
        cy + Math.sin(a) * (34 + len),
        101 + i * 29
      );
      ctx.strokeStyle = `rgba(12, 4, 24, ${0.85 * slam * intensity})`;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      segs.forEach((s, idx) => (idx === 0 ? ctx.moveTo(s.x1, s.y1) : ctx.lineTo(s.x2, s.y2)));
      ctx.stroke();

      ctx.strokeStyle = `rgba(192, 132, 252, ${0.78 * slam * intensity})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Midpoint-displaced fractal thunderbolts framing left/right sides
  const seed = Math.floor(t * 11);
  const bolts = [
    { sx: w * (0.11 + (seed % 3) * 0.045), sy: 0, ex: w * 0.24, ey: h * 0.78 },
    { sx: w * (0.88 - (seed % 3) * 0.045), sy: 0, ex: w * 0.76, ey: h * 0.84 },
    { sx: w * 0.22, sy: h * 0.22, ex: w * 0.04, ey: h * 0.66 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  bolts.forEach((b, idx) => {
    const segs = generateFractalBolt(b.sx, b.sy, b.ex, b.ey, seed * 7 + idx * 19);
    ctx.strokeStyle = `rgba(147, 51, 234, ${0.42 * intensity})`;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    segs.forEach((s, i) => (i === 0 ? ctx.moveTo(s.x1, s.y1) : ctx.lineTo(s.x2, s.y2)));
    ctx.stroke();

    ctx.strokeStyle = `rgba(216, 180, 254, ${0.68 * intensity})`;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * intensity})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Jagged secondary branch arcs
    segs.forEach((s, i) => {
      if (i % 3 === 1) {
        const dir = i % 2 === 0 ? 1 : -1;
        const fork = generateFractalBolt(s.x1, s.y1, s.x1 + dir * 48, s.y1 + 54, seed + i * 13);
        ctx.strokeStyle = `rgba(216, 180, 254, ${0.58 * intensity})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        fork.forEach((f, fi) => (fi === 0 ? ctx.moveTo(f.x1, f.y1) : ctx.lineTo(f.x2, f.y2)));
        ctx.stroke();
      }
    });
  });
  ctx.restore();

  // Sharp irregular faceted basalt splinters & ionized violet sparks
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha * intensity * 0.88;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    if (pt.extra === 1) {
      const s = pt.size;
      ctx.beginPath();
      ctx.moveTo(-s * 1.1, -s * 0.3);
      ctx.lineTo(-s * 0.2, -s * 0.9);
      ctx.lineTo(s * 0.95, -s * 0.4);
      ctx.lineTo(s * 0.65, s * 0.72);
      ctx.lineTo(-s * 0.7, s * 0.6);
      ctx.closePath();
      ctx.fillStyle = '#1f1635';
      ctx.fill();
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.75)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    } else if (sprites?.violetSpark) {
      const rSpark = pt.size * 1.7;
      ctx.drawImage(sprites.violetSpark, -rSpark, -rSpark, rSpark * 2, rSpark * 2);
    }
    ctx.restore();
  }
}

function drawCosmicSingularity(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  t: number,
  intensity: number,
  particles: Particle[]
): void {
  const cx = w * 0.5;
  const cy = h * 0.52;
  const maxR = Math.hypot(w, h) * 0.66;

  // Deep cosmic amethyst gravity well framing viewport (cached)
  const fieldCanvas = getCachedFullFrame('vig-golem', w, h, (cctx, cw, ch) => {
    const fcx = cw * 0.5;
    const fcy = ch * 0.52;
    const fmaxR = Math.hypot(cw, ch) * 0.66;
    const field = cctx.createRadialGradient(fcx, fcy, Math.min(cw, ch) * 0.16, fcx, fcy, fmaxR);
    field.addColorStop(0, 'rgba(233, 213, 255, 0.03)');
    field.addColorStop(0.38, 'rgba(126, 34, 206, 0.26)');
    field.addColorStop(0.72, 'rgba(46, 16, 101, 0.46)');
    field.addColorStop(1, 'rgba(8, 4, 22, 0.74)');
    cctx.fillStyle = field;
    cctx.fillRect(0, 0, cw, ch);
  });
  if (fieldCanvas) {
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.drawImage(fieldCanvas, 0, 0);
    ctx.restore();
  }

  // Chromatic gravitational lensing ellipses (thin crisp cyan + violet offset rings)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const phase = (t * 0.78 + i * 0.25) % 1;
    const ringR = p < 0.6 ? maxR * (1 - phase) : maxR * phase;
    const rot = t * 0.52 + i * 0.65;
    const alpha = (1 - phase) * 0.52 * intensity;

    ctx.strokeStyle = `rgba(103, 232, 249, ${alpha * 0.65})`;
    ctx.lineWidth = Math.max(1, (1 - phase) * 2.4);
    ctx.beginPath();
    ctx.ellipse(2, -1, ringR * 1.01, ringR * 0.56, rot, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(216, 180, 254, ${alpha})`;
    ctx.lineWidth = Math.max(1.2, (1 - phase) * 3.8);
    ctx.beginPath();
    ctx.ellipse(0, 0, ringR, ringR * 0.55, rot, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Dual-faceted 3D amethyst crystal shards (light facet + dark shadow facet + white razor glint)
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha * intensity;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    const s = pt.size;

    // Shadowed right facet
    ctx.fillStyle = '#581c87';
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.45);
    ctx.lineTo(s * 0.62, -s * 0.12);
    ctx.lineTo(0, s * 1.15);
    ctx.closePath();
    ctx.fill();

    // Lit left specular facet
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.45);
    ctx.lineTo(0, s * 1.15);
    ctx.lineTo(-s * 0.62, -s * 0.12);
    ctx.closePath();
    ctx.fill();

    // Razor edge highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.45);
    ctx.lineTo(s * 0.62, -s * 0.12);
    ctx.lineTo(0, s * 1.15);
    ctx.lineTo(-s * 0.62, -s * 0.12);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

function isLowTierOrMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const mobile = window.innerWidth <= 720;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  const mem = typeof navigator !== 'undefined' ? ((navigator as unknown as { deviceMemory?: number }).deviceMemory || 8) : 8;
  return mobile || cores <= 4 || mem <= 4;
}

function seedParticlesForGuardian(guardianId: GuardianId, w: number, h: number): Particle[] {
  const list: Particle[] = [];
  const lowTier = isLowTierOrMobileDevice();
  const baseCount = guardianId === 'chrono-scarab' ? 42 : guardianId === 'solar-phoenix' ? 44 : 38;
  const count = lowTier ? Math.max(18, Math.round(baseCount * 0.56)) : baseCount;
  for (let i = 0; i < count; i++) {
    if (guardianId === 'void-leviathan') {
      const isMist = i % 3 === 0;
      list.push({
        x: Math.random() * w,
        y: h * (0.48 + Math.random() * 0.52),
        vx: (Math.random() - 0.25) * 140,
        vy: -(95 + Math.random() * 190),
        size: isMist ? 10 + Math.random() * 16 : 3 + Math.random() * 6,
        rot: 0,
        vRot: 0,
        life: Math.random(),
        alpha: isMist ? 0.34 + Math.random() * 0.24 : 0.58 + Math.random() * 0.34,
        color: Math.random() > 0.35 ? 'rgba(224,242,254,0.78)' : 'rgba(125,211,252,0.72)',
        extra: isMist ? 1 : 0,
      });
    } else if (guardianId === 'venomous-wyrm') {
      const edgeX = i % 2 === 0 ? w * (0.04 + Math.random() * 0.24) : w * (0.72 + Math.random() * 0.24);
      list.push({
        x: edgeX,
        y: h * (0.52 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 26,
        vy: -(34 + Math.random() * 72),
        size: 10 + Math.random() * 18,
        rot: 0,
        vRot: 0,
        life: Math.random(),
        alpha: 0.28 + Math.random() * 0.3,
        color: Math.random() > 0.45 ? '#a3e635' : '#4d7c0f',
      });
    } else if (guardianId === 'chrono-scarab') {
      const r = Math.random();
      const kind = r < 0.2 ? 1 : r < 0.72 ? 2 : 0; // 1=beveled gear, 2=sheared grit streak, 0=sand plume
      const yBand = kind === 0 ? (i % 2 === 0 ? h * (0.06 + Math.random() * 0.2) : h * (0.74 + Math.random() * 0.2)) : Math.random() * h;
      list.push({
        x: Math.random() * w,
        y: yBand,
        vx: kind === 2 ? 420 + Math.random() * 360 : 150 + Math.random() * 190,
        vy: (Math.random() - 0.5) * 34,
        size: kind === 1 ? 10 + Math.random() * 14 : kind === 2 ? 3 + Math.random() * 6 : 12 + Math.random() * 20,
        rot: Math.random() * Math.PI * 2,
        vRot: kind === 1 ? (Math.random() > 0.5 ? 2.1 : -2.1) : 0,
        life: Math.random(),
        alpha: kind === 0 ? 0.22 + Math.random() * 0.16 : 0.54 + Math.random() * 0.3,
        color: kind === 0 ? '#d9a63e' : '#fef08a',
        extra: kind,
      });
    } else if (guardianId === 'solar-phoenix') {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 90,
        vy: -(180 + Math.random() * 280),
        size: 2.2 + Math.random() * 6.2,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 3,
        life: Math.random(),
        alpha: 0.65 + Math.random() * 0.35,
        color: ['#fef08a', '#fb923c', '#ef4444', '#ffffff'][i % 4],
      });
    } else if (guardianId === 'shadow-oni') {
      const isRock = i % 3 === 0;
      list.push({
        x: w * (0.2 + Math.random() * 0.6),
        y: h * (0.35 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 340,
        vy: -(80 + Math.random() * 240),
        size: isRock ? 4.5 + Math.random() * 9 : 2.5 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 8,
        life: Math.random(),
        alpha: 0.82 + Math.random() * 0.18,
        color: isRock ? '#581c87' : '#e9d5ff',
        extra: isRock ? 1 : 0,
      });
    } else {
      // astral-golem faceted crystal shards
      const a = Math.random() * Math.PI * 2;
      const spd = 95 + Math.random() * 270;
      list.push({
        x: w * 0.5 + Math.cos(a) * (24 + Math.random() * Math.min(w, h) * 0.35),
        y: h * 0.52 + Math.sin(a) * (24 + Math.random() * Math.min(w, h) * 0.35),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + Math.random() * 13,
        rot: a,
        vRot: (Math.random() - 0.5) * 5,
        life: Math.random(),
        alpha: 0.76 + Math.random() * 0.24,
        color: i % 2 === 0 ? '#c084fc' : '#f3e8ff',
      });
    }
  }
  return list;
}

function createAcidDrips(): AcidDrip[] {
  const drips: AcidDrip[] = [];
  const count = 13;
  for (let i = 0; i < count; i++) {
    const xRatio = (i + 0.5) / count + (Math.random() - 0.5) * 0.03;
    // Keep center column drips short so they frame the upper bezel without obscuring the fighters
    const isCenterLane = xRatio >= 0.26 && xRatio <= 0.74;
    drips.push({
      xRatio,
      width: isCenterLane ? 0.022 + Math.random() * 0.018 : 0.028 + Math.random() * 0.028,
      baseLen: isCenterLane ? 0.02 + Math.random() * 0.03 : 0.05 + Math.random() * 0.06,
      maxLen: isCenterLane ? 0.055 + Math.random() * 0.075 : 0.22 + Math.random() * 0.24,
      speed: 1.5 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      bulb: isCenterLane ? 4.2 + Math.random() * 4.5 : 5.5 + Math.random() * 7.5,
    });
  }
  return drips;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

/**
 * Full-viewport fixed <canvas> controller mounted once in GameScreen.
 */
export class FatalityScreenFx {
  public readonly el: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private rafId: number | null = null;
  private active = false;
  private paused = false;
  private pausedAtTs = 0;
  private guardianId: GuardianId = 'shadow-oni';
  private startTs = 0;
  private durationMs = 1900;
  private reduced = false;
  private particles: Particle[] = [];
  private acidDrips: AcidDrip[] = [];
  private lastTs = 0;
  private emaFrameMs = 16.6;
  private qualityDropped = false;

  constructor() {
    this.el = document.createElement('canvas');
    this.el.className = 'fatality-screen-fx';
    this.el.setAttribute('aria-hidden', 'true');
    this.ctx = this.el.getContext('2d');
  }

  public start(guardianId: GuardianId, durationMs: number, reduced: boolean): void {
    this.stop();
    this.guardianId = guardianId;
    this.durationMs = Math.min(2000, Math.max(650, durationMs));
    this.reduced = reduced;
    this.active = true;
    this.paused = false;
    this.pausedAtTs = 0;
    this.startTs = performance.now();
    this.lastTs = this.startTs;
    this.emaFrameMs = 16.6;
    this.qualityDropped = false;
    this.resize();
    this.particles = seedParticlesForGuardian(guardianId, this.el.width, this.el.height);
    this.acidDrips = createAcidDrips();
    this.el.classList.add('active');
    this.tick(this.startTs);
  }

  public pause(): void {
    if (!this.active || this.paused) return;
    this.paused = true;
    this.pausedAtTs = performance.now();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume(): void {
    if (!this.active || !this.paused) return;
    const now = performance.now();
    if (this.pausedAtTs > 0) {
      const pauseDelta = now - this.pausedAtTs;
      this.startTs += pauseDelta;
      this.lastTs = now;
    }
    this.paused = false;
    this.pausedAtTs = 0;
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  public stop(): void {
    this.active = false;
    this.paused = false;
    this.pausedAtTs = 0;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.el.classList.remove('active');
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.el.width, this.el.height);
    }
  }

  public destroy(): void {
    this.stop();
    this.el.remove();
  }

  private resize(): void {
    const dpr = 1;
    const w = Math.max(320, Math.round(window.innerWidth * dpr));
    const h = Math.max(320, Math.round(window.innerHeight * dpr));
    if (this.el.width !== w || this.el.height !== h) {
      this.el.width = w;
      this.el.height = h;
    }
  }

  private tick = (now: number): void => {
    if (!this.active || this.paused || !this.ctx) return;
    const elapsed = now - this.startTs;
    const progress = elapsed / this.durationMs;
    if (progress >= 1.05) {
      this.stop();
      return;
    }

    const rawDeltaMs = Math.max(1, now - this.lastTs);
    this.emaFrameMs = this.emaFrameMs * 0.85 + Math.min(100, rawDeltaMs) * 0.15;
    if (!this.qualityDropped && this.emaFrameMs > 28 && this.particles.length > 14) {
      this.qualityDropped = true;
      this.particles = this.particles.slice(0, Math.max(12, Math.floor(this.particles.length * 0.55)));
    }
    const dt = Math.min(0.05, Math.max(0.008, rawDeltaMs / 1000));
    this.lastTs = now;
    const w = this.el.width;
    const h = this.el.height;

    this.stepParticles(dt, w, h);
    this.ctx.clearRect(0, 0, w, h);
    renderElementalTakeover(
      this.ctx,
      w,
      h,
      this.guardianId,
      Math.min(1, progress),
      elapsed / 1000,
      this.reduced,
      this.particles,
      this.acidDrips,
      true
    );

    this.rafId = requestAnimationFrame(this.tick);
  };

  private stepParticles(dt: number, w: number, h: number): void {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
      if (this.guardianId === 'void-leviathan' || this.guardianId === 'venomous-wyrm' || this.guardianId === 'solar-phoenix') {
        if (pt.y < -48) {
          pt.y = h + 24;
          pt.x =
            this.guardianId === 'venomous-wyrm'
              ? Math.random() > 0.5
                ? w * (0.04 + Math.random() * 0.24)
                : w * (0.72 + Math.random() * 0.24)
              : Math.random() * w;
        }
      } else if (this.guardianId === 'chrono-scarab') {
        if (pt.x > w + 90) {
          pt.x = -90;
          pt.y = Math.random() * h;
        }
      } else if (this.guardianId === 'shadow-oni') {
        pt.vy += 420 * dt;
        if (pt.y > h + 40) {
          pt.y = h * 0.45;
          pt.x = w * (0.2 + Math.random() * 0.6);
          pt.vy = -(160 + Math.random() * 200);
        }
      } else {
        if (pt.x < -60 || pt.x > w + 60 || pt.y < -60 || pt.y > h + 60) {
          pt.x = w * 0.5;
          pt.y = h * 0.52;
        }
      }
    }
  }
}

export function warmFatalityScreenFx(guardianIds?: GuardianId[]): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  getGlowSprites();
  const w = Math.max(320, Math.round(window.innerWidth));
  const h = Math.max(320, Math.round(window.innerHeight));
  getCachedFullFrame('cutout', w, h, (cctx, cw, ch) => {
    const cx = cw * 0.5;
    const cy = ch * 0.49;
    const clearR = Math.min(cw, ch) * 0.44;
    const cutout = cctx.createRadialGradient(cx, cy, clearR * 0.18, cx, cy, clearR);
    cutout.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    cutout.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    cutout.addColorStop(1, 'rgba(0, 0, 0, 0)');
    cctx.fillStyle = cutout;
    cctx.fillRect(0, 0, cw, ch);
  });

  const ids = guardianIds ? [...new Set(guardianIds)] : [];
  const warmOne = (gid: GuardianId, idx: number) => {
    window.setTimeout(() => {
      if (gid === 'void-leviathan') {
        getCachedFullFrame('vig-leviathan', w, h, (cctx, cw, ch) => {
          const vig = cctx.createRadialGradient(cw * 0.5, ch * 0.46, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.76);
          vig.addColorStop(0, 'rgba(6, 78, 102, 0.03)');
          vig.addColorStop(0.58, 'rgba(5, 42, 68, 0.34)');
          vig.addColorStop(1, 'rgba(2, 16, 30, 0.68)');
          cctx.fillStyle = vig;
          cctx.fillRect(0, 0, cw, ch);
        });
      } else if (gid === 'venomous-wyrm') {
        getCachedFullFrame('vig-wyrm', w, h, (cctx, cw, ch) => {
          const washGrad = cctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.78);
          washGrad.addColorStop(0, 'rgba(60, 92, 16, 0.02)');
          washGrad.addColorStop(0.58, 'rgba(28, 48, 10, 0.3)');
          washGrad.addColorStop(1, 'rgba(10, 20, 6, 0.68)');
          cctx.fillStyle = washGrad;
          cctx.fillRect(0, 0, cw, ch);
        });
      } else if (gid === 'chrono-scarab') {
        getCachedFullFrame('vig-scarab', w, h, (cctx, cw, ch) => {
          const haze = cctx.createRadialGradient(cw * 0.5, ch * 0.48, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.8);
          haze.addColorStop(0, 'rgba(146, 102, 42, 0.04)');
          haze.addColorStop(0.56, 'rgba(84, 52, 18, 0.28)');
          haze.addColorStop(1, 'rgba(30, 18, 8, 0.66)');
          cctx.fillStyle = haze;
          cctx.fillRect(0, 0, cw, ch);
        });
      } else if (gid === 'solar-phoenix') {
        getCachedFullFrame('vig-phoenix', w, h, (cctx, cw, ch) => {
          const heat = cctx.createRadialGradient(cw * 0.5, ch * 0.48, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.8);
          heat.addColorStop(0, 'rgba(124, 45, 18, 0.03)');
          heat.addColorStop(0.56, 'rgba(92, 22, 10, 0.32)');
          heat.addColorStop(1, 'rgba(28, 6, 6, 0.68)');
          cctx.fillStyle = heat;
          cctx.fillRect(0, 0, cw, ch);
        });
      } else if (gid === 'shadow-oni') {
        getCachedFullFrame('vig-oni', w, h, (cctx, cw, ch) => {
          const vig = cctx.createRadialGradient(cw * 0.5, ch * 0.48, Math.min(cw, ch) * 0.18, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.8);
          vig.addColorStop(0, 'rgba(46, 16, 101, 0.03)');
          vig.addColorStop(0.56, 'rgba(30, 10, 62, 0.34)');
          vig.addColorStop(1, 'rgba(6, 4, 16, 0.72)');
          cctx.fillStyle = vig;
          cctx.fillRect(0, 0, cw, ch);
        });
      } else if (gid === 'astral-golem') {
        getCachedFullFrame('vig-golem', w, h, (cctx, cw, ch) => {
          const voidVig = cctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.14, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.8);
          voidVig.addColorStop(0, 'rgba(59, 7, 100, 0.04)');
          voidVig.addColorStop(0.55, 'rgba(24, 8, 52, 0.36)');
          voidVig.addColorStop(1, 'rgba(4, 2, 12, 0.76)');
          cctx.fillStyle = voidVig;
          cctx.fillRect(0, 0, cw, ch);
        });
      }
    }, 60 * (idx + 1));
  };
  ids.forEach(warmOne);
}

export { seedParticlesForGuardian, createAcidDrips };
export type { Particle as ElementalParticle, AcidDrip };
