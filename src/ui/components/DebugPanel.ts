import { GameEngine } from '../../game/core/GameEngine';
import type { FramePerformanceSummary } from '../../game/core/FramePerformanceMonitor';
import { AnimationState } from '../../game/board/guardians.config';
import { PIECE_STYLES, PieceStyleId, getCreatureHeroPath } from '../../game/board/PieceCatalog';
import { GuardianTerrainEffect } from '../../game/modes/PowerTerrain';
import { TournamentStage } from '../../game/modes/TournamentManager';
import { RandomService } from '../../services/RandomService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { getLocalizedGuardian, t } from '../../services/I18nService';

export interface DebugPanelCallbacks {
  onPowersGranted?: () => void;
  onForceTournamentStage?: (stage: TournamentStage) => void;
  onSimulateSecondChance?: () => void;
  onPreviewPowerEffects?: (effect: GuardianTerrainEffect | 'ALL') => void;
  onPreviewGuardianAnim?: (styleId: PieceStyleId, animState: AnimationState) => void;
  onRunFrameBenchmark?: () => Promise<FramePerformanceSummary>;
}

const TERRAIN_PREVIEW_EFFECTS: GuardianTerrainEffect[] = [
  'BOOST',
  'SHIELD',
  'WALL',
  'TRAP',
  'POISON',
  'PORTAL',
  'FATALITY',
  'KILL_TRAP',
];

