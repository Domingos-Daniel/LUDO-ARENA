import type { GuardianId } from '../../game/board/guardians.config';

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
 * Shared full-viewport (or preview-canvas) 60fps elemental takeover renderer
 * so every Fatality visibly transforms the ENTIRE screen:
 * - void-leviathan: tsunami / full-screen ocean flood
 * - venomous-wyrm: melting viscous acid dripping down the screen
 * - chrono-scarab: swirling golden dust/sandstorm + clockwork gears
 * - solar-phoenix: roaring inferno fire curtains & embers
 * - shadow-oni: seismic cracks, purple lightning & rock debris
 * - astral-golem: gravity singularity vortex & shattering amethyst shards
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
  // Smooth dramatic envelope: quick build, long saturated climax, crisp fade-out
  const fadeIn = Math.min(1, p / 0.18);
  const fadeOut = p > 0.84 ? Math.max(0, 1 - (p - 0.84) / 0.16) : 1;
  const intensity = fadeIn * fadeOut * (reduced ? 0.48 : 0.9);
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
  // so sand, acid, water, fire, and shards frame the action without obscuring the kill sprites.
  if (preserveCenterClear) {
    ctx.globalCompositeOperation = 'destination-out';
    const cx = w * 0.5;
    const cy = h * 0.49;
    const clearR = Math.min(w, h) * 0.44;
    const cutout = ctx.createRadialGradient(cx, cy, clearR * 0.18, cx, cy, clearR);
    cutout.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    cutout.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    cutout.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cutout;
    ctx.fillRect(0, 0, w, h);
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
  // Flood rises along lower & side arena while keeping central combat crystal clear
  const surge = p < 0.56 ? easeOutCubic(p / 0.56) : Math.max(0.12, 1 - easeInCubic((p - 0.56) / 0.44) * 0.88);
  const waterline = h * (1.0 - surge * 0.48);

  // Submerged deep-ocean tint around outer vignette only
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.18, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, `rgba(14, 116, 144, ${0.03 * intensity})`);
  vig.addColorStop(0.62, `rgba(7, 56, 86, ${0.28 * intensity})`);
  vig.addColorStop(1, `rgba(3, 24, 42, ${0.58 * intensity})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Three translucent rolling ocean wave swells framing the lower half
  const layers = [
    { offsetY: -h * 0.04, amp: h * 0.028, freq: 2.1, speed: 3.1, alpha: 0.28, top: 'rgba(56, 189, 248, 0.52)', bot: 'rgba(8, 56, 86, 0.62)' },
    { offsetY: 0, amp: h * 0.034, freq: 1.7, speed: 4.3, alpha: 0.36, top: 'rgba(14, 165, 233, 0.56)', bot: 'rgba(6, 40, 68, 0.66)' },
    { offsetY: h * 0.04, amp: h * 0.024, freq: 2.5, speed: 5.4, alpha: 0.34, top: 'rgba(20, 184, 166, 0.48)', bot: 'rgba(3, 26, 46, 0.7)' },
  ];

  for (const layer of layers) {
    ctx.save();
    ctx.globalAlpha = intensity * layer.alpha;
    const pts: Array<{ x: number; y: number }> = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const rx = i / steps;
      const x = rx * w;
      const crest =
        Math.sin(rx * Math.PI * layer.freq + t * layer.speed) * layer.amp +
        Math.sin(rx * Math.PI * (layer.freq * 2.3) - t * layer.speed * 0.6) * (layer.amp * 0.35);
      const tilt = (0.5 - rx) * h * 0.07 * Math.sin(p * Math.PI);
      pts.push({ x, y: waterline + layer.offsetY + crest + tilt });
    }

    ctx.beginPath();
    ctx.moveTo(0, h + 16);
    ctx.lineTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) * 0.5;
      const midY = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.lineTo(w, h + 16);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, waterline - 60, 0, h);
    grad.addColorStop(0, layer.top);
    grad.addColorStop(0.24, 'rgba(14, 116, 144, 0.72)');
    grad.addColorStop(1, layer.bot);
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft frothy white seafoam ribbon along the rolling crest
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) * 0.5;
      const midY = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    ctx.strokeStyle = `rgba(224, 242, 254, ${0.42 * intensity})`;
    ctx.lineWidth = Math.max(8, Math.round(h * 0.022));
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${0.78 * intensity})`;
    ctx.lineWidth = Math.max(2.5, Math.round(h * 0.006));
    ctx.stroke();
    ctx.restore();
  }

  // Diagonal caustic light rays shimmering softly underwater
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 5; i++) {
    const bx = ((i + 0.25) / 5) * w + Math.sin(t * 1.4 + i) * w * 0.04;
    const beamGrad = ctx.createLinearGradient(bx, 0, bx + w * 0.14, h);
    beamGrad.addColorStop(0, `rgba(186, 230, 253, ${0.18 * intensity})`);
    beamGrad.addColorStop(0.7, `rgba(56, 189, 248, ${0.06 * intensity})`);
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 16, 0);
    ctx.lineTo(bx + 36, 0);
    ctx.lineTo(bx + w * 0.2, h);
    ctx.lineTo(bx + w * 0.04, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rising bubbles & spray puffs
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha * intensity * 0.9;
    ctx.strokeStyle = 'rgba(224,242,254,0.85)';
    ctx.fillStyle = pt.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(pt.x - pt.size * 0.3, pt.y - pt.size * 0.3, Math.max(1, pt.size * 0.24), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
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
  // Edge-heavy toxic vignette so the acid frames & melts the perimeter while keeping the Wyrm & victim crystal clear
  const washGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.18, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  washGrad.addColorStop(0, `rgba(132, 204, 22, ${0.02 * intensity})`);
  washGrad.addColorStop(0.58, `rgba(63, 98, 18, ${0.22 * intensity})`);
  washGrad.addColorStop(1, `rgba(20, 44, 8, ${0.56 * intensity})`);
  ctx.fillStyle = washGrad;
  ctx.fillRect(0, 0, w, h);

  // Smooth glossy melting acid pool across top edge
  const meltProgress = p < 0.72 ? easeOutCubic(p / 0.72) : 1 - ((p - 0.72) / 0.28) * 0.35;
  const topBand = h * (0.04 + meltProgress * 0.06);

  ctx.save();
  ctx.globalAlpha = Math.min(0.82, intensity * 0.86);

  // Top viscous curtain with smooth wavy lower lip
  const poolGrad = ctx.createLinearGradient(0, 0, 0, topBand + h * 0.08);
  poolGrad.addColorStop(0, '#a3e635');
  poolGrad.addColorStop(0.55, '#65a30d');
  poolGrad.addColorStop(1, '#4d7c0f');
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, topBand);
  const waveSteps = 32;
  for (let i = waveSteps; i >= 0; i--) {
    const rx = i / waveSteps;
    const x = rx * w;
    const y = topBand + Math.sin(rx * Math.PI * 6 + t * 2.2) * h * 0.018 + Math.cos(rx * Math.PI * 11 - t * 1.4) * h * 0.01;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // Thick, smooth, rounded slime tendrils oozing down the glass!
  ctx.lineCap = 'round';
  for (const drip of acidDrips) {
    const dx = drip.xRatio * w;
    const reach =
      topBand +
      (drip.baseLen + drip.maxLen * meltProgress * (0.9 + 0.1 * Math.sin(t * drip.speed + drip.phase))) * h;
    const dripW = Math.max(10, drip.bulb * 1.75);

    // Soft dark-green rim shadow for depth against the board
    ctx.strokeStyle = 'rgba(20, 44, 8, 0.45)';
    ctx.lineWidth = dripW + 6;
    ctx.beginPath();
    ctx.moveTo(dx, Math.max(0, topBand - 14));
    ctx.lineTo(dx + Math.sin(t * 1.8 + drip.phase) * 4, reach + 3);
    ctx.stroke();

    // Outer translucent toxic glow
    ctx.strokeStyle = 'rgba(132, 204, 22, 0.9)';
    ctx.lineWidth = dripW;
    ctx.beginPath();
    ctx.moveTo(dx, Math.max(0, topBand - 16));
    ctx.lineTo(dx + Math.sin(t * 1.8 + drip.phase) * 4, reach);
    ctx.stroke();

    // Bright viscous inner lime sheen
    ctx.strokeStyle = 'rgba(217, 249, 157, 0.72)';
    ctx.lineWidth = Math.max(3, dripW * 0.36);
    ctx.beginPath();
    ctx.moveTo(dx - dripW * 0.14, Math.max(0, topBand - 10));
    ctx.lineTo(dx - dripW * 0.12 + Math.sin(t * 1.8 + drip.phase) * 4, reach - dripW * 0.35);
    ctx.stroke();

    // Bulbous hanging droplet bead at bottom of each tendril
    const tipX = dx + Math.sin(t * 1.8 + drip.phase) * 4;
    const rBulb = dripW * 0.64;
    ctx.fillStyle = '#bef264';
    ctx.beginPath();
    ctx.ellipse(tipX, reach, rBulb, rBulb * 1.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular glossy highlight dot on the liquid droplet
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.ellipse(tipX - rBulb * 0.28, reach - rBulb * 0.35, Math.max(1.8, rBulb * 0.22), Math.max(2.6, rBulb * 0.35), -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Rising smooth bubbling acid pool at bottom edge
  const poolH = h * (0.05 + meltProgress * 0.13);
  const botGrad = ctx.createLinearGradient(0, h - poolH, 0, h);
  botGrad.addColorStop(0, `rgba(163, 230, 53, ${0.72 * intensity})`);
  botGrad.addColorStop(0.5, `rgba(101, 163, 13, ${0.84 * intensity})`);
  botGrad.addColorStop(1, `rgba(38, 66, 12, ${0.95 * intensity})`);
  ctx.fillStyle = botGrad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i <= 32; i++) {
    const rx = i / 32;
    ctx.lineTo(rx * w, h - poolH + Math.sin(rx * Math.PI * 5 + t * 4.4) * h * 0.016);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Soft misty glowing fumes rising from the melting acid
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha * intensity * 0.55;
    const fg = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, pt.size);
    fg.addColorStop(0, 'rgba(217, 249, 157, 0.85)');
    fg.addColorStop(0.5, 'rgba(132, 204, 22, 0.4)');
    fg.addColorStop(1, 'rgba(77, 124, 15, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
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
  // Edge-framing golden desert vignette (center stays clear so Scarab + victim stay razor-sharp!)
  const stormGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  stormGrad.addColorStop(0, `rgba(180, 128, 48, ${0.03 * intensity})`);
  stormGrad.addColorStop(0.56, `rgba(202, 138, 4, ${0.22 * intensity})`);
  stormGrad.addColorStop(1, `rgba(92, 54, 14, ${0.52 * intensity})`);
  ctx.fillStyle = stormGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle translucent clockwork dial & golden rune arcs turning behind the edges
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(t * 0.65);
  ctx.globalAlpha = 0.18 * intensity;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = Math.max(1.8, Math.min(w, h) * 0.006);
  const r = Math.min(w, h) * 0.44;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();

  // Light perimeter sand streaks along top and bottom bands (avoiding center obfuscation)
  for (let i = 0; i < 4; i++) {
    const isTop = i < 2;
    const laneY = isTop ? h * (0.1 + i * 0.11) : h * (0.78 + (i - 2) * 0.11);
    const y = laneY + Math.sin(t * 2.4 + i) * 10;
    const x = ((t * (220 + i * 38) + i * 240) % (w + 480)) - 240;
    const glowRadius = Math.max(w, h) * 0.24;
    const bankGrad = ctx.createRadialGradient(x, y, 8, x, y, glowRadius);
    bankGrad.addColorStop(0, `rgba(253, 224, 155, ${0.18 * intensity})`);
    bankGrad.addColorStop(0.55, `rgba(202, 138, 4, ${0.1 * intensity})`);
    bankGrad.addColorStop(1, 'rgba(180, 128, 48, 0)');
    ctx.fillStyle = bankGrad;
    // The radial gradient is transparent outside its radius; limit the paint bounds
    // to that visible area instead of compositing four full-screen rectangles per frame.
    ctx.fillRect(x - glowRadius, y - glowRadius, glowRadius * 2, glowRadius * 2);
  }

  // Crisp sweeping dust grit streaks & golden spinning gears
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha * intensity * (pt.extra === 0 ? 0.55 : 0.85);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    if (pt.extra === 1) {
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = Math.max(1.5, pt.size * 0.25);
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * pt.size * 0.75, Math.sin(a) * pt.size * 0.75);
        ctx.lineTo(Math.cos(a) * pt.size * 1.38, Math.sin(a) * pt.size * 1.38);
        ctx.stroke();
      }
    } else if (pt.extra === 2) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.2, pt.size * 0.3);
      ctx.beginPath();
      ctx.moveTo(-pt.size * 3.2, 0);
      ctx.lineTo(pt.size * 3.2, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (p > 0.62 && p < 0.84) {
    const beamPulse = Math.sin(((p - 0.62) / 0.22) * Math.PI);
    ctx.fillStyle = `rgba(254, 240, 138, ${0.09 * beamPulse * intensity})`;
    ctx.fillRect(0, 0, w, h);
  }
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
  // Rich dark-ember atmospheric heat frame so fire frames the edges without blinding the duel center
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  bg.addColorStop(0, `rgba(249, 115, 22, ${0.03 * intensity})`);
  bg.addColorStop(0.58, `rgba(194, 65, 12, ${0.28 * intensity})`);
  bg.addColorStop(1, `rgba(69, 10, 10, ${0.58 * intensity})`);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft billowing inferno fire clouds erupting along bottom & side edges
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const clouds = 9;
  for (let i = 0; i < clouds; i++) {
    const rx = (i + 0.5) / clouds;
    const edgeLift = Math.pow(Math.abs(rx - 0.5) * 2, 1.55);
    const wave = Math.sin(t * 7.5 + i * 1.9);
    const cx = rx * w + Math.sin(t * 4.2 + i * 2.3) * (w * 0.04);
    const rise = h * (0.12 + 0.2 * Math.sin(p * Math.PI) + edgeLift * 0.36);
    const cy = h - rise * (0.4 + 0.18 * wave);
    const radius = Math.max(w, h) * (0.16 + 0.05 * Math.cos(t * 6.3 + i));

    const fg = ctx.createRadialGradient(cx, cy, radius * 0.04, cx, cy, radius);
    fg.addColorStop(0, `rgba(255, 251, 205, ${0.34 * intensity})`);
    fg.addColorStop(0.32, `rgba(251, 146, 60, ${0.3 * intensity})`);
    fg.addColorStop(0.66, `rgba(220, 38, 38, ${0.18 * intensity})`);
    fg.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lower blazing floor glow
  const floorFire = ctx.createLinearGradient(0, h, 0, h * 0.62);
  floorFire.addColorStop(0, `rgba(254, 240, 138, ${0.46 * intensity})`);
  floorFire.addColorStop(0.4, `rgba(249, 115, 22, ${0.32 * intensity})`);
  floorFire.addColorStop(1, 'rgba(185, 28, 28, 0)');
  ctx.fillStyle = floorFire;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  // Flickering curved flame wisps licking up the sides
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const bx = side < 0 ? w * (0.04 + k * 0.045) : w * (0.96 - k * 0.045);
      const fh = h * (0.28 + 0.35 * ((k + 1) / 5)) * (0.85 + 0.15 * Math.sin(t * 9 + k));
      const sway = Math.sin(t * 10 + k * 2.1 + side) * 24;
      const wg = ctx.createLinearGradient(bx, h, bx + sway, h - fh);
      wg.addColorStop(0, `rgba(254, 240, 138, ${0.5 * intensity})`);
      wg.addColorStop(0.45, `rgba(249, 115, 22, ${0.38 * intensity})`);
      wg.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.strokeStyle = wg;
      ctx.lineWidth = Math.max(16, w * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, h + 10);
      ctx.bezierCurveTo(bx + sway, h - fh * 0.35, bx - sway * 0.8, h - fh * 0.7, bx + sway * 0.4, h - fh);
      ctx.stroke();
    }
  }

  // Supernova flare pulse during climax
  if (p > 0.52) {
    const flare = Math.sin(Math.min(1, (p - 0.52) / 0.44) * Math.PI);
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, Math.max(w, h) * (0.4 + flare * 0.42));
    rad.addColorStop(0, `rgba(255, 251, 235, ${0.46 * flare * intensity})`);
    rad.addColorStop(0.35, `rgba(251, 146, 60, ${0.3 * flare * intensity})`);
    rad.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  // Soft glowing drifting fire embers (radial sparks, no flat confetti ovals!)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const pt of particles) {
    const rGlow = pt.size * 2.4;
    const eg = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, rGlow);
    eg.addColorStop(0, '#fffbeb');
    eg.addColorStop(0.35, pt.color);
    eg.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.globalAlpha = pt.alpha * intensity;
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, rGlow, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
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
  // Deep stormy purple vignette around screen edges, clearer in center so the Oni shines!
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.16, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, `rgba(88, 28, 135, ${0.1 * intensity})`);
  vig.addColorStop(0.6, `rgba(30, 14, 54, ${0.44 * intensity})`);
  vig.addColorStop(1, `rgba(10, 5, 22, ${0.78 * intensity})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Impact slam flash + radiating sharp fissures (peaks right at slam beat!)
  if (p >= 0.44 && p <= 0.72) {
    const slam = Math.pow(Math.sin(((p - 0.44) / 0.28) * Math.PI), 0.75);
    ctx.fillStyle = `rgba(216, 180, 254, ${0.26 * slam * intensity})`;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = `rgba(233, 213, 255, ${0.72 * slam * intensity})`;
    ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.004);
    const cx = w * 0.5;
    const cy = h * 0.54;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.18;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      let r = 32;
      for (let s = 1; s <= 5; s++) {
        r += Math.max(w, h) * 0.095 * slam;
        const j = Math.sin(i * 5 + s * 3.1 + Math.floor(t * 14)) * 0.12;
        ctx.lineTo(cx + Math.cos(a + j) * r, cy + Math.sin(a + j) * r);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Crisp branched violet-white thunderbolts framing left/right sides (leaving center Oni clear!)
  const seed = Math.floor(t * 12);
  const bolts = [
    { sx: w * (0.12 + (seed % 3) * 0.05), sy: 0, ex: w * 0.26, ey: h * 0.78 },
    { sx: w * (0.86 - (seed % 3) * 0.05), sy: 0, ex: w * 0.74, ey: h * 0.84 },
    { sx: w * 0.24, sy: h * 0.25, ex: w * 0.04, ey: h * 0.65 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  bolts.forEach((b, idx) => {
    const segs = generateBolt(b.sx, b.sy, b.ex, b.ey, seed * 3 + idx * 17);
    // Soft outer violet aura
    ctx.strokeStyle = `rgba(168, 85, 247, ${0.42 * intensity})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    segs.forEach((s, i) => {
      if (i === 0) ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
    });
    ctx.stroke();

    // Crisp inner electric white core
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * intensity})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Fine branching mini-sparks
    segs.forEach((s, i) => {
      if (i % 3 === 1) {
        ctx.strokeStyle = `rgba(216, 180, 254, ${0.65 * intensity})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        const dir = i % 2 === 0 ? 1 : -1;
        ctx.lineTo(s.x1 + dir * 32, s.y1 + 28);
        ctx.lineTo(s.x1 + dir * 56, s.y1 + 62);
        ctx.stroke();
      }
    });
  });
  ctx.restore();

  // Subtle flying dark-stone debris & glowing violet sparks
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha * intensity * 0.85;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    if (pt.extra === 1) {
      ctx.fillStyle = '#4c1d95';
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 0.8;
      ctx.fillRect(-pt.size, -pt.size * 0.7, pt.size * 2, pt.size * 1.4);
      ctx.strokeRect(-pt.size, -pt.size * 0.7, pt.size * 2, pt.size * 1.4);
    } else {
      const sg = ctx.createRadialGradient(0, 0, 0.4, 0, 0, pt.size * 1.8);
      sg.addColorStop(0, '#f3e8ff');
      sg.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 1.8, 0, Math.PI * 2);
      ctx.fill();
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
  const maxR = Math.hypot(w, h) * 0.65;

  // Deep cosmic amethyst gravity field framing outer viewport while keeping duel center sharp
  const field = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.16, cx, cy, maxR);
  field.addColorStop(0, `rgba(233, 213, 255, ${0.04 * intensity})`);
  field.addColorStop(0.35, `rgba(147, 51, 234, ${0.26 * intensity})`);
  field.addColorStop(0.72, `rgba(59, 7, 100, ${0.42 * intensity})`);
  field.addColorStop(1, `rgba(15, 6, 32, ${0.62 * intensity})`);
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);

  // Orbiting gravity vortex rings
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const phase = ((t * 0.9 + i * 0.25) % 1);
    const ringR = p < 0.6 ? maxR * (1 - phase) : maxR * phase;
    ctx.strokeStyle = `rgba(216, 180, 254, ${(1 - phase) * 0.65 * intensity})`;
    ctx.lineWidth = Math.max(2, (1 - phase) * 10);
    ctx.beginPath();
    ctx.ellipse(0, 0, ringR, ringR * 0.58, t * 0.8 + i, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Giant amethyst shards shattering across the viewport
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha * intensity;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -pt.size * 1.4);
    ctx.lineTo(pt.size * 0.68, 0);
    ctx.lineTo(0, pt.size * 1.1);
    ctx.lineTo(-pt.size * 0.68, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function generateBolt(x1: number, y1: number, x2: number, y2: number, seed: number): BoltSegment[] {
  const segs: BoltSegment[] = [];
  const steps = 8;
  let px = x1;
  let py = y1;
  for (let i = 1; i <= steps; i++) {
    const r = i / steps;
    const jitter = i === steps ? 0 : Math.sin(seed * 13.7 + i * 4.3) * 58;
    const nx = x1 + (x2 - x1) * r + jitter;
    const ny = y1 + (y2 - y1) * r;
    segs.push({ x1: px, y1: py, x2: nx, y2: ny, alpha: 0.92 - r * 0.2, width: Math.max(1.5, 4 - r * 1.8) });
    px = nx;
    py = ny;
  }
  return segs;
}

function seedParticlesForGuardian(guardianId: GuardianId, w: number, h: number): Particle[] {
  const list: Particle[] = [];
  const count = guardianId === 'chrono-scarab' ? 42 : guardianId === 'solar-phoenix' ? 44 : 38;
  for (let i = 0; i < count; i++) {
    if (guardianId === 'void-leviathan') {
      list.push({
        x: Math.random() * w,
        y: h * (0.45 + Math.random() * 0.55),
        vx: (Math.random() - 0.5) * 45,
        vy: -(85 + Math.random() * 140),
        size: 3 + Math.random() * 8,
        rot: 0,
        vRot: 0,
        life: Math.random(),
        alpha: 0.45 + Math.random() * 0.35,
        color: Math.random() > 0.3 ? 'rgba(186,230,253,0.36)' : 'rgba(56,189,248,0.48)',
      });
    } else if (guardianId === 'venomous-wyrm') {
      const edgeX = i % 2 === 0 ? w * (0.04 + Math.random() * 0.24) : w * (0.72 + Math.random() * 0.24);
      list.push({
        x: edgeX,
        y: h * (0.52 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 28,
        vy: -(36 + Math.random() * 76),
        size: 4 + Math.random() * 13,
        rot: 0,
        vRot: 0,
        life: Math.random(),
        alpha: 0.28 + Math.random() * 0.34,
        color: Math.random() > 0.45 ? '#a3e635' : '#4d7c0f',
      });
    } else if (guardianId === 'chrono-scarab') {
      const r = Math.random();
      const kind = r < 0.2 ? 1 : r < 0.72 ? 2 : 0; // 1=gear, 2=streak, 0=light dust puff
      // Keep dust puffs along top/bottom lanes so center duel never turns muddy brown
      const yBand = kind === 0 ? (i % 2 === 0 ? h * (0.06 + Math.random() * 0.2) : h * (0.74 + Math.random() * 0.2)) : Math.random() * h;
      list.push({
        x: Math.random() * w,
        y: yBand,
        vx: kind === 2 ? 420 + Math.random() * 360 : 150 + Math.random() * 190,
        vy: (Math.random() - 0.5) * 38,
        size: kind === 1 ? 9 + Math.random() * 15 : kind === 2 ? 3 + Math.random() * 7 : 10 + Math.random() * 20,
        rot: Math.random() * Math.PI * 2,
        vRot: kind === 1 ? (Math.random() > 0.5 ? 2.4 : -2.4) : 0,
        life: Math.random(),
        alpha: kind === 0 ? 0.14 + Math.random() * 0.14 : 0.52 + Math.random() * 0.32,
        color: kind === 0 ? '#eab308' : '#fef08a',
        extra: kind,
      });
    } else if (guardianId === 'solar-phoenix') {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 90,
        vy: -(160 + Math.random() * 260),
        size: 2.5 + Math.random() * 7.5,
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
        size: isRock ? 4 + Math.random() * 9 : 2.5 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 8,
        life: Math.random(),
        alpha: 0.8 + Math.random() * 0.2,
        color: isRock ? '#581c87' : '#e9d5ff',
        extra: isRock ? 1 : 0,
      });
    } else {
      // astral-golem crystal shards
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 280;
      list.push({
        x: w * 0.5 + Math.cos(a) * (20 + Math.random() * Math.min(w, h) * 0.35),
        y: h * 0.52 + Math.sin(a) * (20 + Math.random() * Math.min(w, h) * 0.35),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + Math.random() * 14,
        rot: a,
        vRot: (Math.random() - 0.5) * 5,
        life: Math.random(),
        alpha: 0.72 + Math.random() * 0.28,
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
    // Keep center column drips short so they frame the upper bezel without curating over the fighters
    const isCenterLane = xRatio >= 0.26 && xRatio <= 0.74;
    drips.push({
      xRatio,
      width: isCenterLane ? 0.026 + Math.random() * 0.024 : 0.034 + Math.random() * 0.036,
      baseLen: isCenterLane ? 0.02 + Math.random() * 0.035 : 0.05 + Math.random() * 0.07,
      maxLen: isCenterLane ? 0.06 + Math.random() * 0.08 : 0.22 + Math.random() * 0.24,
      speed: 1.6 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
      bulb: isCenterLane ? 4.5 + Math.random() * 5.5 : 6 + Math.random() * 9,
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
  private guardianId: GuardianId = 'shadow-oni';
  private startTs = 0;
  private durationMs = 2800;
  private reduced = false;
  private particles: Particle[] = [];
  private acidDrips: AcidDrip[] = [];
  private lastTs = 0;

  constructor() {
    this.el = document.createElement('canvas');
    this.el.className = 'fatality-screen-fx';
    this.el.setAttribute('aria-hidden', 'true');
    this.ctx = this.el.getContext('2d');
  }

  public start(guardianId: GuardianId, durationMs: number, reduced: boolean): void {
    this.stop();
    this.guardianId = guardianId;
    this.durationMs = Math.max(1200, durationMs);
    this.reduced = reduced;
    this.active = true;
    this.startTs = performance.now();
    this.lastTs = this.startTs;
    this.resize();
    this.particles = seedParticlesForGuardian(guardianId, this.el.width, this.el.height);
    this.acidDrips = createAcidDrips();
    this.el.classList.add('active');
    this.tick(this.startTs);
  }

  public stop(): void {
    this.active = false;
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
    if (!this.active || !this.ctx) return;
    const elapsed = now - this.startTs;
    const progress = elapsed / this.durationMs;
    if (progress >= 1.05) {
      this.stop();
      return;
    }

    const dt = Math.min(0.05, Math.max(0.008, (now - this.lastTs) / 1000));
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
        if (pt.y < -40) {
          pt.y = h + 20;
          pt.x = Math.random() * w;
        }
      } else if (this.guardianId === 'chrono-scarab') {
        if (pt.x > w + 80) {
          pt.x = -80;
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
        // astral-golem wrap inside radial burst
        if (pt.x < -60 || pt.x > w + 60 || pt.y < -60 || pt.y > h + 60) {
          pt.x = w * 0.5;
          pt.y = h * 0.52;
        }
      }
    }
  }
}

export { seedParticlesForGuardian, createAcidDrips };
export type { Particle as ElementalParticle, AcidDrip };
