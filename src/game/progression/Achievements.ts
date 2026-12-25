import type { GameModeType } from '../core/GameConfig';
import type { PieceStyleId } from '../board/PieceCatalog';

export type AchievementTier = 'COMMON' | 'RARE' | 'EPIC' | 'MYTHIC';
export type AchievementCategory = 'GENERAL' | 'GUARDIAN';

export type GeneralAchievementId =
  | 'FIRST_MATCH'
  | 'FIRST_VICTORY'
  | 'TEN_WINS'
  | 'HUNTER_CAPTURES'
  | 'APEX_CAPTURES'
  | 'SIXES_LUCK'
  | 'FINISH_RUNNERS'
  | 'REVENGE_PAYBACK'
  | 'POWER_TACTICIAN'
  | 'BLITZ_SURVIVOR'
  | 'QUICK_SPRINTER'
  | 'TOURNEY_CHAMPION'
  | 'GUARDIAN_ROSTER'
  | 'ALL_GUARDIANS';

export type GuardianAchievementId =
  | 'SCARAB_ADEPT' | 'SCARAB_VETERAN' | 'SCARAB_LEGEND'
  | 'LEVIATHAN_ADEPT' | 'LEVIATHAN_VETERAN' | 'LEVIATHAN_LEGEND'
  | 'PHOENIX_ADEPT' | 'PHOENIX_VETERAN' | 'PHOENIX_LEGEND'
  | 'ONI_ADEPT' | 'ONI_VETERAN' | 'ONI_LEGEND'
  | 'GOLEM_ADEPT' | 'GOLEM_VETERAN' | 'GOLEM_LEGEND'
  | 'WYRM_ADEPT' | 'WYRM_VETERAN' | 'WYRM_LEGEND';

export type AchievementId = GeneralAchievementId | GuardianAchievementId;

export interface AchievementStatsInput {
  gamesPlayed: number;
  gamesWon: number;
  captures: number;
  piecesFinished: number;
  sixesRolled: number;
}

export interface AchievementMasteryRecord {
  gamesPlayed: number;
  wins: number;
  captures: number;
}

export interface AchievementCounters {
  revengeKills: number;
  powerWins: number;
  blitzWins: number;
  quickWins: number;
  tournamentChampionships: number;
}

export interface AchievementsState {
  version: number;
  unlocked: Partial<Record<AchievementId, number>>;
  equippedBadgeId: AchievementId | null;
  counters: AchievementCounters;
}

export interface AchievementDefinition {
  id: AchievementId;
  category: AchievementCategory;
  tier: AchievementTier;
  target: number;
  accentColor: string;
  guardianStyle: PieceStyleId;
  iconSvg: string;
  getProgress: (
    stats: AchievementStatsInput,
    masteryRecords: Record<string, AchievementMasteryRecord>,
    counters: AchievementCounters
  ) => number;
}

export interface EvaluatedAchievement {
  definition: AchievementDefinition;
  current: number;
  target: number;
  percent: number;
  unlocked: boolean;
  unlockedAt: number | null;
  equipped: boolean;
}

export const ACHIEVEMENTS_SCHEMA_VERSION = 2;

const SVG_SHIELD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
const SVG_STAR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3 6.2 6.8 1-4.9 4.8 1.2 6.8L12 17.6 5.9 20.8l1.2-6.8L2.2 9.2l6.8-1L12 2z"/></svg>`;
const SVG_CROWN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5z"/><path d="M5 20h14"/></svg>`;

function buildGuardianEmblemTrio(
  style: PieceStyleId,
  accent: string
): AchievementDefinition[] {
  return [
    {
      id: `${style}_ADEPT` as GuardianAchievementId,
      category: 'GUARDIAN',
      tier: 'COMMON',
      target: 1,
      accentColor: accent,
      guardianStyle: style,
      iconSvg: SVG_SHIELD,
      getProgress: (_s, mastery) => mastery?.[style]?.gamesPlayed || 0,
    },
    {
      id: `${style}_VETERAN` as GuardianAchievementId,
      category: 'GUARDIAN',
      tier: 'RARE',
      target: 3,
      accentColor: accent,
      guardianStyle: style,
      iconSvg: SVG_STAR,
      getProgress: (_s, mastery) => mastery?.[style]?.wins || 0,
    },
    {
      id: `${style}_LEGEND` as GuardianAchievementId,
      category: 'GUARDIAN',
      tier: 'MYTHIC',
      target: 15,
      accentColor: accent,
      guardianStyle: style,
      iconSvg: SVG_CROWN,
      getProgress: (_s, mastery) => mastery?.[style]?.captures || 0,
    },
  ];
}

export function createDefaultAchievementsState(): AchievementsState {
  return {
    version: ACHIEVEMENTS_SCHEMA_VERSION,
    unlocked: {},
    equippedBadgeId: null,
    counters: {
      revengeKills: 0,
      powerWins: 0,
      blitzWins: 0,
      quickWins: 0,
      tournamentChampionships: 0,
    },
  };
}

