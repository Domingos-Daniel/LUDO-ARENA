import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import { getGuardianConfig } from '../../game/board/guardians.config';
import type { TournamentDefeatedOpponent, TournamentStage } from '../../game/modes/TournamentManager';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { getLocalizedGuardian, t } from '../../services/I18nService';
import { createFatalityPreviewCanvas, FatalityPreviewController } from './FatalityPreviewCanvas';

export interface TournamentMontageOptions {
  victories: TournamentDefeatedOpponent[];
  onComplete: () => void;
}

export interface TournamentMontageController {
  element: HTMLElement;
  dismiss: () => void;
}

function getStageLabel(stage: TournamentStage): string {
  if (stage === 'FINAL') return t('tourneyIntroStageFinal');
  if (stage === 'SEMIFINAL') return t('tourneyIntroStageSemi');
  return t('tourneyIntroStageRound1');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Champion Victory Fatality Montage: sequentially plays the Champion Guardian's
 * Fatality against every rival defeated in the Cup (Quarterfinal -> Semifinal -> Final),
 * complete with SFX, ELIMINATED stamp, progress dots, and instant Skip.
 */
export function showTournamentVictoryMontage(
  options: TournamentMontageOptions
): TournamentMontageController {
  const { victories, onComplete } = options;
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clipDurationMs = prefersReducedMotion ? 1600 : 3200;
  const stampDelayMs = Math.round(clipDurationMs * 0.54);

  const first = victories[0];
  const heroCfg = getGuardianConfig(first.human.pieceStyle);
  const heroLoc = getLocalizedGuardian(first.human.pieceStyle);

  const overlay = document.createElement('div');
  overlay.className = 'tourney-cinematic-overlay tourney-montage-overlay';
  overlay.id = 'tourney-montage-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', t('tourneyMontageTitle'));
  overlay.style.setProperty('--hero-accent', heroCfg.corPrimaria);
  overlay.style.setProperty('--clip-duration', `${clipDurationMs}ms`);

  overlay.innerHTML = `
    <div class="tourney-intro-backdrop" aria-hidden="true">
      <div class="tourney-montage-glow"></div>
      <div class="tourney-intro-vignette"></div>
    </div>

    <div class="tourney-intro-topbar">
      <div class="tourney-intro-stage-meta">
        <span class="tourney-intro-cup-tag">${t('tourneyMontageTitle')}</span>
        <div class="tourney-montage-dots" id="tourney-montage-dots" aria-hidden="true">
          ${victories
            .map((_, idx) => `<span class="tourney-montage-dot ${idx === 0 ? 'is-active' : ''}"></span>`)
            .join('')}
        </div>
      </div>
      <button type="button" class="tourney-cinematic-skip" id="btn-tourney-montage-skip">${t('tourneyMontageSkip')}</button>
    </div>

    <div class="tourney-montage-head">
      <h2 class="tourney-montage-title">${escapeHtml(heroLoc.fatalityName)}</h2>
      <p class="tourney-montage-sub" id="tourney-montage-step-label"></p>
    </div>

    <div class="tourney-montage-stage-wrap">
      <div class="tourney-montage-canvas-slot" id="tourney-montage-canvas-slot"></div>
      <div class="tourney-montage-victim-card" id="tourney-montage-victim-card">
        <img id="tourney-montage-victim-img" src="${getCreatureHeroPath(first.opponent.pieceStyle)}" alt="" />
        <div class="tourney-montage-victim-copy">
          <strong id="tourney-montage-victim-name"></strong>
          <span id="tourney-montage-victim-guardian"></span>
        </div>
        <span class="tourney-montage-stamp" id="tourney-montage-stamp">${t('tourneyMontageEliminated')}</span>
      </div>
    </div>

    <div class="tourney-intro-footer">
      <div class="tourney-cinematic-progress-track" aria-hidden="true">
        <div class="tourney-cinematic-progress-fill" id="tourney-montage-progress-fill"></div>
      </div>
      <button type="button" class="btn-secondary tourney-montage-finish-btn" id="btn-tourney-montage-finish">
        <span>${t('tourneyMontageFinish')}</span>
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('is-active'));

  const slotEl = overlay.querySelector('#tourney-montage-canvas-slot') as HTMLElement;
  const stepLabelEl = overlay.querySelector('#tourney-montage-step-label') as HTMLElement;
  const victimCardEl = overlay.querySelector('#tourney-montage-victim-card') as HTMLElement;
  const victimImgEl = overlay.querySelector('#tourney-montage-victim-img') as HTMLImageElement;
  const victimNameEl = overlay.querySelector('#tourney-montage-victim-name') as HTMLElement;
  const victimGuardianEl = overlay.querySelector('#tourney-montage-victim-guardian') as HTMLElement;
  const stampEl = overlay.querySelector('#tourney-montage-stamp') as HTMLElement;
  const progressFillEl = overlay.querySelector('#tourney-montage-progress-fill') as HTMLElement;
  const dotEls = Array.from(overlay.querySelectorAll('.tourney-montage-dot'));

  const preview: FatalityPreviewController = createFatalityPreviewCanvas();
  slotEl.appendChild(preview.canvas);

  let dismissed = false;
  let clipTimer: number | null = null;
  let stampTimer: number | null = null;
  let removeTimer: number | null = null;
  let currentIdx = 0;

  const clearTimers = () => {
    if (clipTimer !== null) {
      window.clearTimeout(clipTimer);
      clipTimer = null;
    }
    if (stampTimer !== null) {
      window.clearTimeout(stampTimer);
      stampTimer = null;
    }
  };

  const cleanupAndFinish = () => {
    if (dismissed) return;
    dismissed = true;
    clearTimers();
    window.removeEventListener('keydown', onKeyDown);
    preview.destroy();
    overlay.classList.remove('is-active');
    overlay.classList.add('is-closing');
    onComplete();
    removeTimer = window.setTimeout(() => {
      if (removeTimer !== null) window.clearTimeout(removeTimer);
      overlay.remove();
    }, prefersReducedMotion ? 40 : 280);
  };

  const playClip = (idx: number) => {
    if (dismissed) return;
    if (idx >= victories.length) {
      cleanupAndFinish();
      return;
    }

    clearTimers();
    currentIdx = idx;
    const entry = victories[idx];
    const oppCfg = getGuardianConfig(entry.opponent.pieceStyle);
    const oppLoc = getLocalizedGuardian(entry.opponent.pieceStyle);
    const atkCfg = getGuardianConfig(entry.human.pieceStyle);

    overlay.style.setProperty('--victim-accent', oppCfg.corPrimaria);
    stepLabelEl.textContent = t('tourneyMontageStep', {
      current: idx + 1,
      total: victories.length,
      stage: getStageLabel(entry.stage),
    });
    victimImgEl.src = getCreatureHeroPath(entry.opponent.pieceStyle);
    victimImgEl.alt = oppLoc.name;
    victimNameEl.textContent = entry.opponent.name;
    victimGuardianEl.textContent = oppLoc.name;
    victimCardEl.classList.remove('is-eliminated');
    stampEl.classList.remove('is-stamped');

    dotEls.forEach((dot, dIdx) => {
      dot.classList.toggle('is-done', dIdx < idx);
      dot.classList.toggle('is-active', dIdx === idx);
    });

    // Restart linear progress bar cleanly
    progressFillEl.style.animation = 'none';
    void progressFillEl.offsetWidth;
    progressFillEl.style.animation = '';

    preview.play(entry.human.pieceStyle);
    audio.playSfx(atkCfg.sfxKey);

    stampTimer = window.setTimeout(() => {
      if (dismissed) return;
      victimCardEl.classList.add('is-eliminated');
      stampEl.classList.add('is-stamped');
      haptic.medium();
    }, stampDelayMs);

    clipTimer = window.setTimeout(() => {
      playClip(currentIdx + 1);
    }, clipDurationMs);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      audio.playSfx('button');
      cleanupAndFinish();
    }
  };

  overlay.querySelector('#btn-tourney-montage-skip')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    cleanupAndFinish();
  });

  overlay.querySelector('#btn-tourney-montage-finish')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    cleanupAndFinish();
  });

  window.addEventListener('keydown', onKeyDown);
  playClip(0);

  return {
    element: overlay,
    dismiss: cleanupAndFinish,
  };
}
