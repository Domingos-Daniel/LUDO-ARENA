import {
  GUARDIANS_MANIFEST,
  GUARDIAN_FATALITY_BEATS,
  GUARDIAN_FATALITY_PORTRAIT_PATHS,
  GuardianId,
  PHOENIX_NOBASE_FRAME_HEIGHT,
  PHOENIX_NOBASE_FRAME_WIDTH,
  PHOENIX_NOBASE_STRIP_PATH,
  normalizeGuardianId,
} from '../../game/board/guardians.config';
import { getLocalizedGuardian, t as tr } from '../../services/I18nService';
import { loadGuardianRenderAssets } from './GuardianShowcaseCanvas';
import {
  AcidDrip,
  ElementalParticle,
  createAcidDrips,
  renderElementalTakeover,
  seedParticlesForGuardian,
} from './FatalityScreenFx';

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

const phoenixStripImg = new Image();
phoenixStripImg.decoding = 'async';
let phoenixStripRequested = false;
function ensurePhoenixStripLoaded(): HTMLImageElement {
  if (!phoenixStripRequested) {
    phoenixStripRequested = true;
    phoenixStripImg.src = PHOENIX_NOBASE_STRIP_PATH;
  }
  return phoenixStripImg;
}

const portraitCache = new Map<GuardianId, HTMLImageElement>();
function getPortraitImg(id: GuardianId): HTMLImageElement {
  let img = portraitCache.get(id);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = GUARDIAN_FATALITY_PORTRAIT_PATHS[id];
    portraitCache.set(id, img);
  }
  return img;
}

const prewarmedPortraits = new Set<GuardianId>();
export function preloadFatalityAssets(preferredGuardianId?: string, guardianIds?: GuardianId[]): void {
  const decodeSafe = (img: HTMLImageElement) => {
    if (img.complete && img.naturalWidth > 0 && typeof img.decode === 'function') {
      void img.decode().catch(() => {});
    } else if (typeof img.decode === 'function') {
      img.addEventListener('load', () => {
        void img.decode().catch(() => {});
      }, { once: true });
    }
  };

  const normalizedPref = preferredGuardianId ? normalizeGuardianId(preferredGuardianId) : undefined;
  const targets: GuardianId[] =
    guardianIds && guardianIds.length > 0
      ? guardianIds
      : (Object.keys(GUARDIAN_FATALITY_PORTRAIT_PATHS) as GuardianId[]);

  if (!guardianIds || targets.includes('solar-phoenix') || normalizedPref === 'solar-phoenix') {
    decodeSafe(ensurePhoenixStripLoaded());
  }

  const scheduleDecode = (gid: GuardianId, delayMs: number) => {
    if (prewarmedPortraits.has(gid)) return;
    prewarmedPortraits.add(gid);
    const run = () => decodeSafe(getPortraitImg(gid));
    if (delayMs <= 0) {
      run();
    } else {
      window.setTimeout(run, delayMs);
    }
  };

  targets.forEach((gid, idx) => {
    scheduleDecode(gid, idx * 90);
  });

  if (normalizedPref) {
    void loadGuardianRenderAssets(normalizedPref);
  }
}

