import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  awardXp,
  calculateMatchRewards,
  createDefaultProgression,
  getCrownsBonusForLevel,
  getNextRewardAfterLevel,
  getRankForLevel,
  normalizeProgression,
} from '../src/game/progression/PlayerProgression';

test('multi-level awardXp reports all rank-ups, perks, cosmetics, and level-up Coroas', () => {
  const start = createDefaultProgression();
  // Level 1->2 needs 100 XP (unlocks STREAK_BOOST perk)
  // Level 2->3 needs 300 XP (unlocks GLADIATOR rank + First Spark cosmetic)
  const res = awardXp(start, 450);

  assert.equal(res.levelsGained, 2);
  assert.equal(res.nextProgression.level, 3);
  assert.equal(res.nextProgression.xpThisLevel, 50);
  assert.deepEqual(res.milestonesUnlocked, [3]);
  assert.equal(res.milestoneUnlocked, 3);
  assert.deepEqual(
    res.perksUnlocked.map((p) => p.id),
    ['STREAK_BOOST']
  );
  assert.deepEqual(
    res.rankUps.map((r) => r.id),
    ['GLADIATOR']
  );

  const expectedCrowns = getCrownsBonusForLevel(2) + getCrownsBonusForLevel(3);
  assert.equal(res.crownsAwarded, expectedCrowns);
  assert.equal(res.nextProgression.crowns, expectedCrowns);
});

test('normalizeProgression round-trips new reward fields safely across JSON serialization', () => {
  const raw = {
    ...createDefaultProgression(),
    level: 7,
    totalXp: 2400,
    xpThisLevel: 120,
    crowns: 540,
    winStreak: 3,
    bestWinStreak: 5,
    lastDailyWinDate: '2026-12-27',
  };
  const persisted = JSON.parse(JSON.stringify(raw));
  const restored = normalizeProgression(persisted);

  assert.equal(restored.crowns, 540);
  assert.equal(restored.winStreak, 3);
  assert.equal(restored.bestWinStreak, 5);
  assert.equal(restored.lastDailyWinDate, '2026-12-27');
  assert.ok(restored.milestones instanceof Set);
  assert.ok(restored.milestones.has(10));

  const bad = normalizeProgression({
    crowns: -50,
    winStreak: 'bad',
    bestWinStreak: -2,
    lastDailyWinDate: 'invalid',
  });
  assert.equal(bad.crowns, 0);
  assert.equal(bad.winStreak, 0);
  assert.equal(bad.bestWinStreak, 0);
  assert.equal(bad.lastDailyWinDate, null);
});

test('calculateMatchRewards applies daily first-win, streak, mode, and level perk multipliers', () => {
  const base = {
    ...createDefaultProgression(),
    level: 12,
    winStreak: 1,
    bestWinStreak: 2,
    lastDailyWinDate: '2026-12-26',
  };

  const win = calculateMatchRewards({
    progression: base,
    isHumanWinner: true,
    humanRank: 1,
    captures: 2,
    mode: 'Power',
    todayKey: '2026-12-27',
  });

  // Win 150 + Captures 2*15 (Nv4 perk) + Power 35 + Veteran 25 (Nv6 perk)
  // + Streak x2: round(30 * 1.15) = 35 (Nv2 perk) + First daily win 75 = 350 XP
  assert.equal(win.totalXp, 350);
  assert.equal(win.isFirstDailyWin, true);
  assert.equal(win.nextWinStreak, 2);
  assert.equal(win.bestWinStreak, 2);
  assert.equal(win.lastDailyWinDate, '2026-12-27');
  // Base crowns: 45 + 10 (2 caps) + 15 (Power) + 15 (streak x2) + 50 (daily) = 135 * 1.2 (Nv12) = 162
  assert.equal(win.crownsEarned, 162);

  // Second win same day should NOT grant daily first-win bonus again
  const secondWin = calculateMatchRewards({
    progression: {
      ...base,
      winStreak: win.nextWinStreak,
      lastDailyWinDate: win.lastDailyWinDate,
    },
    isHumanWinner: true,
    humanRank: 1,
    captures: 0,
    mode: 'Classic',
    todayKey: '2026-12-27',
  });
  assert.equal(secondWin.isFirstDailyWin, false);
  assert.equal(secondWin.nextWinStreak, 3);
  assert.equal(secondWin.bestWinStreak, 3);

  // Loss resets current winStreak to 0 while preserving bestWinStreak
  const loss = calculateMatchRewards({
    progression: {
      ...base,
      winStreak: 4,
      bestWinStreak: 6,
      lastDailyWinDate: '2026-12-27',
    },
    isHumanWinner: false,
    humanRank: 3,
    captures: 1,
    mode: 'Tournament',
    todayKey: '2026-12-27',
  });
  assert.equal(loss.nextWinStreak, 0);
  assert.equal(loss.bestWinStreak, 6);
  assert.ok(loss.breakdown.some((b) => b.id === 'mode' && b.labelKey === 'xpChipTournament'));
});

test('ranks and next-reward lookups always target the nearest meaningful unlock', () => {
  assert.equal(getRankForLevel(1).id, 'RECRUIT');
  assert.equal(getRankForLevel(2).id, 'RECRUIT');
  assert.equal(getRankForLevel(3).id, 'GLADIATOR');
  assert.equal(getRankForLevel(35).id, 'LEGEND');

  assert.equal(getNextRewardAfterLevel(1)?.level, 2);
  assert.equal(getNextRewardAfterLevel(1)?.kind, 'PERK');
  assert.equal(getNextRewardAfterLevel(2)?.level, 3);
  assert.equal(getNextRewardAfterLevel(3)?.level, 4);
  assert.equal(getNextRewardAfterLevel(3)?.kind, 'PERK');
  assert.equal(getNextRewardAfterLevel(35), null);
});

test('new reward and level-up keys exist in both pt-BR and en-US dictionaries', () => {
  const i18n = fs.readFileSync(path.resolve('src/services/I18nService.ts'), 'utf8');
  const keys = [
    'xpChipWin',
    'xpChipPodium',
    'xpChipPlayed',
    'xpChipCaptures',
    'xpChipTournament',
    'xpChipPower',
    'xpChipBlitz',
    'xpChipQuick',
    'xpChipVeteran',
    'xpChipStreak',
    'xpChipDailyFirstWin',
    'resultsCrownsGain',
    'resultsStreakBadge',
    'resultsFirstDailyWin',
    'levelUpMultiTitle',
    'levelUpCrownsLabel',
    'levelUpCrownsValue',
    'levelUpRankUnlocked',
    'levelUpPerkUnlocked',
    'levelUpNextReward',
    'levelUpViewCollection',
  ];
  for (const key of keys) {
    const matches = i18n.match(new RegExp(`\\b${key}:`, 'g')) ?? [];
    assert.ok(matches.length >= 2, `Expected key "${key}" in both pt-BR and en-US`);
  }
});
