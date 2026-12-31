import Phaser from 'phaser';
import { GameEngine } from '../../game/core/GameEngine';
import { GameEventType } from '../../game/core/GameEvents';
import { GameConfig } from '../../game/core/GameConfig';
import { TurnPhase } from '../../game/core/GameState';
import { Player, createPlayer } from '../../game/players/Player';
import { PieceModel, PieceState, PlayerColor } from '../../game/board/PieceState';
import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import { getGuardianHomePalette } from '../../game/board/guardianHomePalette';
import {
  getGuardianConfig,
  GUARDIAN_FATALITY_PORTRAIT_PATHS,
  GuardianConfig,
  normalizeGuardianId,
} from '../../game/board/guardians.config';
import { POWER_CATALOG, PowerId } from '../../game/modes/PowerCatalog';
import {
  TournamentStage,
  buildTournamentMatchConfig,
  createTournamentState,
} from '../../game/modes/TournamentManager';
import { BoardScene } from '../../phaser/scenes/BoardScene';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { formatOrdinalRank, getLocalizedAchievement, getLocalizedGuardian, getLocalizedModeName, t } from '../../services/I18nService';
import type { AchievementDefinition, AchievementId } from '../../game/progression/Achievements';
import { createDebugPanel } from '../components/DebugPanel';
import { Dice3D } from '../components/Dice3D';
import { FatalityScreenFx, warmFatalityScreenFx } from '../components/FatalityScreenFx';
import { preloadFatalityAssets } from '../components/FatalityPreviewCanvas';
import { showTournamentIntroOverlay, TournamentIntroController } from '../components/TournamentIntroOverlay';
import { showArenaTutorialOverlay, ArenaTutorialController } from '../components/ArenaTutorialOverlay';
import { measureFramesOverWindow } from '../../game/core/FramePerformanceMonitor';
import { getRuntimeArenaPerformanceProfile } from '../../game/core/ArenaPerformanceProfile';
import type { SavedMatchSnapshot } from '../../game/core/SavedMatch';
import { incrementMissionProgress } from '../../game/progression/DailyMissions';

const SWORD_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/>
    <line x1="13" y1="19" x2="19" y2="13"/>
    <line x1="16" y1="16" x2="20" y2="20"/>
  </svg>
`;

const FLAG_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
    <line x1="4" y1="22" x2="4" y2="15"/>
  </svg>
`;

const SKULL_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="9" cy="12" r="1"/>
    <circle cx="15" cy="12" r="1"/>
    <path d="M8 20v2h8v-2"/>
    <path d="m12.5 17-.5-1-.5 1h1z"/>
    <path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>
  </svg>
`;

const MUSIC_ON_SVG = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
  </svg>
`;

const MUSIC_OFF_SVG = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
    <line x1="3" y1="3" x2="21" y2="21"/>
  </svg>
