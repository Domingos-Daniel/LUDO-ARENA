export interface PlayerLevel {
  level: number;
  xp: number;
  xpToNextLevel: number;
}

export interface PlayerProgression {
  version: number;
  level: number;
  totalXp: number;
  xpThisLevel: number;
  crowns: number;
  winStreak: number;
  bestWinStreak: number;
  lastDailyWinDate: string | null;
  milestones: Set<number>; // Levels at which cosmetics unlock
}

export interface ArenaRank {
  id: string;
  minLevel: number;
  maxLevel: number;
  name: string;
  nameEn: string;
  glyph: string;
  accent: string;
}

export interface LevelPerk {
  id: 'STREAK_BOOST' | 'CAPTURE_BONUS' | 'VETERAN_XP' | 'ROYAL_CROWNS';
  level: number;
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  glyph: string;
}

export interface CosmeticMilestone {
  level: number;
  name: string;
  nameEn: string;
  glyph: string;
}

export interface MatchRewardBreakdownItem {
  id: string;
  labelKey: string;
  amount: number;
  params?: Record<string, string | number>;
}

export interface MatchRewardCalculationInput {
  progression: PlayerProgression;
  isHumanWinner: boolean;
  humanRank: number;
  captures: number;
  mode?: string;
  todayKey?: string;
}

export interface MatchRewardCalculation {
  totalXp: number;
  breakdown: MatchRewardBreakdownItem[];
  crownsEarned: number;
  isFirstDailyWin: boolean;
  nextWinStreak: number;
  bestWinStreak: number;
  lastDailyWinDate: string | null;
  streakXpBonus: number;
}

export interface NextLevelRewardSummary {
  level: number;
  kind: 'COSMETIC' | 'PERK' | 'RANK';
  glyph: string;
  name: string;
  nameEn: string;
}

export const XP_CURVE = [
  0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500, 6600, 7800, 9100, 10500,
  12000, 13600, 15300, 17100, 19000, 21000, 23100, 25300, 27600, 30000, 32500, 35100,
  37800, 40600, 43500, 46500, 49600, 52800, 56100, 59500,
]; // 35 levels max

export const COSMETIC_MILESTONES: CosmeticMilestone[] = [
  { level: 3, name: 'Faísca Inicial', nameEn: 'First Spark', glyph: '✧' },
  { level: 5, name: 'Aura de Bronze', nameEn: 'Bronze Aura', glyph: '✦' },
  { level: 8, name: 'Runa do Vento', nameEn: 'Wind Rune', glyph: '◈' },
  { level: 10, name: 'Selo de Prata', nameEn: 'Silver Seal', glyph: '❖' },
  { level: 15, name: 'Coroa de Ouro', nameEn: 'Golden Crown', glyph: '♛' },
  { level: 18, name: 'Brasão Solar', nameEn: 'Solar Crest', glyph: '✺' },
  { level: 20, name: 'Manto Estelar', nameEn: 'Starlight Mantle', glyph: '✵' },
  { level: 25, name: 'Chama Astral', nameEn: 'Astral Flame', glyph: '✹' },
  { level: 30, name: 'Relíquia do Trono', nameEn: 'Throne Relic', glyph: '❂' },
  { level: 35, name: 'Lenda dos Reinos', nameEn: 'Legend of the Realms', glyph: '★' },
];

export const ARENA_RANKS: ArenaRank[] = [
  { id: 'RECRUIT', minLevel: 1, maxLevel: 2, name: 'Recruta', nameEn: 'Recruit', glyph: '⚔', accent: '#94a3b8' },
  { id: 'GLADIATOR', minLevel: 3, maxLevel: 5, name: 'Gladiador', nameEn: 'Gladiator', glyph: '🛡', accent: '#d97706' },
  { id: 'DUELIST', minLevel: 6, maxLevel: 9, name: 'Duelista', nameEn: 'Duelist', glyph: '✦', accent: '#38bdf8' },
  { id: 'KNIGHT', minLevel: 10, maxLevel: 14, name: 'Cavaleiro', nameEn: 'Knight', glyph: '❖', accent: '#cbd5e1' },
  { id: 'MASTER', minLevel: 15, maxLevel: 19, name: 'Mestre', nameEn: 'Master', glyph: '♛', accent: '#fbbf24' },
  { id: 'CHAMPION', minLevel: 20, maxLevel: 24, name: 'Campeão', nameEn: 'Champion', glyph: '✵', accent: '#a78bfa' },
  { id: 'SOVEREIGN', minLevel: 25, maxLevel: 29, name: 'Soberano', nameEn: 'Sovereign', glyph: '✹', accent: '#fb7185' },
  { id: 'IMMORTAL', minLevel: 30, maxLevel: 34, name: 'Imortal', nameEn: 'Immortal', glyph: '❂', accent: '#2dd4bf' },
  { id: 'LEGEND', minLevel: 35, maxLevel: 35, name: 'Lenda dos Reinos', nameEn: 'Legend of the Realms', glyph: '★', accent: '#fde047' },
];

