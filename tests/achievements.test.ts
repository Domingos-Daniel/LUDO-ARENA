import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS_CATALOG,
  applyModeWinCounter,
  createDefaultAchievementsState,
  equipAchievementBadge,
  evaluateAchievements,
  getAchievementDefinition,
  normalizeAchievementsState,
} from '../src/game/progression/Achievements';

test('Achievements catalog has unique IDs, valid SVG icons, Guardian portraits, and positive targets', () => {
  const seen = new Set<string>();
  const validGuardians = new Set(['SCARAB', 'LEVIATHAN', 'PHOENIX', 'ONI', 'GOLEM', 'WYRM']);
  const usedGuardians = new Set<string>();
  assert.equal(ACHIEVEMENTS_CATALOG.length, 12);
  for (const def of ACHIEVEMENTS_CATALOG) {
    assert.equal(seen.has(def.id), false, `Duplicate achievement id ${def.id}`);
    seen.add(def.id);
    assert.ok(def.target >= 1);
    assert.ok(def.iconSvg.includes('<svg'));
    assert.ok(def.accentColor.startsWith('#'));
    assert.ok(validGuardians.has(def.guardianStyle), `Invalid guardianStyle ${def.guardianStyle} on ${def.id}`);
    usedGuardians.add(def.guardianStyle);
  }
  assert.equal(usedGuardians.size, 6, 'All 6 Guardians should be represented across achievement badges');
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
    ['FIRST_MATCH', 'FIRST_VICTORY']
  );
  assert.equal(res1.nextState.unlocked.FIRST_MATCH, 1000);
  assert.equal(res1.nextState.unlocked.FIRST_VICTORY, 1000);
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

test('evaluateAchievements unlocks mode wins, revenge, and multi-guardian mastery', () => {
  const base = createDefaultAchievementsState();
  base.counters = applyModeWinCounter(base.counters, 'Power', true);
  base.counters = applyModeWinCounter(base.counters, 'Blitz', true);
  base.counters.revengeKills = 1;
  base.counters.tournamentChampionships = 1;

  const { newlyUnlocked, evaluated } = evaluateAchievements(
    base,
    {
      gamesPlayed: 12,
      gamesWon: 10,
      captures: 52,
      piecesFinished: 24,
      sixesRolled: 30,
    },
    {
      PHOENIX: { gamesPlayed: 4, wins: 3, captures: 18 },
      SCARAB: { gamesPlayed: 5, wins: 4, captures: 20 },
      ONI: { gamesPlayed: 3, wins: 3, captures: 14 },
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
});
