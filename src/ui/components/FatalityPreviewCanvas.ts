import {
  GUARDIANS_MANIFEST,
  GuardianId,
  normalizeGuardianId,
} from '../../game/board/guardians.config';
import { loadGuardianRenderAssets } from './GuardianShowcaseCanvas';

interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ActionParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'orb' | 'shard' | 'spark' | 'gear';
  rot: number;
  vrot: number;
}

export interface FatalityPreviewController {
  canvas: HTMLCanvasElement;
  play: (idOrStyle: string) => void;
  stop: () => void;
  destroy: () => void;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/**
 * Real 60fps Canvas Fatality choreography preview player (auto-plays and loops smoothly).
 * Renders fluid anticipation, lunge/leap/beam trajectories, hitstop shake, victim physics,
 * multi-layer elemental VFX, and seamless sprite pose blending.
 */
export function createFatalityPreviewCanvas(
  onStepLabel?: (label: string) => void
): FatalityPreviewController {
  const canvas = document.createElement('canvas');
  canvas.className = 'fatality-preview-canvas';
  canvas.setAttribute('aria-label', 'Pré-visualização animada de Fatality');

  let guardianId: GuardianId = 'chrono-scarab';
  let assets: Awaited<ReturnType<typeof loadGuardianRenderAssets>> | null = null;
  let playing = false;
  let destroyed = false;
  let rafId = 0;
  let seqStartMs = performance.now();
  let lastTickMs = seqStartMs;
  let climaxBurstDone = false;
  let lastPhaseIdx = -1;
  const particles: ActionParticle[] = [];

  const CYCLE_SEC = 2.85; // ~2.25s action + 0.6s dramatic victory hold before smooth loop

  const spawnParticle = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number,
    kind: ActionParticle['kind'] = 'orb'
  ) => {
    particles.push({
      x,
      y,
      vx,
      vy,
      size,
      color,
      alpha: 1,
      life: 0,
      maxLife,
      kind,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 9,
    });
  };

