import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS_CATALOG,
  GENERAL_ACHIEVEMENTS,
  GUARDIAN_ACHIEVEMENTS,
  applyModeWinCounter,
  createDefaultAchievementsState,
  equipAchievementBadge,
  evaluateAchievements,
  getAchievementDefinition,
  getGuardianAchievements,
  normalizeAchievementsState,
} from '../src/game/progression/Achievements';

test('Achievements catalog has 14 general + 18 Guardian emblems with unique IDs and valid SVG icons', () => {
  const seen = new Set<string>();
  const validGuardians = ['SCARAB', 'LEVIATHAN', 'PHOENIX', 'ONI', 'GOLEM', 'WYRM'] as const;
  assert.equal(GENERAL_ACHIEVEMENTS.length, 14);
  assert.equal(GUARDIAN_ACHIEVEMENTS.length, 18);
  assert.equal(ACHIEVEMENTS_CATALOG.length, 32);

  for (const def of ACHIEVEMENTS_CATALOG) {
    assert.equal(seen.has(def.id), false, `Duplicate achievement id ${def.id}`);
    seen.add(def.id);
    assert.ok(def.target >= 1);
    assert.ok(def.iconSvg.includes('<svg'));
    assert.ok(def.accentColor.startsWith('#'));
    assert.ok(validGuardians.includes(def.guardianStyle as any));
  }

  for (const g of validGuardians) {
    assert.equal(getGuardianAchievements(g).length, 3, `${g} must have exactly 3 exclusive emblems`);
  }
});

test('evaluateAchievements unlocks milestones progressively and preserves idempotency', () => {
  const initial = createDefaultAchievementsState();
  const res1 = evaluateAchievements(
    initial,
    {
      gamesPlayed: 1,
      gamesWon: 1,
      captures: 4,
      piecesFinished: 4,
      sixesRolled: 3,
    },
    { PHOENIX: { gamesPlayed: 1, wins: 1, captures: 4 } },
    1000
  );

  assert.deepEqual(
    res1.newlyUnlocked.map((a) => a.id),
    ['FIRST_MATCH', 'FIRST_VICTORY', 'PHOENIX_ADEPT']
  );
  assert.equal(res1.nextState.unlocked.FIRST_MATCH, 1000);
  assert.equal(res1.nextState.unlocked.FIRST_VICTORY, 1000);
  assert.equal(res1.nextState.unlocked.PHOENIX_ADEPT, 1000);
  assert.equal(res1.nextState.unlocked.TEN_WINS, undefined);

  // Re-evaluating with same stats must not re-unlock or overwrite unlock timestamps
  const res2 = evaluateAchievements(
    res1.nextState,
    {
      gamesPlayed: 1,
      gamesWon: 1,
      captures: 4,
      piecesFinished: 4,
      sixesRolled: 3,
    },
    { PHOENIX: { gamesPlayed: 1, wins: 1, captures: 4 } },
    2000
  );
  assert.equal(res2.newlyUnlocked.length, 0);
  assert.equal(res2.nextState.unlocked.FIRST_MATCH, 1000);
});

test('evaluateAchievements unlocks mode wins, revenge, quick win, and all 6 Guardian trios', () => {
  const base = createDefaultAchievementsState();
  base.counters = applyModeWinCounter(base.counters, 'Power', true);
  base.counters = applyModeWinCounter(base.counters, 'Blitz', true);
  base.counters = applyModeWinCounter(base.counters, 'Quick', true);
  base.counters.revengeKills = 1;
  base.counters.tournamentChampionships = 1;

  const { newlyUnlocked, evaluated } = evaluateAchievements(
    base,
    {
      gamesPlayed: 24,
      gamesWon: 18,
      captures: 90,
      piecesFinished: 36,
      sixesRolled: 40,
    },
    {
      SCARAB: { gamesPlayed: 4, wins: 3, captures: 15 },
      LEVIATHAN: { gamesPlayed: 4, wins: 3, captures: 15 },
      PHOENIX: { gamesPlayed: 4, wins: 3, captures: 15 },
      ONI: { gamesPlayed: 4, wins: 3, captures: 15 },
      GOLEM: { gamesPlayed: 4, wins: 3, captures: 15 },
      WYRM: { gamesPlayed: 4, wins: 3, captures: 15 },
    },
    5000
  );

  assert.equal(newlyUnlocked.length, ACHIEVEMENTS_CATALOG.length);
  assert.ok(evaluated.every((e) => e.unlocked && e.percent === 100));
});

test('equipAchievementBadge refuses locked badges and equips/unequips unlocked badges cleanly', () => {
  const base = createDefaultAchievementsState();
  const lockedAttempt = equipAchievementBadge(base, 'FIRST_VICTORY');
  assert.equal(lockedAttempt.equipped, false);
  assert.equal(lockedAttempt.nextState.equippedBadgeId, null);

  const { nextState } = evaluateAchievements(
    base,
    { gamesPlayed: 1, gamesWon: 1, captures: 0, piecesFinished: 4, sixesRolled: 1 },
    {},
    777
  );

  const equipOk = equipAchievementBadge(nextState, 'FIRST_VICTORY');
  assert.equal(equipOk.equipped, true);
  assert.equal(equipOk.nextState.equippedBadgeId, 'FIRST_VICTORY');

  const unequipOk = equipAchievementBadge(equipOk.nextState, null);
  assert.equal(unequipOk.equipped, true);
  assert.equal(unequipOk.nextState.equippedBadgeId, null);
});

test('normalizeAchievementsState strips invalid or locked equippedBadgeId safely', () => {
  const normalized = normalizeAchievementsState({
    version: 99,
    unlocked: { FIRST_MATCH: 1234, FAKE_BADGE: 555 },
    equippedBadgeId: 'TEN_WINS', // locked -> must be cleared!
    counters: { revengeKills: -2, powerWins: 2 },
  });

  assert.equal(normalized.unlocked.FIRST_MATCH, 1234);
  assert.equal(normalized.equippedBadgeId, null);
  assert.equal(normalized.counters.revengeKills, 0);
  assert.equal(normalized.counters.powerWins, 2);
  assert.ok(getAchievementDefinition('REVENGE_PAYBACK'));
  assert.ok(getAchievementDefinition('QUICK_SPRINTER'));
  assert.ok(getAchievementDefinition('PHOENIX_LEGEND'));
});
