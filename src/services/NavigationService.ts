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

  public navigate(to: ScreenName, params?: Record<string, unknown>): void {
    const forceReload = Boolean(params?.forceReload);
    if (this.currentEntry.screen === to && !forceReload) return;
    if (this.currentEntry.screen !== to) {
      this.history.push(this.currentEntry);
    }
    this.currentEntry = { screen: to, params };
    this.notify(to, params);
  }

  public refreshCurrentScreen(): void {
    this.notify(this.currentEntry.screen, this.currentEntry.params);
  }

  public goBack(): boolean {
    if (this.history.length === 0) return false;
    const prev = this.history.pop()!;
    this.currentEntry = prev;
    this.notify(prev.screen, prev.params);
    return true;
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
