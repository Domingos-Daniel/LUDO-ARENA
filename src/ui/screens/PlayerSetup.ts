import { PlayerColor } from '../../game/board/PieceState';
import {
  PIECE_STYLES,
  PieceStyleId,
  DEFAULT_BOT_STYLES,
  getCreatureHeroPath,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import { PlayerType, Player, createPlayer } from '../../game/players/Player';
import { GameModeType, getDefaultGameConfig } from '../../game/core/GameConfig';
import {
  ALL_POWER_IDS,
  POWER_CATALOG,
  PowerId,
  createBotPowerHand,
  normalizePowerHand,
} from '../../game/modes/PowerCatalog';
import {
  buildTournamentMatchConfig,
  createTournamentState,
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
}

export function createPlayerSetup(mode: GameModeType = 'Classic'): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view player-setup-screen active';
  container.id = 'screen-player-setup';

  const storage = StorageService.getInstance();
  const rawSavedName = storage.getPlayerName();
  const savedName =
    rawSavedName === 'Jogador 1' || rawSavedName === 'Player 1'
      ? t('you')
      : rawSavedName;
  const savedStyle = normalizePieceStyleId(storage.getPieceStyle());

  let playerCount: 2 | 3 | 4 = 4;
  let selectedPowers: PowerId[] = normalizePowerHand(storage.getPowerHand());

  const setupPool: PieceStyleId[] = ['WYRM', 'SCARAB', 'LEVIATHAN', 'PHOENIX', 'ONI', 'GOLEM'];
  const usedSetup = new Set<PieceStyleId>([savedStyle]);
  const pickSetupBot = (preferred: PieceStyleId): PieceStyleId => {
    const chosen = usedSetup.has(preferred)
      ? setupPool.find((c) => !usedSetup.has(c)) || preferred
      : preferred;
    usedSetup.add(chosen);
    return chosen;
  };

  // Ordered for fair seatings: 2 players -> RED & YELLOW (opposite diagonal corners)
  const slotConfigs: Record<PlayerColor, PlayerSlotConfig> = {
    [PlayerColor.RED]: {
      color: PlayerColor.RED,
      name: savedName || t('you'),
      type: 'HUMAN',
      pieceStyle: savedStyle,
    },
    [PlayerColor.GREEN]: {
      color: PlayerColor.GREEN,
      name: 'Bot Luna',
      type: 'BOT_NORMAL',
      pieceStyle: pickSetupBot(DEFAULT_BOT_STYLES[PlayerColor.GREEN]),
    },
    [PlayerColor.YELLOW]: {
      color: PlayerColor.YELLOW,
      name: 'Bot Thor',
      type: 'BOT_NORMAL',
      pieceStyle: pickSetupBot(DEFAULT_BOT_STYLES[PlayerColor.YELLOW]),
    },
    [PlayerColor.BLUE]: {
      color: PlayerColor.BLUE,
      name: 'Bot Maya',
      type: 'BOT_NORMAL',
      pieceStyle: pickSetupBot(DEFAULT_BOT_STYLES[PlayerColor.BLUE]),
    },
  };

  const getActiveColorsForCount = (count: 2 | 3 | 4): PlayerColor[] => {
    if (count === 2) return [PlayerColor.RED, PlayerColor.YELLOW];
    if (count === 3) return [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW];
    return [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
  };

  const colorHex: Record<PlayerColor, string> = {
    [PlayerColor.RED]: '#c82333',
    [PlayerColor.GREEN]: '#15803d',
    [PlayerColor.YELLOW]: '#d97706',
    [PlayerColor.BLUE]: '#1d4ed8',
  };

  const colorLabels: Record<PlayerColor, string> = {
    [PlayerColor.RED]: t('colorRed'),
    [PlayerColor.GREEN]: t('colorGreen'),
    [PlayerColor.YELLOW]: t('colorYellow'),
    [PlayerColor.BLUE]: t('colorBlue'),
  };

  const isPowerMode = mode === 'Power';
  const isTournamentMode = mode === 'Tournament';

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
      <section class="setup-section">
        <label class="setup-section-title">${t('setupParticipants')}</label>
        <div class="player-count-tabs" id="player-count-tabs">
          <button class="count-tab-btn" data-count="2">${t('setupPlayersCount', { count: 2 })}</button>
          <button class="count-tab-btn" data-count="3">${t('setupPlayersCount', { count: 3 })}</button>
          <button class="count-tab-btn active" data-count="4">${t('setupPlayersCount', { count: 4 })}</button>
        </div>
      </section>

      ${
        isPowerMode
          ? `
        <section class="setup-section" id="setup-power-section">
          <div class="setup-power-header">
            <label class="setup-section-title">${t('setupPowerHandTitle')}</label>
            <span class="setup-power-sub" id="setup-power-sub">${t('setupPowerHandSub', { count: selectedPowers.length })}</span>
          </div>
          <div class="setup-power-grid" id="setup-power-grid"></div>
        </section>
      `
          : ''
      }

      <section class="setup-section">
        <label class="setup-section-title">${t('setupSeatsTitle')}</label>
        <div class="slots-container" id="slots-list"></div>
      </section>
    </main>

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

  const renderPowerGrid = () => {
    const grid = container.querySelector('#setup-power-grid') as HTMLElement | null;
    const sub = container.querySelector('#setup-power-sub') as HTMLElement | null;
    if (!grid) return;

    if (sub) {
      sub.textContent = t('setupPowerHandSub', { count: selectedPowers.length });
    }
    if (startBtn) {
      startBtn.disabled = isPowerMode && selectedPowers.length < 3;
    }

    grid.innerHTML = ALL_POWER_IDS.map((pid) => {
      const def = POWER_CATALOG[pid];
      const active = selectedPowers.includes(pid);
      const nameKey = `power${pid}Name` as Parameters<typeof t>[0];
      const descKey = `power${pid}Desc` as Parameters<typeof t>[0];
      return `
        <button
          type="button"
          class="setup-power-card ${active ? 'active' : ''}"
          data-power-id="${pid}"
          style="--power-accent: ${def.accentColor};"
          aria-pressed="${active ? 'true' : 'false'}"
        >
          <div class="setup-power-icon">${def.iconSvg}</div>
          <div class="setup-power-copy">
            <span class="setup-power-name">${t(nameKey)}</span>
            <span class="setup-power-desc">${t(descKey)}</span>
          </div>
          <span class="setup-power-check" aria-hidden="true">${active ? '✓' : '+'}</span>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.setup-power-card').forEach((card) => {
      card.addEventListener('click', () => {
        const pid = card.getAttribute('data-power-id') as PowerId;
        if (!pid) return;
        audio.playSfx('button');
        haptic.light();

        if (selectedPowers.includes(pid)) {
          selectedPowers = selectedPowers.filter((id) => id !== pid);
        } else if (selectedPowers.length >= 3) {
          selectedPowers = [...selectedPowers.slice(1), pid];
        } else {
          selectedPowers = [...selectedPowers, pid];
        }
        if (selectedPowers.length === 3) {
          storage.savePowerHand(selectedPowers);
        }
        renderPowerGrid();
      });
    });
  };

  if (isPowerMode) {
    renderPowerGrid();
  }

  const renderSlots = () => {
    slotsList.innerHTML = '';
    const activeColors = getActiveColorsForCount(playerCount);

    activeColors.forEach((color, idx) => {
      const slot = slotConfigs[color];
      const guardianLoc = getLocalizedGuardian(slot.pieceStyle);
      const slotCard = document.createElement('div');
      slotCard.className = 'slot-card slot-card-expanded';

      const typeOptionsHtml = isTournamentMode
        ? idx === 0
          ? `<option value="HUMAN" selected>${t('setupHuman')}</option>`
          : `
            <option value="BOT_EASY" ${slot.type === 'BOT_EASY' ? 'selected' : ''}>${t('setupBotEasy')}</option>
            <option value="BOT_NORMAL" ${slot.type === 'BOT_NORMAL' ? 'selected' : ''}>${t('setupBotNormal')}</option>
            <option value="BOT_HARD" ${slot.type === 'BOT_HARD' ? 'selected' : ''}>${t('setupBotHard')}</option>
          `
        : `
            <option value="HUMAN" ${slot.type === 'HUMAN' ? 'selected' : ''}>${t('setupHuman')}</option>
            <option value="BOT_EASY" ${slot.type === 'BOT_EASY' ? 'selected' : ''}>${t('setupBotEasy')}</option>
            <option value="BOT_NORMAL" ${slot.type === 'BOT_NORMAL' ? 'selected' : ''}>${t('setupBotNormal')}</option>
            <option value="BOT_HARD" ${slot.type === 'BOT_HARD' ? 'selected' : ''}>${t('setupBotHard')}</option>
          `;

      slotCard.innerHTML = `
        <div class="slot-main-row">
          <div class="slot-creature-hero-box" style="--team-color: ${colorHex[slot.color]};" title="${guardianLoc.name}">
            <img class="slot-creature-hero-img" src="${getCreatureHeroPath(slot.pieceStyle)}" alt="${guardianLoc.name}" />
          </div>
          <div class="slot-details">
            <div class="slot-header-row">
              <span class="slot-color-pip-mini" style="background: ${colorHex[slot.color]};"></span>
              <span class="slot-color-name">${colorLabels[slot.color]}</span>
            </div>
            <input type="text" class="slot-name-input" value="${slot.name}" maxlength="16" aria-label="${t('setupPlayerNameLabel')}" />
            <span class="slot-kill-badge">
              <strong>${guardianLoc.name}</strong> · ${t('setupKillPrefix')}: <strong>${guardianLoc.fatalityName}</strong> — ${guardianLoc.fatalityDesc}
            </span>
          </div>
          <div class="slot-controls-col">
            <select class="slot-select slot-type-select" aria-label="${t('setupPlayerTypeLabel')}" ${
              isTournamentMode && idx === 0 ? 'disabled' : ''
            }>
              ${typeOptionsHtml}
            </select>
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

      const nameInput = slotCard.querySelector('.slot-name-input') as HTMLInputElement;
      nameInput.addEventListener('change', (e) => {
        const fallback = idx === 0 ? t('defaultPlayerName') : `${t('bot')} ${idx + 1}`;
        slot.name = (e.target as HTMLInputElement).value.trim() || fallback;
        if (idx === 0 && slot.type === 'HUMAN') {
          storage.savePlayerName(slot.name);
        }
      });

      const typeSelect = slotCard.querySelector('.slot-type-select') as HTMLSelectElement;
      typeSelect.addEventListener('change', (e) => {
        slot.type = (e.target as HTMLSelectElement).value as PlayerType;
        audio.playSfx('button');
        haptic.light();
        renderSlots();
      });

      slotCard.querySelectorAll('.creature-pick-btn').forEach((btn) => {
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

      slotsList.appendChild(slotCard);
    });
  };

  renderSlots();

  countTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();

      countTabs.forEach((tEl) => tEl.classList.remove('active'));
      tab.classList.add('active');

      playerCount = Number(tab.getAttribute('data-count')) as 2 | 3 | 4;
      renderSlots();
    });
  });

  container.querySelector('#btn-setup-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  startBtn?.addEventListener('click', () => {
    if (isPowerMode && selectedPowers.length < 3) return;
    audio.playSfx('button');
    haptic.medium();

    const activeColors = getActiveColorsForCount(playerCount);
    const normalizedHand = normalizePowerHand(selectedPowers);
    if (isPowerMode) {
      storage.savePowerHand(normalizedHand);
    }

    if (isTournamentMode) {
      const seats = activeColors.map((color, idx) => {
        const slot = slotConfigs[color];
        return {
          color: slot.color,
          name: slot.name,
          type: idx === 0 ? ('HUMAN' as PlayerType) : slot.type === 'HUMAN' ? ('BOT_NORMAL' as PlayerType) : slot.type,
          pieceStyle: slot.pieceStyle,
        };
      });
      const tourney = createTournamentState({
        playerCount,
        seats,
        powersEnabled: false,
      });
      storage.saveTournamentState(tourney);
      const config = buildTournamentMatchConfig(tourney);
      const players: Player[] = tourney.seats.map((seat, idx) =>
        createPlayer(
          `player-${seat.color.toLowerCase()}`,
          seat.name,
          seat.color,
          seat.type,
          config.piecesPerPlayer,
          seat.pieceStyle,
          seat.type === 'HUMAN' ? normalizedHand : createBotPowerHand(idx)
        )
      );
      nav.navigate('GAME', { config, players, forceReload: true });
      return;
    }

    const config = getDefaultGameConfig(mode, playerCount);
    const players: Player[] = activeColors.map((color, idx) => {
      const slot = slotConfigs[color];
      return createPlayer(
        `player-${slot.color.toLowerCase()}`,
        slot.name,
        slot.color,
        slot.type,
        config.piecesPerPlayer,
        slot.pieceStyle,
        slot.type === 'HUMAN' ? normalizedHand : createBotPowerHand(idx)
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
