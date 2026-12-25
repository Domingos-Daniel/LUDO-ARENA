import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPieceSettleTweenMs,
  getPoisonWobbleStepMs,
  getPortalTweenHalfDurationMs,
  getPostMoveSettleMs,
  getTerrainChainPauseMs,
  getTerrainEffectDelayMs,
} from '../src/game/core/diceTiming';
import { getStepHopDurationMs, sampleOniWalkStep } from '../src/game/board/guardians.config';
import { GameEngine } from '../src/game/core/GameEngine';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { getGuardianTerrainProfile } from '../src/game/modes/PowerTerrain';

test('getTerrainEffectDelayMs exceeds BoardScene tween/hop durations across speed multipliers', () => {
  for (const speed of [0.5, 1, 1.45, 2, 3]) {
    const boostDelay = getTerrainEffectDelayMs('BOOST', 2, speed, true, false);
    const twoHopsPlusSettle = 2 * getStepHopDurationMs(false, speed) + getPostMoveSettleMs(speed);
    assert.ok(
      boostDelay >= twoHopsPlusSettle,
      `BOOST delay (${boostDelay}) must cover 2 hops + settle (${twoHopsPlusSettle}) at ${speed}x`
    );

    const trapDelay = getTerrainEffectDelayMs('TRAP', -2, speed, true, false);
    assert.equal(trapDelay, boostDelay);

    const portalDelay = getTerrainEffectDelayMs('PORTAL', 0, speed, true, false);
    const portalVisualDuration = 2 * getPortalTweenHalfDurationMs(speed);
    assert.ok(
      portalDelay > portalVisualDuration,
      `PORTAL delay (${portalDelay}) must exceed warp tween (${portalVisualDuration}) at ${speed}x`
    );

    const poisonDelay = getTerrainEffectDelayMs('POISON', 0, speed, false, false);
    const poisonVisualDuration = 4 * getPoisonWobbleStepMs(speed);
    assert.ok(
      poisonDelay > poisonVisualDuration,
      `POISON delay (${poisonDelay}) must exceed 4-step wobble (${poisonVisualDuration}) at ${speed}x`
    );

    const shieldBlockedDelay = getTerrainEffectDelayMs('TRAP', 0, speed, false, true);
    const wallDelay = getTerrainEffectDelayMs('WALL', 0, speed, false, false);
    assert.equal(shieldBlockedDelay, wallDelay);
    assert.ok(shieldBlockedDelay >= 95);
  }

  assert.ok(getPieceSettleTweenMs(2) < getPieceSettleTweenMs(1));
  assert.ok(getPieceSettleTweenMs(3) >= 95);
});

test('sampleOniWalkStep amplifies landing squash cleanly on the final step segment', () => {
  const midStepPlant = sampleOniWalkStep(1, 0.87, false);
  const finalStepPlant = sampleOniWalkStep(1, 0.87, true);

  assert.ok(finalStepPlant.squashX > midStepPlant.squashX, 'Final footstep should widen squashX further');
  assert.ok(finalStepPlant.squashY < midStepPlant.squashY, 'Final footstep should compress squashY further');
  assert.ok(finalStepPlant.liftY <= 0);
  assert.equal(sampleOniWalkStep(0, 1.5, true).easedProgress, 1);
  assert.equal(sampleOniWalkStep(0, -0.5, false).easedProgress, 0);
});

test('GameEngine.hasPendingMovementTerrainAt identifies chained movement/fatality runes only', () => {
  const powerEngine = new GameEngine(getDefaultGameConfig('Power'));
  powerEngine.start();

  const markers = powerEngine.getActiveGuardianTerrainMarkers();
  assert.ok(markers.length > 0, 'Power mode should initialize active terrain markers');
  assert.equal(powerEngine.hasPendingMovementTerrainAt(-1), false);

  for (const marker of markers) {
    const owner = powerEngine.getState().players.find((p) => p.id === marker.ownerId);
    assert.ok(owner);
    const effect = getGuardianTerrainProfile(owner.pieceStyle, marker.runeIndex).effect;
    const expected =
      effect === 'BOOST' || effect === 'TRAP' || effect === 'PORTAL' || effect === 'FATALITY';
    assert.equal(
      powerEngine.hasPendingMovementTerrainAt(marker.cellIndex),
      expected,
      `Expected hasPendingMovementTerrainAt(${marker.cellIndex})=${expected} for effect ${effect}`
    );
  }

  const classicEngine = new GameEngine(getDefaultGameConfig('Classic'));
  classicEngine.start();
  assert.equal(classicEngine.hasPendingMovementTerrainAt(markers[0].cellIndex), false);

  powerEngine.destroy();
  classicEngine.destroy();
});

test('chained terrain runes add extra pause beat for readable combo presentation', () => {
  assert.equal(getTerrainChainPauseMs(0, 1), 0);
  assert.ok(getTerrainChainPauseMs(1, 1) >= 200);
  assert.ok(getTerrainChainPauseMs(2, 1) > getTerrainChainPauseMs(1, 1));
  const baseBoost = getTerrainEffectDelayMs('BOOST', 2, 1, true, false, 0);
  const chainedBoost = getTerrainEffectDelayMs('BOOST', 2, 1, true, false, 1);
  assert.ok(
    chainedBoost > baseBoost,
    `Expected chained BOOST delay (${chainedBoost}) to exceed base (${baseBoost})`
  );
});
