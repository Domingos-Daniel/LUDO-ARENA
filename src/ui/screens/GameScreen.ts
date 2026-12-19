import Phaser from 'phaser';
import { GameEngine } from '../../game/core/GameEngine';
import { GameEventType } from '../../game/core/GameEvents';
import { GameConfig } from '../../game/core/GameConfig';
import { TurnPhase } from '../../game/core/GameState';
import { Player } from '../../game/players/Player';
import { PlayerColor } from '../../game/board/PieceState';
import { getCreatureHeroPath } from '../../game/board/PieceCatalog';
import {
  getGuardianConfig,
  GUARDIAN_FATALITY_PORTRAIT_PATHS,
  GuardianConfig,
} from '../../game/board/guardians.config';
import { BoardScene } from '../../phaser/scenes/BoardScene';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { formatOrdinalRank, getLocalizedGuardian, getLocalizedModeName, t } from '../../services/I18nService';
import { createDebugPanel } from '../components/DebugPanel';
import { Dice3D } from '../components/Dice3D';
import { FatalityScreenFx } from '../components/FatalityScreenFx';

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

export function createGameScreen(config?: GameConfig, players?: Player[]): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view game-screen active';
  container.id = 'screen-game';

  const engine = new GameEngine(config, players);
  const currentConfig = engine.getState().config;

  const pRed = engine.getState().players.find((p) => p.color === PlayerColor.RED);
  const pGreen = engine.getState().players.find((p) => p.color === PlayerColor.GREEN);
  const pBlue = engine.getState().players.find((p) => p.color === PlayerColor.BLUE);
  const pYellow = engine.getState().players.find((p) => p.color === PlayerColor.YELLOW);

  const topSolo = Boolean(pRed) !== Boolean(pGreen);
  const bottomSolo = Boolean(pBlue) !== Boolean(pYellow);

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
    const soloClass = isSoloRow ? 'is-solo-row' : '';

    return `
      <div class="player-corner-hud ${slotClass} ${isRight ? 'is-right' : ''} ${soloClass}" id="corner-hud-${player.color}" data-color="${player.color}">
        <div class="hud-avatar-medallion" title="${creatureLoc.name} · ${creatureLoc.fatalityName}">
          <img class="hud-creature-portrait" src="${heroPath}" alt="${creatureLoc.name}" />
        </div>
        <div class="hud-player-meta">
          <div class="hud-name-line">
            <span class="hud-player-name">${displayName}</span>
            <span class="hud-player-pct tabular-nums" id="stat-pct-${player.color}">0%</span>
          </div>
          <div class="hud-progress-track">
            <div class="hud-progress-fill" id="stat-bar-${player.color}"></div>
          </div>
          <div class="hud-stats-inline tabular-nums">
            <span class="hud-stat-chip" title="${t('gameCapturesTitle')}">
              ${SWORD_ICON_SVG}
              <span id="stat-kills-${player.color}">${player.stats.piecesCaptured}</span>
            </span>
            <span class="hud-stat-chip" title="${t('gameFinishedTitle')}">
              ${FLAG_ICON_SVG}
              <span id="stat-finished-${player.color}">P ${player.stats.piecesFinished}/${player.pieces.length}</span>
            </span>
            <span class="hud-turn-badge" id="turn-badge-${player.color}"></span>
          </div>
          <div class="hud-overdrive-row" id="overdrive-row-${player.color}" title="${t('gameOverdriveTitle')}">
            <span class="hud-overdrive-label">FATALITY</span>
            <div class="hud-overdrive-track">
              <div class="hud-overdrive-fill" id="overdrive-bar-${player.color}" style="width: ${player.overdrive}%"></div>
            </div>
            <span class="hud-overdrive-pct tabular-nums" id="overdrive-pct-${player.color}">${player.overdrive}%</span>
          </div>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    ${renderCornerCard(pRed, 'corner-slot-tl', false, topSolo)}
    ${renderCornerCard(pGreen, 'corner-slot-tr', true, topSolo)}

    <main class="game-board-viewport" id="game-board-container"></main>

    ${renderCornerCard(pBlue, 'corner-slot-bl', false, bottomSolo)}
    ${renderCornerCard(pYellow, 'corner-slot-br', true, bottomSolo)}

    <aside class="dice-tray-dock" aria-label="${t('gameDiceTrayAria')}">
      <div class="dice-tray-card" id="dice-tray-card">
        <div class="dice-felt-well" id="dice-felt-well"></div>
        <div class="dice-tray-info">
          <span class="dice-tray-turn-label" id="tray-turn-player">${t('gamePreparing')}</span>
          <span class="dice-tray-status" id="hud-turn-banner">${t('gameLoading')}</span>
          <div class="guardian-dice-controls" id="guardian-dice-controls">
            <button class="btn-dice-tweak" id="btn-dice-reroll" title="${t('gameRerollTitle')}">${t('gameReroll')}</button>
            <button class="btn-dice-tweak" id="btn-dice-minus" title="${t('gameMinusTitle')}">-1</button>
            <button class="btn-dice-tweak" id="btn-dice-plus" title="${t('gamePlusTitle')}">+1</button>
            <span class="guardian-dice-charges tabular-nums" id="guardian-dice-charges">3/3</span>
          </div>
        </div>
        <button class="dice-tray-action-btn" id="btn-roll-dice-tray" disabled>${t('gameRoll')}</button>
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

      <div class="blitz-timer-readout ${currentConfig.timerEnabled ? 'visible' : ''}" id="blitz-timer-row">
        <span class="blitz-timer-label">${t('gameTurnTimer')}</span>
        <span class="blitz-timer-val tabular-nums" id="blitz-timer-val">${currentConfig.turnTimeLimitSeconds}s</span>
      </div>

      <div class="controls-btn-row">
        <button class="btn-table-action" id="btn-pause-game" aria-label="${t('gamePauseAria')}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          <span>${t('gamePause')}</span>
        </button>

        <button class="btn-table-action" id="btn-toggle-speed" aria-label="${t('gameSpeedAria')}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span class="tabular-nums" id="speed-label">1x</span>
        </button>

        <button class="btn-table-action ${AudioService.getInstance().isMusicMuted() ? '' : 'music-active'}" id="btn-toggle-music-game" aria-label="${t('gameMusicAria')}" title="${t('menuMusicTitle')}">
          ${AudioService.getInstance().isMusicMuted() ? MUSIC_OFF_SVG : MUSIC_ON_SVG}
        </button>

        <button class="btn-table-action" id="btn-toggle-debug" aria-label="${t('gameDebugAria')}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
          <span>Debug</span>
        </button>
      </div>
    </section>

    <div class="fatality-vignette" id="fatality-vignette" aria-hidden="true"></div>

    <div class="fatality-banner-overlay" id="fatality-banner-overlay" aria-live="assertive">
      <div class="fatality-banner-card" id="fatality-banner-card">
        <div class="fatality-banner-crest">
          <img id="fatality-banner-avatar" src="" alt="" />
          <span class="fatality-portrait-gleam" aria-hidden="true"></span>
          <span class="fatality-portrait-slash" aria-hidden="true"></span>
        </div>
        <div class="fatality-banner-copy">
          <span class="fatality-banner-tag" id="fatality-banner-tag">FATALITY</span>
          <span class="fatality-banner-guardian" id="fatality-banner-guardian"></span>
          <span class="fatality-banner-move" id="fatality-banner-move"></span>
          <button type="button" class="fatality-skip-btn" id="btn-skip-fatality" aria-label="${t('gameSkipAria')}">${t('gameSkip')}</button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop" id="winner-modal">
      <div class="modal-card winner-modal-card">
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

  const debugPanel = createDebugPanel(engine);
  container.appendChild(debugPanel);

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();

  const activeArenaGuardian = getGuardianConfig(storage.getPieceStyle());
  container.style.setProperty('--arena-guardian-glow', activeArenaGuardian.corPrimaria);

  const turnBannerEl = container.querySelector('#hud-turn-banner') as HTMLElement;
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
    if (e.code === 'Space' && !e.repeat) {
      if (engine.isInputBlocked()) {
        e.preventDefault();
        engine.skipFatality();
        return;
      }
      const pauseModal = container.querySelector('#pause-modal');
      const winnerModal = container.querySelector('#winner-modal');
      if (pauseModal?.classList.contains('open') || winnerModal?.classList.contains('open')) return;
      if (!rollBtnEl.disabled) {
        e.preventDefault();
        handleRollAttempt();
      }
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  let currentSpeed = 1;
  btnToggleSpeed?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    currentSpeed = currentSpeed === 1 ? 2 : 1;
    engine.setSpeedMultiplier(currentSpeed);
    if (speedLabelEl) speedLabelEl.textContent = `${currentSpeed}x`;
    btnToggleSpeed.classList.toggle('speed-active', currentSpeed === 2);
  });

  const btnToggleMusic = container.querySelector('#btn-toggle-music-game') as HTMLButtonElement | null;
  btnToggleMusic?.addEventListener('click', () => {
    haptic.light();
    const isNowPlaying = audio.toggleMusic();
    btnToggleMusic.innerHTML = isNowPlaying ? MUSIC_ON_SVG : MUSIC_OFF_SVG;
    btnToggleMusic.classList.toggle('music-active', isNowPlaying);
    if (isNowPlaying) audio.playSfx('button');
  });

  const updateStatsHud = () => {
    engine.getState().players.forEach((player) => {
      const kEl = container.querySelector(`#stat-kills-${player.color}`);
      const fEl = container.querySelector(`#stat-finished-${player.color}`);
      const pctEl = container.querySelector(`#stat-pct-${player.color}`);
      const barEl = container.querySelector(`#stat-bar-${player.color}`) as HTMLElement | null;
      const odBarEl = container.querySelector(`#overdrive-bar-${player.color}`) as HTMLElement | null;
      const odPctEl = container.querySelector(`#overdrive-pct-${player.color}`);
      const odRowEl = container.querySelector(`#overdrive-row-${player.color}`);

      const maxTotal = Math.max(1, player.pieces.length * 56);
      const currentProgress = player.pieces.reduce((sum, p) => sum + p.progress, 0);
      const pct = Math.min(100, Math.round((currentProgress / maxTotal) * 100));

      if (kEl) kEl.textContent = `${player.stats.piecesCaptured}`;
      if (fEl) fEl.textContent = `P ${player.stats.piecesFinished}/${player.pieces.length}`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (barEl) barEl.style.width = `${pct}%`;
      if (odBarEl) odBarEl.style.width = `${player.overdrive}%`;
      if (odPctEl) odPctEl.textContent = `${player.overdrive}%`;
      if (odRowEl) odRowEl.classList.toggle('charged', player.overdrive >= 80);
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
    trayCardEl?.setAttribute('data-active-color', player.color);
    trayCardEl?.classList.add('rolling');
  };

  const updateHudTurn = () => {
    const active = engine.getActivePlayer();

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
    trayCardEl?.classList.remove('rolling');
    trayCardEl?.setAttribute('data-active-color', active.color);
    dice3D.setPlayerTheme(active.color);

    if (trayPlayerEl) {
      trayPlayerEl.textContent =
        active.type === 'HUMAN'
          ? t('gameTrayHumanTurn', { name: active.name })
          : t('gameTrayBotTurn', { name: active.name });
    }

    if (active.type === 'HUMAN') {
      turnBannerEl.textContent = t('gameTapToRoll');
      dice3D.setCanRoll(true);
      rollBtnEl.disabled = false;
      trayCardEl.classList.add('can-roll');
    } else {
      turnBannerEl.textContent = t('gameWaitingRoll');
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove('can-roll');
    }

    if (blitzTimerValEl && currentConfig.timerEnabled) {
      blitzTimerValEl.textContent = `${currentConfig.turnTimeLimitSeconds}s`;
    }

    updateStatsHud();
    updateGuardianDiceUI();
  };

  let phaserGame: Phaser.Game | null = null;
  let resultsNavTimer: ReturnType<typeof setTimeout> | null = null;
  const phaserInitTimer: ReturnType<typeof setTimeout> = setTimeout(() => {
    const boardContainer = container.querySelector('#game-board-container') as HTMLElement;
    if (!boardContainer) return;

    const width = boardContainer.clientWidth || 360;
    const height = boardContainer.clientHeight || 360;

    phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: boardContainer,
      width,
      height,
      transparent: true,
      physics: { default: 'arcade' },
      scene: [BoardScene],
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    });

    phaserGame.scene.start('BoardScene', { engine });
    engine.start();
  }, 80);

  const cleanupGame = () => {
    clearTimeout(phaserInitTimer);
    if (resultsNavTimer) {
      clearTimeout(resultsNavTimer);
      resultsNavTimer = null;
    }
    window.removeEventListener('keydown', handleKeyDown);
    fatalityScreenFx.destroy();
    if (phaserGame) {
      phaserGame.destroy(true);
      phaserGame = null;
    }
    engine.destroy();
  };

  const events = engine.getEvents();

  events.on(GameEventType.TURN_STARTED, () => {
    updateHudTurn();
  });

  events.on(GameEventType.TIMER_TICK, (data: { secondsLeft: number }) => {
    if (blitzTimerValEl) {
      blitzTimerValEl.textContent = `${Math.max(0, data.secondsLeft)}s`;
    }
  });

  events.on(GameEventType.DICE_ROLLED, (data: { value: number; player: Player }) => {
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
        if (data.player.type !== 'HUMAN') {
          turnBannerEl.textContent = t('gameRolledValue', { value: data.value });
        }
      },
      engine.getSpeedMultiplier()
    );
  });

  const guardianDiceControlsEl = container.querySelector('#guardian-dice-controls') as HTMLElement;
  const btnRerollDice = container.querySelector('#btn-dice-reroll') as HTMLButtonElement;
  const btnMinusDice = container.querySelector('#btn-dice-minus') as HTMLButtonElement;
  const btnPlusDice = container.querySelector('#btn-dice-plus') as HTMLButtonElement;
  const diceChargesText = container.querySelector('#guardian-dice-charges') as HTMLElement;

  btnRerollDice?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    engine.rerollGuardianDice();
    updateGuardianDiceUI();
  });

  btnMinusDice?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    engine.nudgeGuardianDice(-1);
    updateGuardianDiceUI();
  });

  btnPlusDice?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    engine.nudgeGuardianDice(1);
    updateGuardianDiceUI();
  });

  const updateGuardianDiceUI = () => {
    const active = engine.getActivePlayer();
    const phase = engine.getState().phase;
    const show =
      active.type === 'HUMAN' &&
      active.guardianDiceCharges > 0 &&
      (phase === TurnPhase.SELECTING_PIECE || phase === TurnPhase.WAITING_FOR_ROLL);
    guardianDiceControlsEl?.classList.toggle('visible', show);
    if (diceChargesText) diceChargesText.textContent = `${active.guardianDiceCharges}/3`;
  };

  events.on(GameEventType.VALID_MOVES_UPDATED, (data: { player: Player; validPieceIds: string[]; diceValue: number }) => {
    if (data.player.type === 'HUMAN') {
      if (data.validPieceIds.length === 1) {
        turnBannerEl.textContent = t('gameAutoMove', { value: data.diceValue });
      } else if (data.validPieceIds.length > 1) {
        turnBannerEl.textContent = t('gameSelectPiece', { value: data.diceValue });
      }
    }
    updateGuardianDiceUI();
  });

  events.on(GameEventType.NO_VALID_MOVES, (data: { diceValue: number; reason?: string }) => {
    audio.playSfx('button');
    haptic.light();
    turnBannerEl.textContent = data.reason || t('gameNoValidMoves', { value: data.diceValue });
  });

  events.on(GameEventType.EXTRA_TURN_AWARDED, (data: { reason: string }) => {
    audio.playSfx('boost');
    haptic.light();
    turnBannerEl.textContent = t('gameExtraTurn', { reason: data.reason });
  });

  events.on(GameEventType.PIECE_MOVED, () => {
    updateStatsHud();
  });

  events.on(GameEventType.OVERDRIVE_UPDATED, () => {
    updateStatsHud();
  });

  events.on(
    GameEventType.FATALITY_STARTED,
    (data: {
      guardian: GuardianConfig;
      actingPlayer?: Player;
      sequence?: { totalDurationMs?: number };
      reduced?: boolean;
    }) => {
      clearRollingIndicators();
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove('can-roll');
      const loc = getLocalizedGuardian(data.guardian.id);
      turnBannerEl.textContent = `FATALITY · ${loc.fatalityName}`;
      fatalityVignetteEl?.classList.add('active');

      const speed = Math.max(0.5, engine.getSpeedMultiplier() || 1);
      const rawDur = data.sequence?.totalDurationMs || data.guardian.duracaoMs + 340;
      const fxDurationMs = Math.max(1150, Math.round(rawDur / speed));
      fatalityScreenFx.start(data.guardian.id, fxDurationMs, Boolean(data.reduced));

      if (fatalityOverlayElRef) {
        fatalityCardEl?.style.setProperty('--fatality-accent', data.guardian.corPrimaria);
        fatalityCardEl?.style.setProperty('--fatality-vfx', data.guardian.corVfx || data.guardian.corPrimaria);
        fatalityCardEl?.setAttribute('data-guardian', data.guardian.id);
        if (fatalityAvatarEl) {
          fatalityAvatarEl.src =
            GUARDIAN_FATALITY_PORTRAIT_PATHS[data.guardian.id] || data.guardian.estados.hero;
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
        void fatalityOverlayElRef.offsetWidth;
        fatalityOverlayElRef.classList.add('active');
      }
    }
  );

  events.on(GameEventType.FATALITY_ENDED, () => {
    fatalityScreenFx.stop();
    fatalityVignetteEl?.classList.remove('active');
    fatalityOverlayElRef?.classList.remove('active');
    updateHudTurn();
  });

  events.on(GameEventType.PIECE_CAPTURED, () => {
    updateStatsHud();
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
      haptic.success();
      updateStatsHud();
      syncWinnerCardBadges();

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
          btnWinnerContinue.textContent = t('gameWinnerContinueBtn', { name: data.player.name });
        }
        if (btnWinnerResults) btnWinnerResults.style.display = '';
      } else {
        if (winnerModalDesc) {
          winnerModalDesc.textContent = t('gameWinnerPodiumDesc');
        }
        if (btnWinnerContinue) btnWinnerContinue.style.display = 'none';
        if (btnWinnerResults) btnWinnerResults.style.display = '';
      }

      winnerModal?.classList.add('open');
    }
  );

  events.on(GameEventType.GAME_FINISHED, (data: any) => {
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

    audio.playSfx('confettiPop');
    haptic.success();
    if (resolvedWinner) {
      turnBannerEl.textContent = t('gamePlayerWon', { name: resolvedWinner.name });
    }

    const prevStats = storage.getStats();
    const humanPlayers = allPlayersList.filter((p) => p.type === 'HUMAN');
    const primaryHuman = humanPlayers[0];
    if (primaryHuman && resolvedWinner) {
      storage.saveStats({
        gamesPlayed: prevStats.gamesPlayed + 1,
        gamesWon: prevStats.gamesWon + (resolvedWinner.id === primaryHuman.id ? 1 : 0),
        gamesLost: prevStats.gamesLost + (resolvedWinner.id !== primaryHuman.id ? 1 : 0),
        captures: prevStats.captures + primaryHuman.stats.piecesCaptured,
        piecesFinished: prevStats.piecesFinished + primaryHuman.stats.piecesFinished,
        sixesRolled: prevStats.sixesRolled + primaryHuman.stats.sixesRolled,
      });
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
        config: currentConfig,
      });
    }, 1500);
  });

  const pauseModal = container.querySelector('#pause-modal') as HTMLElement;
  container.querySelector('#btn-pause-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    document.body.dataset.state = 'paused';
    pauseModal.classList.add('open');
  });

  container.querySelector('#btn-resume-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    document.body.dataset.state = 'playing';
    pauseModal.classList.remove('open');
  });

  container.querySelector('#btn-surrender-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    cleanupGame();
    nav.navigate('MAIN_MENU');
  });

  container.querySelector('#btn-toggle-debug')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    debugPanel.classList.toggle('open');
  });

  return container;
}
