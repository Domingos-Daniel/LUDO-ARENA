import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  awardXp,
  createDefaultProgression,
  getXpProgress,
  normalizeProgression,
} from '../src/game/progression/PlayerProgression';
import {
  claimMissionReward,
  createDefaultDailyMissionsState,
  incrementMissionProgress,
  normalizeDailyMissionsState,
} from '../src/game/progression/DailyMissions';
import { AUDIO_MANIFEST, getAudioAssetPath } from '../src/game/audio/AudioManifest';

test('XP progression levels up with rollover and caps at level 35', () => {
  const start = createDefaultProgression();
  const { nextProgression, levelsGained } = awardXp(start, 150);
  assert.equal(levelsGained, 1);
  assert.equal(nextProgression.level, 2);
  assert.equal(nextProgression.totalXp, 150);
  assert.equal(nextProgression.xpThisLevel, 50);

  const info = getXpProgress(nextProgression);
  assert.equal(info.xpRequired, 300);
  assert.equal(info.percent, 17);

  const capped = awardXp({ ...createDefaultProgression(), level: 35, xpThisLevel: 0 }, 9999);
  assert.equal(capped.nextProgression.level, 35);
  assert.equal(capped.levelsGained, 0);
  assert.equal(getXpProgress(capped.nextProgression).percent, 100);
});

test('progression normalization keeps valid values and never trusts malformed data', () => {
  const normalized = normalizeProgression({ level: 999, totalXp: -5, xpThisLevel: 'nope' });
  assert.equal(normalized.level, 35);
  assert.equal(normalized.totalXp, 0);
  assert.equal(normalized.xpThisLevel, 0);
  assert.equal(normalizeProgression(null).level, 1);
});

test('daily missions are XP rewards, increment to target, and claim exactly once', () => {
  let state = createDefaultDailyMissionsState();
  assert.equal(state.missions.length, 3);
  assert.ok(state.missions.every((m) => m.rewardType === 'XP'));

  state = incrementMissionProgress(state, 'WIN_1', 5);
  const win = state.missions.find((m) => m.id === 'WIN_1')!;
  assert.equal(win.current, 1);

  const first = claimMissionReward(state, 'WIN_1');
  assert.deepEqual(first.reward, { type: 'XP', amount: 100 });
  assert.equal(first.nextState.missions.find((m) => m.id === 'WIN_1')!.claimed, true);

  const second = claimMissionReward(first.nextState, 'WIN_1');
  assert.equal(second.reward, null);
});

test('daily missions reset after 24h and old guardian-charge rewards migrate to XP', () => {
  const stale = createDefaultDailyMissionsState();
  stale.lastResetAt = Date.now() - 25 * 60 * 60 * 1000;
  const reset = normalizeDailyMissionsState(stale);
  assert.equal(reset.missions.every((m) => m.current === 0 && !m.claimed), true);

  const legacy = {
    ...createDefaultDailyMissionsState(),
    missions: [{ ...createDefaultDailyMissionsState().missions[2], rewardType: 'GUARDIAN_CHARGES', rewardAmount: 1 }],
  };
  const migrated = normalizeDailyMissionsState(legacy);
  assert.equal(migrated.missions[0].rewardType, 'XP');
  assert.equal(migrated.missions[0].rewardAmount, 75);
});

test('every audio manifest entry resolves to a real OGG/MP3 under public/assets/audio', () => {
  const root = path.resolve(process.cwd(), 'public', 'assets', 'audio');
  for (const [key, asset] of Object.entries(AUDIO_MANIFEST)) {
    assert.equal(getAudioAssetPath(key, 'ogg'), `./assets/audio/${asset.ogg}`);
    assert.equal(getAudioAssetPath(key, 'mp3'), `./assets/audio/${asset.mp3}`);
    for (const rel of [asset.ogg, asset.mp3]) {
      const file = path.join(root, rel);
      assert.ok(fs.existsSync(file), `missing audio ${rel}`);
      assert.ok(fs.statSync(file).size > 500, `audio ${rel} is still a stub`);
    }
  }
});
