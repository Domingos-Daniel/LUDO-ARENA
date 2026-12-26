import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { t as tr } from '../../services/I18nService';
import { DICE_IMPACT_RATIO, getDiceRollDurationMs } from '../../game/core/diceTiming';

export interface Dice3DOptions {
  onRollClick?: () => void;
  size?: number;
}

/**
 * True 3D CSS Obsidian & Brushed Gold Cube Die.
 * Opposite faces strictly sum to 7 (1-6, 2-5, 3-4) — impossible to render duplicate faces.
 * Smooth continuous multi-axis physics toss synchronized tightly with GameEngine settle timing.
 */
export class Dice3D {
  private container: HTMLElement;
  private wrapperEl!: HTMLElement;
  private sceneEl!: HTMLElement;
  private cubeEl!: HTMLElement;
  private shadowEl!: HTMLElement;
  private isRolling = false;
  private canRoll = false;
  private currentValue = 1;
  private onRollClick?: () => void;
  private rafId: number | null = null;
  private safetyTimer: ReturnType<typeof setTimeout> | null = null;
  private landPulseTimer: ReturnType<typeof setTimeout> | null = null;
  private extraTurnTimer: ReturnType<typeof setTimeout> | null = null;
  private visibilityResumeHandler: (() => void) | null = null;

  // Cumulative 3D Euler angles so every roll tumbles forward naturally from its resting pose
  private rotX = 0;
  private rotY = 0;
  private rotZ = 0;

  constructor(options: Dice3DOptions = {}) {
    this.onRollClick = options.onRollClick;
    this.container = document.createElement('div');
    this.container.className = 'dice-3d-stage';
    this.buildDom();
  }

  public getElement(): HTMLElement {
    return this.container;
  }

