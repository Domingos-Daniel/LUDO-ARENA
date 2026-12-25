import type { GuardianTerrainEffect } from '../modes/PowerTerrain';

export interface CollectionItem {
  id: string;
  type: 'guardian' | 'achievement' | 'cosmetic' | 'trophy';
  unlockedAt: number | null;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'MYTHIC';
  metadata?: Record<string, any>;
}

export interface PlayerCollection {
  version: number;
  guardians: CollectionItem[]; // Unlocked via mastery
  achievements: CollectionItem[]; // From Achievements.ts
  cosmetics: CollectionItem[]; // Unlocked via level milestones
  trophies: CollectionItem[]; // Tournament wins, streaks
}

export interface TrophyDefinition {
  id: string;
  glyph: string;
  namePt: string;
  nameEn: string;
  goalPt: string;
  goalEn: string;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'MYTHIC';
}

export const MODE_TROPHIES_CATALOG: TrophyDefinition[] = [
  {
    id: 'TROPHY_CUP',
    glyph: '🏆',
    namePt: 'Copa dos Reinos',
    nameEn: 'Realms Cup',
    goalPt: 'Vença o Torneio',
    goalEn: 'Win the Tournament',
    rarity: 'MYTHIC',
  },
  {
    id: 'TROPHY_CLASSIC',
    glyph: '👑',
    namePt: 'Coroa Clássica',
    nameEn: 'Classic Crown',
    goalPt: 'Alcance 5 vitórias',
    goalEn: 'Reach 5 wins',
    rarity: 'RARE',
  },
  {
    id: 'TROPHY_QUICK',
    glyph: '⚡',
    namePt: 'Taça Relâmpago',
    nameEn: 'Flash Cup',
    goalPt: 'Vença no modo Rápido',
    goalEn: 'Win in Quick mode',
    rarity: 'COMMON',
  },
  {
    id: 'TROPHY_POWER',
    glyph: '✦',
    namePt: 'Cálice Arcano',
    nameEn: 'Arcane Chalice',
    goalPt: 'Vença no modo Poderes',
    goalEn: 'Win in Powers mode',
    rarity: 'EPIC',
  },
  {
    id: 'TROPHY_BLITZ',
    glyph: '⏱',
    namePt: 'Troféu Crono',
    nameEn: 'Chrono Trophy',
    goalPt: 'Vença no modo Blitz',
    goalEn: 'Win in Blitz mode',
    rarity: 'EPIC',
  },
  {
    id: 'TROPHY_COLLECTOR',
    glyph: '💎',
    namePt: 'Grão-Colecionador',
    nameEn: 'Grand Collector',
    goalPt: 'Jogue com os 6 Guardiões',
    goalEn: 'Play all 6 Guardians',
    rarity: 'MYTHIC',
  },
];

export interface RuneCodexEntry {
  effect: GuardianTerrainEffect;
  glyph: string;
  accent: string;
  namePt: string;
  nameEn: string;
  descPt: string;
  descEn: string;
}

export const POWER_RUNES_CATALOG: RuneCodexEntry[] = [
  {
    effect: 'BOOST',
    glyph: '⏩',
    accent: '#f59e0b',
    namePt: 'Impulso',
    nameEn: 'Boost',
    descPt: 'Avança +2 casas extras',
    descEn: 'Advance +2 extra tiles',
  },
  {
    effect: 'SHIELD',
    glyph: '🛡',
    accent: '#38bdf8',
    namePt: 'Escudo',
    nameEn: 'Shield',
    descPt: 'Absorve 1 golpe hostil',
    descEn: 'Absorbs 1 hostile hit',
  },
  {
    effect: 'PORTAL',
    glyph: '🌀',
    accent: '#a855f7',
    namePt: 'Portal',
    nameEn: 'Portal',
    descPt: 'Teleporta para o próximo portal',
    descEn: 'Teleports to the next portal',
  },
  {
    effect: 'WALL',
    glyph: '🧱',
    accent: '#d97706',
    namePt: 'Muralha',
    nameEn: 'Wall',
    descPt: 'Bloqueia passagens rivais',
    descEn: 'Blocks rival passages',
  },
  {
    effect: 'TRAP',
    glyph: '⚠',
    accent: '#fb923c',
    namePt: 'Armadilha',
    nameEn: 'Trap',
    descPt: 'Empurra a peça 2 casas atrás',
    descEn: 'Pushes pawn 2 tiles back',
  },
  {
    effect: 'POISON',
    glyph: '☠',
    accent: '#4ade80',
    namePt: 'Veneno',
    nameEn: 'Poison',
    descPt: 'Aplica penalidade ácida',
    descEn: 'Applies acidic penalty',
  },
  {
    effect: 'KILL_TRAP',
    glyph: '⚔',
    accent: '#f43f5e',
    namePt: 'Lâmina',
    nameEn: 'Kill Trap',
    descPt: 'Ameaça mortal ao tocar',
    descEn: 'Lethal hazard on contact',
  },
  {
    effect: 'FATALITY',
    glyph: '💀',
    accent: '#ef4444',
    namePt: 'Fatalidade',
    nameEn: 'Fatality',
    descPt: 'Executa golpe supremo',
    descEn: 'Triggers ultimate strike',
  },
];

export function createDefaultCollection(): PlayerCollection {
  return {
    version: 2,
    guardians: [],
    achievements: [],
    cosmetics: [],
    trophies: [],
  };
}

export function addToCollection(
  collection: PlayerCollection,
  item: CollectionItem
): PlayerCollection {
  const list = collection[item.type as keyof Omit<PlayerCollection, 'version'>];
  if (!list) return collection;

  if (list.find((i) => i.id === item.id && i.unlockedAt)) {
    return collection; // Already unlocked
  }

  return {
    ...collection,
    [item.type]: [
      ...list.filter((i) => i.id !== item.id),
      { ...item, unlockedAt: item.unlockedAt || Date.now() },
    ],
  };
}

export function getCollectionStats(collection: PlayerCollection) {
  return {
    totalGuardians: collection.guardians.length,
    unlockedGuardians: collection.guardians.filter((g) => g.unlockedAt).length,
    totalAchievements: collection.achievements.length,
    unlockedAchievements: collection.achievements.filter((a) => a.unlockedAt).length,
    totalCosmetics: collection.cosmetics.length,
    unlockedCosmetics: collection.cosmetics.filter((c) => c.unlockedAt).length,
    trophies: collection.trophies.filter((t) => t.unlockedAt).length,
  };
}