export const LEVEL_PERKS: LevelPerk[] = [
  {
    id: 'STREAK_BOOST',
    level: 2,
    title: 'Embalo de Campeão',
    titleEn: 'Champion Momentum',
    desc: '+15% XP em sequências de vitórias',
    descEn: '+15% XP on win streaks',
    glyph: '🔥',
  },
  {
    id: 'CAPTURE_BONUS',
    level: 4,
    title: 'Instinto de Caçador',
    titleEn: 'Hunter Instinct',
    desc: '+5 XP extra por cada captura',
    descEn: '+5 extra XP per capture',
    glyph: '⚡',
  },
  {
    id: 'VETERAN_XP',
    level: 6,
    title: 'Vigor de Veterano',
    titleEn: 'Veteran Grit',
    desc: '+25 XP bônus por partida concluída',
    descEn: '+25 bonus XP per finished match',
    glyph: '🏅',
  },
  {
    id: 'ROYAL_CROWNS',
    level: 12,
    title: 'Tributo Real',
    titleEn: 'Royal Tribute',
    desc: '+20% Coroas em todas as vitórias',
    descEn: '+20% Crowns on every victory',
    glyph: '👑',
  },
];

export function createDefaultProgression(): PlayerProgression {
  return {
    version: 2,
    level: 1,
    totalXp: 0,
    xpThisLevel: 0,
    crowns: 0,
    winStreak: 0,
    bestWinStreak: 0,
    lastDailyWinDate: null,
    milestones: new Set([3, 5, 8, 10, 15, 18, 20, 25, 30, 35]),
  };
}

export function normalizeProgression(raw: unknown): PlayerProgression {
  if (!raw || typeof raw !== 'object') return createDefaultProgression();
  const obj = raw as Partial<PlayerProgression>;

  const level = Math.max(1, Math.min(35, Math.floor(Number(obj.level) || 1)));
  const totalXp = Math.max(0, Math.floor(Number(obj.totalXp) || 0));
  const xpThisLevel = Math.max(0, Math.floor(Number(obj.xpThisLevel) || 0));
  const crowns = Math.max(0, Math.floor(Number(obj.crowns) || 0));
  const winStreak = Math.max(0, Math.floor(Number(obj.winStreak) || 0));
  const bestWinStreak = Math.max(winStreak, Math.floor(Number(obj.bestWinStreak) || 0));
  const lastDailyWinDate =
    typeof obj.lastDailyWinDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastDailyWinDate)
      ? obj.lastDailyWinDate
      : null;

  return {
    version: 2,
    level,
    totalXp,
    xpThisLevel,
    crowns,
    winStreak,
    bestWinStreak,
    lastDailyWinDate,
    milestones: new Set([3, 5, 8, 10, 15, 18, 20, 25, 30, 35]),
  };
}

export function getTodayDateKey(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRankForLevel(level: number): ArenaRank {
  const clamped = Math.max(1, Math.min(35, Math.floor(level || 1)));
  return (
    ARENA_RANKS.find((r) => clamped >= r.minLevel && clamped <= r.maxLevel) ?? ARENA_RANKS[0]
  );
}

export function getNextRankAfterLevel(level: number): ArenaRank | null {
  return ARENA_RANKS.find((r) => r.minLevel > level) ?? null;
}

export function getPerkUnlockedAtLevel(level: number): LevelPerk | null {
  return LEVEL_PERKS.find((p) => p.level === level) ?? null;
}

export function getActivePerksForLevel(level: number): LevelPerk[] {
  return LEVEL_PERKS.filter((p) => level >= p.level);
}

export function getCrownsBonusForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(35, Math.floor(level || 1)));
  const isMilestone = COSMETIC_MILESTONES.some((m) => m.level === clamped);
  return 40 + clamped * 15 + (isMilestone ? 60 : 0);
}

