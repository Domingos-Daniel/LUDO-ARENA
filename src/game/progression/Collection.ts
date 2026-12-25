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

export function createDefaultCollection(): PlayerCollection {
  return {
    version: 1,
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