export const GENERAL_ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'FIRST_MATCH',
    category: 'GENERAL',
    tier: 'COMMON',
    target: 1,
    accentColor: '#38bdf8',
    guardianStyle: 'SCARAB',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>`,
    getProgress: (stats) => stats.gamesPlayed,
  },
  {
    id: 'FIRST_VICTORY',
    category: 'GENERAL',
    tier: 'COMMON',
    target: 1,
    accentColor: '#facc15',
    guardianStyle: 'PHOENIX',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
    getProgress: (stats) => stats.gamesWon,
  },
  {
    id: 'TEN_WINS',
    category: 'GENERAL',
    tier: 'EPIC',
    target: 10,
    accentColor: '#a855f7',
    guardianStyle: 'GOLEM',
    iconSvg: SVG_CROWN,
    getProgress: (stats) => stats.gamesWon,
  },
  {
    id: 'HUNTER_CAPTURES',
    category: 'GENERAL',
    tier: 'RARE',
    target: 15,
    accentColor: '#fb923c',
    guardianStyle: 'ONI',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
    getProgress: (stats) => stats.captures,
  },
  {
    id: 'APEX_CAPTURES',
    category: 'GENERAL',
    tier: 'MYTHIC',
    target: 50,
    accentColor: '#84cc16',
    guardianStyle: 'WYRM',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c4 4 7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 3-8 7-12z"/><path d="M12 9c2 2 3 3.8 3 6a3 3 0 0 1-6 0c0-2.2 1-4 3-6z"/></svg>`,
    getProgress: (stats) => stats.captures,
  },
  {
    id: 'SIXES_LUCK',
    category: 'GENERAL',
    tier: 'RARE',
    target: 25,
    accentColor: '#eab308',
    guardianStyle: 'SCARAB',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8" r="1" fill="currentColor"/><circle cx="15.5" cy="8" r="1" fill="currentColor"/><circle cx="8.5" cy="12" r="1" fill="currentColor"/><circle cx="15.5" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="16" r="1" fill="currentColor"/><circle cx="15.5" cy="16" r="1" fill="currentColor"/></svg>`,
    getProgress: (stats) => stats.sixesRolled,
  },
  {
    id: 'FINISH_RUNNERS',
    category: 'GENERAL',
    tier: 'RARE',
    target: 20,
    accentColor: '#22c55e',
    guardianStyle: 'WYRM',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
    getProgress: (stats) => stats.piecesFinished,
  },
  {
    id: 'REVENGE_PAYBACK',
    category: 'GENERAL',
    tier: 'RARE',
    target: 1,
    accentColor: '#f43f5e',
    guardianStyle: 'ONI',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>`,
    getProgress: (_stats, _mastery, counters) => counters.revengeKills,
  },
  {
    id: 'QUICK_SPRINTER',
    category: 'GENERAL',
    tier: 'COMMON',
    target: 1,
    accentColor: '#49d6ba',
    guardianStyle: 'SCARAB',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    getProgress: (_stats, _mastery, counters) => counters.quickWins,
  },
  {
    id: 'POWER_TACTICIAN',
    category: 'GENERAL',
    tier: 'EPIC',
    target: 1,
    accentColor: '#c084fc',
    guardianStyle: 'GOLEM',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3z"/></svg>`,
    getProgress: (_stats, _mastery, counters) => counters.powerWins,
  },
  {
    id: 'BLITZ_SURVIVOR',
    category: 'GENERAL',
    tier: 'EPIC',
    target: 1,
    accentColor: '#2dd4bf',
    guardianStyle: 'LEVIATHAN',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/></svg>`,
    getProgress: (_stats, _mastery, counters) => counters.blitzWins,
  },
  {
    id: 'TOURNEY_CHAMPION',
    category: 'GENERAL',
    tier: 'MYTHIC',
    target: 1,
    accentColor: '#fbbf24',
    guardianStyle: 'PHOENIX',
    iconSvg: SVG_STAR,
    getProgress: (_stats, _mastery, counters) => counters.tournamentChampionships,
  },
  {
    id: 'GUARDIAN_ROSTER',
    category: 'GENERAL',
    tier: 'EPIC',
    target: 3,
    accentColor: '#38bdf8',
    guardianStyle: 'LEVIATHAN',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`,
    getProgress: (_stats, masteryRecords) =>
      Object.values(masteryRecords || {}).filter((r) => r && r.gamesPlayed > 0).length,
  },
  {
    id: 'ALL_GUARDIANS',
    category: 'GENERAL',
    tier: 'MYTHIC',
    target: 6,
    accentColor: '#f59e0b',
    guardianStyle: 'PHOENIX',
    iconSvg: SVG_CROWN,
    getProgress: (_stats, masteryRecords) =>
      Object.values(masteryRecords || {}).filter((r) => r && r.gamesPlayed > 0).length,
  },
];

export const GUARDIAN_ACHIEVEMENTS: AchievementDefinition[] = [
  ...buildGuardianEmblemTrio('SCARAB', '#eab308'),
  ...buildGuardianEmblemTrio('LEVIATHAN', '#38bdf8'),
  ...buildGuardianEmblemTrio('PHOENIX', '#fb923c'),
  ...buildGuardianEmblemTrio('ONI', '#a78bfa'),
  ...buildGuardianEmblemTrio('GOLEM', '#c084fc'),
  ...buildGuardianEmblemTrio('WYRM', '#4ade80'),
];

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  ...GENERAL_ACHIEVEMENTS,
  ...GUARDIAN_ACHIEVEMENTS,
];

