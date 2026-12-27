export type ScreenName =
  | 'MAIN_MENU'
  | 'MODE_SELECT'
  | 'PLAYER_SETUP'
  | 'GAME'
  | 'RESULTS'
  | 'SETTINGS'
  | 'PROFILE'
  | 'COLLECTION';

export type NavigationListener = (screen: ScreenName, params?: Record<string, unknown>) => void;

interface NavigationEntry {
  screen: ScreenName;
  params?: Record<string, unknown>;
}

export class NavigationService {
  private static instance: NavigationService;
  private currentEntry: NavigationEntry = { screen: 'MAIN_MENU' };
  private history: NavigationEntry[] = [];
  private listeners: NavigationListener[] = [];

  public static getInstance(): NavigationService {
    if (!NavigationService.instance) {
      NavigationService.instance = new NavigationService();
    }
    return NavigationService.instance;
  }

  public getCurrentScreen(): ScreenName {
    return this.currentEntry.screen;
  }

  public navigate(to: ScreenName, params?: Record<string, unknown>, options?: { replaceHistory?: boolean; fromPopState?: boolean }): void {
    const forceReload = Boolean(params?.forceReload);
    if (this.currentEntry.screen === to && !forceReload) return;
    if (this.currentEntry.screen !== to && !options?.fromPopState) {
      this.history.push(this.currentEntry);
      this.syncBrowserHistory(to, Boolean(options?.replaceHistory));
    } else if (options?.replaceHistory) {
      this.syncBrowserHistory(to, true);
    }
    this.currentEntry = { screen: to, params };
    this.notify(to, params);
  }

  public refreshCurrentScreen(): void {
    this.notify(this.currentEntry.screen, this.currentEntry.params);
  }

  public goBack(fallback: ScreenName = 'MAIN_MENU', options?: { fromPopState?: boolean }): boolean {
    if (this.history.length > 0) {
      const prev = this.history.pop()!;
      this.currentEntry = prev;
      if (!options?.fromPopState) {
        this.syncBrowserHistory(prev.screen, true);
      }
      this.notify(prev.screen, prev.params);
      return true;
    }
    if (this.currentEntry.screen !== fallback) {
      this.currentEntry = { screen: fallback };
      if (!options?.fromPopState) {
        this.syncBrowserHistory(fallback, true);
      }
      this.notify(fallback);
      return true;
    }
    return false;
  }

  public handlePopState(): boolean {
    return this.goBack('MAIN_MENU', { fromPopState: true });
  }

  public seedInitialHistory(): void {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    try {
      window.history.replaceState({ ludoScreen: this.currentEntry.screen, depth: 0 }, '');
      if (this.currentEntry.screen !== 'MAIN_MENU') {
        this.history = [{ screen: 'MAIN_MENU' }];
      }
    } catch {
      // Ignore restricted history environments.
    }
  }

  private syncBrowserHistory(screen: ScreenName, replace: boolean): void {
    if (typeof window === 'undefined' || !window.history?.pushState) return;
    try {
      const state = { ludoScreen: screen, depth: this.history.length };
      if (replace) {
        window.history.replaceState(state, '');
      } else {
        window.history.pushState(state, '');
      }
    } catch {
      // Ignore restricted history environments.
    }
  }

  public subscribe(listener: NavigationListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(screen: ScreenName, params?: Record<string, unknown>): void {
    for (const listener of this.listeners) {
      listener(screen, params);
    }
  }
}
