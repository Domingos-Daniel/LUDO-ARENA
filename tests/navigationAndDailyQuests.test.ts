import test from 'node:test';
import assert from 'node:assert/strict';
import { NavigationService } from '../src/services/NavigationService';
import {
  claimMissionReward,
  createDefaultDailyMissionsState,
  incrementMissionProgress,
  normalizeDailyMissionsState,
} from '../src/game/progression/DailyMissions';

test('NavigationService steps back through history and falls back to MAIN_MENU safely', () => {
  const nav = NavigationService.getInstance();
  const seen: string[] = [];
  const unsubscribe = nav.subscribe((screen) => seen.push(screen));

  while (nav.goBack('MAIN_MENU')) {
    // drain stack
  }
  seen.length = 0;

  nav.navigate('PROFILE');
  nav.navigate('COLLECTION', { initialTab: 'emblems' });
  assert.equal(nav.getCurrentScreen(), 'COLLECTION');

  assert.equal(nav.handlePopState(), true);
  assert.equal(nav.getCurrentScreen(), 'PROFILE');

  assert.equal(nav.handlePopState(), true);
  assert.equal(nav.getCurrentScreen(), 'MAIN_MENU');

  assert.equal(nav.goBack('MAIN_MENU'), false);
  assert.deepEqual(seen, ['PROFILE', 'COLLECTION', 'PROFILE', 'MAIN_MENU']);

  unsubscribe();
});

test('DailyMissions resets at midnight rollover even when less than 24h have elapsed', () => {
  const stale = createDefaultDailyMissionsState();
  stale.lastResetAt = Date.now() - 2 * 60 * 60 * 1000;
  stale.missions = stale.missions.map((m) => ({
    ...m,
    current: m.target,
    claimed: true,
    expiresAt: Date.now() - 1000,
  }));

  const normalized = normalizeDailyMissionsState(stale);
  assert.equal(normalized.totalClaimedToday, 0);
  assert.ok(normalized.missions.every((m) => m.current === 0 && !m.claimed));
});

test('DailyMissions tracks all three quests cleanly and prevents double claiming', () => {
  let state = createDefaultDailyMissionsState();
  state = incrementMissionProgress(state, 'CAPTURE_2', 1);
  state = incrementMissionProgress(state, 'CAPTURE_2', 1);
  state = incrementMissionProgress(state, 'FATALITY_1', 1);
  state = incrementMissionProgress(state, 'WIN_1', 1);

  assert.ok(state.missions.every((m) => m.current === m.target && !m.claimed));

  const c1 = claimMissionReward(state, 'CAPTURE_2');
  assert.deepEqual(c1.reward, { type: 'XP', amount: 50 });
  const c2 = claimMissionReward(c1.nextState, 'CAPTURE_2');
  assert.equal(c2.reward, null);

  const f1 = claimMissionReward(c1.nextState, 'FATALITY_1');
  assert.deepEqual(f1.reward, { type: 'XP', amount: 75 });

  const w1 = claimMissionReward(f1.nextState, 'WIN_1');
  assert.deepEqual(w1.reward, { type: 'XP', amount: 100 });
  assert.equal(w1.nextState.totalClaimedToday, 225);
});
