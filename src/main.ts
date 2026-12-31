import './index.css';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { NavigationService, ScreenName } from './services/NavigationService';
import { AudioService } from './services/AudioService';
import type { ResultsScreenData } from './ui/screens/ResultsScreen';
import { GameModeType, GameConfig } from './game/core/GameConfig';
import { Player } from './game/players/Player';
import type { SavedMatchSnapshot } from './game/core/SavedMatch';
import { applyDocumentLanguage, t } from './services/I18nService';
import { StorageService, getAllStorageKeys } from './services/StorageService';
import {
  initPlaygamaBridge,
  initPlaygamaStorage,
  notifyPlaygamaGameReady,
  showPlaygamaInterstitial,
  setPlaygamaLoadingProgress,
} from './services/PlaygamaBridge';
import { showLanguageGateModal } from './ui/components/LanguageGateModal';

class App {
  private appRoot: HTMLElement;
  private appContainer: HTMLElement;
  private screensContainer: HTMLElement;
  private currentScreenElement: HTMLElement | null = null;
  private renderToken = 0;
  private launchPresentationFinished = false;
  private pendingLanguageGate = false;

  constructor() {
    const root = document.getElementById('app');
    if (!root) {
      throw new Error('Element with id #app not found in document');
    }
    this.appRoot = root;

    // Build the mobile portrait shell
    this.appContainer = document.createElement('div');
    this.appContainer.className = 'app-container';
    this.appContainer.id = 'app-viewport';

    this.screensContainer = document.createElement('div');
    this.screensContainer.id = 'screens-container';
    this.screensContainer.style.width = '100%';
    this.screensContainer.style.height = '100%';
    this.screensContainer.style.position = 'relative';

    this.appContainer.appendChild(this.screensContainer);
    this.appRoot.appendChild(this.appContainer);

    applyDocumentLanguage();
    this.setupServices();
    this.setupNavigation();
    // If app boot fails, do not strand the native or WebView splash forever.
    window.setTimeout(() => void this.finishLaunchPresentation(), 7000);

    const params = new URLSearchParams(window.location.search);
    const launchOverlay = document.getElementById('launch-splash-overlay');
    if (params.get('autostart') === '1') {
      launchOverlay?.remove();
      this.renderScreen('GAME');
    } else {
      this.pendingLanguageGate = !StorageService.getInstance().hasSelectedLanguage();
      launchOverlay?.addEventListener('click', () => this.dismissWebLaunchOverlay(), { once: true });
      this.renderScreen('MAIN_MENU');
    }
  }

  private dismissWebLaunchOverlay(): void {
    const launchOverlay = document.getElementById('launch-splash-overlay');
    if (!launchOverlay || launchOverlay.classList.contains('is-hidden')) return;
    launchOverlay.classList.add('is-hidden');
    window.setTimeout(() => launchOverlay.remove(), 320);
  }

