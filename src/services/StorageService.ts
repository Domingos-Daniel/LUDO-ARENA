import type { FatalityMode } from '../game/fatality/FatalityDirector';
import {
  isBridgeStorageActive,
  bridgeStorageGet,
  bridgeStorageSet,
  bridgeStorageDelete,
} from './PlaygamaBridge';

export interface UserSettings {
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  animationSpeed: 'NORMAL' | 'FAST';
  fatalityMode: FatalityMode;
  language: 'pt-BR' | 'en-US';
}

export interface GuardianMastery {
  version: number;
  records: Record<string, { gamesPlayed: number; wins: number; captures: number }>;
}

export interface UserStats {
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  captures: number;
  piecesFinished: number;
  sixesRolled: number;
  favoriteMode: string;
  lastPlayedMode?: string;
  totalPlayTime: number;
}

const DEFAULT_SETTINGS: UserSettings = {
  musicVolume: 0.85,
  sfxVolume: 0.8,
  hapticsEnabled: true,
  animationSpeed: 'NORMAL',
  fatalityMode: 'ALWAYS',
  language: 'pt-BR',
};

const DEFAULT_STATS: UserStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  gamesLost: 0,
  captures: 0,
  piecesFinished: 0,
  sixesRolled: 0,
  favoriteMode: 'Classic',
  totalPlayTime: 0,
};

const DEFAULT_MASTERY: GuardianMastery = {
  version: 1,
  records: {},
};

import { PieceStyleId, normalizePieceStyleId } from '../game/board/PieceCatalog';
import {
  TournamentState,
  TOURNAMENT_SCHEMA_VERSION,
  isValidTournamentState,
} from '../game/modes/TournamentManager';
import { PowerId, normalizePowerHand } from '../game/modes/PowerCatalog';
import {
  SavedMatchSnapshot,
  SAVED_MATCH_SCHEMA_VERSION,
  isValidSavedMatchSnapshot,
} from '../game/core/SavedMatch';
import type { GameModeType } from '../game/core/GameConfig';
import {
  AchievementDefinition,
  AchievementId,
  AchievementsState,
  applyModeWinCounter,
  createDefaultAchievementsState,
  equipAchievementBadge,
  evaluateAchievements,
  normalizeAchievementsState,
} from '../game/progression/Achievements';
import {
  DailyMissionsState,
  DAILY_MISSIONS_SCHEMA_VERSION,
  createDefaultDailyMissionsState,
  normalizeDailyMissionsState,
} from '../game/progression/DailyMissions';
import {
  PlayerProgression,
  createDefaultProgression,
  normalizeProgression,
} from '../game/progression/PlayerProgression';
import { PlayerCollection, createDefaultCollection } from '../game/progression/Collection';
import {
  ExperimentSession,
  createExperimentSession,
} from '../game/analytics/ABTesting';

const STORAGE_KEYS = {
  SETTINGS: 'ludo_arena_settings',
  STATS: 'ludo_arena_stats',
  PLAYER_NAME: 'ludo_arena_player_name',
  PIECE_STYLE: 'ludo_arena_piece_style',
  MASTERY: 'ludo_arena_guardian_mastery_v1',
  TUTORIAL_COMPLETED: 'ludo_arena_tutorial',
  TOURNAMENT: 'ludo_arena_tournament_v1',
  POWER_HAND: 'ludo_arena_power_hand_v1',
  SAVED_MATCH: 'ludo_arena_saved_match_v1',
  ACHIEVEMENTS: 'ludo_arena_achievements_v1',
  DAILY_MISSIONS: 'ludo_arena_daily_missions_v1',
  PROGRESSION: 'ludo_arena_progression_v1',
  COLLECTION: 'ludo_arena_collection_v1',
  EXPERIMENT: 'ludo_arena_experiment_v1',
  ONBOARDING: 'ludo_arena_onboarding_v1',
};

export function getAllStorageKeys(): string[] {
  return Object.values(STORAGE_KEYS);
}

export interface OnboardingState {
  version: number;
  languageSelected: boolean;
  seenModeTutorials: Partial<Record<GameModeType, boolean>>;
}

const DEFAULT_ONBOARDING: OnboardingState = {
  version: 1,
  languageSelected: false,
  seenModeTutorials: {},
};

export class StorageService {
  private static instance: StorageService;
  private memoryFallback: Record<string, string> = {};

  private getItem(key: string): string | null {
    try {
      if (isBridgeStorageActive()) return bridgeStorageGet(key);
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      return this.memoryFallback[key] || null;
    } catch {
      return this.memoryFallback[key] || null;
    }
  }

