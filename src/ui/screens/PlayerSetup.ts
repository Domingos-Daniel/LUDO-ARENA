import { PlayerColor } from '../../game/board/PieceState';
import {
  PIECE_STYLES,
  PieceStyleId,
  DEFAULT_BOT_STYLES,
  getCreatureHeroPath,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import { getGuardianHomePalette } from '../../game/board/guardianHomePalette';
import { PlayerType, Player, createPlayer } from '../../game/players/Player';
import {
  containsBotWord,
  pickRandomBotNames,
  pickRandomHumanName,
  resolveSeatNames,
  stripBotWord,
} from '../../game/players/playerNames';
import { GameModeType, getDefaultGameConfig } from '../../game/core/GameConfig';
import {
  buildTournamentMatchConfig,
  createTournamentState,
  TournamentFormat,
} from '../../game/modes/TournamentManager';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { getLocalizedGuardian, getLocalizedModeName, t } from '../../services/I18nService';

interface PlayerSlotConfig {
  color: PlayerColor;
  name: string;
  type: PlayerType;
  pieceStyle: PieceStyleId;
  customName?: boolean;
}

export function createPlayerSetup(
  mode: GameModeType = 'Classic',
  options: { tournamentFormat?: TournamentFormat } = {}
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view player-setup-screen active';
  container.id = 'screen-player-setup';

  const storage = StorageService.getInstance();
  const rawSavedName = storage.getPlayerName().trim();
  const hasCustomSavedName =
    rawSavedName.length > 0 &&
    rawSavedName !== 'Jogador 1' &&
    rawSavedName !== 'Player 1';
  let primaryHumanName = hasCustomSavedName ? rawSavedName : t('you');
  const savedStyle = normalizePieceStyleId(storage.getPieceStyle());

  let playerCount: 2 | 3 | 4 = 4;

  const setupPool: PieceStyleId[] = ['WYRM', 'SCARAB', 'LEVIATHAN', 'PHOENIX', 'ONI', 'GOLEM'];
  const usedSetup = new Set<PieceStyleId>([savedStyle]);
  const pickSetupBot = (preferred: PieceStyleId): PieceStyleId => {
    const chosen = usedSetup.has(preferred)
      ? setupPool.find((c) => !usedSetup.has(c)) || preferred
      : preferred;
    usedSetup.add(chosen);
    return chosen;
  };

  const randomBotNames = pickRandomBotNames(3, [primaryHumanName]);

  // Ordered for fair seatings: Human defaults to Bottom-Left (BLUE).
  // 2 players -> BLUE (BL) & GREEN (TR) opposite diagonal corners.
  const slotConfigs: Record<PlayerColor, PlayerSlotConfig> = {
    [PlayerColor.BLUE]: {
      color: PlayerColor.BLUE,
      name: primaryHumanName,
      type: 'HUMAN',
      pieceStyle: savedStyle,
      customName: hasCustomSavedName,
    },
    [PlayerColor.RED]: {
      color: PlayerColor.RED,
      name: randomBotNames[0],
      type: 'BOT_NORMAL',
      pieceStyle: pickSetupBot(DEFAULT_BOT_STYLES[PlayerColor.RED]),
    },
    [PlayerColor.GREEN]: {
      color: PlayerColor.GREEN,
      name: randomBotNames[1],
      type: 'BOT_NORMAL',
      pieceStyle: pickSetupBot(DEFAULT_BOT_STYLES[PlayerColor.GREEN]),
    },
    [PlayerColor.YELLOW]: {
      color: PlayerColor.YELLOW,
      name: randomBotNames[2],
      type: 'BOT_NORMAL',
      pieceStyle: pickSetupBot(DEFAULT_BOT_STYLES[PlayerColor.YELLOW]),
    },
  };

  const getActiveColorsForCount = (count: 2 | 3 | 4): PlayerColor[] => {
    if (count === 2) return [PlayerColor.BLUE, PlayerColor.GREEN];
    if (count === 3) return [PlayerColor.BLUE, PlayerColor.RED, PlayerColor.GREEN];
    return [PlayerColor.BLUE, PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW];
  };

  const getSlotAccentHex = (slot: PlayerSlotConfig): string =>
    getGuardianHomePalette(slot.pieceStyle).primary;

  const colorLabels: Record<PlayerColor, string> = {
    [PlayerColor.RED]: t('colorRed'),
    [PlayerColor.GREEN]: t('colorGreen'),
    [PlayerColor.YELLOW]: t('colorYellow'),
    [PlayerColor.BLUE]: t('colorBlue'),
  };

  const isTournamentMode = mode === 'Tournament';
  const tournamentFormat: TournamentFormat =
    isTournamentMode && options.tournamentFormat === 'FRIENDS' ? 'FRIENDS' : 'BOTS';
  const showFatalityDetails = mode !== 'Power' && mode !== 'Tournament';

  // Friends cup = local pass-and-play: every seat is a HUMAN with a human name.
  if (isTournamentMode && tournamentFormat === 'FRIENDS') {
    const friendNames = new Set<string>([primaryHumanName]);
    for (const color of [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW]) {
      const slot = slotConfigs[color];
      if (slot.type === 'HUMAN') continue;
      const friendName = pickRandomHumanName([...friendNames]);
      friendNames.add(friendName);
      slot.type = 'HUMAN';
      slot.name = friendName;
      slot.customName = false;
    }
  }

  const HUMAN_ICON_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4"/>
      <path d="M5 20a7 7 0 0 1 14 0"/>
    </svg>
  `;
  const BOT_ICON_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="4" y="7" width="16" height="12" rx="3"/>
      <path d="M12 3v4"/>
      <circle cx="9.5" cy="13" r="1.2" fill="currentColor"/>
      <circle cx="14.5" cy="13" r="1.2" fill="currentColor"/>
    </svg>
  `;

  const renderCountPips = (count: number) =>
    Array.from({ length: count }, () => '<span class="count-tab-pip" aria-hidden="true"></span>').join('');

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-setup-back" aria-label="${t('back')}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t('setupTitle')}</h2>
        <span class="screen-subtitle">${t('setupSubtitle', { mode: getLocalizedModeName(mode) })}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      ${
        isTournamentMode && tournamentFormat === 'BOTS'
          ? `<section class="setup-section">
        <label class="setup-section-title">${t('setupParticipants')}</label>
        <p class="setup-tourney-bracket-note">${t('tourneyBracketInfo')}</p>
      </section>`
          : `<section class="setup-section">
        <label class="setup-section-title">${t('setupParticipants')}</label>
        <div class="player-count-tabs" id="player-count-tabs" role="group" aria-label="${t('setupParticipants')}">
          ${([2, 3, 4] as const).map((cnt) => `
            <button type="button" class="count-tab-btn ${cnt === playerCount ? 'active' : ''}" data-count="${cnt}" aria-pressed="${cnt === playerCount}">
              <span class="count-tab-pips">${renderCountPips(cnt)}</span>
              <span class="count-tab-text">${t('setupPlayersCount', { count: cnt })}</span>
            </button>
          `).join('')}
        </div>
      </section>`
      }

      ${mode === 'Power' ? `<p class="setup-power-terrain-note">${t('setupPowerTerrainHint')}</p>` : ''}

      <section class="setup-section">
        <label class="setup-section-title">${t('setupSeatsTitle')}</label>
        <div class="slots-container" id="slots-list"></div>
      </section>
    </main>

    <div class="guardian-choice-backdrop" id="guardian-choice-modal" hidden>
      <section class="guardian-choice-dialog" role="dialog" aria-modal="true" aria-labelledby="guardian-choice-title">
        <header class="guardian-choice-header">
          <div>
            <h3 id="guardian-choice-title">${t('setupSelectGuardian')}</h3>
            <p id="guardian-choice-seat"></p>
          </div>
          <button type="button" class="guardian-choice-close" id="btn-close-guardian-choice" aria-label="${t('close')}">✕</button>
        </header>
        <div class="guardian-choice-grid" id="guardian-choice-grid"></div>
      </section>
    </div>

    <footer class="mode-select-footer">
      <button class="btn-primary" id="btn-start-game">
        <span>${isTournamentMode ? t('setupStartTourney') : t('setupStartMatch')}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
      </button>
    </footer>
  `;

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();

  const slotsList = container.querySelector('#slots-list') as HTMLElement;
  const countTabs = container.querySelectorAll('.count-tab-btn');
  const startBtn = container.querySelector('#btn-start-game') as HTMLButtonElement;
  const guardianModal = container.querySelector('#guardian-choice-modal') as HTMLElement;
  const guardianGrid = container.querySelector('#guardian-choice-grid') as HTMLElement;
  const guardianSeatLabel = container.querySelector('#guardian-choice-seat') as HTMLElement;

  const closeGuardianPicker = () => {
    guardianModal.hidden = true;
    guardianGrid.innerHTML = '';
  };

  const openGuardianPicker = (slot: PlayerSlotConfig) => {
    guardianSeatLabel.textContent = `${colorLabels[slot.color]} · ${slot.name}`;
    guardianGrid.innerHTML = PIECE_STYLES.map((style) => {
      const guardian = getLocalizedGuardian(style.id);
      const selected = slot.pieceStyle === style.id;
      return `
        <button type="button" class="guardian-choice-option ${selected ? 'selected' : ''}" data-style-id="${style.id}" aria-pressed="${selected}">
          <img src="${getCreatureHeroPath(style.id)}" alt="" />
          <span>${guardian.name}</span>
          <small>${guardian.fatalityName}</small>
        </button>
      `;
    }).join('');
    guardianModal.hidden = false;
    guardianGrid.querySelectorAll<HTMLButtonElement>('.guardian-choice-option').forEach((button) => {
      button.addEventListener('click', () => {
        slot.pieceStyle = normalizePieceStyleId(button.dataset.styleId);
        if (slot.color === PlayerColor.BLUE && slot.type === 'HUMAN') {
          storage.savePieceStyle(slot.pieceStyle);
        }
        audio.playSfx('button');
        haptic.light();
        closeGuardianPicker();
        renderSlots();
      });
    });
  };

  const renderSlots = () => {
    slotsList.innerHTML = '';
    const activeColors = getActiveColorsForCount(playerCount);

    activeColors.forEach((color, idx) => {
      if (isTournamentMode && tournamentFormat === 'BOTS' && idx > 0) return;
      const slot = slotConfigs[color];
      const guardianLoc = getLocalizedGuardian(slot.pieceStyle);
      const isHuman = slot.type === 'HUMAN';
      const botLockedHuman = isTournamentMode && (idx === 0 || tournamentFormat === 'FRIENDS');
      const seatCard = document.createElement('div');
      seatCard.className = `slot-card slot-card-expanded ${isHuman ? 'is-human-seat' : 'is-bot-seat'}`;

      const difficulties: Array<{ type: PlayerType; label: string }> = [
        { type: 'BOT_EASY', label: t('setupDifficultyEasy') },
        { type: 'BOT_NORMAL', label: t('setupDifficultyNormal') },
        { type: 'BOT_HARD', label: t('setupDifficultyHard') },
      ];

      seatCard.innerHTML = `
        <div class="slot-main-row">
          <button
            type="button"
            class="slot-creature-hero-box"
            style="--team-color: ${getSlotAccentHex(slot)};"
            title="${t('setupChangeGuardianLabel', { name: guardianLoc.name })}"
            aria-label="${t('setupChangeGuardianLabel', { name: guardianLoc.name })}"
          >
            <img class="slot-creature-hero-img" src="${getCreatureHeroPath(slot.pieceStyle)}" alt="${guardianLoc.name}" />
            <span class="slot-hero-edit-dot" aria-hidden="true">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 14.6 9.4 22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z"/></svg>
            </span>
          </button>
          <div class="slot-details">
            <div class="slot-header-row">
              <span class="slot-color-pip-mini" style="background: ${getSlotAccentHex(slot)};"></span>
              <span class="slot-color-name">${colorLabels[slot.color]}</span>
            </div>
            <input type="text" class="slot-name-input" value="${slot.name}" maxlength="16" aria-label="${t('setupPlayerNameLabel')}" />
            <span class="slot-selected-guardian">${guardianLoc.name}</span>
            ${showFatalityDetails ? `<span class="slot-kill-badge">
              <strong>${guardianLoc.name}</strong> · ${t('setupKillPrefix')}: <strong>${guardianLoc.fatalityName}</strong> — ${guardianLoc.fatalityDesc}
            </span>` : ''}
          </div>
          <div class="slot-controls-col">
            <div class="slot-type-switch" role="group" aria-label="${t('setupPlayerTypeLabel')}">
              <button
                type="button"
                class="slot-type-btn ${isHuman ? 'active' : ''}"
                data-seat-kind="HUMAN"
                aria-pressed="${isHuman}"
              >
                ${HUMAN_ICON_SVG}
                <span>${t('setupHuman')}</span>
              </button>
              <button
                type="button"
                class="slot-type-btn ${!isHuman ? 'active' : ''}"
                data-seat-kind="BOT"
                aria-pressed="${!isHuman}"
                ${botLockedHuman ? 'disabled' : ''}
              >
                ${BOT_ICON_SVG}
                <span>${t('bot')}</span>
              </button>
            </div>
            ${!isHuman ? `
              <div class="slot-bot-diff-bar" role="group" aria-label="${t('setupBotDifficultyLabel')}">
                ${difficulties.map((d) => `
                  <button
                    type="button"
                    class="slot-diff-btn ${slot.type === d.type ? 'active' : ''}"
                    data-bot-diff="${d.type}"
                    aria-pressed="${slot.type === d.type}"
                  >${d.label}</button>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>

        <div class="creature-picker-strip" role="radiogroup" aria-label="${t('setupSelectGuardian')}">
          ${PIECE_STYLES.map((st) => {
            const loc = getLocalizedGuardian(st.id);
            return `
              <button
                type="button"
                class="creature-pick-btn ${slot.pieceStyle === st.id ? 'active' : ''}"
                data-style-id="${st.id}"
                title="${loc.name} · ${loc.fatalityName}"
              >
                <img class="creature-pick-thumb" src="${getCreatureHeroPath(st.id)}" alt="${loc.name}" loading="lazy" />
                <span class="creature-pick-name">${loc.name}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;

      const nameInput = seatCard.querySelector('.slot-name-input') as HTMLInputElement;
      nameInput.addEventListener('change', (e) => {
        const inputEl = e.target as HTMLInputElement;
        let nextName = inputEl.value.trim();
        if (slot.type === 'HUMAN' && containsBotWord(nextName)) {
          nextName = stripBotWord(nextName);
        }
        const activeList = getActiveColorsForCount(playerCount).map((c) => slotConfigs[c]);
        const primaryHuman = activeList.find((s) => s.type === 'HUMAN');
        const isPrimaryHuman = primaryHuman === slot;

        if (!nextName) {
          slot.customName = false;
          slot.name = '';
          resolveSeatNames(activeList, primaryHumanName);
          inputEl.value = slot.name;
        } else {
          slot.name = nextName;
          slot.customName = true;
          inputEl.value = nextName;
          if (isPrimaryHuman) {
            primaryHumanName = nextName;
            storage.savePlayerName(nextName);
          }
        }
      });

      const applySeatType = (nextType: PlayerType) => {
        if (slot.type === nextType) return;
        slot.type = nextType;
        if (slot.type === 'HUMAN' && containsBotWord(slot.name)) {
          slot.name = '';
          slot.customName = false;
        } else if (slot.type !== 'HUMAN' && !containsBotWord(slot.name)) {
          slot.customName = false;
        }
        const activeList = getActiveColorsForCount(playerCount).map((c) => slotConfigs[c]);
        resolveSeatNames(activeList, primaryHumanName);
        audio.playSfx('button');
        haptic.light();
        renderSlots();
      };

      seatCard.querySelectorAll<HTMLButtonElement>('.slot-type-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const kind = btn.dataset.seatKind;
          if (kind === 'HUMAN') {
            applySeatType('HUMAN');
          } else if (kind === 'BOT' && !botLockedHuman) {
            applySeatType(slot.type === 'HUMAN' ? 'BOT_NORMAL' : slot.type);
          }
        });
      });

      seatCard.querySelectorAll<HTMLButtonElement>('.slot-diff-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextDiff = btn.dataset.botDiff as PlayerType;
          if (nextDiff) applySeatType(nextDiff);
        });
      });

      seatCard.querySelector('.slot-creature-hero-box')?.addEventListener('click', () => {
        audio.playSfx('button');
        haptic.light();
        openGuardianPicker(slot);
      });

      seatCard.querySelectorAll('.creature-pick-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = normalizePieceStyleId(btn.getAttribute('data-style-id'));
          slot.pieceStyle = picked;
          if (idx === 0 && slot.type === 'HUMAN') {
            storage.savePieceStyle(picked);
          }
          audio.playSfx('button');
          haptic.light();
          renderSlots();
        });
      });

      slotsList.appendChild(seatCard);
    });

    if (isTournamentMode && tournamentFormat === 'BOTS') {
      const note = document.createElement('p');
      note.className = 'setup-tourney-random-note';
      note.textContent = t('tourneyRandomOpponentsNote');
      slotsList.appendChild(note);
    }
  };

  renderSlots();

  container.querySelector('#btn-close-guardian-choice')?.addEventListener('click', closeGuardianPicker);
  guardianModal.addEventListener('click', (event) => {
    if (event.target === guardianModal) closeGuardianPicker();
  });
  container.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !guardianModal.hidden) closeGuardianPicker();
  });

  countTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();

      countTabs.forEach((tEl) => {
        const active = tEl === tab;
        tEl.classList.toggle('active', active);
        tEl.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      playerCount = Number(tab.getAttribute('data-count')) as 2 | 3 | 4;
      const activeList = getActiveColorsForCount(playerCount).map((c) => slotConfigs[c]);
      resolveSeatNames(activeList, primaryHumanName);
      renderSlots();
    });
  });

  container.querySelector('#btn-setup-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  startBtn?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();

    const activeColors = getActiveColorsForCount(playerCount);
    if (isTournamentMode) {
      const seats = activeColors.map((color, idx) => {
        const slot = slotConfigs[color];
        return {
          color: slot.color,
          name: slot.name,
          type: tournamentFormat === 'FRIENDS' ? ('HUMAN' as PlayerType) : idx === 0 ? ('HUMAN' as PlayerType) : ('BOT_NORMAL' as PlayerType),
          pieceStyle: slot.pieceStyle,
        };
      });
      const tourney = createTournamentState({
        playerCount,
        seats,
        powersEnabled: false,
        format: tournamentFormat,
      });
      storage.saveTournamentState(tourney);
      const config = buildTournamentMatchConfig(tourney);
      const players: Player[] = tourney.seats.map((seat) =>
        createPlayer(
          `player-${seat.color.toLowerCase()}`,
          seat.name,
          seat.color,
          seat.type,
          config.piecesPerPlayer,
          seat.pieceStyle,
          undefined
        )
      );
      nav.navigate('GAME', { config, players, forceReload: true });
      return;
    }

    const config = getDefaultGameConfig(mode, playerCount);
    const players: Player[] = activeColors.map((color) => {
      const slot = slotConfigs[color];
      return createPlayer(
        `player-${slot.color.toLowerCase()}`,
        slot.name,
        slot.color,
        slot.type,
        config.piecesPerPlayer,
        slot.pieceStyle,
        undefined
      );
    });

    nav.navigate('GAME', {
      config,
      players,
      forceReload: true,
    });
  });

  return container;
}