export function normalizeAchievementsState(raw: unknown): AchievementsState {
  const base = createDefaultAchievementsState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AchievementsState>;

  const validIds = new Set<string>(ACHIEVEMENTS_CATALOG.map((a) => a.id));
  const unlocked: Partial<Record<AchievementId, number>> = {};
  if (obj.unlocked && typeof obj.unlocked === 'object') {
    for (const [k, v] of Object.entries(obj.unlocked)) {
      if (validIds.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        unlocked[k as AchievementId] = v;
      }
    }
  }

  const c = (obj.counters && typeof obj.counters === 'object'
    ? obj.counters
    : {}) as Partial<AchievementCounters>;

  const equippedCandidate =
    typeof obj.equippedBadgeId === 'string' && validIds.has(obj.equippedBadgeId)
      ? (obj.equippedBadgeId as AchievementId)
      : null;

  return {
    version: ACHIEVEMENTS_SCHEMA_VERSION,
    unlocked,
    equippedBadgeId: equippedCandidate && unlocked[equippedCandidate] ? equippedCandidate : null,
    counters: {
      revengeKills: Math.max(0, Math.floor(Number(c.revengeKills) || 0)),
      powerWins: Math.max(0, Math.floor(Number(c.powerWins) || 0)),
      blitzWins: Math.max(0, Math.floor(Number(c.blitzWins) || 0)),
      quickWins: Math.max(0, Math.floor(Number(c.quickWins) || 0)),
      tournamentChampionships: Math.max(0, Math.floor(Number(c.tournamentChampionships) || 0)),
    },
  };
}

export function getAchievementDefinition(id: AchievementId | string | null | undefined): AchievementDefinition | null {
  if (!id) return null;
  return ACHIEVEMENTS_CATALOG.find((item) => item.id === id) || null;
}

export function getGuardianAchievements(style: PieceStyleId): AchievementDefinition[] {
  return GUARDIAN_ACHIEVEMENTS.filter((item) => item.guardianStyle === style);
}

export function evaluateAchievements(
  state: AchievementsState,
  stats: AchievementStatsInput,
  masteryRecords: Record<string, AchievementMasteryRecord>,
  nowMs: number = Date.now()
): {
  nextState: AchievementsState;
  newlyUnlocked: AchievementDefinition[];
  evaluated: EvaluatedAchievement[];
} {
  const normalized = normalizeAchievementsState(state);
  const nextUnlocked: Partial<Record<AchievementId, number>> = { ...normalized.unlocked };
  const newlyUnlocked: AchievementDefinition[] = [];

  const evaluated: EvaluatedAchievement[] = ACHIEVEMENTS_CATALOG.map((definition) => {
    const rawCurrent = Math.max(0, Math.floor(definition.getProgress(stats, masteryRecords, normalized.counters)));
    const current = Math.min(definition.target, rawCurrent);
    const alreadyAt = nextUnlocked[definition.id];
    let unlockedAt = typeof alreadyAt === 'number' && alreadyAt > 0 ? alreadyAt : null;

    if (!unlockedAt && rawCurrent >= definition.target) {
      unlockedAt = nowMs;
      nextUnlocked[definition.id] = unlockedAt;
      newlyUnlocked.push(definition);
    }

    const unlocked = unlockedAt !== null;
    const percent = unlocked
      ? 100
      : Math.min(99, Math.round((current / Math.max(1, definition.target)) * 100));

    return {
      definition,
      current,
      target: definition.target,
      percent,
      unlocked,
      unlockedAt,
      equipped: unlocked && normalized.equippedBadgeId === definition.id,
    };
  });

  const nextState: AchievementsState = {
    ...normalized,
    unlocked: nextUnlocked,
  };

  return { nextState, newlyUnlocked, evaluated };
}

export function equipAchievementBadge(
  state: AchievementsState,
  badgeId: AchievementId | null
): { nextState: AchievementsState; equipped: boolean } {
  const normalized = normalizeAchievementsState(state);
  if (badgeId === null) {
    return {
      nextState: { ...normalized, equippedBadgeId: null },
      equipped: true,
    };
  }
  if (!normalized.unlocked[badgeId]) {
    return { nextState: normalized, equipped: false };
  }
  return {
    nextState: { ...normalized, equippedBadgeId: badgeId },
    equipped: true,
  };
}

export function applyModeWinCounter(
  counters: AchievementCounters,
  mode: GameModeType | undefined,
  isWin: boolean
): AchievementCounters {
  if (!isWin || !mode) return counters;
  return {
    ...counters,
    powerWins: counters.powerWins + (mode === 'Power' ? 1 : 0),
    blitzWins: counters.blitzWins + (mode === 'Blitz' ? 1 : 0),
    quickWins: counters.quickWins + (mode === 'Quick' ? 1 : 0),
  };
}