  const drawPawn = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scaleX: number,
    scaleY: number,
    rot: number,
    alpha: number,
    whiteFlash: number
  ) => {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    const bodyColor = whiteFlash > 0.4 ? '#ffffff' : '#dc2626';
    const rimColor = whiteFlash > 0.4 ? '#fef08a' : '#fca5a5';

    // Base ring
    ctx.fillStyle = whiteFlash > 0.4 ? '#ffffff' : '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pawn stem
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.quadraticCurveTo(-6, -20, -4, -28);
    ctx.lineTo(4, -28);
    ctx.quadraticCurveTo(6, -20, 10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Pawn crown orb
    ctx.beginPath();
    ctx.arc(0, -35, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  const drawSpriteFrame = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    frame: AtlasFrame | null,
    x: number,
    y: number,
    targetH: number,
    sx: number,
    sy: number,
    rot: number,
    alpha: number
  ) => {
    if (!img.complete || img.naturalWidth === 0 || alpha <= 0.01) return;
    const fx = frame ? frame.x : 0;
    const fy = frame ? frame.y : 0;
    const fw = frame ? frame.w : img.naturalWidth;
    const fh = frame ? frame.h : img.naturalHeight;
    const ratio = targetH / Math.max(1, fh);
    const dw = fw * ratio;
    const dh = fh * ratio;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.drawImage(img, fx, fy, fw, fh, -dw * 0.5, -dh * 0.88, dw, dh);
    ctx.restore();
  };

  const tick = (now: number) => {
    if (!playing || destroyed) return;
    if (!canvas.isConnected && now - seqStartMs > 1200) {
      playing = false;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTickMs) / 1000));
    lastTickMs = now;

    const cycleElapsed = ((now - seqStartMs) / 1000) % CYCLE_SEC;
    if (cycleElapsed < 0.08 && climaxBurstDone) {
      climaxBurstDone = false;
      lastPhaseIdx = -1;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 336;
    const cssH = canvas.clientHeight || 184;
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

    const manifest = GUARDIANS_MANIFEST[guardianId];
    const t = Math.min(1, cycleElapsed / 2.25); // 0..1 active combat sequence, >1 victory hold

    const phaseIdx = t < 0.25 ? 0 : t < 0.62 ? 1 : 2;
    if (phaseIdx !== lastPhaseIdx) {
      lastPhaseIdx = phaseIdx;
      if (phaseIdx === 0) onStepLabel?.('Fase 1/3 · Concentração de Poder');
      else if (phaseIdx === 1) onStepLabel?.(`Fase 2/3 · ${manifest.fatality.name}`);
      else onStepLabel?.('Fase 3/3 · Impacto Letal!');
    }

    // Screen shake during impact (t = 0.42 .. 0.68)
    let shakeX = 0;
    let shakeY = 0;
    if (t >= 0.42 && t <= 0.72) {
      const decay = 1 - (t - 0.42) / 0.3;
      const amp = guardianId === 'shadow-oni' || guardianId === 'solar-phoenix' ? 7 * decay : 4.5 * decay;
      shakeX = (Math.random() - 0.5) * amp * 2;
      shakeY = (Math.random() - 0.5) * amp * 2;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.save();
    ctx.translate(shakeX, shakeY);

    const floorY = cssH * 0.79;
    const baseHeroX = cssW * 0.28;
    const victimBaseX = cssW * 0.74;

    // Dramatic arena floor & elemental radial glow
    const bgGrad = ctx.createRadialGradient(cssW * 0.5, floorY - 36, 12, cssW * 0.5, floorY - 24, cssW * 0.62);
    bgGrad.addColorStop(0, `${manifest.colors.primary}38`);
    bgGrad.addColorStop(0.65, '#0b152a');
    bgGrad.addColorStop(1, '#050a16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-10, -10, cssW + 20, cssH + 20);

    // Arena perspective tile floor ellipse
    ctx.fillStyle = 'rgba(15, 29, 56, 0.85)';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5, floorY + 6, cssW * 0.44, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `${manifest.colors.vfx}66`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Compute 60fps Guardian & Victim choreography per guardian
    let gx = baseHeroX;
    let gy = floorY;
    let gsx = 1;
    let gsy = 1;
    let grot = 0;

    let vx = victimBaseX;
    let vy = floorY;
    let vsx = 1;
    let vsy = 1;
    let vrot = 0;
    let valpha = 1;
    let vflash = 0;

    // Phase timings:
    // p1: 0 -> 0.25 (anticipation crouch & energy charge)
    // p2: 0.25 -> 0.58 (dynamic strike / lunge / leap / beam)
    // p3: 0.58 -> 1.0 (climax shatter & land)
    if (t < 0.25) {
      const p = easeInOutQuad(t / 0.25);
      gx = baseHeroX - p * 12;
      gsx = 1 + 0.1 * p;
      gsy = 1 - 0.1 * p;
      grot = -0.08 * p;
      // Rival pawn senses danger & trembles
      vx = victimBaseX + Math.sin(now * 0.05) * 2 * p;
    } else if (t < 0.58) {
      const p = (t - 0.25) / 0.33;
      if (guardianId === 'shadow-oni') {
        // High leap trajectory right onto victim
        const pe = easeOutCubic(p);
        gx = baseHeroX - 12 + (victimBaseX - 24 - (baseHeroX - 12)) * pe;
        gy = floorY - Math.sin(p * Math.PI) * 58;
        grot = -0.25 + p * 0.45;
        gsx = 1.08;
        gsy = 1.08;
        // Ghost afterimage particles
        if (Math.random() < 0.6) {
          spawnParticle(gx, gy - 32, -20, 8, 5, '#a855f7', 0.28, 'orb');
        }
        if (p > 0.72) vflash = 1;
      } else if (guardianId === 'solar-phoenix') {
        // Soaring fire cyclone charge
        const pe = easeOutCubic(p);
        gx = baseHeroX + (cssW * 0.5 - baseHeroX) * pe;
        gy = floorY - Math.sin(p * Math.PI) * 34;
        gsx = 1.15;
        gsy = 1.15;
        spawnParticle(victimBaseX + (Math.random() - 0.5) * 32, floorY - Math.random() * 50, (Math.random() - 0.5) * 40, -90, 4, '#f97316', 0.45, 'spark');
        if (p > 0.55) {
          vy = floorY - (p - 0.55) * 40;
          vflash = Math.sin(now * 0.08) > 0 ? 1 : 0;
        }
      } else if (guardianId === 'chrono-scarab') {
        // Winged hover lock-on + beam fire
        gx = baseHeroX + 10;
        gy = floorY - 12 * easeOutCubic(p);
        gsx = 1.06;
        gsy = 1.06;
        if (p > 0.35) {
          vflash = 1;
          vx = victimBaseX + (Math.random() - 0.5) * 5;
          spawnParticle(victimBaseX, floorY - 24, (Math.random() - 0.5) * 90, -40 - Math.random() * 60, 4, '#fde047', 0.45, 'gear');
        }
      } else if (guardianId === 'void-leviathan') {
        // Tidal surge forward while whirlpool pulls pawn down
        const pe = easeOutCubic(p);
        gx = baseHeroX + pe * 56;
        gy = floorY - Math.sin(p * Math.PI) * 14;
        vrot = p * Math.PI * 2;
        vsx = 1 - p * 0.35;
        vsy = 1 - p * 0.35;
        vy = floorY + p * 8;
        if (Math.random() < 0.7) {
          spawnParticle(victimBaseX + (Math.random() - 0.5) * 44, floorY - 10, (Math.random() - 0.5) * 55, -55, 3.5, '#38bdf8', 0.5, 'orb');
        }
      } else if (guardianId === 'astral-golem') {
        // Pull pawn inward toward singularity
        gy = floorY - easeOutCubic(p) * 18;
        gx = baseHeroX + 18 * easeOutCubic(p);
        vx = victimBaseX - easeOutCubic(p) * 24;
        vy = floorY - easeOutCubic(p) * 26;
        vrot = -p * 1.4;
        if (p > 0.65) vflash = 1;
        spawnParticle(vx + (Math.random() - 0.5) * 50, vy - 18, (gx - vx) * 0.9, (gy - 30 - vy) * 0.9, 3.5, '#c084fc', 0.35, 'shard');
      } else {
        // venomous-wyrm: swift slither dash + acid spit
        const pe = easeOutCubic(p);
        gx = baseHeroX + pe * 64;
        gsx = 1.12;
        gsy = 0.94;
        if (p > 0.3) {
          vflash = 0.55;
          spawnParticle(gx + 34, floorY - 34, 150 + Math.random() * 50, (Math.random() - 0.3) * 35, 4, '#4ade80', 0.32, 'orb');
        }
      }
    } else {
      // Impact climax (t >= 0.58)
      const p = Math.min(1, (t - 0.58) / 0.42);
      if (!climaxBurstDone) {
        climaxBurstDone = true;
        for (let i = 0; i < 24; i++) {
          const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.3;
          const spd = 60 + Math.random() * 140;
          const col = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? manifest.colors.vfx : manifest.colors.secondary;
          spawnParticle(
            victimBaseX,
            floorY - 22,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 40,
            3 + Math.random() * 4.5,
            col,
            0.55 + Math.random() * 0.4,
            guardianId === 'astral-golem' ? 'shard' : 'spark'
          );
        }
      }

      if (guardianId === 'shadow-oni') {
        const settle = easeOutCubic(Math.min(1, p * 2.2));
        gx = victimBaseX - 24 - settle * 48;
        gy = floorY;
        grot = (1 - settle) * 0.22;
        gsx = 1 + (1 - settle) * 0.14;
        gsy = 1 - (1 - settle) * 0.12;
        // Victim launched diagonally upward and fading
        vx = victimBaseX + p * 65;
        vy = floorY - Math.sin(p * Math.PI * 0.85) * 86;
        vrot = p * 7.5;
        valpha = Math.max(0, 1 - p * 1.45);
      } else if (guardianId === 'void-leviathan') {
        gx = baseHeroX + 56 * (1 - easeOutCubic(p) * 0.4);
        vy = floorY + p * 22;
        vsx = Math.max(0.05, 0.65 * (1 - p));
        vsy = Math.max(0.05, 0.65 * (1 - p));
        vrot = p * 9;
        valpha = Math.max(0, 1 - p * 1.5);
      } else if (guardianId === 'venomous-wyrm') {
        gx = baseHeroX + 64 * (1 - easeOutCubic(p) * 0.45);
        vsy = Math.max(0.08, 1 - p * 0.92);
        vsx = 1 + p * 0.7;
        valpha = Math.max(0, 1 - p * 1.2);
      } else {
        gx = baseHeroX + (1 - easeOutCubic(p)) * 18;
        gy = floorY;
        vx = victimBaseX + (guardianId === 'astral-golem' ? -24 : 0);
        vy = floorY - p * 36;
        vsx = Math.max(0.1, 1 - p * 0.9);
        vsy = Math.max(0.1, 1 - p * 0.9);
        vrot = p * 4;
        valpha = Math.max(0, 1 - p * 1.55);
      }
    }

    // Impact Shockwave Ring & Signature Elemental Beam / Tornado / Slam VFX
    if (t >= 0.42 && t <= 0.92) {
      const p = (t - 0.42) / 0.5;
      ctx.save();
      if (guardianId === 'chrono-scarab' && t < 0.78) {
        // Shimmering laser beam from Scarab core to victim
        const beamAlpha = t < 0.65 ? 0.95 : 1 - (t - 0.65) / 0.13;
        ctx.globalAlpha = Math.max(0, beamAlpha);
        const grad = ctx.createLinearGradient(gx + 16, gy - 44, victimBaseX, floorY - 22);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, '#38bdf8');
        grad.addColorStop(1, '#facc15');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 10 + Math.sin(now * 0.09) * 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx + 14, gy - 40);
        ctx.lineTo(victimBaseX, floorY - 22);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else if (guardianId === 'solar-phoenix' && t < 0.85) {
        // Swirling fire pillar over victim
        const colAlpha = Math.sin(Math.min(1, p * 1.2) * Math.PI);
        ctx.globalAlpha = Math.max(0, colAlpha * 0.82);
        const pGrad = ctx.createLinearGradient(victimBaseX, floorY + 8, victimBaseX, floorY - 125);
        pGrad.addColorStop(0, '#facc15');
        pGrad.addColorStop(0.5, '#f97316');
        pGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = pGrad;
        const wPillar = 28 + Math.sin(now * 0.05) * 6;
        ctx.beginPath();
        ctx.moveTo(victimBaseX - wPillar * 1.4, floorY + 6);
        ctx.lineTo(victimBaseX - wPillar * 0.7, floorY - 125);
        ctx.lineTo(victimBaseX + wPillar * 0.7, floorY - 125);
        ctx.lineTo(victimBaseX + wPillar * 1.4, floorY + 6);
        ctx.closePath();
        ctx.fill();
      }

      // Ground shockwave ellipse on climax
      if (t >= 0.54) {
        const sp = Math.min(1, (t - 0.54) / 0.38);
        ctx.globalAlpha = (1 - sp) * 0.85;
        ctx.strokeStyle = manifest.colors.vfx;
        ctx.lineWidth = 4 * (1 - sp) + 1;
        ctx.beginPath();
        ctx.ellipse(victimBaseX, floorY + 2, 18 + sp * 78, 7 + sp * 24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw Rival Pawn Target
    drawPawn(ctx, vx, vy, vsx, vsy, vrot, valpha, vflash);

    // Draw Guardian with smooth 60fps crossfaded pose progression
    if (assets) {
      const heroImg = assets.heroImg;
      const baseImg = assets.baseImg;
      const fIdle = assets.baseFrames['idle_0'] || null;
      const fMove = assets.baseFrames['moveTile_1'] || assets.baseFrames['moveTile_0'] || fIdle;
      const fJubilee = assets.baseFrames['victoryCenter_1'] || assets.baseFrames['allyJubilee_1'] || fIdle;
      const spriteH = cssH * 0.58;

      const aura = ctx.createRadialGradient(gx, gy - spriteH * 0.45, 6, gx, gy - spriteH * 0.45, spriteH * 0.65);
      aura.addColorStop(0, `${manifest.colors.vfx}44`);
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(gx, gy - spriteH * 0.45, spriteH * 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (t < 0.25 && heroImg.complete && heroImg.naturalWidth > 0) {
        drawSpriteFrame(ctx, heroImg, null, gx, gy, spriteH, gsx, gsy, grot, 1);
      } else if (t < 0.62 && fMove && baseImg.complete && baseImg.naturalWidth > 0) {
        drawSpriteFrame(ctx, baseImg, fMove, gx, gy, spriteH, gsx, gsy, grot, 1);
      } else if (fJubilee && baseImg.complete && baseImg.naturalWidth > 0) {
        drawSpriteFrame(ctx, baseImg, fJubilee, gx, gy, spriteH, gsx, gsy, grot, 1);
      } else if (heroImg.complete && heroImg.naturalWidth > 0) {
        drawSpriteFrame(ctx, heroImg, null, gx, gy, spriteH, gsx, gsy, grot, 1);
      }
      ctx.restore();
    }

    // Render 60fps impact particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
      pt.rot += pt.vrot * dt;
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -pt.size);
        ctx.lineTo(pt.size * 0.65, 0);
        ctx.lineTo(0, pt.size);
        ctx.lineTo(-pt.size * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      } else if (pt.kind === 'gear') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Impact white flash overlay right on collision (t = 0.54..0.63)
    if (t >= 0.54 && t <= 0.64) {
      const fa = Math.sin(((t - 0.54) / 0.1) * Math.PI) * 0.36;
      ctx.fillStyle = `rgba(255, 255, 255, ${fa})`;
      ctx.fillRect(-10, -10, cssW + 20, cssH + 20);
    }

    ctx.restore();
    rafId = requestAnimationFrame(tick);
  };

  const play = (idOrStyle: string) => {
    guardianId = normalizeGuardianId(idOrStyle);
    particles.length = 0;
    climaxBurstDone = false;
    lastPhaseIdx = -1;
    seqStartMs = performance.now();
    lastTickMs = seqStartMs;
    playing = true;

    const target = guardianId;
    loadGuardianRenderAssets(target).then((loaded) => {
      if (destroyed || target !== guardianId) return;
      assets = loaded;
    });

    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  };

  const stop = () => {
    playing = false;
    cancelAnimationFrame(rafId);
  };

  const destroy = () => {
    destroyed = true;
    stop();
  };

  return {
    canvas,
    play,
    stop,
    destroy,
  };
}
