import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { createGameModeCard, GameModeInfo } from '../components/GameModeCard';
import { t } from '../../services/I18nService';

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
      enabled: false,
      tag: t('modePowerTag'),
      accentColor: '#c9bca5',
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>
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
