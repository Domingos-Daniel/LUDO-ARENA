import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { createGameModeCard, GameModeInfo } from '../components/GameModeCard';
import { t } from '../../services/I18nService';
import {
  advanceTournamentStage,
  buildTournamentMatchConfig,
  TournamentStage,
} from '../../game/modes/TournamentManager';
import { createPlayer } from '../../game/players/Player';
import { createBotPowerHand } from '../../game/modes/PowerCatalog';

function getTournamentStageLabel(stage: TournamentStage): string {
  if (stage === 'SEMIFINAL') return t('tourneyStageSemi');
  if (stage === 'FINAL') return t('tourneyStageFinal');
  return t('tourneyStageRound1');
}

export function createModeSelect(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view mode-select-screen active';
  container.id = 'screen-mode-select';

  const storage = StorageService.getInstance();

  const gameModes: GameModeInfo[] = [
    {
      id: 'Classic',
      title: t('modeClassicTitle'),
      subtitle: t('modeClassicSub'),
      description: t('modeClassicDesc'),
      enabled: true,
      tag: t('modeClassicTag'),
      accentColor: '#d4af37',
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="4"/>
          <circle cx="8" cy="8" r="1.5" fill="currentColor"/>
          <circle cx="16" cy="16" r="1.5" fill="currentColor"/>
          <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
        </svg>
      `,
    },
    {
      id: 'Quick',
      title: t('modeQuickTitle'),
      subtitle: t('modeQuickSub'),
      description: t('modeQuickDesc'),
      enabled: true,
      tag: t('modeQuickTag'),
      accentColor: '#22c55e',
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
        </svg>
      `,
    },
    {
      id: 'Blitz',
      title: t('modeBlitzTitle'),
      subtitle: t('modeBlitzSub'),
      description: t('modeBlitzDesc'),
      enabled: true,
      tag: t('modeBlitzTag'),
      accentColor: '#e63946',
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
      `,
    },
    {
      id: 'Power',
      title: t('modePowerTitle'),
      subtitle: t('modePowerSub'),
      description: t('modePowerDesc'),
      enabled: true,
      tag: t('modePowerTag'),
      accentColor: '#a855f7',
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>
        </svg>
      `,
    },
    {
      id: 'Tournament',
      title: t('modeTournamentTitle'),
      subtitle: t('modeTournamentSub'),
      description: t('modeTournamentDesc'),
      enabled: true,
      tag: t('modeTournamentTag'),
      accentColor: '#eab308',
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
          <path d="M4 22h16"/>
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
        </svg>
      `,
    },
  ];

  let selectedModeId: GameModeInfo['id'] = 'Classic';

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-mode-back" aria-label="${t('back')}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t('modesTitle')}</h2>
        <span class="screen-subtitle">${t('modesSubtitle')}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="modes-scroll-container" id="modes-list"></main>

    <footer class="mode-select-footer">
      <button class="btn-primary" id="btn-continue-mode" aria-label="${t('continue')}">
        <span>${t('continue')}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </button>
    </footer>
  `;

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const modesList = container.querySelector('#modes-list') as HTMLElement;

  const renderCards = () => {
    modesList.innerHTML = '';

    const savedCup = storage.getTournamentState();
    const canResume =
      savedCup &&
      (savedCup.status === 'IN_PROGRESS' ||
        savedCup.status === 'ADVANCE_READY' ||
        savedCup.status === 'REPESCAGEM_OFFERED');

    if (canResume && savedCup) {
      const stageLabel = getTournamentStageLabel(savedCup.stage);
      const banner = document.createElement('div');
      banner.className = 'tourney-resume-banner';
      banner.id = 'tourney-resume-banner';
      banner.innerHTML = `
        <div class="tourney-resume-copy">
          <strong class="tourney-resume-title">${t('modeResumeTournamentBtn', { stage: stageLabel })}</strong>
          <span class="tourney-resume-sub">${t('modeResumeTournamentSub')}</span>
        </div>
        <div class="tourney-resume-actions">
          <button type="button" class="btn-primary tourney-resume-go" id="btn-resume-tourney">
            ${t('continue')}
          </button>
          <button type="button" class="btn-icon tourney-resume-clear" id="btn-discard-tourney" aria-label="${t('close')}">
            ✕
          </button>
        </div>
      `;

      banner.querySelector('#btn-resume-tourney')?.addEventListener('click', () => {
        audio.playSfx('button');
        haptic.medium();
        const humanHand = storage.getPowerHand();
        let activeState = savedCup;
        if (activeState.status === 'ADVANCE_READY') {
          activeState = advanceTournamentStage(activeState);
          storage.saveTournamentState(activeState);
        }
        const config = buildTournamentMatchConfig(activeState);
        const players = activeState.seats.map((seat, idx) =>
          createPlayer(
            `player-${seat.color.toLowerCase()}`,
            seat.name,
            seat.color,
            seat.type,
            config.piecesPerPlayer,
            seat.pieceStyle,
            seat.type === 'HUMAN' ? humanHand : createBotPowerHand(idx)
          )
        );
        if (activeState.status === 'REPESCAGEM_OFFERED') {
          const ordered = [...players].reverse();
          nav.navigate('RESULTS', {
            config,
            winner: ordered[0],
            rankings: ordered,
            allPlayers: ordered,
            totalTurns: 0,
          });
          return;
        }
        nav.navigate('GAME', { config, players, forceReload: true });
      });

      banner.querySelector('#btn-discard-tourney')?.addEventListener('click', () => {
        audio.playSfx('button');
        haptic.light();
        storage.clearTournamentState();
        renderCards();
      });

      modesList.appendChild(banner);
    }

    gameModes.forEach((mode) => {
      const card = createGameModeCard({
        mode,
        isSelected: mode.id === selectedModeId,
        onSelect: (id) => {
          selectedModeId = id;
          renderCards();
        },
      });
      modesList.appendChild(card);
    });
  };

  renderCards();

  container.querySelector('#btn-mode-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  container.querySelector('#btn-continue-mode')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    nav.navigate('PLAYER_SETUP', { mode: selectedModeId });
  });

  return container;
}
