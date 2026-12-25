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
  milestones: Set<number>; // Levels at which cosmetics unlock
}

export const XP_CURVE = [
  0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500, 6600, 7800, 9100, 10500,
  12000, 13600, 15300, 17100, 19000, 21000, 23100, 25300, 27600, 30000, 32500, 35100,
  37800, 40600, 43500, 46500, 49600, 52800, 56100, 59500,
]; // 35 levels max

export function createDefaultProgression(): PlayerProgression {
  return {
    version: 1,
    level: 1,
    totalXp: 0,
    xpThisLevel: 0,
    milestones: new Set([5, 10, 15, 20, 25, 30, 35]),
  };
}

export function normalizeProgression(raw: unknown): PlayerProgression {
  if (!raw || typeof raw !== 'object') return createDefaultProgression();
  const obj = raw as Partial<PlayerProgression>;

  const level = Math.max(1, Math.min(35, Number(obj.level) || 1));
  const totalXp = Math.max(0, Number(obj.totalXp) || 0);
  const xpThisLevel = Math.max(0, Number(obj.xpThisLevel) || 0);

  return {
    version: 1,
    level,
    totalXp,
    xpThisLevel,
    milestones: new Set([5, 10, 15, 20, 25, 30, 35]),
  };
}

export function awardXp(progression: PlayerProgression, xpAmount: number): {
  nextProgression: PlayerProgression;
  levelsGained: number;
  milestoneUnlocked: number | null;
} {
  if (progression.level >= 35) {
    return { nextProgression: progression, levelsGained: 0, milestoneUnlocked: null };
  }

  let nextXpThisLevel = progression.xpThisLevel + xpAmount;
  let nextLevel = progression.level;
  let levelsGained = 0;
  let nextTotalXp = progression.totalXp + xpAmount;
  let milestoneUnlocked: number | null = null;

  while (nextLevel < 35 && nextXpThisLevel >= XP_CURVE[nextLevel]) {
    nextXpThisLevel -= XP_CURVE[nextLevel];
    nextLevel++;
    levelsGained++;

    if (progression.milestones.has(nextLevel)) {
      milestoneUnlocked = nextLevel;
    }
  }

  return {
    nextProgression: {
      version: 1,
      level: nextLevel,
      totalXp: nextTotalXp,
      xpThisLevel: nextXpThisLevel,
      milestones: progression.milestones,
    },
    levelsGained,
    milestoneUnlocked,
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
