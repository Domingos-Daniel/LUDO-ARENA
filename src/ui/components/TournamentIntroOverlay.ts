import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import { getGuardianConfig } from '../../game/board/guardians.config';
import type { TournamentStage } from '../../game/modes/TournamentManager';
import type { Player } from '../../game/players/Player';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { getLocalizedGuardian, t } from '../../services/I18nService';

export interface TournamentIntroOptions {
  stage: TournamentStage;
  players: Player[];
  onComplete: () => void;
}

export interface TournamentIntroController {
  element: HTMLElement;
  dismiss: () => void;
}

function getStageTitle(stage: TournamentStage): string {
  if (stage === 'FINAL') return t('tourneyIntroStageFinal');
  if (stage === 'SEMIFINAL') return t('tourneyIntroStageSemi');
  return t('tourneyIntroStageRound1');
}

function getStageIndex(stage: TournamentStage): number {
  if (stage === 'FINAL') return 2;
  if (stage === 'SEMIFINAL') return 1;
  return 0;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Full-screen dramatic pre-battle VS clash shown before each fresh Tournament match.
 * Displays the combatants' Guardians in glory with elemental halos, SFX cues,
 * auto-advance timer, and instant Skip control.
 */
export function showTournamentIntroOverlay(
  options: TournamentIntroOptions
): TournamentIntroController {
  const { stage, players, onComplete } = options;
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const human = players.find((p) => p.type === 'HUMAN') || players[0];
  const rivals = players.filter((p) => p.id !== human?.id);
  const primaryRival = rivals[0] || players[1] || human;

  const humanCfg = getGuardianConfig(human.pieceStyle);
  const humanLoc = getLocalizedGuardian(human.pieceStyle);
  const rivalCfg = getGuardianConfig(primaryRival.pieceStyle);
  const rivalLoc = getLocalizedGuardian(primaryRival.pieceStyle);
  const stageIdx = getStageIndex(stage);
  const durationMs = prefersReducedMotion ? 1600 : 3800;

  const overlay = document.createElement('div');
  overlay.className = `tourney-cinematic-overlay tourney-intro-overlay is-stage-${stage.toLowerCase()}`;
  overlay.id = 'tourney-intro-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', `${getStageTitle(stage)} · ${human.name} VS ${primaryRival.name}`);
  overlay.style.setProperty('--left-accent', humanCfg.corPrimaria);
  overlay.style.setProperty('--right-accent', rivalCfg.corPrimaria);
  overlay.style.setProperty('--intro-duration', `${durationMs}ms`);

  const multiRivalHtml =
    rivals.length > 1
      ? `
        <div class="tourney-intro-multi-rivals">
          ${rivals
            .map((rv) => {
              const cfg = getGuardianConfig(rv.pieceStyle);
              const loc = getLocalizedGuardian(rv.pieceStyle);
              return `
                <div class="tourney-intro-mini-rival" style="--fighter-accent: ${cfg.corPrimaria};">
                  <div class="tourney-intro-mini-img-wrap">
                    <img src="${getCreatureHeroPath(rv.pieceStyle)}" alt="${escapeHtml(loc.name)}" />
                  </div>
                  <strong>${escapeHtml(rv.name)}</strong>
                  <span>${escapeHtml(loc.name)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      `
      : `
        <div class="tourney-intro-fighter is-right" style="--fighter-accent: ${rivalCfg.corPrimaria};">
          <div class="tourney-intro-aura" aria-hidden="true"></div>
          <div class="tourney-intro-sprite-stage">
            <img src="${getCreatureHeroPath(primaryRival.pieceStyle)}" alt="${escapeHtml(rivalLoc.name)}" class="tourney-intro-sprite is-mirrored" />
            <div class="tourney-intro-pedestal" aria-hidden="true"></div>
          </div>
          <div class="tourney-intro-meta">
            <span class="tourney-intro-player-name">${escapeHtml(primaryRival.name)}</span>
            <strong class="tourney-intro-guardian">${escapeHtml(rivalLoc.name)}</strong>
            <span class="tourney-intro-fatality">${escapeHtml(rivalLoc.fatalityName)}</span>
          </div>
        </div>
      `;

  overlay.innerHTML = `
    <div class="tourney-intro-backdrop" aria-hidden="true">
      <div class="tourney-intro-split is-left"></div>
      <div class="tourney-intro-split is-right"></div>
      <div class="tourney-intro-vignette"></div>
      <div class="tourney-intro-embers">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
    </div>

    <div class="tourney-intro-topbar">
      <div class="tourney-intro-stage-meta">
        <span class="tourney-intro-cup-tag">${t('tourneyIntroBadge')}</span>
        <div class="tourney-intro-stepper" aria-hidden="true">
          <span class="${stageIdx === 0 ? 'active' : 'done'}">${t('tourneyStep1Short')}</span>
          <i></i>
          <span class="${stageIdx === 1 ? 'active' : stageIdx > 1 ? 'done' : ''}">${t('tourneyStep2Short')}</span>
          <i></i>
          <span class="${stageIdx === 2 ? 'active' : ''}">${t('tourneyStep3Short')}</span>
        </div>
      </div>
      <button type="button" class="tourney-cinematic-skip" id="btn-tourney-intro-skip">${t('tourneyIntroSkip')}</button>
    </div>

    <h2 class="tourney-intro-stage-title">${getStageTitle(stage)}</h2>

    <div class="tourney-intro-arena ${rivals.length > 1 ? 'is-multi' : ''}">
      <div class="tourney-intro-fighter is-left" style="--fighter-accent: ${humanCfg.corPrimaria};">
        <div class="tourney-intro-aura" aria-hidden="true"></div>
        <div class="tourney-intro-sprite-stage">
          <img src="${getCreatureHeroPath(human.pieceStyle)}" alt="${escapeHtml(humanLoc.name)}" class="tourney-intro-sprite" />
          <div class="tourney-intro-pedestal" aria-hidden="true"></div>
        </div>
        <div class="tourney-intro-meta">
          <span class="tourney-intro-player-name">${escapeHtml(human.name)}</span>
          <strong class="tourney-intro-guardian">${escapeHtml(humanLoc.name)}</strong>
          <span class="tourney-intro-fatality">${escapeHtml(humanLoc.fatalityName)}</span>
        </div>
      </div>

      <div class="tourney-intro-vs-emblem" aria-hidden="true">
        <span class="tourney-intro-vs-slash"></span>
        <span class="tourney-intro-vs-text">${t('tourneyIntroVs')}</span>
      </div>

      ${multiRivalHtml}
    </div>

    <div class="tourney-intro-footer">
      <div class="tourney-cinematic-progress-track" aria-hidden="true">
        <div class="tourney-cinematic-progress-fill"></div>
      </div>
      <button type="button" class="btn-primary tourney-intro-start-btn" id="btn-tourney-intro-start">
        <span>${t('tourneyIntroStart')}</span>
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('is-active'));

  let dismissed = false;
  let autoTimer: number | null = null;
  let sfxTimer: number | null = null;
  let removeTimer: number | null = null;

  const cleanupAndFinish = () => {
    if (dismissed) return;
    dismissed = true;
    if (autoTimer !== null) window.clearTimeout(autoTimer);
    if (sfxTimer !== null) window.clearTimeout(sfxTimer);
    window.removeEventListener('keydown', onKeyDown);
    overlay.classList.remove('is-active');
    overlay.classList.add('is-closing');
    onComplete();
    removeTimer = window.setTimeout(() => {
      if (removeTimer !== null) window.clearTimeout(removeTimer);
      overlay.remove();
    }, prefersReducedMotion ? 40 : 280);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      audio.playSfx('button');
      cleanupAndFinish();
    }
  };

  overlay.querySelector('#btn-tourney-intro-skip')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    cleanupAndFinish();
  });

  overlay.querySelector('#btn-tourney-intro-start')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    cleanupAndFinish();
  });

  window.addEventListener('keydown', onKeyDown);

  audio.playSfx('bracketAdvance');
  haptic.medium();
  sfxTimer = window.setTimeout(() => {
    if (dismissed) return;
    audio.playSfx(humanCfg.sfxKey);
  }, 420);

  autoTimer = window.setTimeout(() => {
    cleanupAndFinish();
  }, durationMs);

  return {
    element: overlay,
    dismiss: cleanupAndFinish,
  };
}