/**
 * Real 60fps Canvas Fatality choreography preview player (auto-plays and loops smoothly).
 * Mirrors the live 6-beat choreography, pedestal-free Solar Phoenix, sinister close-up
 * top-left cut-in portrait, and full-canvas elemental takeover overlays.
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
  let lastBeatIdx = -1;
  const particles: ActionParticle[] = [];
  let elementalParticles: ElementalParticle[] = [];
  let acidDrips: AcidDrip[] = createAcidDrips();

  const ACTIVE_SEC = 2.8;
  const CYCLE_SEC = 3.45;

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
    ctx.scale(scaleX * 1.24, scaleY * 1.24);

    const bodyColor = whiteFlash > 0.4 ? '#ffffff' : '#dc2626';
    const rimColor = whiteFlash > 0.4 ? '#fef08a' : '#fca5a5';

    ctx.fillStyle = whiteFlash > 0.4 ? '#ffffff' : '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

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
    alpha: number,
    originY: number = 0.88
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
    ctx.drawImage(img, fx, fy, fw, fh, -dw * 0.5, -dh * originY, dw, dh);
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
      lastBeatIdx = -1;
    }

    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 420;
    const cssH = canvas.clientHeight || 256;
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      elementalParticles = seedParticlesForGuardian(guardianId, cssW, cssH);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const manifest = GUARDIANS_MANIFEST[guardianId];
    const beats = GUARDIAN_FATALITY_BEATS[guardianId];
    const t = Math.min(1, cycleElapsed / ACTIVE_SEC);

    // Resolve active beat (0..5) from normalized durationRatio
    let acc = 0;
    let beatIdx = beats.length - 1;
    let beatLocal = 1;
    for (let i = 0; i < beats.length; i++) {
      const next = acc + beats[i].durationRatio;
      if (t <= next || i === beats.length - 1) {
        beatIdx = i;
        beatLocal = Math.max(0, Math.min(1, (t - acc) / Math.max(0.01, beats[i].durationRatio)));
        break;
      }
      acc = next;
    }
    const activeBeat = beats[beatIdx];

    if (beatIdx !== lastBeatIdx) {
      lastBeatIdx = beatIdx;
      const loc = getLocalizedGuardian(guardianId);
      const beatLabel = loc.beatLabels[beatIdx] || activeBeat.label;
      onStepLabel?.(`${tr('menuPhaseLabel')} ${beatIdx + 1}/${beats.length} · ${beatLabel}`);
    }

    // Screen shake on impact beats
    let shakeX = 0;
    let shakeY = 0;
    if (activeBeat.shake) {
      const decay = 1 - beatLocal * 0.7;
      const amp = activeBeat.shake * 280 * decay;
      shakeX = (Math.random() - 0.5) * amp * 2;
      shakeY = (Math.random() - 0.5) * amp * 2;
    }

    // Step elemental takeover particles
    for (const pt of elementalParticles) {
      pt.x += pt.vx * dt * 0.55;
      pt.y += pt.vy * dt * 0.55;
      pt.rot += pt.vRot * dt;
      if (guardianId === 'void-leviathan' || guardianId === 'venomous-wyrm' || guardianId === 'solar-phoenix') {
        if (pt.y < -30) {
          pt.y = cssH + 16;
          pt.x = Math.random() * cssW;
        }
      } else if (guardianId === 'chrono-scarab') {
        if (pt.x > cssW + 40) {
          pt.x = -40;
          pt.y = Math.random() * cssH;
        }
      } else if (guardianId === 'shadow-oni') {
        pt.vy += 260 * dt;
        if (pt.y > cssH + 20) {
          pt.y = cssH * 0.48;
          pt.x = cssW * (0.25 + Math.random() * 0.5);
          pt.vy = -(90 + Math.random() * 140);
        }
      } else if (pt.x < -30 || pt.x > cssW + 30 || pt.y < -30 || pt.y > cssH + 30) {
        pt.x = cssW * 0.5;
        pt.y = cssH * 0.52;
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.save();
    ctx.translate(shakeX, shakeY);

    const floorY = cssH * 0.84;
    const baseHeroX = cssW * 0.27;
    const victimBaseX = cssW * 0.76;

    // Arena base backdrop
    const bgGrad = ctx.createRadialGradient(cssW * 0.5, floorY - 40, 12, cssW * 0.5, floorY - 20, cssW * 0.65);
    bgGrad.addColorStop(0, `${manifest.colors.primary}40`);
    bgGrad.addColorStop(0.65, '#0b152a');
    bgGrad.addColorStop(1, '#050a16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-12, -12, cssW + 24, cssH + 24);

    // Arena stone ellipse
    ctx.fillStyle = 'rgba(15, 29, 56, 0.85)';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5, floorY + 6, cssW * 0.44, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `${manifest.colors.vfx}66`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Backdrop elemental takeover wash (soft layer underneath actors)
    ctx.save();
    ctx.globalAlpha = 0.68;
    renderElementalTakeover(
      ctx,
      cssW,
      cssH,
      guardianId,
      t,
      now / 1000,
      false,
      elementalParticles,
      acidDrips
    );
    ctx.restore();

    // Compute 6-beat choreography coordinates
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

    if (beatIdx === 0) {
      // Windup
      const p = easeInOutQuad(beatLocal);
      gx = baseHeroX - p * 12;
      gsx = 1 + 0.08 * p;
      gsy = 1 - 0.08 * p;
      vx = victimBaseX + Math.sin(now * 0.05) * 1.8 * p;
    } else if (beatIdx === 1) {
      // Approach / raise / slither
      const p = easeOutCubic(beatLocal);
      if (guardianId === 'shadow-oni') {
        gx = baseHeroX - 12 + (cssW * 0.46 - (baseHeroX - 12)) * p;
        grot = -0.14 * p;
      } else if (guardianId === 'solar-phoenix') {
        gx = baseHeroX + (cssW * 0.44 - baseHeroX) * p;
        gy = floorY - 38 * p;
        grot = 0.16 * p;
      } else if (guardianId === 'venomous-wyrm') {
        gx = baseHeroX + 36 * p;
        gy = floorY; // strict slither!
      } else {
        gx = baseHeroX + 24 * p;
        gy = floorY - 12 * p;
      }
      vx = victimBaseX + Math.sin(now * 0.08) * 3;
    } else if (beatIdx === 2) {
      // Apex leap / lunge / swoop / crown
      const p = easeOutCubic(beatLocal);
      if (guardianId === 'shadow-oni') {
        gx = cssW * 0.46 + (victimBaseX - 38 - cssW * 0.46) * p;
        gy = floorY - Math.sin(p * Math.PI) * 86;
        grot = -0.22 + p * 0.42;
        if (Math.random() < 0.7) {
          spawnParticle(gx, gy - 36, -16, 10, 6, '#a855f7', 0.25, 'orb');
        }
      } else if (guardianId === 'solar-phoenix') {
        gx = cssW * 0.44 + (victimBaseX - 34 - cssW * 0.44) * p;
        gy = floorY - 38 - Math.sin(p * Math.PI) * 44;
        grot = 0.18 - p * 0.35;
      } else if (guardianId === 'venomous-wyrm') {
        gx = baseHeroX + 36 + 24 * p;
        gy = floorY;
      } else {
        gx = baseHeroX + 24 + 20 * p;
        gy = floorY - 26 * p;
      }
      vflash = p > 0.7 ? 0.85 : 0;
    } else if (beatIdx === 3) {
      // Primary IMPACT beat!
      if (!climaxBurstDone) {
        climaxBurstDone = true;
        for (let i = 0; i < 28; i++) {
          const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.25;
          const spd = 70 + Math.random() * 155;
          const col = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? manifest.colors.vfx : manifest.colors.secondary;
          spawnParticle(
            victimBaseX,
            floorY - 24,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 45,
            3 + Math.random() * 4.5,
            col,
            0.55 + Math.random() * 0.4,
            guardianId === 'astral-golem' ? 'shard' : 'spark'
          );
        }
      }
      vflash = beatLocal < 0.3 ? 1 : 0;
      if (guardianId === 'shadow-oni') {
        gx = victimBaseX - 38;
        gy = floorY;
        gsx = 1.2 - beatLocal * 0.14;
        gsy = 0.84 + beatLocal * 0.16;
        vx = victimBaseX + beatLocal * 42;
        vy = floorY - Math.sin(beatLocal * Math.PI * 0.7) * 62;
        vrot = beatLocal * 4.5;
        valpha = 1 - beatLocal * 0.65;
      } else if (guardianId === 'venomous-wyrm') {
        gx = baseHeroX + 54;
        gy = floorY;
        vsx = 1 + beatLocal * 0.45;
        vsy = 1 - beatLocal * 0.65;
        valpha = 1 - beatLocal * 0.7;
      } else if (guardianId === 'solar-phoenix') {
        gx = cssW * 0.52;
        gy = floorY - 28;
        gsx = 1.18;
        gsy = 1.18;
        vy = floorY - beatLocal * 44;
        valpha = 1 - beatLocal * 0.75;
      } else {
        gx = baseHeroX + 42;
        gy = floorY - 22;
        vsx = Math.max(0.15, 1 - beatLocal * 0.75);
        vsy = Math.max(0.15, 1 - beatLocal * 0.75);
        vrot = beatLocal * 5;
        valpha = 1 - beatLocal * 0.75;
      }
    } else {
      // Beat 4 & 5: Show impact / roar / sinister grin celebration
      valpha = 0;
      if (guardianId === 'shadow-oni') {
        gx = cssW * 0.44;
        gy = floorY - (beatIdx === 4 ? Math.sin(beatLocal * Math.PI) * 14 : 0);
        gsx = 1.14;
        gsy = 1.14;
      } else if (guardianId === 'solar-phoenix') {
        gx = cssW * 0.5;
        gy = floorY - 46 - beatLocal * 12;
        gsx = 1.24;
        gsy = 1.24;
      } else {
        gx = baseHeroX + 34;
        gy = guardianId === 'venomous-wyrm' ? floorY : floorY - 14;
        gsx = 1.14;
        gsy = 1.14;
      }
    }

    // Beam / stream effects for Wyrm, Scarab, Golem during impact beats
    if ((beatIdx === 3 || beatIdx === 4) && guardianId === 'venomous-wyrm') {
      const startX = gx + 34;
      const startY = gy - cssH * 0.52;
      const grad = ctx.createLinearGradient(startX, startY, victimBaseX, floorY - 24);
      grad.addColorStop(0, '#ecfccb');
      grad.addColorStop(0.5, '#84cc16');
      grad.addColorStop(1, '#16a34a');
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 11 + Math.sin(now * 0.08) * 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo((startX + victimBaseX) * 0.5, startY - 14, victimBaseX, floorY - 26);
      ctx.stroke();
      ctx.restore();
    } else if (beatIdx === 4 && guardianId === 'astral-golem') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const beamGrad = ctx.createLinearGradient(victimBaseX, 0, victimBaseX, floorY);
      beamGrad.addColorStop(0, 'rgba(233, 213, 255, 0.95)');
      beamGrad.addColorStop(0.5, 'rgba(147, 51, 234, 0.78)');
      beamGrad.addColorStop(1, 'rgba(192, 132, 252, 0.1)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(victimBaseX - 30, 0, 60, floorY + 10);
      ctx.restore();
    } else if ((beatIdx === 3 || beatIdx === 4) && guardianId === 'chrono-scarab') {
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx + 18, gy - 44);
      ctx.lineTo(victimBaseX, floorY - 22);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Rival Pawn Target
    drawPawn(ctx, vx, vy, vsx, vsy, vrot, valpha, vflash);

    // Draw Guardian sprite (pedestal-free strip for Solar Phoenix!)
    const spriteH = cssH * 0.66;
    if (activeBeat.customTexture === 'phoenix-nobase' && phoenixStripImg.complete && phoenixStripImg.naturalWidth > 0) {
      const idx = Math.max(0, Math.min(5, activeBeat.customFrameIndex ?? 0));
      const frame: AtlasFrame = {
        x: idx * PHOENIX_NOBASE_FRAME_WIDTH,
        y: 0,
        w: PHOENIX_NOBASE_FRAME_WIDTH,
        h: PHOENIX_NOBASE_FRAME_HEIGHT,
      };
      drawSpriteFrame(ctx, phoenixStripImg, frame, gx, gy, spriteH * 0.95, gsx, gsy, grot, 1, 0.84);
    } else if (assets) {
      const baseImg = assets.baseImg;
      const frame = assets.baseFrames[activeBeat.frame] || assets.baseFrames['idle_0'] || null;
      if (frame && baseImg.complete && baseImg.naturalWidth > 0) {
        drawSpriteFrame(ctx, baseImg, frame, gx, gy, spriteH, gsx, gsy, grot, 1);
      } else if (assets.heroImg.complete && assets.heroImg.naturalWidth > 0) {
        drawSpriteFrame(ctx, assets.heroImg, null, gx, gy, spriteH, gsx, gsy, grot, 1);
      }
    }

    // Impact particles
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
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Mini sinister face cut-in in the top-left corner of the preview too!
    const pImg = getPortraitImg(guardianId);
    if (pImg.complete && pImg.naturalWidth > 0) {
      const box = Math.round(Math.min(72, cssH * 0.28));
      const pad = 10;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pad, pad);
      ctx.lineTo(pad + box, pad);
      ctx.lineTo(pad + box - 7, pad + box);
      ctx.lineTo(pad, pad + box);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#090412';
      ctx.fillRect(pad, pad, box, box);
      const z = 1.12 + 0.08 * Math.sin(now * 0.006);
      const dw = box * z;
      const dh = box * z;
      ctx.drawImage(pImg, pad + (box - dw) / 2, pad + (box - dh) / 2, dw, dh);
      ctx.restore();
      ctx.strokeStyle = manifest.colors.vfx;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    rafId = requestAnimationFrame(tick);
  };

  const play = (idOrStyle: string) => {
    guardianId = normalizeGuardianId(idOrStyle);
    particles.length = 0;
    climaxBurstDone = false;
    lastBeatIdx = -1;
    seqStartMs = performance.now();
    lastTickMs = seqStartMs;
    acidDrips = createAcidDrips();
    elementalParticles = seedParticlesForGuardian(guardianId, canvas.clientWidth || 420, canvas.clientHeight || 256);
    getPortraitImg(guardianId);
    if (guardianId === 'solar-phoenix') {
      ensurePhoenixStripLoaded();
    }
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