  private setupServices(): void {
    const audio = AudioService.getInstance();
    // Warm up audio & start Exotic Realms soundtrack on first user touch or click
    const unlockAudio = () => {
      audio.init();
      audio.startMusic('MENU');
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
    window.addEventListener('click', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
  }

  private tryDismissTopOverlay(): boolean {
    const levelupClose = document.querySelector<HTMLButtonElement>('.levelup-backdrop.open #btn-levelup-continue, .levelup-backdrop.open .levelup-close-btn');
    if (levelupClose) {
      levelupClose.click();
      return true;
    }
    const tourneySkip = document.querySelector<HTMLButtonElement>('#tourney-intro-overlay #btn-tourney-intro-skip, .tourney-montage-overlay .tourney-montage-skip');
    if (tourneySkip) {
      tourneySkip.click();
      return true;
    }
    const tutSkip = document.querySelector<HTMLButtonElement>('#arena-tutorial-overlay #btn-tut-skip');
    if (tutSkip) {
      tutSkip.click();
      return true;
    }
    const openBackdrop = document.querySelector<HTMLElement>('.modal-backdrop.open');
    if (openBackdrop) {
      const cancelBtn = openBackdrop.querySelector<HTMLButtonElement>('.btn-secondary, [data-close-modal], #btn-pause-resume, #btn-exit-cancel');
      if (cancelBtn) {
        cancelBtn.click();
        return true;
      }
      openBackdrop.classList.remove('open');
      return true;
    }
    const openDetails = document.querySelector<HTMLDetailsElement>('.game-utility-menu[open]');
    if (openDetails) {
      openDetails.open = false;
      return true;
    }
    return false;
  }

  private setupNavigation(): void {
    const nav = NavigationService.getInstance();
    nav.seedInitialHistory();
    nav.subscribe((screen: ScreenName, params?: Record<string, unknown>) => {
      this.renderScreen(screen, params);
    });

    // Listen for browser Back/Forward events
    window.addEventListener('popstate', () => {
      if (this.tryDismissTopOverlay()) {
        try {
          window.history.pushState({ ludoScreen: nav.getCurrentScreen() }, '');
        } catch {
          // Ignore restricted history environments.
        }
        return;
      }
      nav.handlePopState();
    });

    // Listen for Android hardware/gesture Back button via Capacitor
    if (Capacitor.isNativePlatform()) {
      void CapApp.addListener('backButton', () => {
        if (this.tryDismissTopOverlay()) return;
        const wentBack = nav.goBack('MAIN_MENU');
        if (!wentBack && nav.getCurrentScreen() === 'MAIN_MENU') {
          void CapApp.exitApp();
        }
      }).catch(() => undefined);
    }
  }

  private menuScreensWarmed = false;

  private warmMenuScreens(): void {
    if (this.menuScreensWarmed) return;
    this.menuScreensWarmed = true;
    const loadAll = () => {
      void import('./ui/screens/ProfileScreen').catch(() => undefined);
      void import('./ui/screens/ModeSelect').catch(() => undefined);
      void import('./ui/screens/PlayerSetup').catch(() => undefined);
      void import('./ui/screens/SettingsScreen').catch(() => undefined);
    };
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
    };
    if (idleWindow.requestIdleCallback) {
      idleWindow.requestIdleCallback(loadAll, { timeout: 600 });
    } else {
      window.setTimeout(loadAll, 120);
    }
  }

  private async renderScreen(screen: ScreenName, params?: Record<string, unknown>): Promise<void> {
    const token = ++this.renderToken;
    let nextElement: HTMLElement | null = null;

    switch (screen) {
      case 'MAIN_MENU': {
        const { createMainMenu } = await import('./ui/screens/MainMenu');
        if (token !== this.renderToken) return;
        nextElement = createMainMenu();
        this.warmMenuScreens();
        break;
      }
      case 'MODE_SELECT': {
        const { createModeSelect } = await import('./ui/screens/ModeSelect');
        if (token !== this.renderToken) return;
        nextElement = createModeSelect();
        break;
      }
      case 'PLAYER_SETUP': {
        const { createPlayerSetup } = await import('./ui/screens/PlayerSetup');
        if (token !== this.renderToken) return;
        const mode = (params?.mode as GameModeType) || 'Classic';
        nextElement = createPlayerSetup(mode, {
          tournamentFormat: params?.tournamentFormat as 'FRIENDS' | 'BOTS' | undefined,
        });
        // Warm Phaser and the arena screen while the player configures seats.
        const warmArena = () => {
          if (token === this.renderToken) void import('./ui/screens/GameScreen').catch(() => undefined);
        };
        const idleWindow = window as Window & {
          requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
        };
        if (idleWindow.requestIdleCallback) {
          idleWindow.requestIdleCallback(warmArena, { timeout: 1200 });
        } else {
          window.setTimeout(warmArena, 400);
        }
        break;
      }
      case 'GAME': {
        const { createGameScreen } = await import('./ui/screens/GameScreen');
        if (token !== this.renderToken) return;
        const config = params?.config as GameConfig | undefined;
        const players = params?.players as Player[] | undefined;
        const resumeSnapshot = params?.resumeSnapshot as SavedMatchSnapshot | undefined;
        nextElement = createGameScreen(config, players, resumeSnapshot);
        break;
      }
      case 'RESULTS': {
        const { createResultsScreen } = await import('./ui/screens/ResultsScreen');
        if (token !== this.renderToken) return;
        const resultsData = params as unknown as ResultsScreenData;
        nextElement = createResultsScreen(resultsData);
        break;
      }
      case 'SETTINGS': {
        const { createSettingsScreen } = await import('./ui/screens/SettingsScreen');
        if (token !== this.renderToken) return;
        nextElement = createSettingsScreen();
        break;
      }
      case 'PROFILE': {
        const { createProfileScreen } = await import('./ui/screens/ProfileScreen');
        if (token !== this.renderToken) return;
        nextElement = createProfileScreen();
        break;
      }
      case 'COLLECTION': {
        const { createCollectionScreen } = await import('./ui/screens/CollectionScreen');
        if (token !== this.renderToken) return;
        const initialTab = typeof params?.initialTab === 'string' ? params.initialTab : undefined;
        nextElement = createCollectionScreen(initialTab);
        break;
      }
      default: {
        const placeholder = document.createElement('div');
        placeholder.className = 'screen-view active';
        placeholder.style.padding = '24px';
        placeholder.style.display = 'flex';
        placeholder.style.flexDirection = 'column';
        placeholder.style.alignItems = 'center';
        placeholder.style.justifyContent = 'center';
        placeholder.style.textAlign = 'center';
        placeholder.style.gap = '16px';

        placeholder.innerHTML = `
          <h2 style="font-size: 1.5rem; color: var(--accent);">${screen}</h2>
          <button class="btn-secondary" id="btn-back-to-menu">
            &larr; ${t('back')}
          </button>
        `;

        placeholder.querySelector('#btn-back-to-menu')?.addEventListener('click', () => {
          NavigationService.getInstance().navigate('MAIN_MENU');
        });

        nextElement = placeholder;
        break;
      }
    }

    if (token !== this.renderToken || !nextElement) return;

    // Swap screens atomically after the module is ready to eliminate blank loading flashes
    if (this.currentScreenElement) {
      this.currentScreenElement.remove();
      this.currentScreenElement = null;
    }

    this.appContainer.classList.toggle('in-arena', screen === 'GAME');
    document.body.dataset.state =
      screen === 'GAME' ? 'playing' : screen === 'RESULTS' ? 'gameover' : 'title';

    const audio = AudioService.getInstance();
    if (screen === 'GAME') {
      audio.startMusic('ARENA');
    } else {
      audio.startMusic('MENU');
    }

    if (screen === 'RESULTS') {
      showPlaygamaInterstitial();
    }

    this.screensContainer.appendChild(nextElement);
    this.currentScreenElement = nextElement;

    await this.finishLaunchPresentation();
  }

  private async finishLaunchPresentation(): Promise<void> {
    if (this.launchPresentationFinished) return;
    this.launchPresentationFinished = true;

    // Let the first actual screen paint before releasing Android's native splash.
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    try {
      await SplashScreen.hide({ fadeOutDuration: 120 });
    } catch {
      // The plugin is a no-op on browser builds.
    }

    window.setTimeout(() => {
      this.dismissWebLaunchOverlay();
      notifyPlaygamaGameReady();
    }, 650);

    if (this.pendingLanguageGate) {
      this.pendingLanguageGate = false;
      this.dismissWebLaunchOverlay();
      showLanguageGateModal({
        onConfirmed: () => {
          NavigationService.getInstance().refreshCurrentScreen();
        },
      });
    }
  }
}

async function bootstrapApp(): Promise<void> {
  // Playgama Bridge must be initialized before the game loads anything.
  await initPlaygamaBridge();
  try {
    await initPlaygamaStorage(getAllStorageKeys());
  } catch {
    // keep localStorage fallback
  }
  setPlaygamaLoadingProgress(60);
  new App();
}

// Bootstrap application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void bootstrapApp());
} else {
  void bootstrapApp();
}
