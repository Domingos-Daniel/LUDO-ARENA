import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { createGameModeCard, GameModeInfo } from '../components/GameModeCard';
import { getLocalizedGuardian, t } from '../../services/I18nService';
import { StorageService } from '../../services/StorageService';
import { createPlayer } from '../../game/players/Player';
import {
  advanceTournamentStage,
  buildTournamentMatchConfig,
  getTournamentBracketSummary,
} from '../../game/modes/TournamentManager';

export function createModeSelect(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view mode-select-screen active';
  container.id = 'screen-mode-select';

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
      id: 'Blitz',
      title: t('modeBlitzTitle'),
      subtitle: t('modeBlitzSub'),
      description: t('modeBlitzDesc'),
      enabled: true,
      tag: t('modeBlitzTag'),
      accentColor: '#f97316',
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="13" r="8"/>
          <path d="M12 9v4l2.5 2.5"/>
          <path d="M9 2h6"/>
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
      accentColor: '#f59e0b',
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

    <div class="tourney-format-backdrop" id="tourney-format-modal" hidden>
      <section class="tourney-format-card" role="dialog" aria-modal="true" aria-labelledby="tourney-format-title">
        <h3 class="tourney-format-title" id="tourney-format-title">${t('tourneyFormatTitle')}</h3>
        <p class="tourney-format-sub">${t('tourneyFormatSub')}</p>
        <button type="button" class="tourney-format-option" data-tourney-format="BOTS">
          <strong>${t('tourneyFormatBots')}</strong>
          <span>${t('tourneyFormatBotsDesc')}</span>
        </button>
        <button type="button" class="tourney-format-option" data-tourney-format="FRIENDS">
          <strong>${t('tourneyFormatFriends')}</strong>
          <span>${t('tourneyFormatFriendsDesc')}</span>
        </button>
        <button type="button" class="tourney-format-cancel" id="btn-tourney-format-cancel">${t('close')}</button>
      </section>
    </div>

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
  const storage = StorageService.getInstance();
  const modesList = container.querySelector('#modes-list') as HTMLElement;

  const renderCards = () => {
    modesList.innerHTML = '';

    const tourney = storage.getTournamentState();
    if (tourney && (tourney.status === 'ADVANCE_READY' || tourney.status === 'IN_PROGRESS')) {
      const stageLabel =
        tourney.stage === 'FINAL'
          ? t('tourneyStageFinal')
          : tourney.stage === 'SEMIFINAL'
            ? t('tourneyStageSemi')
            : t('tourneyStageRound1');
      const bracketSummary = getTournamentBracketSummary(tourney);
      const nextOppName = bracketSummary?.nextOpponent
        ? getLocalizedGuardian(bracketSummary.nextOpponent.pieceStyle).name
        : null;
      const resumeMeta = bracketSummary
        ? `${stageLabel} · ${t('tourneyWinsProgress', {
            won: bracketSummary.matchesWonByHuman,
            total: bracketSummary.totalMatchesToCrown,
          })}${nextOppName ? ` · ${t('tourneyYouVs', { name: nextOppName })}` : ''}`
        : `${stageLabel} · ${t('tourneyResumeSub', { players: tourney.playerCount })}`;
      const banner = document.createElement('div');
      banner.className = 'tourney-resume-banner';
      banner.innerHTML = `
        <div class="tourney-resume-copy">
          <strong class="tourney-resume-title">${t('tourneyResumeTitle')}</strong>
          <span class="tourney-resume-sub">${resumeMeta}</span>
        </div>
        <div class="tourney-resume-actions">
          <button type="button" class="btn-primary tourney-resume-go" id="btn-tourney-resume">${t('tourneyResumeGo')}</button>
        </div>
      `;
      banner.querySelector('#btn-tourney-resume')?.addEventListener('click', () => {
        audio.playSfx('button');
        haptic.medium();
        let st = storage.getTournamentState();
        if (!st) return;
        if (st.status === 'ADVANCE_READY') {
          st = advanceTournamentStage(st);
          storage.saveTournamentState(st);
        }
        const config = buildTournamentMatchConfig(st);
        const players = st.seats.map((seat) =>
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

    const activeMode = gameModes.find((m) => m.id === selectedModeId) || gameModes[0];
    const summary = document.createElement('div');
    summary.className = 'mode-selected-summary';
    summary.id = 'mode-selected-summary';
    summary.style.setProperty('--mode-accent', activeMode.accentColor);
    summary.innerHTML = `
      <div class="mode-selected-summary-icon" aria-hidden="true">${activeMode.iconSvg}</div>
      <div class="mode-selected-summary-copy">
        <div class="mode-selected-summary-head">
          <strong>${activeMode.title}</strong>
          ${activeMode.tag ? `<span>${activeMode.tag}</span>` : ''}
        </div>
        <p>${activeMode.description}</p>
      </div>
    `;
    modesList.appendChild(summary);
  };

  renderCards();

  container.querySelector('#btn-mode-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  const tourneyFormatModal = container.querySelector('#tourney-format-modal') as HTMLElement | null;
  const closeTourneyFormat = () => {
    if (tourneyFormatModal) tourneyFormatModal.hidden = true;
  };
  container.querySelectorAll<HTMLButtonElement>('[data-tourney-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.medium();
      const format = btn.dataset.tourneyFormat === 'FRIENDS' ? 'FRIENDS' : 'BOTS';
      closeTourneyFormat();
      nav.navigate('PLAYER_SETUP', { mode: 'Tournament', tournamentFormat: format });
    });
  });
  container.querySelector('#btn-tourney-format-cancel')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    closeTourneyFormat();
  });
  tourneyFormatModal?.addEventListener('click', (event) => {
    if (event.target === tourneyFormatModal) closeTourneyFormat();
  });

  container.querySelector('#btn-continue-mode')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    if (selectedModeId === 'Tournament' && tourneyFormatModal) {
      tourneyFormatModal.hidden = false;
      return;
    }
    nav.navigate('PLAYER_SETUP', { mode: selectedModeId });
  });

  return container;
}