`;

export function createGameScreen(
  config?: GameConfig,
  players?: Player[],
  resumeSnapshot?: SavedMatchSnapshot
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view game-screen active';
  container.id = 'screen-game';

  const engine = resumeSnapshot
    ? GameEngine.fromSnapshot(resumeSnapshot)
    : new GameEngine(config, players);
  const currentConfig = engine.getState().config;

  const pRed = engine.getState().players.find((p) => p.color === PlayerColor.RED);
  const pGreen = engine.getState().players.find((p) => p.color === PlayerColor.GREEN);
  const pBlue = engine.getState().players.find((p) => p.color === PlayerColor.BLUE);
  const pYellow = engine.getState().players.find((p) => p.color === PlayerColor.YELLOW);

  const topSolo = Boolean(pRed) !== Boolean(pGreen);
  const bottomSolo = Boolean(pBlue) !== Boolean(pYellow);
  const isPowersEnabled = engine.isPowersEnabled();
  const isPowerTerrainEnabled = engine.isGuardianTerrainEnabled();
  const hasPowerGuide = isPowersEnabled || isPowerTerrainEnabled;
  const isTournamentMode = currentConfig.mode === 'Tournament';
  const activeTourneyStage: TournamentStage = currentConfig.tournamentStage || 'ROUND_1';
  container.classList.toggle('has-powers', isPowersEnabled);
  container.classList.toggle('has-power-terrain', isPowerTerrainEnabled);
  container.classList.toggle('is-tournament', isTournamentMode);

  const stageIdx = activeTourneyStage === 'FINAL' ? 2 : activeTourneyStage === 'SEMIFINAL' ? 1 : 0;
  const tourneyCutoffText =
    activeTourneyStage === 'FINAL'
      ? t('tourneyBadgeFinalBoost')
      : engine.getState().players.length === 2
        ? t('tourneyBadgeDuel')
        : engine.getState().players.length >= 3
        ? t('tourneyBadgeTop2')
        : t('tourneyBadgeTop1');

  const tournamentHudHtml = isTournamentMode
    ? `
      <div class="tournament-hud-strip" id="tournament-hud-strip">
        <div class="tourney-stepper" aria-label="${getLocalizedModeName('Tournament')}">
          <span class="tourney-step ${stageIdx === 0 ? 'active' : 'done'}">${t('tourneyStep1Short')}</span>
          <span class="tourney-step-dot" aria-hidden="true">·</span>
          <span class="tourney-step ${stageIdx === 1 ? 'active' : stageIdx > 1 ? 'done' : ''}">${t('tourneyStep2Short')}</span>
          <span class="tourney-step-dot" aria-hidden="true">·</span>
          <span class="tourney-step ${stageIdx === 2 ? 'active' : ''}">${t('tourneyStep3Short')}</span>
        </div>
        <span class="tourney-cutoff-badge">${tourneyCutoffText}</span>
      </div>
    `
    : '';

  function renderCornerCard(
    player: Player | undefined,
    slotClass: string,
    isRight: boolean,
    isSoloRow: boolean
  ): string {
    if (!player) {
      return `<div class="player-corner-placeholder ${slotClass}"></div>`;
    }

    const isHuman = player.type === 'HUMAN';
    const displayName = player.name || (isHuman ? t('you') : t('bot'));
    const creatureLoc = getLocalizedGuardian(player.pieceStyle);
    const heroPath = getCreatureHeroPath(player.pieceStyle);
    const homePalette = getGuardianHomePalette(player.pieceStyle);
    const soloClass = isSoloRow ? 'is-solo-row' : '';

    return `
      <div class="player-corner-hud ${slotClass} ${isRight ? 'is-right' : ''} ${soloClass}" id="corner-hud-${player.color}" data-color="${player.color}" style="--player-tint: ${homePalette.primary}; --player-glow: ${homePalette.accent};">
        <div class="hud-avatar-medallion" title="${creatureLoc.name} · ${creatureLoc.fatalityName}">
          <img class="hud-creature-portrait" src="${heroPath}" alt="${creatureLoc.name}" />
        </div>
        <div class="hud-player-meta">
          <div class="hud-name-line">
            <span class="hud-player-name">${displayName}</span>
            <span class="hud-turn-badge" id="turn-badge-${player.color}"></span>
            <span class="hud-revenge-badge" id="revenge-badge-${player.color}" title="${t('hudRevengeTitle')}" hidden>${t('hudRevengeBadge')}</span>
            <span class="hud-extra-roll-pill tabular-nums" id="extra-roll-badge-${player.color}" hidden></span>
            <span class="hud-player-pct tabular-nums" id="stat-pct-${player.color}">0%</span>
          </div>
          <div class="hud-progress-track">
            <div class="hud-progress-fill" id="stat-bar-${player.color}"></div>
          </div>
          <div class="hud-stats-inline tabular-nums">
            <span class="hud-stat-chip" title="${t('gameFinishedTitle')}">
              ${FLAG_ICON_SVG}
              <span id="stat-finished-${player.color}">P ${player.stats.piecesFinished}/${player.pieces.length}</span>
            </span>
            <span class="hud-stat-chip hud-captures-chip" title="${t('gameCapturesTitle')}">
              ${SWORD_ICON_SVG}
              <span id="stat-kills-${player.color}">${player.stats.piecesCaptured}</span>
            </span>
            <span class="hud-stat-chip hud-deaths-chip" title="${t('gameDeathsTitle')}">
              ${SKULL_ICON_SVG}
              <span id="stat-deaths-${player.color}">${player.stats.piecesLost ?? 0}</span>
            </span>
          </div>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    ${renderCornerCard(pRed, 'corner-slot-tl', false, topSolo)}
    ${renderCornerCard(pGreen, 'corner-slot-tr', true, topSolo)}

    <main class="game-board-viewport" id="game-board-container">
      <div class="arena-loading-overlay" id="arena-loading" role="progressbar" aria-label="${t('gameArenaLoading')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <span class="arena-loading-mark" aria-hidden="true">✦</span>
        <span class="arena-loading-label">${t('gameArenaLoading')}</span>
        <span class="arena-loading-track"><span class="arena-loading-bar-fill"></span></span>
      </div>
      ${isPowerTerrainEnabled ? `
        <aside class="power-cell-help" id="power-cell-help" role="dialog" aria-live="polite" aria-labelledby="power-cell-help-title" hidden>
          <div class="power-cell-help-copy">
            <strong id="power-cell-help-title"></strong>
            <span id="power-cell-help-text"></span>
          </div>
          <button type="button" id="power-cell-help-close" aria-label="${t('close')}">×</button>
        </aside>
      ` : ''}
    </main>

    ${renderCornerCard(pBlue, 'corner-slot-bl', false, bottomSolo)}
    ${renderCornerCard(pYellow, 'corner-slot-br', true, bottomSolo)}

    ${
      isPowersEnabled
        ? `
      <section class="power-dock" id="power-dock" aria-label="${t('powerDockLabel')}">
        <div class="power-dock-top-row">
          <div class="power-dock-title-group">
            <span class="power-dock-label">${t('powerDockLabel')}</span>
            <span class="power-dock-hint" id="power-dock-hint">${t('powerHintReadyShort')}</span>
          </div>
          <div class="power-dock-right">
            <button type="button" class="power-surge" id="power-surge" title="${t('powerSurgeTitle')}" aria-label="${t('powerSurgeTitle')}">
              <span class="power-surge-label">⚡ ${t('powerSurgeShort')}</span>
              <span class="power-surge-track"><span class="power-surge-fill" id="power-surge-fill"></span></span>
              <span class="power-surge-pct" id="power-surge-pct">0%</span>
            </button>
            ${hasPowerGuide ? `<button type="button" class="btn-power-legend" id="btn-power-legend" aria-label="${t('powerLegendBtn')}" aria-haspopup="dialog" aria-controls="power-legend-modal"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg><span class="power-legend-full">${t('powerLegendBtn')}</span><span class="power-legend-short">${t('powerLegendBtnShort')}</span></button>` : ''}
            <button type="button" class="btn-power-pass" id="btn-power-pass" hidden>${t('powerPassTurnBtn')}</button>
          </div>
        </div>
        <div class="power-swap-strip" id="power-target-strip" role="group" aria-live="polite" hidden>
          <span class="power-target-icon" id="power-target-icon" aria-hidden="true"></span>
          <span class="power-swap-label" id="power-target-label">${t('powerPickShieldShort')}</span>
          <div class="power-target-chips" id="power-target-chips"></div>
          <button type="button" class="btn-power-cancel" id="btn-power-target-cancel" aria-label="${t('powerSwapCancelBtn')}" title="${t('powerSwapCancelBtn')}">×</button>
        </div>
        <div class="power-dock-cards" id="power-dock-cards"></div>
      </section>
    `
        : ''
    }

    <aside class="dice-tray-dock" aria-label="${t('gameDiceTrayAria')}">
      <div class="dice-tray-card" id="dice-tray-card">
        <div class="dice-tray-main-row">
          <div class="dice-felt-well" id="dice-felt-well"></div>
          <div class="dice-tray-info">
            <span class="dice-tray-turn-label" id="tray-turn-player">${t('gamePreparing')}</span>
            <span class="dice-tray-status" id="hud-turn-banner">${t('gameLoading')}</span>
          </div>
          <button class="dice-tray-action-btn" id="btn-roll-dice-tray" disabled>${t('gameRoll')}</button>
        </div>
        <div class="guardian-dice-bar" id="guardian-dice-bar">
          <div class="guardian-dice-top-row">
            <div class="guardian-dice-meta">
              <span class="guardian-dice-label"><span class="guardian-dice-label-full">${t('gameGuardianDiceOptions')}</span><span class="guardian-dice-label-short">${t('gameGuardianDiceShort')}</span></span>
              <span class="guardian-dice-pips" id="guardian-dice-pips" aria-hidden="true">
                <i class="guardian-dice-pip filled"></i>
                <i class="guardian-dice-pip filled"></i>
                <i class="guardian-dice-pip filled"></i>
              </span>
              <span class="guardian-dice-charges tabular-nums" id="guardian-dice-charges">3/3</span>
              <button type="button" class="guardian-dice-help-btn" id="guardian-dice-help-btn" aria-label="${t('gameGuardianDiceHelp')}" aria-expanded="false" aria-controls="guardian-dice-help">?</button>
            </div>
            <span class="guardian-dice-status" id="guardian-dice-status">${t('gameGuardianDiceIdleHint')}</span>
          </div>
          <div class="guardian-dice-controls" id="guardian-dice-controls">
            <button type="button" class="btn-dice-tweak btn-dice-reroll" id="btn-dice-reroll" title="${t('gameRerollTitle')}" disabled>
              <span class="dice-tweak-main">${t('gameReroll')}</span>
            </button>
            <button type="button" class="btn-dice-tweak" id="btn-dice-minus" title="${t('gameMinusTitle')}" disabled>
              <span class="dice-tweak-main">−1</span>
              <span class="dice-tweak-target" id="dice-minus-target" hidden></span>
            </button>
            <button type="button" class="btn-dice-tweak" id="btn-dice-plus" title="${t('gamePlusTitle')}" disabled>
              <span class="dice-tweak-main">+1</span>
              <span class="dice-tweak-target" id="dice-plus-target" hidden></span>
            </button>
            <button type="button" class="btn-dice-pass" id="btn-dice-pass" hidden>${t('gameGuardianDicePassBtn')}</button>
          </div>
          <div class="guardian-dice-timer-track" id="guardian-dice-timer-track" aria-hidden="true" hidden>
            <span class="guardian-dice-timer-fill" id="guardian-dice-timer-fill"></span>
          </div>
          <p class="guardian-dice-help" id="guardian-dice-help" role="tooltip">${t('gameGuardianDiceHelp')}</p>
        </div>
      </div>
    </aside>

    <section class="game-controls-panel" aria-label="${t('gameMatchControlsAria')}">
      <div class="controls-meta-block">
        <span class="controls-mode-title">Ludo · ${getLocalizedModeName(currentConfig.mode)}</span>
        <span class="controls-mode-sub">${t('gamePlayersPieces', {
          players: engine.getState().players.length,
          pieces: currentConfig.piecesPerPlayer,
        })}</span>
      </div>

      ${tournamentHudHtml}

      <div class="blitz-timer-readout ${currentConfig.timerEnabled ? 'visible' : ''}" id="blitz-timer-row">
        <span class="blitz-timer-label">${t('gameTurnTimer')}</span>
        <span class="blitz-timer-val tabular-nums" id="blitz-timer-val">${currentConfig.turnTimeLimitSeconds}s</span>
      </div>

      <div class="controls-btn-row">
        <button class="btn-table-action" id="btn-pause-game" aria-label="${t('gamePauseAria')}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="6" y="5" width="4.5" height="14" rx="1.4"/>
            <rect x="13.5" y="5" width="4.5" height="14" rx="1.4"/>
          </svg>
          <span>${t('gamePause')}</span>
        </button>

        <details class="game-utility-menu">
          <summary class="btn-table-action" aria-label="${t('gameMoreOptions')}">⋯</summary>
          <div class="game-utility-popover">
        <button class="btn-table-action" id="btn-toggle-speed" aria-label="${t('gameSpeedAria')}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span class="tabular-nums" id="speed-label">1x</span>
        </button>

        <button class="btn-table-action ${AudioService.getInstance().isMusicMuted() ? '' : 'music-active'}" id="btn-toggle-music-game" aria-label="${t('gameMusicAria')}" title="${t('menuMusicTitle')}">
          ${AudioService.getInstance().isMusicMuted() ? MUSIC_OFF_SVG : MUSIC_ON_SVG}
        </button>

        <button class="btn-table-action" id="btn-replay-tutorial" aria-label="${t('tutorialMenuBtn')}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
            <path d="M12 17h.01"/>
          </svg>
          <span>${t('tutorialMenuBtn')}</span>
        </button>

        ${import.meta.env.DEV ? `<button class="btn-table-action" id="btn-toggle-debug" aria-label="${t('gameDebugAria')}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
          <span>Debug</span>
        </button>` : ''}
          </div>
        </details>
      </div>
    </section>

    <div class="fatality-vignette" id="fatality-vignette" aria-hidden="true"></div>

    <div class="fatality-revenge-arena-callout" id="fatality-revenge-arena-callout" aria-hidden="true" hidden>
      <span class="fatality-revenge-arena-text">${t('fatalityRevengeStamp')}</span>
    </div>

    <div class="fatality-banner-overlay" id="fatality-banner-overlay" aria-live="assertive">
      <div class="fatality-banner-card" id="fatality-banner-card">
        <div class="fatality-banner-crest">
          <img id="fatality-banner-avatar" src="" alt="" />
          <span class="fatality-portrait-gleam" aria-hidden="true"></span>
          <span class="fatality-portrait-slash" aria-hidden="true"></span>
        </div>
        <div class="fatality-banner-copy">
          <div class="fatality-banner-tag-row">
            <span class="fatality-banner-tag" id="fatality-banner-tag">FATALITY</span>
            <span class="fatality-revenge-stamp" id="fatality-revenge-stamp" hidden>${t('fatalityRevengeStamp')}</span>
          </div>
          <span class="fatality-banner-guardian" id="fatality-banner-guardian"></span>
          <span class="fatality-banner-move" id="fatality-banner-move"></span>
        </div>
        <button type="button" class="fatality-skip-btn" id="btn-skip-fatality" aria-label="${t('gameSkipAria')}">${t('gameSkip')}</button>
      </div>
    </div>

    <div class="piece-picker-backdrop" id="piece-picker-backdrop" hidden>
      <div class="piece-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="piece-picker-title">
        <h3 class="piece-picker-title" id="piece-picker-title">${t('pickerTitle')}</h3>
        <div class="piece-picker-list" id="piece-picker-list"></div>
        <button type="button" class="piece-picker-cancel" id="piece-picker-cancel">${t('pickerCancel')}</button>
      </div>
    </div>

    <div class="modal-backdrop" id="winner-modal">
      <div class="winner-burst-layer" id="winner-burst-layer" aria-hidden="true"></div>
      <div class="modal-card winner-modal-card">
        <div class="winner-sunburst" aria-hidden="true"></div>
        <div class="winner-crown-crest" aria-hidden="true">👑</div>
        <div class="winner-hero-wrap">
          <img id="winner-modal-hero" src="" alt="" />
        </div>
        <span class="winner-rank-pill" id="winner-modal-rank">${formatOrdinalRank(1)}${t('gameRankSuffix')}</span>
        <h3 class="modal-title" id="winner-modal-title"></h3>
        <p class="modal-desc" id="winner-modal-desc"></p>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-winner-continue"></button>
          <button class="btn-secondary" id="btn-winner-results">${t('gameViewResults')}</button>
        </div>
      </div>
    </div>

    ${hasPowerGuide ? `
    <div class="power-legend-backdrop" id="power-legend-modal" hidden>
      <section class="power-legend-sheet" role="dialog" aria-modal="true" aria-labelledby="power-legend-title">
        <div class="power-legend-head">
          <div>
            <h3 class="power-legend-title" id="power-legend-title">${t('powerLegendTitle')}</h3>
            <p class="power-legend-sub">${t('powerLegendSub')}</p>
          </div>
          <button type="button" class="power-legend-close" id="btn-power-legend-close" aria-label="${t('close')}">×</button>
        </div>
        ${isPowersEnabled ? `
        <div class="power-legend-section">
          <h4 class="power-legend-section-title">${t('powerLegendCardsHeading')}</h4>
          <p class="power-legend-section-sub">${t('powerLegendCardsSub')}</p>
          <div class="power-legend-cards-grid" id="power-legend-cards-grid"></div>
        </div>
        ` : ''}
        ${isPowerTerrainEnabled ? `
        <div class="power-legend-section">
          <h4 class="power-legend-section-title">${t('powerLegendRunesHeading')}</h4>
          <p class="power-legend-section-sub">${t('powerLegendRunesSub')}</p>
          <div class="power-legend-grid">
            ${([
              { id: 'BOOST', color: '#facc15', svg: '<path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/>' },
              { id: 'SHIELD', color: '#38bdf8', svg: '<path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z"/>' },
              { id: 'WALL', color: '#c4b5fd', svg: '<rect x="4" y="4" width="6" height="16" rx="1.5"/><rect x="14" y="4" width="6" height="16" rx="1.5"/>' },
              { id: 'PORTAL', color: '#a855f7', svg: '<ellipse cx="12" cy="12" rx="6" ry="9"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>' },
              { id: 'TRAP', color: '#fb923c', svg: '<path d="M3 18l4-10 4 10M13 18l4-10 4 10M2 18h20"/>' },
              { id: 'POISON', color: '#4ade80', svg: '<circle cx="9" cy="13" r="3.5"/><circle cx="15.5" cy="10" r="2.5"/><circle cx="14" cy="17" r="2"/>' },
              { id: 'KILL_TRAP', color: '#f97316', svg: '<path d="M5 5l14 14M19 5L5 19"/>' },
              { id: 'FATALITY', color: '#fb7185', svg: '<path d="M12 2l2.6 6.8L22 9l-5.5 4.7L18.2 21 12 17.2 5.8 21l1.7-7.3L2 9l7.4-.2L12 2z"/>' },
            ] as const).map((r) => `
              <div class="power-legend-item" style="--rune-color: ${r.color};">
                <span class="power-legend-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${r.svg}</svg>
                </span>
                <div class="power-legend-copy">
                  <strong>${t(`powerTerrainName${r.id}` as Parameters<typeof t>[0])}</strong>
                  <span>${t(`powerTerrainHelp${r.id}` as Parameters<typeof t>[0])}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}
      </section>
    </div>
    ` : ''}

    <div class="modal-backdrop" id="pause-modal">
      <div class="modal-card">
        <h3 class="modal-title">${t('gamePauseTitle')}</h3>
        <p class="modal-desc">${t('gamePauseDesc')}</p>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-resume-game">${t('gameResumeBtn')}</button>
          <button class="btn-secondary" id="btn-surrender-game">${t('gameAbandonBtn')}</button>
        </div>
      </div>
    </div>
  `;

  let updatePowerDockUI = () => {};
  let syncBoardViewportSize = () => {};
  let forceTournamentStage = (_stage: TournamentStage) => {};
  let simulateSecondChance = () => {};
  let boardSceneRef: BoardScene | null = null;

  const resolveBoardScene = (): BoardScene | null => {
    if (boardSceneRef) return boardSceneRef;
    const candidate = phaserGame?.scene.getScene('BoardScene') as BoardScene | undefined;
    if (candidate) boardSceneRef = candidate;
    return boardSceneRef;
  };

  const debugPanel = import.meta.env.DEV ? createDebugPanel(engine, {
    onPowersGranted: () => updatePowerDockUI(),
    onForceTournamentStage: (stage) => forceTournamentStage(stage),
    onSimulateSecondChance: () => simulateSecondChance(),
    onPreviewPowerEffects: (effect) => resolveBoardScene()?.debugPreviewPowerTerrainEffects(effect),
    onPreviewGuardianAnim: (styleId, animState) => resolveBoardScene()?.debugPreviewGuardianAnimation(styleId, animState),
    onRunFrameBenchmark: () => {
      resolveBoardScene()?.debugPreviewPowerTerrainEffects('ALL');
      return measureFramesOverWindow(2200);
    },
  }) : null;
  if (debugPanel) container.appendChild(debugPanel);

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();

  const perfProfile = getRuntimeArenaPerformanceProfile();
  const activeArenaGuardian = getGuardianConfig(storage.getPieceStyle());
  container.style.setProperty('--arena-guardian-glow', activeArenaGuardian.corPrimaria);

  // Defer fatality portrait & FX warming so opening arena frames settle smoothly.
  let warmFatalityIdleId = 0;
  const warmFatalityTimer =
    perfProfile.prewarmFatalityOnEnter && engine.getFatalityMode() !== 'OFF'
      ? window.setTimeout(() => {
          const runWarm = () => {
            const matchGuardians = [...new Set(engine.getState().players.map((p) => normalizeGuardianId(p.pieceStyle)))];
            preloadFatalityAssets(activeArenaGuardian.id, matchGuardians);
            warmFatalityScreenFx(matchGuardians);
          };
          const idleWin = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
          };
          if (idleWin.requestIdleCallback) {
            warmFatalityIdleId = idleWin.requestIdleCallback(runWarm, { timeout: 1200 });
          } else {
            runWarm();
          }
        }, 2200)
      : 0;

  const turnBannerEl = container.querySelector('#hud-turn-banner') as HTMLElement;
  const transientTipEl = document.createElement('div');
  transientTipEl.className = 'game-transient-tip';
  transientTipEl.setAttribute('role', 'status');
  transientTipEl.setAttribute('aria-live', 'polite');
  container.appendChild(transientTipEl);
  let transientTipTimeout = 0;
  const showTransientGameTip = (message: string) => {
    window.clearTimeout(transientTipTimeout);
    transientTipEl.textContent = message;
    transientTipEl.classList.add('visible');
    transientTipTimeout = window.setTimeout(() => transientTipEl.classList.remove('visible'), 5000);
  };
  const trayPlayerEl = container.querySelector('#tray-turn-player') as HTMLElement;
  const trayCardEl = container.querySelector('#dice-tray-card') as HTMLElement;
  const diceWellEl = container.querySelector('#dice-felt-well') as HTMLElement;
  const rollBtnEl = container.querySelector('#btn-roll-dice-tray') as HTMLButtonElement;
  const speedLabelEl = container.querySelector('#speed-label') as HTMLElement;
  const btnToggleSpeed = container.querySelector('#btn-toggle-speed') as HTMLButtonElement;
  const blitzTimerValEl = container.querySelector('#blitz-timer-val') as HTMLElement;

  const fatalityVignetteEl = container.querySelector('#fatality-vignette') as HTMLElement | null;
  const fatalityOverlayElRef = container.querySelector('#fatality-banner-overlay') as HTMLElement;
  const fatalityScreenFx = new FatalityScreenFx();
  container.insertBefore(fatalityScreenFx.el, fatalityOverlayElRef);
  const fatalityCardEl = container.querySelector('#fatality-banner-card') as HTMLElement;
  const fatalityAvatarEl = container.querySelector('#fatality-banner-avatar') as HTMLImageElement;
  const fatalityTagEl = container.querySelector('#fatality-banner-tag') as HTMLElement;
  const fatalityRevengeStampEl = container.querySelector('#fatality-revenge-stamp') as HTMLElement | null;
  const fatalityRevengeCalloutEl = container.querySelector('#fatality-revenge-arena-callout') as HTMLElement | null;
  const fatalityGuardianEl = container.querySelector('#fatality-banner-guardian') as HTMLElement;
  const fatalityMoveEl = container.querySelector('#fatality-banner-move') as HTMLElement;
  const skipFatalityBtn = container.querySelector('#btn-skip-fatality') as HTMLButtonElement;

  skipFatalityBtn?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    fatalityScreenFx.stop();
    engine.skipFatality();
  });

  const handleRollAttempt = () => {
    if (engine.isInputBlocked()) return;
    const active = engine.getActivePlayer();
    if (active.type !== 'HUMAN') return;
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    trayCardEl.classList.remove('can-roll');
    engine.rollDice();
  };

  const dice3D = new Dice3D({
    onRollClick: handleRollAttempt,
  });

  diceWellEl.appendChild(dice3D.getElement());
  diceWellEl.addEventListener('click', (e) => {
    if (e.target === diceWellEl && !rollBtnEl.disabled && !engine.isInputBlocked()) {
      handleRollAttempt();
    }
  });
  rollBtnEl.addEventListener('click', handleRollAttempt);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (activeTutorial) return;
    if (e.code === 'Escape' && !e.repeat) {
      const legendEl = container.querySelector('#power-legend-modal') as HTMLElement | null;
      if (legendEl && !legendEl.hidden) {
        e.preventDefault();
        legendEl.hidden = true;
        return;
      }
    }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      const winnerModalEl = container.querySelector('#winner-modal');
      if (matchFinished || winnerModalEl?.classList.contains('open')) return;
      e.preventDefault();
      togglePauseGame();
      return;
    }
    if (e.code === 'Space' && !e.repeat) {
      const pauseModal = container.querySelector('#pause-modal');
      const winnerModal = container.querySelector('#winner-modal');
      if (pauseModal?.classList.contains('open') || winnerModal?.classList.contains('open')) return;
      if (engine.isInputBlocked()) {
        e.preventDefault();
        engine.skipFatality();
        return;
      }
      if (!rollBtnEl.disabled) {
        e.preventDefault();
        handleRollAttempt();
      }
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  let currentSpeed = engine.getSpeedMultiplier() >= 2 ? 2 : 1;
  if (speedLabelEl) speedLabelEl.textContent = `${currentSpeed}x`;
  btnToggleSpeed?.classList.toggle('speed-active', currentSpeed === 2);
  btnToggleSpeed?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    currentSpeed = currentSpeed === 1 ? 2 : 1;
    engine.setSpeedMultiplier(currentSpeed);
    if (speedLabelEl) speedLabelEl.textContent = `${currentSpeed}x`;
    btnToggleSpeed.classList.toggle('speed-active', currentSpeed === 2);
    persistMatchSnapshot();
  });

  const btnToggleMusic = container.querySelector('#btn-toggle-music-game') as HTMLButtonElement | null;
  btnToggleMusic?.addEventListener('click', () => {
    haptic.light();
    const isNowPlaying = audio.toggleMusic();
    btnToggleMusic.innerHTML = isNowPlaying ? MUSIC_ON_SVG : MUSIC_OFF_SVG;
    btnToggleMusic.classList.toggle('music-active', isNowPlaying);
    if (isNowPlaying) audio.playSfx('button');
  });

  type CornerHudRefs = {
    cardEl: HTMLElement | null;
    kEl: Element | null;
    dEl: Element | null;
    fEl: Element | null;
    pctEl: Element | null;
    barEl: HTMLElement | null;
    revengeEl: HTMLElement | null;
    extraRollEl: HTMLElement | null;
    lastWidth: string;
  };
  const cornerHudCache = new Map<string, CornerHudRefs>();
  const getCornerHudRefs = (color: string): CornerHudRefs => {
    const cached = cornerHudCache.get(color);
    if (cached) return cached;
    const refs: CornerHudRefs = {
      cardEl: container.querySelector(`#corner-hud-${color}`) as HTMLElement | null,
      kEl: container.querySelector(`#stat-kills-${color}`),
      dEl: container.querySelector(`#stat-deaths-${color}`),
      fEl: container.querySelector(`#stat-finished-${color}`),
      pctEl: container.querySelector(`#stat-pct-${color}`),
      barEl: container.querySelector(`#stat-bar-${color}`) as HTMLElement | null,
      revengeEl: container.querySelector(`#revenge-badge-${color}`) as HTMLElement | null,
      extraRollEl: container.querySelector(`#extra-roll-badge-${color}`) as HTMLElement | null,
      lastWidth: '',
    };
    cornerHudCache.set(color, refs);
    return refs;
  };

  const updateStatsHud = () => {
    const state = engine.getState();
    const activePlayer = engine.getActivePlayer();
    const referenceHuman =
      activePlayer?.type === 'HUMAN'
        ? activePlayer
        : state.players.find((p) => p.type === 'HUMAN' && !p.isWinner) || activePlayer;
    const referenceTargets = new Set(referenceHuman?.revengeTargetIds || []);

    state.players.forEach((player) => {
      const refs = getCornerHudRefs(player.color);
      const maxTotal = Math.max(1, player.pieces.length * 56);
      const currentProgress = player.pieces.reduce((sum, p) => sum + p.progress, 0);
      const pct = Math.min(100, Math.round((currentProgress / maxTotal) * 100));

      const killsText = `${player.stats.piecesCaptured}`;
      const deathsText = `${player.stats.piecesLost ?? 0}`;
      const finText = `P ${player.stats.piecesFinished}/${player.pieces.length}`;
      const pctText = `${pct}%`;
      if (refs.kEl && refs.kEl.textContent !== killsText) refs.kEl.textContent = killsText;
      if (refs.dEl && refs.dEl.textContent !== deathsText) refs.dEl.textContent = deathsText;
      if (refs.fEl && refs.fEl.textContent !== finText) refs.fEl.textContent = finText;
      if (refs.pctEl && refs.pctEl.textContent !== pctText) refs.pctEl.textContent = pctText;
      if (refs.barEl && refs.lastWidth !== pctText) {
        refs.lastWidth = pctText;
        refs.barEl.style.width = pctText;
      }

      const isRevengeTarget =
        Boolean(referenceHuman) &&
        player.id !== referenceHuman.id &&
        !player.isWinner &&
        referenceTargets.has(player.id);
      refs.cardEl?.classList.toggle('is-revenge-target', isRevengeTarget);
      if (refs.revengeEl && refs.revengeEl.hidden !== !isRevengeTarget) {
        refs.revengeEl.hidden = !isRevengeTarget;
      }

      const extraRolls = Math.max(0, player.pendingExtraRolls || 0);
      if (refs.extraRollEl) {
        const shouldHide = extraRolls <= 0;
        if (refs.extraRollEl.hidden !== shouldHide) refs.extraRollEl.hidden = shouldHide;
        if (!shouldHide) {
          const badgeText = t('hudExtraRollBadge', { count: extraRolls });
          if (refs.extraRollEl.textContent !== badgeText) refs.extraRollEl.textContent = badgeText;
        }
      }
    });
  };

  const getWinnerRankLabel = (player: Player): string => {
    const rankings = engine.getState().finishRankings;
    const idx = rankings.indexOf(player.id);
    const rank = idx >= 0 ? idx + 1 : 1;
    return `🏆 ${formatOrdinalRank(rank)}`;
  };

  const syncWinnerCardBadges = () => {
    engine.getState().players.forEach((player) => {
      const card = container.querySelector(`#corner-hud-${player.color}`);
      const badge = container.querySelector(`#turn-badge-${player.color}`);
      if (player.isWinner) {
        card?.classList.add('is-winner');
        card?.classList.remove('active', 'rolling');
        if (badge) badge.textContent = getWinnerRankLabel(player);
      }
    });
  };

  const clearRollingIndicators = () => {
    [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE].forEach((color) => {
      container.querySelector(`#corner-hud-${color}`)?.classList.remove('rolling');
      const badge = container.querySelector(`#turn-badge-${color}`);
      const owner = engine.getState().players.find((p) => p.color === color);
      if (badge && owner) {
        badge.textContent = owner.isWinner
          ? getWinnerRankLabel(owner)
          : owner.type === 'HUMAN'
            ? t('gameBadgeYourTurn')
            : t('gameBadgeTurn');
      }
    });
    trayCardEl?.classList.remove('rolling');
  };

  const setRollingIndicator = (player: Player) => {
    clearRollingIndicators();
    const card = container.querySelector(`#corner-hud-${player.color}`);
    card?.classList.add('active', 'rolling');
    const badge = container.querySelector(`#turn-badge-${player.color}`);
    if (badge) badge.textContent = t('gameBadgeRolling');
    const activePalette = getGuardianHomePalette(player.pieceStyle);
    trayCardEl?.setAttribute('data-active-color', player.color);
    trayCardEl?.style.setProperty('--active-tray-tint', activePalette.accent);
    dice3D.setPlayerTheme(player.color, activePalette.accent);
    trayCardEl?.classList.add('rolling');
  };

  const updateHudTurn = () => {
    const active = engine.getActivePlayer();
    const state = engine.getState();

    [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE].forEach((color) => {
      const card = container.querySelector(`#corner-hud-${color}`);
      card?.classList.remove('active', 'rolling');
      const badge = container.querySelector(`#turn-badge-${color}`);
      if (badge) badge.textContent = '';
    });

    syncWinnerCardBadges();

    const activeCard = container.querySelector(`#corner-hud-${active.color}`);
    if (!active.isWinner) {
      activeCard?.classList.add('active');
      const activeBadge = container.querySelector(`#turn-badge-${active.color}`);
      if (activeBadge) {
        activeBadge.textContent = active.type === 'HUMAN' ? t('gameBadgeYourTurn') : t('gameBadgeTurn');
      }
    }
    const activePalette = getGuardianHomePalette(active.pieceStyle);
    trayCardEl?.classList.remove('rolling');
    trayCardEl?.classList.toggle('is-human-turn', active.type === 'HUMAN');
    trayCardEl?.classList.toggle('is-bot-turn', active.type !== 'HUMAN');
    trayCardEl?.setAttribute('data-active-color', active.color);
    trayCardEl?.style.setProperty('--active-tray-tint', activePalette.accent);
    dice3D.setPlayerTheme(active.color, activePalette.accent);

    if (trayPlayerEl) {
      trayPlayerEl.textContent =
        active.type === 'HUMAN'
          ? t('gameTrayHumanTurn', { name: active.name })
          : t('gameTrayBotTurn', { name: active.name });
    }

    if (active.type === 'HUMAN') {
      if (state.phase === TurnPhase.SELECTING_PIECE) {
        dice3D.setCanRoll(false);
        rollBtnEl.disabled = true;
        rollBtnEl.hidden = true;
        trayCardEl.classList.remove('can-roll');
        if (state.lastDiceValue !== null && dice3D.getCurrentValue() !== state.lastDiceValue) {
          dice3D.snapTo(state.lastDiceValue);
        }
        if (state.validPieceIds.length > 0) {
          const hasGuardianWindow = (active.guardianDiceCharges ?? 0) > 0 && state.validPieceIds.length === 1;
          turnBannerEl.textContent = hasGuardianWindow
            ? t('gameGuardianDiceChooseOrTweak', { value: state.lastDiceValue ?? 0 })
            : t('gameSelectPiece', { value: state.lastDiceValue ?? 0 });
        } else {
          turnBannerEl.textContent =
            (active.guardianDiceCharges ?? 0) > 0
              ? t('gameGuardianDiceRescueHint')
              : t('gameNoValidMoves', { value: state.lastDiceValue ?? 0 });
        }
      } else if (state.phase === TurnPhase.WAITING_FOR_ROLL && !engine.isInputBlocked()) {
        turnBannerEl.textContent = t('gameTapToRoll');
        dice3D.setCanRoll(true);
        rollBtnEl.hidden = false;
        rollBtnEl.disabled = false;
        trayCardEl.classList.add('can-roll');
      } else {
        dice3D.setCanRoll(false);
        rollBtnEl.disabled = true;
        rollBtnEl.hidden = false;
        trayCardEl.classList.remove('can-roll');
      }
    } else {
      if (state.lastDiceValue !== null && state.phase !== TurnPhase.WAITING_FOR_ROLL) {
        if (dice3D.getCurrentValue() !== state.lastDiceValue) {
          dice3D.snapTo(state.lastDiceValue);
        }
        turnBannerEl.textContent = t('gameRolledValue', { value: state.lastDiceValue });
      } else {
        turnBannerEl.textContent = t('gameWaitingRoll');
      }
      dice3D.setCanRoll(false);
      rollBtnEl.hidden = false;
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove('can-roll');
    }

    if (blitzTimerValEl && currentConfig.timerEnabled) {
      blitzTimerValEl.textContent = `${currentConfig.turnTimeLimitSeconds}s`;
    }

    updateStatsHud();
    updateGuardianDiceUI();
    updatePowerDockUI();
  };

  let phaserGame: Phaser.Game | null = null;
  let boardResizeObserver: ResizeObserver | null = null;
  let resultsNavTimer: ReturnType<typeof setTimeout> | null = null;
  let powerCellHelpTimer: ReturnType<typeof setTimeout> | null = null;
  let playgamaPauseHandler: ((ev: Event) => void) | null = null;
  let phaserInitRaf = requestAnimationFrame(() => {
    phaserInitRaf = requestAnimationFrame(() => {
      const boardContainer = container.querySelector('#game-board-container') as HTMLElement;
      if (!boardContainer) return;

      const computeCanvasMetrics = () => {
        const containerW = Math.max(200, Math.round(boardContainer.clientWidth || 360));
        const containerH = Math.max(200, Math.round(boardContainer.clientHeight || 360));
        // Constrain Phaser canvas tightly around the square board + headroom to avoid rasterizing empty bands on widescreen.
        const maxBoardEdge = Math.min(containerW, containerH);
        const cssW = Math.min(containerW, Math.round(maxBoardEdge * 1.07));
        const cssH = Math.min(containerH, Math.round(maxBoardEdge * 1.07));
        const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
        const dpr = Math.min(Math.max(1, rawDpr), perfProfile.maxCanvasDpr);
        return {
          dpr,
          width: Math.max(200, Math.round(cssW * dpr)),
          height: Math.max(200, Math.round(cssH * dpr)),
        };
      };

      const initialMetrics = computeCanvasMetrics();

      phaserGame = new Phaser.Game({
        type: Phaser.AUTO,
        parent: boardContainer,
        width: initialMetrics.width,
        height: initialMetrics.height,
        transparent: perfProfile.transparentCanvas,
        backgroundColor: perfProfile.transparentCanvas ? undefined : '#070f1f',
        render: {
          antialias: perfProfile.antialias,
          antialiasGL: perfProfile.antialiasGL,
          mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
          roundPixels: false,
          powerPreference: 'high-performance',
        },
        scene: [BoardScene],
        scale: {
          mode: Phaser.Scale.NONE,
          zoom: 1 / initialMetrics.dpr,
        },
      });

      syncBoardViewportSize = () => {
        if (!phaserGame) return;
        const next = computeCanvasMetrics();
        const targetZoom = 1 / next.dpr;
        if (Math.abs(phaserGame.scale.zoom - targetZoom) > 0.001) {
          phaserGame.scale.setZoom(targetZoom);
        }
        if (phaserGame.scale.width !== next.width || phaserGame.scale.height !== next.height) {
          phaserGame.scale.resize(next.width, next.height);
        }
      };

      if (typeof ResizeObserver !== 'undefined') {
        boardResizeObserver = new ResizeObserver(() => {
          syncBoardViewportSize();
        });
        boardResizeObserver.observe(boardContainer);
      }

      const pickerBackdrop = container.querySelector('#piece-picker-backdrop') as HTMLElement | null;
      const pickerList = container.querySelector('#piece-picker-list') as HTMLElement | null;
      const pickerCancel = container.querySelector('#piece-picker-cancel') as HTMLButtonElement | null;
      const closePiecePicker = () => {
        if (pickerBackdrop) pickerBackdrop.hidden = true;
        if (pickerList) pickerList.innerHTML = '';
      };
      pickerCancel?.addEventListener('click', closePiecePicker);
      pickerBackdrop?.addEventListener('click', (ev) => {
        if (ev.target === pickerBackdrop) closePiecePicker();
      });

      const openPiecePicker = (
        candidates: PieceModel[],
        onSelectOverride?: (pieceId: string) => void
      ) => {
        if (!pickerBackdrop || !pickerList) return;
        pickerList.innerHTML = '';
        candidates.forEach((cand) => {
          const owner = engine.getState().players.find((p) => p.id === cand.playerId);
          if (!owner) return;
          const loc = getLocalizedGuardian(normalizeGuardianId(owner.pieceStyle));
          const pal = getGuardianHomePalette(owner.pieceStyle);
          const posText =
            cand.state === PieceState.BASE
              ? t('pickerPieceBase')
              : cand.state === PieceState.HOME_PATH
                ? t('pickerPieceHome', { step: cand.homeProgress + 1 })
                : t('pickerPieceTrack', { pos: cand.boardPosition + 1 });
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'piece-picker-item';
          btn.style.setProperty('--picker-accent', pal.accent);
          btn.innerHTML = `
            <span class="piece-picker-dot" style="background:${pal.accent}"></span>
            <img class="piece-picker-thumb" src="${getCreatureHeroPath(owner.pieceStyle)}" alt="" />
            <span class="piece-picker-copy">
              <strong>${loc.name} #${cand.index + 1}</strong>
              <small>${owner.name} · ${posText}</small>
            </span>
          `;
          btn.addEventListener('click', () => {
            closePiecePicker();
            if (engine.isInputBlocked()) return;
            haptic.medium();
            if (onSelectOverride) {
              onSelectOverride(cand.id);
            } else {
              engine.movePiece(cand.id);
            }
          });
          pickerList.appendChild(btn);
        });
        pickerBackdrop.hidden = false;
      };

      phaserGame.scene.start('BoardScene', { engine, onAmbiguousPieceTap: openPiecePicker });
      boardSceneRef = (phaserGame.scene.getScene('BoardScene') as BoardScene) ?? null;
      if (import.meta.env.DEV) {
        (window as unknown as Record<string, unknown>).__LUDO_DEBUG__ = {
          engine,
          getScene: () => resolveBoardScene(),
        };
      }
      if (resumeSnapshot) {
        engine.startResumed();
        scheduleAutoTutorial();
      } else if (currentConfig.mode === 'Tournament') {
        const introStage: TournamentStage =
          currentConfig.tournamentStage ||
          storage.getTournamentState()?.stage ||
          'ROUND_1';
        let startedAfterIntro = false;
        const startMatchOnce = () => {
          if (startedAfterIntro || matchFinished || !container.isConnected) return;
          startedAfterIntro = true;
          activeTourneyIntro = null;
          engine.start();
          scheduleAutoTutorial();
        };
        activeTourneyIntro = showTournamentIntroOverlay({
          stage: introStage,
          players: engine.getState().players,
          onComplete: startMatchOnce,
        });
      } else {
        engine.start();
        scheduleAutoTutorial();
      }
    });
  });

  let activeTourneyIntro: TournamentIntroController | null = null;
  let activeTutorial: ArenaTutorialController | null = null;
  let tutorialTimer: ReturnType<typeof setTimeout> | null = null;
  let pausedByTutorial = false;

  const isAutostartEntry = (): boolean => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    } catch {
      return false;
    }
  };

  const launchModeTutorial = () => {
    if (activeTutorial || matchFinished || !container.isConnected) return;
    if (winnerModal?.classList.contains('open')) return;
    if (activeTourneyIntro) return;
    closePowerCellHelp();
    closePowerTargetStrip();
    const utilityDetails = container.querySelector('.game-utility-menu') as HTMLDetailsElement | null;
    if (utilityDetails) utilityDetails.open = false;

    if (!isGamePaused && !engine.isPaused()) {
      pausedByTutorial = true;
      fatalityScreenFx.pause();
      engine.pause();
      phaserGame?.scene.pause('BoardScene');
    } else {
      pausedByTutorial = false;
    }

    activeTutorial = showArenaTutorialOverlay({
      mode: currentConfig.mode,
      rootContainer: container,
      onFinish: () => {
        activeTutorial = null;
        storage.markModeTutorialSeen(currentConfig.mode);
        if (pausedByTutorial) {
          pausedByTutorial = false;
          if (!isGamePaused && !matchFinished && container.isConnected) {
            engine.resume();
            fatalityScreenFx.resume();
            phaserGame?.scene.resume('BoardScene');
          }
        }
      },
    });
  };

  const scheduleAutoTutorial = () => {
    if (isAutostartEntry()) return;
    if (storage.hasSeenModeTutorial(currentConfig.mode)) return;
    if (tutorialTimer !== null) clearTimeout(tutorialTimer);

    let attempts = 0;
    const pollReady = () => {
      tutorialTimer = null;
      if (matchFinished || !container.isConnected || activeTutorial || activeTourneyIntro) return;
      const loadingEl = document.getElementById('arena-loading');
      const stillLoading = Boolean(loadingEl && !loadingEl.classList.contains('is-complete'));
      if (stillLoading && attempts < 20) {
        attempts += 1;
        tutorialTimer = setTimeout(pollReady, 120);
        return;
      }
      // Small settle delay so board/DOM rectangles are finalized before measuring spotlights
      tutorialTimer = setTimeout(() => {
        tutorialTimer = null;
        if (!storage.hasSeenModeTutorial(currentConfig.mode)) {
          launchModeTutorial();
        }
      }, 220);
    };
    tutorialTimer = setTimeout(pollReady, 220);
  };

  let matchFinished = false;
  let lastSaveAt = 0;
  let pendingSaveTimer: ReturnType<typeof setTimeout> | null = null;
  const persistMatchSnapshot = (force = false) => {
    if (matchFinished || engine.getState().phase === TurnPhase.GAME_OVER) return;
    if (force) {
      if (pendingSaveTimer !== null) {
        clearTimeout(pendingSaveTimer);
        pendingSaveTimer = null;
      }
      lastSaveAt = Date.now();
      storage.saveMatch(engine.exportSnapshot());
      return;
    }
    const now = Date.now();
    if (now - lastSaveAt < 250 && pendingSaveTimer !== null) return;
    if (pendingSaveTimer !== null) {
      clearTimeout(pendingSaveTimer);
    }
    pendingSaveTimer = setTimeout(() => {
      pendingSaveTimer = null;
      if (matchFinished || engine.getState().phase === TurnPhase.GAME_OVER) return;
      lastSaveAt = Date.now();
      storage.saveMatch(engine.exportSnapshot());
    }, 90);
  };

  const handleVisibilitySave = () => {
    if (document.visibilityState === 'hidden') {
      persistMatchSnapshot(true);
    }
  };
  const handlePageHideSave = () => {
    persistMatchSnapshot(true);
  };
  document.addEventListener('visibilitychange', handleVisibilitySave);
  window.addEventListener('pagehide', handlePageHideSave);

  const cleanupGame = () => {
    cancelAnimationFrame(phaserInitRaf);
    if (pendingSaveTimer !== null) {
      clearTimeout(pendingSaveTimer);
      pendingSaveTimer = null;
    }
    if (guardianDiceTimerRaf) cancelAnimationFrame(guardianDiceTimerRaf);
    clearTimeout(warmFatalityTimer);
    const idleWin = window as Window & { cancelIdleCallback?: (id: number) => void };
    if (warmFatalityIdleId && idleWin.cancelIdleCallback) {
      idleWin.cancelIdleCallback(warmFatalityIdleId);
      warmFatalityIdleId = 0;
    }
    if (powerCellHelpTimer) {
      clearTimeout(powerCellHelpTimer);
      powerCellHelpTimer = null;
    }
    if (resultsNavTimer) {
      clearTimeout(resultsNavTimer);
      resultsNavTimer = null;
    }
    if (tutorialTimer !== null) {
      clearTimeout(tutorialTimer);
      tutorialTimer = null;
    }
    if (activeTutorial) {
      const tutRef = activeTutorial;
      activeTutorial = null;
      pausedByTutorial = false;
      tutRef.destroy();
    }
    if (activeTourneyIntro) {
      const introRef = activeTourneyIntro;
      activeTourneyIntro = null;
      introRef.dismiss();
    }
    window.removeEventListener('keydown', handleKeyDown);
    if (playgamaPauseHandler) window.removeEventListener('playgama:pause', playgamaPauseHandler as EventListener);
    document.removeEventListener('visibilitychange', handleVisibilitySave);
    window.removeEventListener('pagehide', handlePageHideSave);
    fatalityScreenFx.destroy();
    if (boardResizeObserver) {
      boardResizeObserver.disconnect();
      boardResizeObserver = null;
    }
    if (phaserGame) {
      phaserGame.destroy(true);
      phaserGame = null;
    }
    audio.setArenaTempoScale(1);
    document.querySelectorAll('.quick-toast.achievement-toast').forEach((toast) => toast.remove());
    if (import.meta.env.DEV) {
      delete (window as unknown as Record<string, unknown>).__LUDO_DEBUG__;
    }
    engine.destroy();
  };

  const events = engine.getEvents();

  events.on(GameEventType.TURN_STARTED, () => {
    const tempo = engine.getDynamicTempoFactor();
    audio.setArenaTempoScale(1 + (tempo - 1) * 0.4);
    updateHudTurn();
    persistMatchSnapshot();
  });

  const powerCellHelp = container.querySelector('#power-cell-help') as HTMLElement | null;
  const powerCellHelpTitle = container.querySelector('#power-cell-help-title') as HTMLElement | null;
  const powerCellHelpText = container.querySelector('#power-cell-help-text') as HTMLElement | null;
  const closePowerCellHelp = () => {
    if (powerCellHelpTimer) {
      clearTimeout(powerCellHelpTimer);
      powerCellHelpTimer = null;
    }
    if (powerCellHelp) powerCellHelp.hidden = true;
  };
  container.querySelector('#power-cell-help-close')?.addEventListener('click', closePowerCellHelp);

  const powerLegendModal = container.querySelector('#power-legend-modal') as HTMLElement | null;
  const powerLegendCardsGrid = container.querySelector('#power-legend-cards-grid') as HTMLElement | null;
  const renderPowerLegendCards = () => {
    if (!powerLegendCardsGrid) return;
    const state = engine.getState();
    const active = engine.getActivePlayer();
    const owner =
      active.type === 'HUMAN'
        ? active
        : state.players.find((p) => p.type === 'HUMAN') || active;
    const equippedIds = owner.powers.map((s) => s.id);
    powerLegendCardsGrid.innerHTML = equippedIds
      .map((id) => {
        const def = POWER_CATALOG[id];
        const nameKey = `power${id}Name` as Parameters<typeof t>[0];
        const descKey = `power${id}Desc` as Parameters<typeof t>[0];
        return `
          <div class="power-legend-item power-legend-card-item is-equipped" style="--rune-color: ${def.accentColor};">
            <span class="power-legend-icon" aria-hidden="true">${def.iconSvg}</span>
            <div class="power-legend-copy">
              <strong>${t(nameKey)}</strong>
              <span>${t(descKey)}</span>
            </div>
          </div>
        `;
      })
      .join('');
  };
  const closePowerLegend = () => {
    if (powerLegendModal) powerLegendModal.hidden = true;
  };
  container.querySelector('#btn-power-legend')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    renderPowerLegendCards();
    if (powerLegendModal) powerLegendModal.hidden = false;
  });
  container.querySelector('#btn-power-legend-close')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    closePowerLegend();
  });
  powerLegendModal?.addEventListener('click', (event) => {
    if (event.target === powerLegendModal) closePowerLegend();
  });
  events.on(GameEventType.POWER_TERRAIN_INSPECTED, (data: { guardian: string; effect: string }) => {
    if (!powerCellHelp || !powerCellHelpTitle || !powerCellHelpText) return;
    const effectName = t(`powerTerrainName${data.effect}` as Parameters<typeof t>[0]);
    const description = t(`powerTerrainHelp${data.effect}` as Parameters<typeof t>[0]);
    powerCellHelpTitle.textContent = `${data.guardian} · ${effectName}`;
    powerCellHelpText.textContent = description;
    powerCellHelp.hidden = false;
    if (powerCellHelpTimer) clearTimeout(powerCellHelpTimer);
    powerCellHelpTimer = setTimeout(closePowerCellHelp, 4200);
  });

  events.on(GameEventType.TIMER_TICK, (data: { secondsLeft: number }) => {
    if (blitzTimerValEl) {
      blitzTimerValEl.textContent = `${Math.max(0, data.secondsLeft)}s`;
    }
  });

  events.on(GameEventType.DICE_ROLLED, (data: { value: number; player: Player }) => {
    closePowerTargetStrip();
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    trayCardEl.classList.remove('can-roll');
    setRollingIndicator(data.player);
    if (trayPlayerEl) {
      trayPlayerEl.textContent = t('gameTrayRolling', { name: data.player.name });
    }
    turnBannerEl.textContent = t('gameRollingDice');

    dice3D.rollTo(
      data.value,
      () => {
        clearRollingIndicators();
        if (data.player.type !== 'HUMAN' && turnBannerEl.textContent === t('gameRollingDice')) {
          turnBannerEl.textContent = t('gameRolledValue', { value: data.value });
        }
      },
      engine.getEffectiveSpeedMultiplier(),
      data.player.type === 'HUMAN'
    );
    guardianDiceHelp?.classList.remove('visible');
    guardianDiceHelpBtn?.setAttribute('aria-expanded', 'false');
    stopGuardianDiceTimer();
    updateGuardianDiceUI();
    persistMatchSnapshot();
  });

  const guardianDiceBarEl = container.querySelector('#guardian-dice-bar') as HTMLElement | null;
  const guardianDiceControlsEl = container.querySelector('#guardian-dice-controls') as HTMLElement | null;
  const guardianDicePipsEl = container.querySelector('#guardian-dice-pips') as HTMLElement | null;
  const guardianDiceStatusEl = container.querySelector('#guardian-dice-status') as HTMLElement | null;
  const guardianDiceTimerTrackEl = container.querySelector('#guardian-dice-timer-track') as HTMLElement | null;
  const guardianDiceTimerFillEl = container.querySelector('#guardian-dice-timer-fill') as HTMLElement | null;
  const btnRerollDice = container.querySelector('#btn-dice-reroll') as HTMLButtonElement | null;
  const btnMinusDice = container.querySelector('#btn-dice-minus') as HTMLButtonElement | null;
  const btnPlusDice = container.querySelector('#btn-dice-plus') as HTMLButtonElement | null;
  const btnPassDice = container.querySelector('#btn-dice-pass') as HTMLButtonElement | null;
  const diceMinusTargetEl = container.querySelector('#dice-minus-target') as HTMLElement | null;
  const dicePlusTargetEl = container.querySelector('#dice-plus-target') as HTMLElement | null;
  const diceChargesText = container.querySelector('#guardian-dice-charges') as HTMLElement | null;
  const guardianDiceHelp = container.querySelector('#guardian-dice-help') as HTMLElement | null;
  const guardianDiceHelpBtn = container.querySelector('#guardian-dice-help-btn') as HTMLButtonElement | null;
  let guardianDiceHelpTimeout = 0;

  let guardianDiceTimerRaf = 0;
  const stopGuardianDiceTimer = () => {
    if (guardianDiceTimerRaf) {
      cancelAnimationFrame(guardianDiceTimerRaf);
      guardianDiceTimerRaf = 0;
    }
    if (guardianDiceTimerTrackEl) guardianDiceTimerTrackEl.hidden = true;
    if (guardianDiceTimerFillEl) {
      guardianDiceTimerFillEl.style.animation = 'none';
      guardianDiceTimerFillEl.style.transform = 'scaleX(0)';
    }
  };

  const startGuardianDiceTimer = (durationMs: number) => {
    if (!guardianDiceTimerTrackEl || !guardianDiceTimerFillEl || durationMs <= 0) {
      stopGuardianDiceTimer();
      return;
    }
    if (guardianDiceTimerRaf) {
      cancelAnimationFrame(guardianDiceTimerRaf);
      guardianDiceTimerRaf = 0;
    }
    guardianDiceTimerTrackEl.hidden = false;
    guardianDiceTimerFillEl.style.animation = 'none';
    guardianDiceTimerFillEl.style.transform = 'scaleX(1)';
    guardianDiceTimerRaf = requestAnimationFrame(() => {
      guardianDiceTimerRaf = 0;
      if (!guardianDiceTimerFillEl || guardianDiceTimerTrackEl?.hidden) return;
      guardianDiceTimerFillEl.style.transform = '';
      guardianDiceTimerFillEl.style.animation = `guardian-dice-countdown ${durationMs}ms linear forwards`;
    });
  };

  guardianDiceHelpBtn?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const nextOpen = !guardianDiceHelp?.classList.contains('visible');
    window.clearTimeout(guardianDiceHelpTimeout);
    guardianDiceHelp?.classList.toggle('visible', nextOpen);
    guardianDiceHelpBtn.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) {
      guardianDiceHelpTimeout = window.setTimeout(() => {
        guardianDiceHelp?.classList.remove('visible');
        guardianDiceHelpBtn.setAttribute('aria-expanded', 'false');
      }, 5000);
    }
  });

  btnRerollDice?.addEventListener('click', () => {
    haptic.medium();
    stopGuardianDiceTimer();
    engine.rerollGuardianDice();
    updateGuardianDiceUI();
  });

  btnMinusDice?.addEventListener('click', () => {
    haptic.light();
    stopGuardianDiceTimer();
    engine.nudgeGuardianDice(-1);
    updateGuardianDiceUI();
  });

  btnPlusDice?.addEventListener('click', () => {
    haptic.light();
    stopGuardianDiceTimer();
    engine.nudgeGuardianDice(1);
    updateGuardianDiceUI();
  });

  btnPassDice?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    stopGuardianDiceTimer();
    engine.passTurnAfterNoMoves();
    updateGuardianDiceUI();
  });

  const updateGuardianDiceUI = () => {
    const active = engine.getActivePlayer();
    const state = engine.getState();
    const isHuman = active?.type === 'HUMAN';
    const displayOwner = isHuman
      ? active
      : state.players.find((p) => p.type === 'HUMAN') || active;
    const charges = Math.max(0, displayOwner?.guardianDiceCharges ?? 0);
    const activeCharges = Math.max(0, active?.guardianDiceCharges ?? 0);
    const canUse = isHuman && activeCharges > 0 && state.phase === TurnPhase.SELECTING_PIECE;
    const lastDie = state.lastDiceValue;
    const hasNoMoves = canUse && state.validPieceIds.length === 0;
    const hasActivePawn = Boolean(
      active?.pieces.some((p) => p.state === 'BOARD' || p.state === 'HOME_PATH')
    );
    const suggestSix = hasNoMoves && !hasActivePawn && lastDie === 5;

    const wasActive = guardianDiceBarEl?.classList.contains('is-active') ?? false;
    guardianDiceBarEl?.classList.toggle('is-active', canUse);
    guardianDiceBarEl?.classList.toggle('is-rescue', hasNoMoves);
    guardianDiceBarEl?.classList.toggle('is-spent', charges === 0);
    guardianDiceControlsEl?.classList.toggle('visible', canUse);
    if (wasActive !== canUse) {
      requestAnimationFrame(() => syncBoardViewportSize());
    }

    if (guardianDicePipsEl) {
      const pips = guardianDicePipsEl.querySelectorAll('.guardian-dice-pip');
      pips.forEach((pip, idx) => pip.classList.toggle('filled', idx < charges));
    }
    if (diceChargesText) diceChargesText.textContent = `${charges}/3`;

    if (guardianDiceStatusEl) {
      if (charges === 0 && isHuman) {
        guardianDiceStatusEl.textContent = t('gameGuardianDiceEmptyHint');
      } else if (suggestSix) {
        guardianDiceStatusEl.textContent = t('gameGuardianDiceSixHint');
      } else if (hasNoMoves) {
        guardianDiceStatusEl.textContent = t('gameGuardianDiceRescueHint');
      } else if (canUse) {
        guardianDiceStatusEl.textContent = t('gameGuardianDiceReadyHint');
      } else if (!isHuman) {
        guardianDiceStatusEl.textContent = '\u00A0';
      } else {
        guardianDiceStatusEl.textContent = t('gameGuardianDiceIdleHint');
      }
    }

    if (btnRerollDice) btnRerollDice.disabled = !canUse;
    if (btnMinusDice) {
      const canMinus = canUse && lastDie !== null && lastDie > 1;
      btnMinusDice.disabled = !canMinus;
      if (diceMinusTargetEl) {
        diceMinusTargetEl.hidden = !canMinus || lastDie === null;
        diceMinusTargetEl.textContent = canMinus && lastDie !== null ? `→${lastDie - 1}` : '';
      }
    }
    if (btnPlusDice) {
      const canPlus = canUse && lastDie !== null && lastDie < 6;
      btnPlusDice.disabled = !canPlus;
      btnPlusDice.classList.toggle('is-highlight-six', suggestSix && canPlus);
      if (dicePlusTargetEl) {
        dicePlusTargetEl.hidden = !canPlus || lastDie === null;
        dicePlusTargetEl.textContent = canPlus && lastDie !== null ? `→${lastDie + 1}` : '';
      }
    }
    if (btnPassDice) {
      btnPassDice.hidden = !hasNoMoves;
    }
    if (!canUse) {
      stopGuardianDiceTimer();
    }
  };

  const powerDockHintEl = container.querySelector('#power-dock-hint') as HTMLElement | null;
  const powerSurgeEl = container.querySelector('#power-surge') as HTMLElement | null;
  const powerSurgeFillEl = container.querySelector('#power-surge-fill') as HTMLElement | null;
  const powerSurgePctEl = container.querySelector('#power-surge-pct') as HTMLElement | null;
  const powerDockCardsEl = container.querySelector('#power-dock-cards') as HTMLElement | null;
  const powerTargetStripEl = container.querySelector('#power-target-strip') as HTMLElement | null;
  const powerTargetIconEl = container.querySelector('#power-target-icon') as HTMLElement | null;
  const powerTargetLabelEl = container.querySelector('#power-target-label') as HTMLElement | null;
  const powerTargetChipsEl = container.querySelector('#power-target-chips') as HTMLElement | null;
  const btnPowerPassEl = container.querySelector('#btn-power-pass') as HTMLButtonElement | null;
  let pendingPowerTargetMode: PowerId | null = null;

  const powerDockEl = container.querySelector('#power-dock') as HTMLElement | null;

  const closePowerTargetStrip = () => {
    pendingPowerTargetMode = null;
    powerDockEl?.classList.remove('is-picking-target');
    if (powerTargetStripEl) powerTargetStripEl.hidden = true;
    if (powerTargetChipsEl) powerTargetChipsEl.innerHTML = '';
    resolveBoardScene()?.setPowerTargetMode(null);
  };

  container.querySelector('#btn-power-target-cancel')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    closePowerTargetStrip();
    updatePowerDockUI();
  });

  btnPowerPassEl?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    closePowerTargetStrip();
    engine.passTurnAfterNoMoves();
  });

  const openPowerTargetStrip = (powerId: PowerId, player: Player) => {
    if (!powerTargetStripEl || !powerTargetLabelEl) return;
    if (pendingPowerTargetMode === powerId) {
      closePowerTargetStrip();
      return;
    }

    const targets: Array<{ pieceId: string; label: string }> =
      powerId === 'SWAP'
        ? engine.getEligibleSwapTargets(player).map((target, idx) => ({
            pieceId: target.piece.id,
            label: String(idx + 1),
          }))
        : (powerId === 'WALL'
            ? engine.getEligibleWallTargets(player)
            : engine.getEligibleShieldTargets(player)
          )
            .slice()
            .sort((a, b) => a.index - b.index)
            .map((pc) => ({
              pieceId: pc.id,
              label: String(pc.index + 1),
            }));

    if (targets.length === 0) {
      closePowerTargetStrip();
      return;
    }

    pendingPowerTargetMode = powerId;
    const def = POWER_CATALOG[powerId];
    const powerName = t(`powerName${powerId}` as Parameters<typeof t>[0]);
    const targetIds = targets.map((entry) => entry.pieceId);
    const targetLabels: Record<string, string> = {};
    targets.forEach((entry) => {
      targetLabels[entry.pieceId] = entry.label;
    });

    const selectTarget = (pieceId: string) => {
      audio.playSfx('button');
      closePowerTargetStrip();
      engine.usePower(powerId, pieceId);
      updatePowerDockUI();
    };

    powerTargetStripEl.style.setProperty('--target-accent', def.accentColor);
    if (powerTargetIconEl) {
      powerTargetIconEl.innerHTML = def.iconSvg;
    }
    powerTargetLabelEl.textContent =
      powerId === 'SWAP'
        ? t('powerSwapPickShort')
        : powerId === 'WALL'
          ? t('powerPickWallShort')
          : t('powerPickShieldShort');

    if (powerTargetChipsEl) {
      powerTargetChipsEl.innerHTML = '';
      targets.forEach((entry) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'power-target-chip tabular-nums';
        chip.textContent = entry.label;
        chip.setAttribute(
          'aria-label',
          powerId === 'SWAP'
            ? t('powerPickSwapChipAria', { num: entry.label })
            : t('powerPickChipAria', { power: powerName, num: entry.label })
        );
        chip.addEventListener('click', () => {
          haptic.light();
          selectTarget(entry.pieceId);
        });
        powerTargetChipsEl.appendChild(chip);
      });
    }

    powerTargetStripEl.hidden = false;
    powerDockEl?.classList.add('is-picking-target');

    resolveBoardScene()?.setPowerTargetMode({
      powerId,
      targetPieceIds: targetIds,
      targetLabels,
      onSelect: selectTarget,
    });
  };

  let renderedPowerHandKey = '';
  let renderedPowerOwner: Player = engine.getActivePlayer();
  let renderedPowerCanUseMap = new Map<PowerId, boolean>();
  const powerSlotButtons = new Map<
    PowerId,
    { btn: HTMLButtonElement; chargesEl: HTMLElement }
  >();

  const getPowerUnavailableReason = (slot: { id: PowerId; charges: number }): string => {
    const state = engine.getState();
    const active = engine.getActivePlayer();
    const displayOwner =
      active.type === 'HUMAN'
        ? active
        : state.players.find((p) => p.type === 'HUMAN') || active;
    const nameKey = `power${slot.id}Name` as Parameters<typeof t>[0];
    const powerName = t(nameKey);
    if (slot.id === 'IMPULSE' && displayOwner.activeImpulseBonus > 0) {
      return t('powerReasonAlreadyArmed', { name: powerName });
    }
    if (slot.id === 'GUARDIAN_FURY' && displayOwner.furyArmed) {
      return t('powerReasonAlreadyArmed', { name: powerName });
    }
    if (slot.charges <= 0) {
      return t('powerReasonSpent', { name: powerName });
    }
    if (active.type !== 'HUMAN' || engine.isInputBlocked()) {
      return t('powerReasonWaitTurn');
    }
    if (active.usedPowerThisTurn) {
      return t('powerReasonUsedTurn');
    }
    if (slot.id === 'WALL') {
      return t('powerReasonNeedBoardPiece', { name: powerName });
    }
    if (slot.id === 'MIST_SHIELD') {
      return t('powerReasonNeedBoardPiece', { name: powerName });
    }
    if (slot.id === 'YARD_MAGNET') {
      return t('powerReasonNeedBasePiece', { name: powerName });
    }
    if (slot.id === 'SWAP') {
      return t('powerReasonNeedRivalTarget', { name: powerName });
    }
    return t('powerHintWaitTurn');
  };

  powerSurgeEl?.addEventListener('click', () => {
    const pct = Math.round(Math.max(0, Math.min(100, renderedPowerOwner.overdrive || 0)));
    audio.playSfx('button');
    haptic.light();
    showTransientGameTip(t('powerSurgeTip', { pct }));
  });

  updatePowerDockUI = () => {
    if (!isPowersEnabled || !powerDockCardsEl) return;

    const state = engine.getState();
    const active = engine.getActivePlayer();
    const isHumanTurn = active.type === 'HUMAN' && !engine.isInputBlocked();
    const displayOwner =
      active.type === 'HUMAN'
        ? active
        : state.players.find((p) => p.type === 'HUMAN') || active;

    if (!isHumanTurn && pendingPowerTargetMode) {
      closePowerTargetStrip();
    }

    const surgePct = Math.round(Math.max(0, Math.min(100, displayOwner.overdrive || 0)));
    if (powerSurgeFillEl) powerSurgeFillEl.style.width = `${surgePct}%`;
    if (powerSurgePctEl) powerSurgePctEl.textContent = `${surgePct}%`;
    powerSurgeEl?.classList.toggle('is-full', surgePct >= 100);

    const dicePassShowing = (active.guardianDiceCharges ?? 0) > 0;
    const showPass =
      active.type === 'HUMAN' &&
      state.phase === TurnPhase.SELECTING_PIECE &&
      state.validPieceIds.length === 0 &&
      !dicePassShowing &&
      !engine.isInputBlocked();
    if (btnPowerPassEl) {
      btnPowerPassEl.hidden = !showPass;
    }

    if (powerDockHintEl) {
      const isArmed = displayOwner.activeImpulseBonus > 0 || Boolean(displayOwner.furyArmed);
      powerDockHintEl.classList.toggle('is-armed', isArmed);
      if (displayOwner.activeImpulseBonus > 0) {
        powerDockHintEl.textContent = t('powerHintImpulseArmed');
      } else if (displayOwner.furyArmed) {
        powerDockHintEl.textContent = t('powerHintFuryArmed');
      } else if (!isHumanTurn) {
        powerDockHintEl.textContent = t('powerHintWaitShort');
      } else if (state.phase === TurnPhase.SELECTING_PIECE && state.validPieceIds.length === 0) {
        powerDockHintEl.textContent = t('powerHintRescueShort');
      } else if (state.phase === TurnPhase.SELECTING_PIECE) {
        powerDockHintEl.textContent = t('powerHintSelectShort');
      } else if (active.usedPowerThisTurn) {
        powerDockHintEl.textContent = t('powerHintUsedShort');
      } else {
        powerDockHintEl.textContent = t('powerHintReadyShort');
      }
    }

    renderedPowerOwner = displayOwner;
    const handKey = `${displayOwner.id}:${displayOwner.powers.map((s) => s.id).join(',')}`;
    if (handKey !== renderedPowerHandKey) {
      renderedPowerHandKey = handKey;
      powerSlotButtons.clear();
      powerDockCardsEl.innerHTML = '';

      displayOwner.powers.forEach((slot) => {
        const def = POWER_CATALOG[slot.id];
        const nameKey = `power${slot.id}Name` as Parameters<typeof t>[0];
        const shortNameKey = `power${slot.id}ShortName` as Parameters<typeof t>[0];
        const shortKey = `power${slot.id}Short` as Parameters<typeof t>[0];
        const descKey = `power${slot.id}Desc` as Parameters<typeof t>[0];
        const fullName = t(nameKey);
        const shortNameRaw = t(shortNameKey);
        const shortName = shortNameRaw && shortNameRaw !== shortNameKey ? shortNameRaw : fullName;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.powerId = slot.id;
        btn.title = `${fullName} — ${t(descKey)}`;
        btn.setAttribute('aria-label', `${fullName}: ${t(shortKey)}`);
        btn.style.setProperty('--power-accent', def.accentColor);
        btn.innerHTML = `
          <span class="power-btn-icon">${def.iconSvg}</span>
          <span class="power-btn-copy">
            <span class="power-btn-name"><span class="power-btn-name-full">${fullName}</span><span class="power-btn-name-short">${shortName}</span></span>
            <span class="power-btn-sub">${t(shortKey)}</span>
          </span>
          <span class="power-btn-charges tabular-nums">${slot.charges}/${slot.maxCharges}</span>
        `;
        const chargesEl = btn.querySelector('.power-btn-charges') as HTMLElement;

        btn.addEventListener('click', () => {
          if (!renderedPowerCanUseMap.get(slot.id)) {
            audio.playSfx('button');
            haptic.light();
            const liveSlot = renderedPowerOwner.powers.find((s) => s.id === slot.id) || slot;
            showTransientGameTip(getPowerUnavailableReason(liveSlot));
            return;
          }
          audio.playSfx('button');
          haptic.light();

          if (slot.id === 'WALL') {
            const targets = engine.getEligibleWallTargets(renderedPowerOwner);
            if (targets.length === 1) {
              closePowerTargetStrip();
              engine.usePower('WALL', targets[0].id);
              updatePowerDockUI();
            } else if (targets.length > 1) {
              openPowerTargetStrip('WALL', renderedPowerOwner);
              updatePowerDockUI();
            }
            return;
          }

          if (slot.id === 'MIST_SHIELD') {
            const targets = engine.getEligibleShieldTargets(renderedPowerOwner);
            if (targets.length === 1) {
              closePowerTargetStrip();
              engine.usePower('MIST_SHIELD', targets[0].id);
              updatePowerDockUI();
            } else if (targets.length > 1) {
              openPowerTargetStrip('MIST_SHIELD', renderedPowerOwner);
              updatePowerDockUI();
            }
            return;
          }

          if (slot.id === 'SWAP') {
            openPowerTargetStrip('SWAP', renderedPowerOwner);
            updatePowerDockUI();
            return;
          }

          closePowerTargetStrip();
          engine.usePower(slot.id);
          updatePowerDockUI();
        });

        powerSlotButtons.set(slot.id, { btn, chargesEl });
        powerDockCardsEl.appendChild(btn);
      });
    }

    displayOwner.powers.forEach((slot) => {
      const canUse = isHumanTurn && active.id === displayOwner.id && engine.canUsePower(slot.id);
      const isArmed =
        (slot.id === 'IMPULSE' && displayOwner.activeImpulseBonus > 0) ||
        (slot.id === 'GUARDIAN_FURY' && Boolean(displayOwner.furyArmed));
      renderedPowerCanUseMap.set(slot.id, canUse);
      const refs = powerSlotButtons.get(slot.id);
      if (!refs) return;
      refs.btn.className = `power-btn ${canUse ? 'ready' : 'unavailable'} ${
        slot.charges <= 0 && !isArmed ? 'spent' : ''
      } ${isArmed ? 'is-armed' : ''} ${pendingPowerTargetMode === slot.id ? 'picking' : ''}`;
      const nextChargesText = isArmed
        ? t('powerArmedTag')
        : `${slot.charges}/${slot.maxCharges}`;
      const nameKey = `power${slot.id}Name` as Parameters<typeof t>[0];
      refs.btn.removeAttribute('aria-disabled');
      refs.btn.setAttribute(
        'aria-label',
        canUse
          ? `${t(nameKey)} · ${nextChargesText}`
          : `${t(nameKey)} · ${nextChargesText} · ${getPowerUnavailableReason(slot)}`
      );
      if (refs.chargesEl.textContent !== nextChargesText) {
        refs.chargesEl.textContent = nextChargesText;
      }
    });
  };

  forceTournamentStage = (stage: TournamentStage) => {
    const curPlayers = engine.getState().players;
    const seats = curPlayers.map((p, idx) => ({
      color: p.color,
      name: p.name,
      type: idx === 0 ? ('HUMAN' as const) : p.type === 'HUMAN' ? ('BOT_NORMAL' as const) : p.type,
      pieceStyle: p.pieceStyle,
    }));
    const existing = storage.getTournamentState();
    const baseState = createTournamentState({
      playerCount: (seats.length === 2 || seats.length === 3 ? seats.length : 4) as 2 | 3 | 4,
      seats,
      powersEnabled: existing?.powersEnabled ?? false,
    });
    const forcedState = {
      ...baseState,
      stage,
      status: 'IN_PROGRESS' as const,
      bonusFinalStartCharge: seats.length === 2 && stage !== 'ROUND_1',
    };
    storage.saveTournamentState(forcedState);
    const nextConfig = buildTournamentMatchConfig(forcedState);
    const nextPlayers = forcedState.seats.map((seat) =>
      createPlayer(
        `player-${seat.color.toLowerCase()}`,
        seat.name,
        seat.color,
        seat.type,
        nextConfig.piecesPerPlayer,
        seat.pieceStyle,
        undefined
      )
    );
    cleanupGame();
    nav.navigate('GAME', { config: nextConfig, players: nextPlayers, forceReload: true });
  };

  simulateSecondChance = () => {
    const curPlayers = engine.getState().players;
    const seats = curPlayers.map((p, idx) => ({
      color: p.color,
      name: p.name,
      type: idx === 0 ? ('HUMAN' as const) : p.type === 'HUMAN' ? ('BOT_NORMAL' as const) : p.type,
      pieceStyle: p.pieceStyle,
    }));
    const baseState = createTournamentState({
      playerCount: (seats.length === 2 || seats.length === 3 ? seats.length : 4) as 2 | 3 | 4,
      seats,
      powersEnabled: false,
    });
    const simState = {
      ...baseState,
      stage: 'ROUND_1' as const,
      status: 'REPESCAGEM_OFFERED' as const,
      lastHumanRank: seats.length,
      lastStepsMissingToThrone: 42,
    };
    storage.saveTournamentState(simState);
    const simConfig = buildTournamentMatchConfig(simState);
    const simPlayers = simState.seats.map((seat, idx) => {
      const pl = createPlayer(
        `player-${seat.color.toLowerCase()}`,
        seat.name,
        seat.color,
        seat.type,
        simConfig.piecesPerPlayer,
        seat.pieceStyle,
        undefined
      );
      pl.rank = idx === 0 ? seats.length : idx;
      if (idx === 1) {
        pl.isWinner = true;
        pl.stats.piecesFinished = simConfig.piecesPerPlayer;
      }
      return pl;
    });
    const ordered = [...simPlayers].sort((a, b) => (a.rank || 9) - (b.rank || 9));
    cleanupGame();
    nav.navigate('RESULTS', {
      config: simConfig,
      winner: ordered[0],
      rankings: ordered,
      allPlayers: ordered,
      totalTurns: 18,
    });
  };

  events.on(GameEventType.VALID_MOVES_UPDATED, (data: { player: Player; validPieceIds: string[]; diceValue: number; baseDiceValue?: number; guardianDiceWindowMs?: number }) => {
    if (data.player.type === 'HUMAN') {
      clearRollingIndicators();
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      rollBtnEl.hidden = true;
      trayCardEl.classList.remove('can-roll');
      if (trayPlayerEl) {
        trayPlayerEl.textContent = t('gameTrayHumanTurn', { name: data.player.name });
      }
      const canPauseSingleMove = isPowersEnabled && engine.hasUnusedPower(data.player);
      const hasActivePawnOnTrack = data.player.pieces.some(
        (pc) => pc.state === 'BOARD' || pc.state === 'HOME_PATH'
      );
      const isMandatoryBaseExit =
        (data.baseDiceValue ?? data.diceValue) === 6 && !hasActivePawnOnTrack && data.validPieceIds.length > 0;
      const hasGuardianWindow = Boolean(data.guardianDiceWindowMs && data.guardianDiceWindowMs > 0);
      if ((data.validPieceIds.length === 1 && !canPauseSingleMove && !hasGuardianWindow) || isMandatoryBaseExit) {
        turnBannerEl.textContent = t('gameAutoMove', { value: data.diceValue });
      } else if (data.validPieceIds.length === 1 && hasGuardianWindow) {
        turnBannerEl.textContent = t('gameGuardianDiceChooseOrTweak', { value: data.diceValue });
      } else if (data.validPieceIds.length >= 1) {
        turnBannerEl.textContent = t('gameSelectPiece', { value: data.diceValue });
      }
      if (hasGuardianWindow && data.guardianDiceWindowMs) {
        startGuardianDiceTimer(data.guardianDiceWindowMs);
      } else {
        stopGuardianDiceTimer();
      }
    } else {
      stopGuardianDiceTimer();
    }
    updateGuardianDiceUI();
    updatePowerDockUI();
  });

  events.on(GameEventType.NO_VALID_MOVES, (data: { diceValue: number; reason?: string; canRescueWithPower?: boolean; canRescueWithGuardianDice?: boolean; guardianDiceWindowMs?: number }) => {
    clearRollingIndicators();
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    rollBtnEl.hidden = true;
    trayCardEl.classList.remove('can-roll');
    if (data.canRescueWithGuardianDice) {
      const active = engine.getActivePlayer();
      if (active && trayPlayerEl) {
        trayPlayerEl.textContent = t('gameTrayHumanTurn', { name: active.name });
      }
      const hasActivePawn = active?.pieces.some((p) => p.state === 'BOARD' || p.state === 'HOME_PATH');
      turnBannerEl.textContent =
        !hasActivePawn && data.diceValue === 5
          ? t('gameGuardianDiceSixHint')
          : t('gameGuardianDiceRescueHint');
      if (data.guardianDiceWindowMs) {
        startGuardianDiceTimer(data.guardianDiceWindowMs);
      }
    } else {
      turnBannerEl.textContent = data.reason || t('gameNoValidMoves', { value: data.diceValue });
      stopGuardianDiceTimer();
    }
    updateGuardianDiceUI();
    updatePowerDockUI();
  });

  events.on(GameEventType.POWER_USED, () => {
    closePowerTargetStrip();
    updateStatsHud();
    updatePowerDockUI();
    persistMatchSnapshot(true);
  });

  events.on(GameEventType.POWER_TERRAIN_CHANGED, () => {
    persistMatchSnapshot();
  });

  events.on(GameEventType.EXTRA_TURN_AWARDED, (data: { reason: string; silentAudio?: boolean }) => {
    if (!data?.silentAudio) {
      audio.playSfx('boost');
    }
    if (engine.getActivePlayer()?.type === 'HUMAN') {
      haptic.light();
    }
    turnBannerEl.textContent = t('gameExtraTurn', { reason: data.reason });
    dice3D.triggerExtraTurnGlow();
    trayCardEl?.classList.remove('extra-turn-flash');
    void trayCardEl?.offsetWidth;
    trayCardEl?.classList.add('extra-turn-flash');
    setTimeout(() => trayCardEl?.classList.remove('extra-turn-flash'), 580);
  });

  events.on(GameEventType.PIECE_MOVED, () => {
    stopGuardianDiceTimer();
    updateStatsHud();
    updateGuardianDiceUI();
    updatePowerDockUI();
    persistMatchSnapshot();
  });

  events.on(GameEventType.OVERDRIVE_UPDATED, () => {
    updateStatsHud();
    updatePowerDockUI();
  });

  events.on(GameEventType.POWER_SURGE, (data: { player?: Player; recharged?: number }) => {
    const isHuman = data?.player?.type === 'HUMAN';
    if (isHuman) {
      audio.playSfx('boost');
      haptic.success();
    }
    showTransientGameTip(t('powerSurgeToast', { name: data?.player?.name ?? '' }));
    updatePowerDockUI();
    updateGuardianDiceUI();
  });

  events.on(
    GameEventType.KILL_MILESTONE_AWARDED,
    (data: {
      player: Player;
      kills: number;
      milestone: { tier: 'HUNTER' | 'RAMPAGE' | 'APEX'; extraRollsAwarded: number };
      extraRollsAdded: number;
    }) => {
      audio.playSfx('boost');
      if (data.player?.type === 'HUMAN') {
        haptic.success();
      }
      if (data.milestone.tier === 'APEX') {
        turnBannerEl.textContent = t('gameMilestoneApex', {
          name: data.player.name,
          kills: data.kills,
          rolls: Math.max(2, data.extraRollsAdded || data.milestone.extraRollsAwarded),
        });
      } else if (data.milestone.tier === 'RAMPAGE') {
        turnBannerEl.textContent = t('gameMilestoneRampage', {
          name: data.player.name,
          kills: data.kills,
          rolls: Math.max(1, data.extraRollsAdded || data.milestone.extraRollsAwarded),
        });
      } else {
        turnBannerEl.textContent = t('gameMilestoneHunter', {
          name: data.player.name,
          kills: data.kills,
        });
      }
      showTransientGameTip(turnBannerEl.textContent || '');
      updateStatsHud();
      updateGuardianDiceUI();
    }
  );

  events.on(
    GameEventType.FATALITY_STARTED,
    (data: {
      guardian: GuardianConfig;
      actingPlayer?: Player;
      sequence?: { totalDurationMs?: number };
      isRevenge?: boolean;
      reduced?: boolean;
      impactCoord?: { x: number; y: number };
    }) => {
      clearRollingIndicators();
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove('can-roll');
      if (data.actingPlayer?.type === 'HUMAN') {
        storage.saveDailyMissions(incrementMissionProgress(storage.getDailyMissions(), 'FATALITY_1', 1));
      }
      const loc = getLocalizedGuardian(data.guardian.id);
      const isRevenge = Boolean(data.isRevenge);
      const boardSize = Math.max(1, engine.getBoardModel().size || 720);
      const impactY = data.impactCoord?.y ?? boardSize * 0.6;
      const dockBottom = impactY / boardSize < 0.56;
      turnBannerEl.textContent = isRevenge
        ? `${t('fatalityRevengeStamp')} · FATALITY · ${loc.fatalityName}`
        : `FATALITY · ${loc.fatalityName}`;
      container.classList.add('is-fatality-active');
      const utilityDetails = container.querySelector('.game-utility-menu') as HTMLDetailsElement | null;
      if (utilityDetails) utilityDetails.open = false;
      fatalityVignetteEl?.classList.add('active');

      const rawDur = data.sequence?.totalDurationMs ?? data.guardian.duracaoMs + data.guardian.hitstopMs + 220;
      const fxDurationMs = Math.min(3100, Math.max(650, Math.round(rawDur)));
      fatalityScreenFx.start(data.guardian.id, fxDurationMs, Boolean(data.reduced));

      if (fatalityRevengeCalloutEl) {
        fatalityRevengeCalloutEl.classList.toggle('dock-bottom', dockBottom);
        fatalityRevengeCalloutEl.hidden = !isRevenge;
        fatalityRevengeCalloutEl.classList.remove('active');
        if (isRevenge) {
          requestAnimationFrame(() => {
            fatalityRevengeCalloutEl.classList.add('active');
          });
        }
      }

      if (fatalityOverlayElRef) {
        fatalityOverlayElRef.classList.toggle('dock-bottom', dockBottom);
        fatalityCardEl?.style.setProperty('--fatality-accent', data.guardian.corPrimaria);
        fatalityCardEl?.style.setProperty('--fatality-vfx', data.guardian.corVfx || data.guardian.corPrimaria);
        fatalityCardEl?.style.setProperty('--fatality-duration-ms', `${fxDurationMs}ms`);
        fatalityCardEl?.setAttribute('data-guardian', data.guardian.id);
        fatalityCardEl?.classList.toggle('is-revenge', isRevenge);
        if (fatalityRevengeStampEl) {
          fatalityRevengeStampEl.hidden = !isRevenge;
        }
        if (fatalityAvatarEl) {
          const nextPortrait =
            GUARDIAN_FATALITY_PORTRAIT_PATHS[data.guardian.id] || data.guardian.estados.hero;
          if (!fatalityAvatarEl.src.endsWith(nextPortrait)) {
            fatalityAvatarEl.src = nextPortrait;
          }
          fatalityAvatarEl.alt = `${loc.name} — Fatality`;
        }
        if (fatalityTagEl) {
          fatalityTagEl.textContent = data.actingPlayer?.name
            ? `FATALITY · ${data.actingPlayer.name.toUpperCase()}`
            : 'FATALITY';
        }
        if (fatalityGuardianEl) fatalityGuardianEl.textContent = loc.name;
        if (fatalityMoveEl) fatalityMoveEl.textContent = loc.fatalityName;
        fatalityOverlayElRef.classList.remove('active');
        requestAnimationFrame(() => {
          fatalityOverlayElRef.classList.add('active');
        });
      }
    }
  );

  events.on(GameEventType.FATALITY_ENDED, () => {
    audio.stopFatalityAudio();
    fatalityScreenFx.stop();
    container.classList.remove('is-fatality-active');
    fatalityVignetteEl?.classList.remove('active');
    fatalityOverlayElRef?.classList.remove('active', 'dock-bottom');
    fatalityCardEl?.classList.remove('is-revenge');
    if (fatalityRevengeStampEl) fatalityRevengeStampEl.hidden = true;
    if (fatalityRevengeCalloutEl) {
      fatalityRevengeCalloutEl.classList.remove('active', 'dock-bottom');
      fatalityRevengeCalloutEl.hidden = true;
    }
    updateHudTurn();
  });

  const sessionUnlockedIds: AchievementId[] = [];
  const registerUnlockedAchievements = (unlockedList: AchievementDefinition[], announceToast: boolean = true) => {
    if (!unlockedList || unlockedList.length === 0) return;
    unlockedList.forEach((ach) => {
      if (!sessionUnlockedIds.includes(ach.id)) {
        sessionUnlockedIds.push(ach.id);
      }
    });
    if (!announceToast || typeof document === 'undefined') return;
    const first = unlockedList[0];
    const loc = getLocalizedAchievement(first.id);
    const guardianHeroSrc = getCreatureHeroPath(first.guardianStyle);
    const toast = document.createElement('div');
    toast.className = 'quick-toast achievement-toast';
    toast.style.setProperty('--badge-accent', first.accentColor);
    toast.innerHTML = `
      <span class="achievement-toast-icon has-guardian">
        <img src="${guardianHeroSrc}" alt="${loc.title}" class="achievement-toast-guardian" />
      </span>
      <span>${t('achievementUnlockedToast', { title: loc.title })}</span>
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3100);
  };

  let humanCapturesLogged = 0;
  events.on(GameEventType.PIECE_CAPTURED, (data?: { isRevenge?: boolean; actingPlayer?: Player }) => {
    if (data?.actingPlayer?.type === 'HUMAN') {
      humanCapturesLogged += 1;
      storage.saveDailyMissions(incrementMissionProgress(storage.getDailyMissions(), 'CAPTURE_2', 1));
    }
    if (data?.isRevenge && engine.getFatalityMode() === 'OFF' && data.actingPlayer) {
      turnBannerEl.textContent = `${t('fatalityRevengeStamp')} · ${data.actingPlayer.name}`;
    }
    if (data?.isRevenge && data?.actingPlayer?.type === 'HUMAN') {
      const unlocked = storage.recordRevengeCaptureAchievement();
      registerUnlockedAchievements(unlocked, true);
    }
    updateStatsHud();
    updateGuardianDiceUI();
    persistMatchSnapshot();
  });

  const winnerModal = container.querySelector('#winner-modal') as HTMLElement;
  const winnerModalHero = container.querySelector('#winner-modal-hero') as HTMLImageElement;
  const winnerModalRank = container.querySelector('#winner-modal-rank') as HTMLElement;
  const winnerModalTitle = container.querySelector('#winner-modal-title') as HTMLElement;
  const winnerModalDesc = container.querySelector('#winner-modal-desc') as HTMLElement;
  const btnWinnerContinue = container.querySelector('#btn-winner-continue') as HTMLButtonElement;
  const btnWinnerResults = container.querySelector('#btn-winner-results') as HTMLButtonElement;

  btnWinnerContinue?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    winnerModal?.classList.remove('open');
    engine.continueAfterWinner();
  });

  btnWinnerResults?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    winnerModal?.classList.remove('open');
    engine.finishMatchNow();
  });

  events.on(GameEventType.BOARD_SYNC, () => {
    updateStatsHud();
    syncWinnerCardBadges();
  });

  events.on(
    GameEventType.PLAYER_FINISHED,
    (data: { player: Player; rank: number; unfinishedCount: number; canContinue: boolean; totalTurns: number }) => {
      audio.playSfx('victory');
      if (data.player?.type === 'HUMAN' || !data.canContinue) {
        haptic.success();
      }
      updateStatsHud();
      syncWinnerCardBadges();
      persistMatchSnapshot(true);

      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove('can-roll', 'rolling');
      turnBannerEl.textContent = t('gamePlayerWonRank', { name: data.player.name, rank: data.rank });

      const heroSrc = getCreatureHeroPath(data.player.pieceStyle);
      if (winnerModalHero) {
        winnerModalHero.src = heroSrc;
        winnerModalHero.alt = data.player.name;
      }
      if (winnerModalRank) winnerModalRank.textContent = `${formatOrdinalRank(data.rank)}${t('gameRankSuffix')}`;
      if (winnerModalTitle) winnerModalTitle.textContent = t('gamePlayerWon', { name: data.player.name });

      if (data.canContinue) {
        if (winnerModalDesc) {
          winnerModalDesc.textContent = t('gameWinnerContinueDesc', { count: data.unfinishedCount });
        }
        if (btnWinnerContinue) {
          btnWinnerContinue.style.display = '';
          const rawWinnerName = (data.player.name || '').trim();
          const shortWinnerName =
            rawWinnerName.length > 14
              ? `${rawWinnerName.slice(0, 13).trimEnd()}…`
              : rawWinnerName;
          const continueLabel = t('gameWinnerContinueBtn', { name: shortWinnerName });
          btnWinnerContinue.textContent = continueLabel;
          btnWinnerContinue.setAttribute(
            'aria-label',
            t('gameWinnerContinueBtn', { name: rawWinnerName })
          );
        }
        if (btnWinnerResults) btnWinnerResults.style.display = '';
      } else {
        if (winnerModalDesc) {
          winnerModalDesc.textContent = t('gameWinnerPodiumDesc');
        }
        if (btnWinnerContinue) btnWinnerContinue.style.display = 'none';
        if (btnWinnerResults) btnWinnerResults.style.display = '';
      }

      const burstLayer = container.querySelector('#winner-burst-layer') as HTMLElement | null;
      if (burstLayer) {
        burstLayer.innerHTML = '';
        const colors = ['#fde047', '#f59e0b', '#fef9c3', '#38bdf8', '#a855f7', '#fb7185'];
        for (let i = 0; i < 20; i++) {
          const sp = document.createElement('span');
          sp.className = 'winner-sparkle';
          const angle = Math.round((360 / 20) * i);
          const dist = 128 + (i % 4) * 34;
          const size = 6 + (i % 3) * 4;
          sp.style.setProperty('--ws-angle', `${angle}deg`);
          sp.style.setProperty('--ws-dist', `${dist}px`);
          sp.style.setProperty('--ws-delay', `${(i % 5) * 45}ms`);
          sp.style.setProperty('--ws-size', `${size}px`);
          sp.style.setProperty('--ws-color', colors[i % colors.length]);
          burstLayer.appendChild(sp);
        }
      }
      const utilMenu = container.querySelector('.game-utility-menu') as HTMLDetailsElement | null;
      if (utilMenu) utilMenu.open = false;
      winnerModal?.classList.remove('open');
      // Force reflow so keyframe celebration restarts cleanly on each podium finish
      void winnerModal?.offsetWidth;
      winnerModal?.classList.add('open');
    }
  );

  events.on(GameEventType.GAME_FINISHED, (data: any) => {
    matchFinished = true;
    storage.clearSavedMatch();

    const resolvedWinner: Player | undefined =
      data?.winner || data?.rankings?.[0] || engine.getState().players[0];
    const allPlayersList: Player[] = Array.isArray(data?.allPlayers)
      ? data.allPlayers
      : engine.getState().players;
    const rankingsList: Player[] = Array.isArray(data?.rankings) && data.rankings.length > 0
      ? data.rankings
      : resolvedWinner
        ? [resolvedWinner]
        : [];
    const elapsedMs = typeof data?.elapsedMs === 'number' ? data.elapsedMs : engine.getElapsedMs();
    const diceRolls = Array.isArray(data?.diceRolls) && data.diceRolls.length === 6
      ? data.diceRolls
      : [...engine.getState().diceRolls];

    audio.playSfx('confettiPop');
    haptic.success();
    if (resolvedWinner) {
      turnBannerEl.textContent = t('gamePlayerWon', { name: resolvedWinner.name });
    }

    const prevStats = storage.getStats();
    const humanPlayers = allPlayersList.filter((p) => p.type === 'HUMAN');
    const primaryHuman = humanPlayers[0];
    if (primaryHuman && resolvedWinner) {
      const isHumanWin = resolvedWinner.id === primaryHuman.id;
      storage.saveStats({
        gamesPlayed: prevStats.gamesPlayed + 1,
        gamesWon: prevStats.gamesWon + (isHumanWin ? 1 : 0),
        gamesLost: prevStats.gamesLost + (isHumanWin ? 0 : 1),
        captures: prevStats.captures + primaryHuman.stats.piecesCaptured,
        piecesFinished: prevStats.piecesFinished + primaryHuman.stats.piecesFinished,
        sixesRolled: prevStats.sixesRolled + primaryHuman.stats.sixesRolled,
        totalPlayTime: (prevStats.totalPlayTime || 0) + Math.round(elapsedMs / 1000),
      });
      storage.recordGuardianMatch(
        primaryHuman.pieceStyle,
        isHumanWin,
        primaryHuman.stats.piecesCaptured
      );
      const newlyUnlocked = storage.recordMatchAchievements(currentConfig.mode, isHumanWin);
      registerUnlockedAchievements(newlyUnlocked, true);
    }

    if (resultsNavTimer) clearTimeout(resultsNavTimer);
    resultsNavTimer = setTimeout(() => {
      resultsNavTimer = null;
      winnerModal?.classList.remove('open');
      cleanupGame();
      nav.navigate('RESULTS', {
        winner: resolvedWinner,
        rankings: rankingsList,
        allPlayers: allPlayersList,
        totalTurns: data?.totalTurns ?? engine.getState().currentTurn,
        elapsedMs,
        diceRolls,
        config: currentConfig,
        unlockedAchievements: [...sessionUnlockedIds],
        dailyCapturesLogged: humanCapturesLogged,
      });
    }, 1500);
  });

  const pauseModal = container.querySelector('#pause-modal') as HTMLElement;
  let isGamePaused = false;

  function pauseGame(): void {
    if (matchFinished || isGamePaused) return;
    if (winnerModal?.classList.contains('open')) return;
    isGamePaused = true;
    closePowerCellHelp();
    closePowerTargetStrip();
    debugPanel?.classList.remove('open');
    const utilityDetails = container.querySelector('.game-utility-menu') as HTMLDetailsElement | null;
    if (utilityDetails) utilityDetails.open = false;
    fatalityScreenFx.pause();
    engine.pause();
    persistMatchSnapshot(true);
    phaserGame?.scene.pause('BoardScene');
    document.body.dataset.state = 'paused';
    container.classList.add('is-paused');
    pauseModal?.classList.add('open');
  }

  function resumeGame(): void {
    if (!isGamePaused && !pauseModal?.classList.contains('open')) return;
    isGamePaused = false;
    engine.resume();
    fatalityScreenFx.resume();
    phaserGame?.scene.resume('BoardScene');
    document.body.dataset.state = 'playing';
    container.classList.remove('is-paused');
    pauseModal?.classList.remove('open');
  }

  playgamaPauseHandler = (ev: Event) => {
    const paused = Boolean((ev as CustomEvent).detail);
    if (paused) pauseGame();
    else resumeGame();
  };
  window.addEventListener('playgama:pause', playgamaPauseHandler as EventListener);

  function togglePauseGame(): void {
    if (isGamePaused || pauseModal?.classList.contains('open')) {
      audio.playSfx('button');
      haptic.light();
      resumeGame();
    } else {
      audio.playSfx('button');
      haptic.light();
      pauseGame();
    }
  }

  container.querySelector('#btn-pause-game')?.addEventListener('click', () => {
    togglePauseGame();
  });

  container.querySelector('#btn-resume-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    resumeGame();
  });

  container.querySelector('#btn-surrender-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    persistMatchSnapshot(true);
    cleanupGame();
    nav.navigate('MAIN_MENU');
  });

  container.querySelector('#btn-replay-tutorial')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    launchModeTutorial();
  });

  container.querySelector('#btn-toggle-debug')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    debugPanel?.classList.toggle('open');
  });

  return container;
}