  private buildDom(): void {
    this.container.innerHTML = `
      <div class="dice-3d-wrapper" id="dice-3d-wrapper">
        <div class="dice-3d-shadow" id="dice-shadow"></div>
        <div class="dice-3d-scene" id="dice-scene">
          <div class="dice-3d-tilt">
            <div class="dice-3d-cube theme-RED" id="dice-cube">
              <!-- Face 1 (Front) — opposite 6 (Back) -->
              <div class="dice-face-3d face-front" data-face="1">
                <span class="pip pip-center ruby-gold"></span>
              </div>
              <!-- Face 6 (Back) — opposite 1 (Front) -->
              <div class="dice-face-3d face-back" data-face="6">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-mid-left"></span>
                <span class="pip pip-mid-right"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 3 (Right) — opposite 4 (Left) -->
              <div class="dice-face-3d face-right" data-face="3">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-center"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 4 (Left) — opposite 3 (Right) -->
              <div class="dice-face-3d face-left" data-face="4">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 5 (Top) — opposite 2 (Bottom) -->
              <div class="dice-face-3d face-top" data-face="5">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-center"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 2 (Bottom) — opposite 5 (Top) -->
              <div class="dice-face-3d face-bottom" data-face="2">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.wrapperEl = this.container.querySelector('#dice-3d-wrapper') as HTMLElement;
    this.sceneEl = this.container.querySelector('#dice-scene') as HTMLElement;
    this.cubeEl = this.container.querySelector('#dice-cube') as HTMLElement;
    this.shadowEl = this.container.querySelector('#dice-shadow') as HTMLElement;

    this.applyRotation(0, 0, 0);

    this.wrapperEl.setAttribute('role', 'button');
    this.wrapperEl.setAttribute('aria-label', tr('diceRollAria'));
    this.wrapperEl.addEventListener('click', () => {
      if (this.canRoll && !this.isRolling && this.onRollClick) {
        this.onRollClick();
      }
    });
  }

  public setCanRoll(can: boolean): void {
    this.canRoll = can;
    this.wrapperEl?.classList.toggle('can-roll', can);
  }

  public setPlayerTheme(color: string, accentGlow?: string): void {
    if (this.cubeEl) {
      this.cubeEl.className = `dice-3d-cube theme-${color.toUpperCase()}`;
      if (accentGlow) {
        this.cubeEl.style.setProperty('--dice-rim-glow', accentGlow);
      } else {
        this.cubeEl.style.removeProperty('--dice-rim-glow');
      }
    }
  }

  public triggerExtraTurnGlow(): void {
    if (!this.wrapperEl) return;
    if (this.extraTurnTimer !== null) {
      clearTimeout(this.extraTurnTimer);
      this.extraTurnTimer = null;
    }
    this.wrapperEl.classList.remove('extra-turn');
    requestAnimationFrame(() => {
      this.wrapperEl?.classList.add('extra-turn');
    });
    this.extraTurnTimer = setTimeout(() => {
      this.extraTurnTimer = null;
      this.wrapperEl?.classList.remove('extra-turn');
    }, 600);
  }

  public getCurrentValue(): number {
    return this.currentValue;
  }

  public snapTo(value: number): void {
    const finalValue = Math.max(1, Math.min(6, Math.round(value)));
    const baseAngles: Record<number, { x: number; y: number }> = {
      1: { x: 0, y: 0 },
      2: { x: 90, y: 0 },
      3: { x: 0, y: -90 },
      4: { x: 0, y: 90 },
      5: { x: -90, y: 0 },
      6: { x: 180, y: 0 },
    };
    this.clearPendingRoll();
    this.isRolling = false;
    this.currentValue = finalValue;
    const target = baseAngles[finalValue] || { x: 0, y: 0 };
    this.applyRotation(target.x, target.y, 0);
    if (this.sceneEl) {
      this.sceneEl.style.transform = '';
      this.sceneEl.style.transition = '';
    }
    if (this.shadowEl) {
      this.shadowEl.style.transform = '';
      this.shadowEl.style.opacity = '';
    }
    this.wrapperEl?.setAttribute('aria-label', tr('diceFaceAria', { value: finalValue }));
  }

  private clearPendingRoll(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (this.landPulseTimer !== null) {
      clearTimeout(this.landPulseTimer);
      this.landPulseTimer = null;
    }
    if (this.extraTurnTimer !== null) {
      clearTimeout(this.extraTurnTimer);
      this.extraTurnTimer = null;
    }
    if (this.visibilityResumeHandler) {
      document.removeEventListener('visibilitychange', this.visibilityResumeHandler);
      this.visibilityResumeHandler = null;
    }
    this.wrapperEl?.classList.remove('rolling', 'landed', 'is-six');
  }

  /**
   * True 3D gravity-arc toss synchronized with GameEngine via getDiceRollDurationMs().
   * Includes a wall-clock safety deadline so a single slow GPU frame never strands the die mid-air.
   */
  public rollTo(
    targetValue: number,
    onComplete?: () => void,
    speedMultiplier: number = 1,
    enableHaptics: boolean = true
  ): void {
    this.clearPendingRoll();
    this.sceneEl.style.transform = '';
    this.sceneEl.style.transition = '';
    this.shadowEl.style.transform = '';
    this.shadowEl.style.opacity = '';
    this.isRolling = false;

    const finalValue = Math.max(1, Math.min(6, Math.round(targetValue)));
    this.isRolling = true;
    this.currentValue = finalValue;
    this.setCanRoll(false);
    this.wrapperEl?.classList.add('rolling');

    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();

    audio.playSfx('diceRoll', { speedMultiplier });

    // Target Euler rotations that bring each face straight toward the camera
    const baseAngles: Record<number, { x: number; y: number }> = {
      1: { x: 0, y: 0 },
      2: { x: 90, y: 0 },
      3: { x: 0, y: -90 },
      4: { x: 0, y: 90 },
      5: { x: -90, y: 0 },
      6: { x: 180, y: 0 },
    };

    const target = baseAngles[finalValue] || { x: 0, y: 0 };
    const startX = this.rotX;
    const startY = this.rotY;
    const startZ = this.rotZ;

    const dirX = Math.random() > 0.25 ? 1 : -1;
    const dirY = Math.random() > 0.5 ? 1 : -1;

    const endX = Math.round(startX / 360) * 360 + dirX * 360 + target.x;
    const endY = Math.round(startY / 360) * 360 + dirY * 360 + target.y;
    const endZ = Math.round(startZ / 360) * 360;

    const totalDuration = getDiceRollDurationMs(speedMultiplier);
    const impactRatio = DICE_IMPACT_RATIO;
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 900;
    const peakHeight = isNarrow ? 16 : 26;
    const reboundHeight = isNarrow ? 4 : 6;
    let impactTriggered = false;
    let completed = false;

    const finishRoll = () => {
      if (completed) return;
      completed = true;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.safetyTimer !== null) {
        clearTimeout(this.safetyTimer);
        this.safetyTimer = null;
      }
      if (this.visibilityResumeHandler) {
        document.removeEventListener('visibilitychange', this.visibilityResumeHandler);
        this.visibilityResumeHandler = null;
      }
      if (!impactTriggered) {
        impactTriggered = true;
        audio.playSfx('diceResult');
        if (enableHaptics) haptic.light();
      }
      this.wrapperEl?.classList.remove('rolling');
      this.applyRotation(endX, endY, endZ);
      this.sceneEl.style.transform = '';
      this.sceneEl.style.transition = '';
      this.shadowEl.style.transform = '';
      this.shadowEl.style.opacity = '';
      this.isRolling = false;
      this.wrapperEl?.setAttribute('aria-label', tr('diceFaceAria', { value: finalValue }));
      this.wrapperEl?.classList.add('landed');
      if (finalValue === 6) {
        this.wrapperEl?.classList.add('is-six');
      }
      this.landPulseTimer = setTimeout(() => {
        this.landPulseTimer = null;
        this.wrapperEl?.classList.remove('landed', 'is-six');
      }, finalValue === 6 ? 480 : 220);
      if (onComplete) onComplete();
    };

    const startTime = performance.now();
    const finishAfterBackgroundPause = () => {
      if (document.visibilityState !== 'visible' || completed) return;
      finishRoll();
    };
    this.visibilityResumeHandler = finishAfterBackgroundPause;
    this.sceneEl.style.transition = 'none';
    this.cubeEl.style.transition = 'none';

    // Wall-clock guarantee: never leave the cube spinning past its scheduled landing moment
    this.safetyTimer = setTimeout(finishRoll, totalDuration + 40);

    const tick = (now: number) => {
      if (completed) return;
      const elapsed = Math.max(0, now - startTime);
      const t = Math.min(1, elapsed / totalDuration);

      let liftY = 0;
      let scaleXZ = 1;
      let scaleY = 1;
      let curX = endX;
      let curY = endY;
      let curZ = endZ;

      if (t < impactRatio) {
        const u = t / impactRatio;
        // Smooth parabolic arc peaking slightly earlier for weighty gravity feel
        const arcU = Math.pow(u, 0.92);
        liftY = -4 * peakHeight * arcU * (1 - arcU);
        // Fast explosive release gliding silky-smooth into exact landing face
        const spinEase = 1 - Math.pow(1 - u, 4);
        curX = startX + (endX - startX) * spinEase;
        curY = startY + (endY - startY) * spinEase;
        curZ = startZ + (endZ - startZ) * spinEase + Math.sin(u * Math.PI) * (dirX * 14);

        const airScale = 1 + 0.13 * Math.sin(u * Math.PI);
        scaleXZ = airScale;
        scaleY = airScale;
      } else {
        if (!impactTriggered) {
          impactTriggered = true;
          audio.playSfx('diceResult');
          if (enableHaptics) haptic.light();
        }

        const b = (t - impactRatio) / (1 - impactRatio);
        if (b < 0.34) {
          // Cushioned felt impact compression
          const c = Math.sin((b / 0.34) * Math.PI);
          scaleXZ = 1 + 0.08 * c;
          scaleY = 1 - 0.1 * c;
          liftY = 1.4 * c;
          const wobble = c * c;
          curX = endX + dirX * 3.2 * wobble;
          curY = endY - dirY * 2.2 * wobble;
          curZ = endZ;
        } else {
          // Silky damped harmonic rebound settling rock-solid on the face
          const h = (b - 0.34) / 0.66;
          const damping = Math.exp(-4.6 * h);
          liftY = -4 * reboundHeight * h * (1 - h) * (1 - 0.35 * h);
          const settle = Math.sin(h * Math.PI * 2.2) * damping * 4.5;
          curX = endX + dirX * settle;
          curY = endY + dirY * settle * 0.4;
          curZ = endZ;
        }
      }

      const heightRatio = Math.min(1, Math.abs(liftY) / peakHeight);
      const shadowScale = 1 - 0.42 * heightRatio;
      const shadowOpacity = 0.88 - 0.52 * heightRatio;

      this.sceneEl.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${scaleXZ.toFixed(3)}, ${scaleY.toFixed(3)})`;
      this.shadowEl.style.transform = `scale(${shadowScale.toFixed(3)})`;
      this.shadowEl.style.opacity = shadowOpacity.toFixed(3);
      this.cubeEl.style.transform = `rotateX(${curX.toFixed(2)}deg) rotateY(${curY.toFixed(2)}deg) rotateZ(${curZ.toFixed(2)}deg)`;

      if (t < 1) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        finishRoll();
      }
    };

    document.addEventListener('visibilitychange', finishAfterBackgroundPause);
    this.rafId = requestAnimationFrame(tick);
  }

  private applyRotation(x: number, y: number, z: number): void {
    this.rotX = x;
    this.rotY = y;
    this.rotZ = z;
    this.cubeEl.style.transform = `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;
  }
}