export function awardXp(progression: PlayerProgression, xpAmount: number): {
  nextProgression: PlayerProgression;
  levelsGained: number;
  milestoneUnlocked: number | null;
  milestonesUnlocked: number[];
  perksUnlocked: LevelPerk[];
  rankUps: ArenaRank[];
  crownsAwarded: number;
} {
  const safeXp = Math.max(0, Math.floor(Number(xpAmount) || 0));
  if (progression.level >= 35 || safeXp === 0) {
    return {
      nextProgression: progression,
      levelsGained: 0,
      milestoneUnlocked: null,
      milestonesUnlocked: [],
      perksUnlocked: [],
      rankUps: [],
      crownsAwarded: 0,
    };
  }

  let nextXpThisLevel = progression.xpThisLevel + safeXp;
  let nextLevel = progression.level;
  let levelsGained = 0;
  let nextTotalXp = progression.totalXp + safeXp;
  let milestoneUnlocked: number | null = null;
  const milestonesUnlocked: number[] = [];
  const perksUnlocked: LevelPerk[] = [];
  const rankUps: ArenaRank[] = [];
  let crownsAwarded = 0;

  while (nextLevel < 35 && nextXpThisLevel >= XP_CURVE[nextLevel]) {
    const prevRank = getRankForLevel(nextLevel);
    nextXpThisLevel -= XP_CURVE[nextLevel];
    nextLevel++;
    levelsGained++;

    crownsAwarded += getCrownsBonusForLevel(nextLevel);

    if (progression.milestones.has(nextLevel)) {
      milestoneUnlocked = nextLevel;
      milestonesUnlocked.push(nextLevel);
    }

    const perk = getPerkUnlockedAtLevel(nextLevel);
    if (perk) {
      perksUnlocked.push(perk);
    }

    const newRank = getRankForLevel(nextLevel);
    if (newRank.id !== prevRank.id) {
      rankUps.push(newRank);
    }
  }

  return {
    nextProgression: {
      version: 2,
      level: nextLevel,
      totalXp: nextTotalXp,
      xpThisLevel: nextXpThisLevel,
      crowns: (Number(progression.crowns) || 0) + crownsAwarded,
      winStreak: Number(progression.winStreak) || 0,
      bestWinStreak: Number(progression.bestWinStreak) || 0,
      lastDailyWinDate: progression.lastDailyWinDate ?? null,
      milestones: progression.milestones,
    },
    levelsGained,
    milestoneUnlocked,
    milestonesUnlocked,
    perksUnlocked,
    rankUps,
    crownsAwarded,
  };
}

