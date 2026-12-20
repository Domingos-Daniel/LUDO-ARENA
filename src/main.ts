import './index.css';
import { SplashScreen } from '@capacitor/splash-screen';
import { NavigationService, ScreenName } from './services/NavigationService';
import { AudioService } from './services/AudioService';
import type { ResultsScreenData } from './ui/screens/ResultsScreen';
import { GameModeType, GameConfig } from './game/core/GameConfig';
import { Player } from './game/players/Player';
import type { SavedMatchSnapshot } from './game/core/SavedMatch';
import { applyDocumentLanguage, t } from './services/I18nService';

class App {
  private appRoot: HTMLElement;
  private appContainer: HTMLElement;
  private screensContainer: HTMLElement;
  private currentScreenElement: HTMLElement | null = null;
  private renderToken = 0;
  private launchPresentationFinished = false;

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

  private setupNavigation(): void {
    const nav = NavigationService.getInstance();
    nav.subscribe((screen: ScreenName, params?: Record<string, unknown>) => {
      this.renderScreen(screen, params);
    });

    // Listen for hardware/browser back events
    window.addEventListener('popstate', () => {
      nav.goBack();
    });
  }

  private async renderScreen(screen: ScreenName, params?: Record<string, unknown>): Promise<void> {
    const token = ++this.renderToken;
    // Clear previous screen element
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

    switch (screen) {
      case 'MAIN_MENU': {
        const { createMainMenu } = await import('./ui/screens/MainMenu');
        if (token !== this.renderToken) return;
        const mainMenu = createMainMenu();
        this.screensContainer.appendChild(mainMenu);
        this.currentScreenElement = mainMenu;
        break;
      }
      case 'MODE_SELECT': {
        const { createModeSelect } = await import('./ui/screens/ModeSelect');
        if (token !== this.renderToken) return;
        const modeSelect = createModeSelect();
        this.screensContainer.appendChild(modeSelect);
        this.currentScreenElement = modeSelect;
        break;
      }
      case 'PLAYER_SETUP': {
        const { createPlayerSetup } = await import('./ui/screens/PlayerSetup');
        if (token !== this.renderToken) return;
        const mode = (params?.mode as GameModeType) || 'Classic';
        const setup = createPlayerSetup(mode);
        this.screensContainer.appendChild(setup);
        this.currentScreenElement = setup;
        // Warm Phaser and the arena screen while the player configures seats.
        // This moves the largest JS chunk out of the Start button's critical path.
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
        const game = createGameScreen(config, players, resumeSnapshot);
        this.screensContainer.appendChild(game);
        this.currentScreenElement = game;
        break;
      }
      case 'RESULTS': {
        const { createResultsScreen } = await import('./ui/screens/ResultsScreen');
        if (token !== this.renderToken) return;
        const resultsData = params as unknown as ResultsScreenData;
        const results = createResultsScreen(resultsData);
        this.screensContainer.appendChild(results);
        this.currentScreenElement = results;
        break;
      }
      case 'SETTINGS': {
        const { createSettingsScreen } = await import('./ui/screens/SettingsScreen');
        if (token !== this.renderToken) return;
        const settings = createSettingsScreen();
        this.screensContainer.appendChild(settings);
        this.currentScreenElement = settings;
        break;
      }
      case 'PROFILE': {
        const { createProfileScreen } = await import('./ui/screens/ProfileScreen');
        if (token !== this.renderToken) return;
        const profile = createProfileScreen();
        this.screensContainer.appendChild(profile);
        this.currentScreenElement = profile;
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

        this.screensContainer.appendChild(placeholder);
        this.currentScreenElement = placeholder;
        break;
      }
    }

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

    window.setTimeout(() => this.dismissWebLaunchOverlay(), 650);
  }
}

// Bootstrap application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new App());
} else {
  new App();
}
