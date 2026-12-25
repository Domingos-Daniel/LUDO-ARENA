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
    milestones: new Set([3, 5, 8, 10, 15, 18, 20, 25, 30, 35]),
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
    milestones: new Set([3, 5, 8, 10, 15, 18, 20, 25, 30, 35]),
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

export interface CosmeticMilestone {
  level: number;
  name: string;
  nameEn: string;
  glyph: string;
}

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

export function getMilestoneForLevel(level: number): CosmeticMilestone | null {
  return COSMETIC_MILESTONES.find((m) => m.level === level) ?? null;
}

export function getNextMilestoneAfterLevel(level: number): CosmeticMilestone | null {
  return COSMETIC_MILESTONES.find((m) => m.level > level) ?? null;
}