export function calculateMatchRewards(
  input: MatchRewardCalculationInput
): MatchRewardCalculation {
  const { progression, isHumanWinner, humanRank, captures, mode } = input;
  const safeCaptures = Math.max(0, Math.floor(captures || 0));
  const todayKey = input.todayKey ?? getTodayDateKey();
  const activePerks = new Set(getActivePerksForLevel(progression.level).map((p) => p.id));

  const breakdown: MatchRewardBreakdownItem[] = [];
  let baseXp = 30;
  if (isHumanWinner) {
    baseXp = 150;
    breakdown.push({ id: 'win', labelKey: 'xpChipWin', amount: 150 });
  } else if (humanRank <= 2) {
    baseXp = 80;
    breakdown.push({ id: 'podium', labelKey: 'xpChipPodium', amount: 80 });
  } else {
    breakdown.push({ id: 'played', labelKey: 'xpChipPlayed', amount: 30 });
  }

  let crownsEarned = isHumanWinner ? 45 : humanRank <= 2 ? 22 : 12;

  if (safeCaptures > 0) {
    const perCapture = activePerks.has('CAPTURE_BONUS') ? 15 : 10;
    const captureXp = safeCaptures * perCapture;
    breakdown.push({
      id: 'captures',
      labelKey: 'xpChipCaptures',
      amount: captureXp,
      params: { count: safeCaptures },
    });
    baseXp += captureXp;
    crownsEarned += safeCaptures * 5;
  }

  if (mode === 'Tournament') {
    const bonus = isHumanWinner ? 100 : 40;
    breakdown.push({ id: 'mode', labelKey: 'xpChipTournament', amount: bonus });
    baseXp += bonus;
    crownsEarned += isHumanWinner ? 45 : 15;
  } else if (mode === 'Power') {
    const bonus = isHumanWinner ? 35 : 15;
    breakdown.push({ id: 'mode', labelKey: 'xpChipPower', amount: bonus });
    baseXp += bonus;
    crownsEarned += isHumanWinner ? 15 : 6;
  } else if (mode === 'Blitz') {
    const bonus = isHumanWinner ? 25 : 10;
    breakdown.push({ id: 'mode', labelKey: 'xpChipBlitz', amount: bonus });
    baseXp += bonus;
    crownsEarned += isHumanWinner ? 10 : 5;
  } else if (mode === 'Quick' && isHumanWinner) {
    breakdown.push({ id: 'mode', labelKey: 'xpChipQuick', amount: 15 });
    baseXp += 15;
    crownsEarned += 8;
  }

  if (activePerks.has('VETERAN_XP')) {
    breakdown.push({ id: 'veteran', labelKey: 'xpChipVeteran', amount: 25 });
    baseXp += 25;
  }

  const nextWinStreak = isHumanWinner ? (Number(progression.winStreak) || 0) + 1 : 0;
  const bestWinStreak = Math.max(Number(progression.bestWinStreak) || 0, nextWinStreak);
  let streakXpBonus = 0;

  if (isHumanWinner && nextWinStreak >= 2) {
    const rawStreakBonus = Math.min(120, (nextWinStreak - 1) * 30);
    streakXpBonus = activePerks.has('STREAK_BOOST')
      ? Math.round(rawStreakBonus * 1.15)
      : rawStreakBonus;
    breakdown.push({
      id: 'streak',
      labelKey: 'xpChipStreak',
      amount: streakXpBonus,
      params: { count: nextWinStreak },
    });
    baseXp += streakXpBonus;
    crownsEarned += Math.min(60, (nextWinStreak - 1) * 15);
  }

  const isFirstDailyWin = isHumanWinner && progression.lastDailyWinDate !== todayKey;
  if (isFirstDailyWin) {
    breakdown.push({ id: 'daily', labelKey: 'xpChipDailyFirstWin', amount: 75 });
    baseXp += 75;
    crownsEarned += 50;
  }

  if (isHumanWinner && activePerks.has('ROYAL_CROWNS')) {
    crownsEarned = Math.round(crownsEarned * 1.2);
  }

  return {
    totalXp: baseXp,
    breakdown,
    crownsEarned,
    isFirstDailyWin,
    nextWinStreak,
    bestWinStreak,
    lastDailyWinDate: isFirstDailyWin ? todayKey : progression.lastDailyWinDate ?? null,
    streakXpBonus,
  };
}

export function getXpProgress(progression: PlayerProgression): {
  xp: number;
  xpRequired: number;
  percent: number;
} {
  if (progression.level >= 35) {
    return { xp: progression.xpThisLevel, xpRequired: 0, percent: 100 };
  }
  const required = XP_CURVE[progression.level];
  return {
    xp: progression.xpThisLevel,
    xpRequired: required,
    percent: Math.min(100, Math.round((progression.xpThisLevel / required) * 100)),
  };
}

export function getMilestoneForLevel(level: number): CosmeticMilestone | null {
  return COSMETIC_MILESTONES.find((m) => m.level === level) ?? null;
}

export function getNextMilestoneAfterLevel(level: number): CosmeticMilestone | null {
  return COSMETIC_MILESTONES.find((m) => m.level > level) ?? null;
}

export function getNextRewardAfterLevel(level: number): NextLevelRewardSummary | null {
  const nextMilestone = getNextMilestoneAfterLevel(level);
  const nextPerk = LEVEL_PERKS.find((p) => p.level > level) ?? null;
  const nextRank = getNextRankAfterLevel(level);

  const candidates: NextLevelRewardSummary[] = [];
  if (nextPerk) {
    candidates.push({
      level: nextPerk.level,
      kind: 'PERK',
      glyph: nextPerk.glyph,
      name: nextPerk.title,
      nameEn: nextPerk.titleEn,
    });
  }
  if (nextMilestone) {
    candidates.push({
      level: nextMilestone.level,
      kind: 'COSMETIC',
      glyph: nextMilestone.glyph,
      name: nextMilestone.name,
      nameEn: nextMilestone.nameEn,
    });
  }
  if (nextRank) {
    candidates.push({
      level: nextRank.minLevel,
      kind: 'RANK',
      glyph: nextRank.glyph,
      name: nextRank.name,
      nameEn: nextRank.nameEn,
    });
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.level - b.level);
  return candidates[0];
}