  private setItem(key: string, val: string): void {
    try {
      if (isBridgeStorageActive()) {
        bridgeStorageSet(key, val);
        this.memoryFallback[key] = val;
        return;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, val);
      }
      this.memoryFallback[key] = val;
    } catch {
      this.memoryFallback[key] = val;
    }
  }

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  public getSettings(): UserSettings {
    try {
      const data = this.getItem(STORAGE_KEYS.SETTINGS);
      return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  public saveSettings(settings: Partial<UserSettings>): void {
    try {
      const current = this.getSettings();
      const updated = { ...current, ...settings };
      this.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    } catch (err) {
      console.warn('StorageService: failed to save settings', err);
    }
  }

  public getStats(): UserStats {
    try {
      const data = this.getItem(STORAGE_KEYS.STATS);
      return data ? { ...DEFAULT_STATS, ...JSON.parse(data) } : DEFAULT_STATS;
    } catch {
      return DEFAULT_STATS;
    }
  }

  public updateStats(partial: Partial<UserStats>): void {
    try {
      const current = this.getStats();
      const updated = { ...current, ...partial };
      this.setItem(STORAGE_KEYS.STATS, JSON.stringify(updated));
    } catch (err) {
      console.warn('StorageService: failed to update stats', err);
    }
  }

  public saveStats(stats: Partial<UserStats>): void {
    try {
      const current = this.getStats();
      const updated = { ...current, ...stats };
      this.setItem(STORAGE_KEYS.STATS, JSON.stringify(updated));
    } catch (err) {
      console.warn('StorageService: failed to save stats', err);
    }
  }

  public getPlayerName(): string {
    try {
      return this.getItem(STORAGE_KEYS.PLAYER_NAME) || 'Jogador 1';
    } catch {
      return 'Jogador 1';
    }
  }

  public savePlayerName(name: string): void {
    try {
      this.setItem(STORAGE_KEYS.PLAYER_NAME, name.trim() || 'Jogador 1');
    } catch (err) {
      console.warn('StorageService: failed to save player name', err);
    }
  }

  public getPieceStyle(): PieceStyleId {
    try {
      const val = this.getItem(STORAGE_KEYS.PIECE_STYLE);
      if (!val) return 'PHOENIX';
      return normalizePieceStyleId(val);
    } catch {
      return 'PHOENIX';
    }
  }

  public savePieceStyle(style: PieceStyleId): void {
    try {
      this.setItem(STORAGE_KEYS.PIECE_STYLE, style);
    } catch (err) {
      console.warn('StorageService: failed to save piece style', err);
    }
  }

  public getGuardianMastery(): GuardianMastery {
    try {
      const data = this.getItem(STORAGE_KEYS.MASTERY);
      return data ? { ...DEFAULT_MASTERY, ...JSON.parse(data) } : DEFAULT_MASTERY;
    } catch {
      return DEFAULT_MASTERY;
    }
  }

  public recordGuardianMatch(styleId: PieceStyleId, isWin: boolean, captures: number): void {
    try {
      const mastery = this.getGuardianMastery();
      const existing = mastery.records[styleId] || { gamesPlayed: 0, wins: 0, captures: 0 };
      mastery.records[styleId] = {
        gamesPlayed: existing.gamesPlayed + 1,
        wins: existing.wins + (isWin ? 1 : 0),
        captures: existing.captures + captures,
      };
      this.setItem(STORAGE_KEYS.MASTERY, JSON.stringify(mastery));
    } catch (err) {
      console.warn('StorageService: failed to record guardian mastery', err);
    }
  }

  public getTournamentState(): TournamentState | null {
    try {
      const raw = this.getItem(STORAGE_KEYS.TOURNAMENT);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!isValidTournamentState(parsed) || parsed.schemaVersion !== TOURNAMENT_SCHEMA_VERSION) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public saveTournamentState(state: TournamentState): void {
    try {
      const payload: TournamentState = {
        ...state,
        schemaVersion: TOURNAMENT_SCHEMA_VERSION,
        updatedAt: Date.now(),
      };
      this.setItem(STORAGE_KEYS.TOURNAMENT, JSON.stringify(payload));
    } catch (err) {
      console.warn('StorageService: failed to save tournament state', err);
    }
  }

  public clearTournamentState(): void {
    try {
      if (isBridgeStorageActive()) {
        bridgeStorageDelete(STORAGE_KEYS.TOURNAMENT);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEYS.TOURNAMENT);
      }
      delete this.memoryFallback[STORAGE_KEYS.TOURNAMENT];
    } catch {
      delete this.memoryFallback[STORAGE_KEYS.TOURNAMENT];
    }
  }

  public getPowerHand(): PowerId[] {
    try {
      const raw = this.getItem(STORAGE_KEYS.POWER_HAND);
      if (!raw) return normalizePowerHand();
      return normalizePowerHand(JSON.parse(raw) as PowerId[]);
    } catch {
      return normalizePowerHand();
    }
  }

  public savePowerHand(hand: PowerId[]): void {
    try {
      this.setItem(STORAGE_KEYS.POWER_HAND, JSON.stringify(normalizePowerHand(hand)));
    } catch (err) {
      console.warn('StorageService: failed to save power hand', err);
    }
  }

  public getSavedMatch(): SavedMatchSnapshot | null {
    try {
      const raw = this.getItem(STORAGE_KEYS.SAVED_MATCH);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!isValidSavedMatchSnapshot(parsed) || parsed.schemaVersion !== SAVED_MATCH_SCHEMA_VERSION) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public saveMatch(snapshot: SavedMatchSnapshot): void {
    try {
      const payload: SavedMatchSnapshot = {
        ...snapshot,
        schemaVersion: SAVED_MATCH_SCHEMA_VERSION,
        savedAt: Date.now(),
      };
      this.setItem(STORAGE_KEYS.SAVED_MATCH, JSON.stringify(payload));
    } catch (err) {
      console.warn('StorageService: failed to save match snapshot', err);
    }
  }

  public clearSavedMatch(): void {
    try {
      if (isBridgeStorageActive()) {
        bridgeStorageDelete(STORAGE_KEYS.SAVED_MATCH);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEYS.SAVED_MATCH);
      }
      delete this.memoryFallback[STORAGE_KEYS.SAVED_MATCH];
    } catch {
      delete this.memoryFallback[STORAGE_KEYS.SAVED_MATCH];
    }
  }

  public getAchievementsState(): AchievementsState {
    try {
      const raw = this.getItem(STORAGE_KEYS.ACHIEVEMENTS);
      return raw ? normalizeAchievementsState(JSON.parse(raw)) : createDefaultAchievementsState();
    } catch {
      return createDefaultAchievementsState();
    }
  }

  public saveAchievementsState(state: AchievementsState): void {
    try {
      this.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(normalizeAchievementsState(state)));
    } catch (err) {
      console.warn('StorageService: failed to save achievements state', err);
    }
  }

  public syncAchievements(): AchievementDefinition[] {
    const state = this.getAchievementsState();
    const stats = this.getStats();
    const mastery = this.getGuardianMastery().records || {};
    const { nextState, newlyUnlocked } = evaluateAchievements(state, stats, mastery);
    if (newlyUnlocked.length > 0) {
      this.saveAchievementsState(nextState);
    }
    return newlyUnlocked;
  }

  public recordMatchAchievements(mode?: GameModeType, isHumanWin: boolean = false): AchievementDefinition[] {
    const state = this.getAchievementsState();
    const updatedState: AchievementsState = {
      ...state,
      counters: applyModeWinCounter(state.counters, mode, isHumanWin),
    };
    const stats = this.getStats();
    const mastery = this.getGuardianMastery().records || {};
    const { nextState, newlyUnlocked } = evaluateAchievements(updatedState, stats, mastery);
    this.saveAchievementsState(nextState);
    return newlyUnlocked;
  }

  public recordRevengeCaptureAchievement(): AchievementDefinition[] {
    const state = this.getAchievementsState();
    const updatedState: AchievementsState = {
      ...state,
      counters: {
        ...state.counters,
        revengeKills: state.counters.revengeKills + 1,
      },
    };
    const stats = this.getStats();
    const mastery = this.getGuardianMastery().records || {};
    const { nextState, newlyUnlocked } = evaluateAchievements(updatedState, stats, mastery);
    this.saveAchievementsState(nextState);
    return newlyUnlocked;
  }

  public recordTournamentChampionAchievement(): AchievementDefinition[] {
    const state = this.getAchievementsState();
    const updatedState: AchievementsState = {
      ...state,
      counters: {
        ...state.counters,
        tournamentChampionships: state.counters.tournamentChampionships + 1,
      },
    };
    const stats = this.getStats();
    const mastery = this.getGuardianMastery().records || {};
    const { nextState, newlyUnlocked } = evaluateAchievements(updatedState, stats, mastery);
    this.saveAchievementsState(nextState);
    return newlyUnlocked;
  }

  public equipBadge(badgeId: AchievementId | null): boolean {
    const state = this.getAchievementsState();
    const { nextState, equipped } = equipAchievementBadge(state, badgeId);
    if (equipped) {
      this.saveAchievementsState(nextState);
    }
    return equipped;
  }

  public getDailyMissions(): DailyMissionsState {
    try {
      const data = this.getItem(STORAGE_KEYS.DAILY_MISSIONS);
      return data ? normalizeDailyMissionsState(JSON.parse(data)) : createDefaultDailyMissionsState();
    } catch {
      return createDefaultDailyMissionsState();
    }
  }

  public saveDailyMissions(state: DailyMissionsState): void {
    try {
      const payload: DailyMissionsState = {
        ...state,
        version: DAILY_MISSIONS_SCHEMA_VERSION,
      };
      this.setItem(STORAGE_KEYS.DAILY_MISSIONS, JSON.stringify(payload));
    } catch (err) {
      console.warn('StorageService: failed to save daily missions', err);
    }
  }

  public getProgression(): PlayerProgression {
    try {
      const data = this.getItem(STORAGE_KEYS.PROGRESSION);
      return data ? normalizeProgression(JSON.parse(data)) : createDefaultProgression();
    } catch {
      return createDefaultProgression();
    }
  }

  public saveProgression(progression: PlayerProgression): void {
    try {
      this.setItem(STORAGE_KEYS.PROGRESSION, JSON.stringify(progression));
    } catch (err) {
      console.warn('StorageService: failed to save progression', err);
    }
  }

  public getCollection(): PlayerCollection {
    try {
      const data = this.getItem(STORAGE_KEYS.COLLECTION);
      return data ? (JSON.parse(data) as PlayerCollection) : createDefaultCollection();
    } catch {
      return createDefaultCollection();
    }
  }

  public saveCollection(collection: PlayerCollection): void {
    try {
      this.setItem(STORAGE_KEYS.COLLECTION, JSON.stringify(collection));
    } catch (err) {
      console.warn('StorageService: failed to save collection', err);
    }
  }

  public getExperiment(): ExperimentSession {
    try {
      const data = this.getItem(STORAGE_KEYS.EXPERIMENT);
      return data ? (JSON.parse(data) as ExperimentSession) : createExperimentSession();
    } catch {
      return createExperimentSession();
    }
  }

  public saveExperiment(session: ExperimentSession): void {
    try {
      this.setItem(STORAGE_KEYS.EXPERIMENT, JSON.stringify(session));
    } catch (err) {
      console.warn('StorageService: failed to save experiment session', err);
    }
  }

  public getOnboardingState(): OnboardingState {
    try {
      const raw = this.getItem(STORAGE_KEYS.ONBOARDING);
      if (!raw) {
        return {
          ...DEFAULT_ONBOARDING,
          seenModeTutorials: {},
        };
      }
      const parsed = JSON.parse(raw) as Partial<OnboardingState>;
      return {
        version: 1,
        languageSelected: Boolean(parsed.languageSelected),
        seenModeTutorials:
          parsed.seenModeTutorials && typeof parsed.seenModeTutorials === 'object'
            ? { ...parsed.seenModeTutorials }
            : {},
      };
    } catch {
      return {
        ...DEFAULT_ONBOARDING,
        seenModeTutorials: {},
      };
    }
  }

  private saveOnboardingState(state: OnboardingState): void {
    try {
      this.setItem(STORAGE_KEYS.ONBOARDING, JSON.stringify(state));
    } catch (err) {
      console.warn('StorageService: failed to save onboarding state', err);
    }
  }

  public hasSelectedLanguage(): boolean {
    const rawOnboarding = this.getItem(STORAGE_KEYS.ONBOARDING);
    if (rawOnboarding) {
      return this.getOnboardingState().languageSelected;
    }
    // Existing returning players with saved settings or match history won't be interrupted.
    if (this.getItem(STORAGE_KEYS.SETTINGS) !== null || this.getStats().gamesPlayed > 0) {
      return true;
    }
    return false;
  }

  public markLanguageSelected(): void {
    const current = this.getOnboardingState();
    this.saveOnboardingState({
      ...current,
      languageSelected: true,
    });
  }

  public hasSeenModeTutorial(mode: GameModeType): boolean {
    return Boolean(this.getOnboardingState().seenModeTutorials[mode]);
  }

  public markModeTutorialSeen(mode: GameModeType): void {
    const current = this.getOnboardingState();
    this.saveOnboardingState({
      ...current,
      seenModeTutorials: {
        ...current.seenModeTutorials,
        [mode]: true,
      },
    });
  }

  public resetModeTutorials(): void {
    const current = this.getOnboardingState();
    this.saveOnboardingState({
      ...current,
      seenModeTutorials: {},
    });
  }
}