export function createDebugPanel(engine: GameEngine, callbacks?: DebugPanelCallbacks): HTMLElement {
  const panel = document.createElement('div');
  panel.className = 'debug-panel';
  panel.id = 'debug-panel';

  panel.innerHTML = `
    <div class="debug-panel-header">
      <span class="debug-title">${t('debugTitle')}</span>
      <button class="debug-close-btn" id="btn-close-debug" aria-label="${t('close')}">✕</button>
    </div>
    <div class="debug-body">
      <div class="debug-section">
        <span class="debug-label">${t('debugForceRoll')}</span>
        <div class="debug-dice-buttons">
          <button class="debug-btn" data-roll="1">1</button>
          <button class="debug-btn" data-roll="2">2</button>
          <button class="debug-btn" data-roll="3">3</button>
          <button class="debug-btn" data-roll="4">4</button>
          <button class="debug-btn" data-roll="5">5</button>
          <button class="debug-btn bold" data-roll="6">6</button>
        </div>
      </div>

      <div class="debug-section">
        <span class="debug-label">${t('debugTestStack')}</span>
        <div class="debug-stack-buttons">
          <button type="button" class="debug-btn debug-stack-btn" data-stack="1">1</button>
          <button type="button" class="debug-btn debug-stack-btn" data-stack="2">2</button>
          <button type="button" class="debug-btn debug-stack-btn" data-stack="3">3</button>
          <button type="button" class="debug-btn debug-stack-btn bold" data-stack="4">4</button>
        </div>
      </div>

      ${engine.isGuardianTerrainEnabled() ? `
        <div class="debug-section">
          <span class="debug-label">${t('debugPowerTerrain')}</span>
          <div class="debug-row">
            <button type="button" class="debug-btn-action" id="btn-debug-own-rune">${t('debugPowerOwnRune')}</button>
            <button type="button" class="debug-btn-action" id="btn-debug-own-rune-2">${t('debugPowerOwnRune2')}</button>
            <button type="button" class="debug-btn-action" id="btn-debug-own-rune-3">${t('debugPowerOwnRune3')}</button>
          </div>
          <div class="debug-row">
            <button type="button" class="debug-btn-action" id="btn-debug-rival-rune">${t('debugPowerRivalRune')}</button>
            <button type="button" class="debug-btn-action" id="btn-debug-rival-rune-2">${t('debugPowerRivalRune2')}</button>
            <button type="button" class="debug-btn-action" id="btn-debug-rival-rune-3">${t('debugPowerRivalRune3')}</button>
          </div>
          <div class="debug-row">
            <button type="button" class="debug-btn-action" id="btn-debug-terrain-rounds">${t('debugPowerAdvanceRounds')}</button>
          </div>
        </div>
      ` : ''}

      <div class="debug-section">
        <span class="debug-label">${t('debugPowerVfxSection')}</span>
        <div class="debug-row">
          <button type="button" class="debug-btn-action primary" id="btn-debug-power-fx-all">${t('debugPowerPreviewAll')}</button>
        </div>
        <div class="debug-row debug-fx-chip-row">
          ${TERRAIN_PREVIEW_EFFECTS.map((fx) => `
            <button type="button" class="debug-btn-action" data-power-fx="${fx}">${t(`powerTerrainName${fx}` as Parameters<typeof t>[0])}</button>
          `).join('')}
        </div>
      </div>

      <div class="debug-section">
        <span class="debug-label">${t('debugGuardianAnimSection')}</span>
        <div class="debug-row debug-anim-state-row" role="group" aria-label="${t('debugGuardianAnimSection')}">
          <button type="button" class="debug-btn-action active" data-anim-state="idle">${t('debugAnimStateIdle')}</button>
          <button type="button" class="debug-btn-action" data-anim-state="moveTile">${t('debugAnimStateMove')}</button>
          <button type="button" class="debug-btn-action" data-anim-state="allyJubilee">${t('debugAnimStateJubilee')}</button>
          <button type="button" class="debug-btn-action" data-anim-state="fatality">${t('debugAnimStateFatality')}</button>
        </div>
        <div class="debug-row debug-anim-guardian-row">
          ${PIECE_STYLES.map((st) => {
            const loc = getLocalizedGuardian(st.id);
            return `<button type="button" class="debug-btn-action" data-anim-style="${st.id}">${loc.name.split(' ')[0]}</button>`;
          }).join('')}
        </div>
        <div class="debug-row">
          <button type="button" class="debug-btn-action primary" id="btn-debug-frame-bench">${t('debugRunFrameBench')}</button>
        </div>
      </div>

      <div class="debug-section">
        <span class="debug-label">${t('debugTestKill')}</span>
        <div class="debug-kill-grid">
          ${PIECE_STYLES.map((st) => {
            const loc = getLocalizedGuardian(st.id);
            return `
              <button type="button" class="debug-kill-btn" data-kill-style="${st.id}">
                <img src="${getCreatureHeroPath(st.id)}" alt="${loc.name}" />
                <div class="debug-kill-meta">
                  <span class="debug-kill-name">${loc.name}</span>
                  <span class="debug-kill-move">${loc.fatalityName}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="debug-section">
        <span class="debug-label">${t('debugPowersSection')}</span>
        <div class="debug-row">
          <button type="button" class="debug-btn-action" id="btn-debug-grant-powers">${t('debugGrantPowers')}</button>
          <button type="button" class="debug-btn-action" id="btn-debug-second-chance">${t('debugSimSecondChance')}</button>
        </div>
        <div class="debug-row">
          <button type="button" class="debug-btn-action" id="btn-debug-round1">${t('debugForceRound1')}</button>
          <button type="button" class="debug-btn-action" id="btn-debug-semi">${t('debugForceSemi')}</button>
          <button type="button" class="debug-btn-action" id="btn-debug-final">${t('debugForceFinal')}</button>
        </div>
      </div>

      <div class="debug-row">
        <button class="debug-btn-action primary" id="btn-force-kill-active">${t('debugKillActive')}</button>
        <button class="debug-btn-action" id="btn-force-kill-revenge">${t('debugKillRevenge')}</button>
        <button class="debug-btn-action" id="btn-force-sixes">${t('debugThreeSixes')}</button>
        <button class="debug-btn-action" id="btn-force-win">${t('debugTestWin')}</button>
      </div>

      <div class="debug-status" id="debug-status-text">
        ${t('debugHint')}
      </div>
    </div>
  `;

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const randomService = RandomService.getInstance();
  const statusEl = panel.querySelector('#debug-status-text') as HTMLElement;
  let selectedAnimState: AnimationState = 'idle';

  panel.querySelectorAll('.debug-btn[data-roll]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.getAttribute('data-roll'));
      randomService.forceNextRoll(val);
      audio.playSfx('button');
      haptic.light();
      statusEl.textContent = t('debugForcedRollStatus', { val });
    });
  });

  panel.querySelectorAll('.debug-stack-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const count = Number(btn.getAttribute('data-stack')) as 1 | 2 | 3 | 4;
      const res = engine.debugPlaceStackOnCell(count);
      audio.playSfx('button');
      haptic.medium();
      statusEl.textContent = t('debugStackStatus', { count: res.count, cell: res.cellIndex });
      panel.classList.remove('open');
    });
  });

  const testTerrainLanding = (targetRival: boolean, runeIndex = 0) => {
    const cellIndex = engine.debugPrepareGuardianTerrainLanding(targetRival, runeIndex);
    if (cellIndex === null) {
      statusEl.textContent = t('debugPowerRuneFail');
      return;
    }
    randomService.forceNextRoll(1);
    engine.rollDice();
    statusEl.textContent = t('debugPowerRunePrepared', { cell: cellIndex });
    panel.classList.remove('open');
  };
  panel.querySelector('#btn-debug-own-rune')?.addEventListener('click', () => testTerrainLanding(false));
  panel.querySelector('#btn-debug-own-rune-2')?.addEventListener('click', () => testTerrainLanding(false, 1));
  panel.querySelector('#btn-debug-own-rune-3')?.addEventListener('click', () => testTerrainLanding(false, 2));
  panel.querySelector('#btn-debug-rival-rune')?.addEventListener('click', () => testTerrainLanding(true));
  panel.querySelector('#btn-debug-rival-rune-2')?.addEventListener('click', () => testTerrainLanding(true, 1));
  panel.querySelector('#btn-debug-rival-rune-3')?.addEventListener('click', () => testTerrainLanding(true, 2));
  panel.querySelector('#btn-debug-terrain-rounds')?.addEventListener('click', () => {
    const spawned = engine.debugAdvanceGuardianTerrainRounds(3);
    statusEl.textContent = t('debugPowerRoundsAdvanced', { count: spawned });
    audio.playSfx('powerUse');
    haptic.medium();
  });

  const triggerPowerFxPreview = (fx: GuardianTerrainEffect | 'ALL') => {
    audio.playSfx('powerUse');
    haptic.light();
    callbacks?.onPreviewPowerEffects?.(fx);
    statusEl.textContent = t('debugPowerFxStatus', { effect: fx });
    panel.classList.remove('open');
  };

  panel.querySelector('#btn-debug-power-fx-all')?.addEventListener('click', () => triggerPowerFxPreview('ALL'));
  panel.querySelectorAll('[data-power-fx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fx = btn.getAttribute('data-power-fx') as GuardianTerrainEffect;
      triggerPowerFxPreview(fx);
    });
  });

  panel.querySelectorAll('[data-anim-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedAnimState = (btn.getAttribute('data-anim-state') as AnimationState) || 'idle';
      panel.querySelectorAll('[data-anim-state]').forEach((b) => b.classList.toggle('active', b === btn));
      audio.playSfx('button');
    });
  });

  panel.querySelectorAll('[data-anim-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const styleId = btn.getAttribute('data-anim-style') as PieceStyleId;
      audio.playSfx('button');
      haptic.light();
      callbacks?.onPreviewGuardianAnim?.(styleId, selectedAnimState);
      const loc = getLocalizedGuardian(styleId);
      statusEl.textContent = t('debugGuardianAnimStatus', { name: loc.name, state: selectedAnimState });
      panel.classList.remove('open');
    });
  });

  const benchBtn = panel.querySelector('#btn-debug-frame-bench') as HTMLButtonElement | null;
  benchBtn?.addEventListener('click', async () => {
    if (!callbacks?.onRunFrameBenchmark) {
      statusEl.textContent = t('debugBenchUnavailable');
      return;
    }
    benchBtn.disabled = true;
    statusEl.textContent = t('debugBenchRunning');
    audio.playSfx('button');
    try {
      const summary = await callbacks.onRunFrameBenchmark();
      statusEl.textContent = t('debugBenchResult', {
        fps: summary.avgFps,
        avg: summary.avgFrameMs,
        p95: summary.p95FrameMs,
        drops: summary.droppedFrames24ms,
        smooth: summary.smoothScorePct,
      });
    } finally {
      benchBtn.disabled = false;
    }
  });

  const triggerDebugKill = (style?: PieceStyleId, forceRevenge: boolean = false) => {
    haptic.medium();
    const res = engine.debugForceKill(style, forceRevenge);
    if (!res) {
      statusEl.textContent = t('debugKillFail');
      return;
    }
    const loc = getLocalizedGuardian(res.style);
    const mode = engine.getFatalityMode();
    statusEl.textContent =
      mode === 'OFF'
        ? t('debugKillOff', { name: loc.name })
        : t('debugKillOk', { mode, name: loc.name, move: loc.fatalityName });
    panel.classList.remove('open');
  };

  panel.querySelectorAll('.debug-kill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const styleId = btn.getAttribute('data-kill-style') as PieceStyleId;
      triggerDebugKill(styleId);
    });
  });

  panel.querySelector('#btn-debug-grant-powers')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    engine.debugGrantPowers();
    callbacks?.onPowersGranted?.();
    statusEl.textContent = t('debugGrantedPowersStatus');
    panel.classList.remove('open');
  });

  panel.querySelector('#btn-debug-round1')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    statusEl.textContent = t('debugStageForcedStatus', { stage: t('debugForceRound1') });
    panel.classList.remove('open');
    callbacks?.onForceTournamentStage?.('ROUND_1');
  });

  panel.querySelector('#btn-debug-semi')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    statusEl.textContent = t('debugStageForcedStatus', { stage: t('debugForceSemi') });
    panel.classList.remove('open');
    callbacks?.onForceTournamentStage?.('SEMIFINAL');
  });

  panel.querySelector('#btn-debug-final')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    statusEl.textContent = t('debugStageForcedStatus', { stage: t('debugForceFinal') });
    panel.classList.remove('open');
    callbacks?.onForceTournamentStage?.('FINAL');
  });

  panel.querySelector('#btn-debug-second-chance')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    panel.classList.remove('open');
    callbacks?.onSimulateSecondChance?.();
  });

  panel.querySelector('#btn-force-kill-active')?.addEventListener('click', () => {
    triggerDebugKill(undefined, false);
  });

  panel.querySelector('#btn-force-kill-revenge')?.addEventListener('click', () => {
    triggerDebugKill(undefined, true);
  });

  panel.querySelector('#btn-force-win')?.addEventListener('click', () => {
    haptic.success();
    const winner = engine.debugForceWin();
    if (!winner) {
      statusEl.textContent = t('debugGameAlreadyOver');
      return;
    }
    statusEl.textContent = t('debugWinTriggered', { name: winner.name });
    panel.classList.remove('open');
  });

  panel.querySelector('#btn-force-sixes')?.addEventListener('click', () => {
    randomService.forceNextRoll(6, 6, 6);
    audio.playSfx('button');
    haptic.medium();
    statusEl.textContent = t('debugThreeSixesStatus');
  });

  panel.querySelector('#btn-close-debug')?.addEventListener('click', () => {
    panel.classList.remove('open');
  });

  return panel;
}
