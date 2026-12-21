import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AnimationState,
  GUARDIAN_IDS,
  GUARDIAN_SPRITE_METRICS,
  computeNormalizedSpriteSize,
  getFatalityStageScale,
  getMobilePieceTargetHeightPx,
  getStepHopDurationMs,
  resolveFlipXForTarget,
} from '../src/game/board/guardians.config';

const ALL_STATES: AnimationState[] = [
  'idle',
  'offArena',
  'moveTile',
  'victoryCenter',
  'allyJubilee',
  'fatality',
];

test('computeNormalizedSpriteSize keeps uniform visible body height across all states for all guardians', () => {
  for (const gid of GUARDIAN_IDS) {
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    const targetH = metrics.targetHeightPx;

    for (const state of ALL_STATES) {
      const strip = metrics.strips[state];
      const maxWidthRatio = state === 'fatality' ? 2.15 : 1.9;
      const result = computeNormalizedSpriteSize(strip, targetH, maxWidthRatio);
      const renderedContentH = strip.contentHeight * result.scale;
      const renderedContentW = strip.contentWidth * result.scale;

      // Height must match target closely unless capped by maxWidthRatio for wide wings/effects
      if (renderedContentW < targetH * maxWidthRatio - 0.5) {
        assert.ok(
          Math.abs(renderedContentH - targetH) < 0.25,
          `${gid}.${state}: rendered content height ${renderedContentH} !== target ${targetH}`
        );
      } else {
        assert.ok(
          renderedContentH <= targetH + 0.25,
          `${gid}.${state}: rendered content height ${renderedContentH} exceeded target ${targetH}`
        );
      }

      // Feet must remain anchored near bottom pedestal across every strip
      assert.ok(
        result.originY >= 0.9 && result.originY <= 0.98,
        `${gid}.${state}: foot originY ${result.originY} out of grounded range`
      );
      assert.ok(result.displayWidth > 0 && result.displayHeight > 0);
    }
  }
});

test('mobile piece height stays cell-sized and gives a small legibility correction to Phoenix, Golem, and Oni', () => {
  const cellSize = 48;
  const scarab = getMobilePieceTargetHeightPx('chrono-scarab', 'track', cellSize);
  const phoenix = getMobilePieceTargetHeightPx('solar-phoenix', 'track', cellSize);
  const oni = getMobilePieceTargetHeightPx('shadow-oni', 'track', cellSize);
  const golem = getMobilePieceTargetHeightPx('astral-golem', 'track', cellSize);

  assert.ok(scarab < GUARDIAN_SPRITE_METRICS['chrono-scarab'].targetHeightPx, 'common guardians stay below desktop sizing');
  assert.ok(phoenix > scarab && oni > scarab && golem > scarab, 'lighter silhouettes receive modest extra prominence');
  assert.equal(phoenix, 64);
  assert.equal(golem, 64);
  assert.equal(oni, 62);
  assert.equal(getMobilePieceTargetHeightPx('solar-phoenix', 'center', cellSize), 58, 'center target avoids shrinking twice before the alcove position scale is applied');
  assert.ok(getMobilePieceTargetHeightPx('solar-phoenix', 'yard', cellSize) > getMobilePieceTargetHeightPx('chrono-scarab', 'yard', cellSize));
  for (const stackScale of [0.6, 0.52, 0.48]) {
    assert.ok(phoenix * stackScale < cellSize, `three and four piece stacks stay below one tile in height at scale ${stackScale}`);
  }
});

test('shadow-oni fatality never shrinks relative to idle when normalized', () => {
  const oni = GUARDIAN_SPRITE_METRICS['shadow-oni'];
  const idleNorm = computeNormalizedSpriteSize(oni.strips.idle, oni.targetHeightPx, 1.9);
  const fatNorm = computeNormalizedSpriteSize(oni.strips.fatality, oni.targetHeightPx, 2.15);

  const idleBodyH = oni.strips.idle.contentHeight * idleNorm.scale;
  const fatBodyH = oni.strips.fatality.contentHeight * fatNorm.scale;

  assert.ok(Math.abs(idleBodyH - fatBodyH) < 0.5);
});

test('resolveFlipXForTarget flips accurately against defaultFacing and keeps facing on vertical moves', () => {
  // Moving right with right-facing art => no flip
  assert.equal(resolveFlipXForTarget('right', 100, 148, true), false);
  // Moving left with right-facing art => flip
  assert.equal(resolveFlipXForTarget('right', 148, 100, false), true);
  // Pure vertical step (|dx| <= epsilon) => preserve current facing
  assert.equal(resolveFlipXForTarget('right', 100, 101, true), true);
  assert.equal(resolveFlipXForTarget('right', 100, 99, false), false);
  // Left-facing art behaves inversely
  assert.equal(resolveFlipXForTarget('left', 100, 148, false), true);
  assert.equal(resolveFlipXForTarget('left', 148, 100, true), false);
});

test('getStepHopDurationMs stays in 190-240ms at 1x and scales cleanly at 2x', () => {
  const step1x = getStepHopDurationMs(false, 1);
  const step2x = getStepHopDurationMs(false, 2);
  const exit1x = getStepHopDurationMs(true, 1);

  assert.ok(step1x >= 190 && step1x <= 240, `Expected 190..240ms at 1x, got ${step1x}`);
  assert.equal(step2x, Math.round(step1x / 2));
  assert.ok(exit1x > step1x, 'Base exit hop should feel slightly weightier than normal tile hop');
});

test('getFatalityStageScale elevates full-mode combatants into 1.35x-1.55x range', () => {
  const full = getFatalityStageScale(false);
  const reduced = getFatalityStageScale(true);

  assert.ok(full >= 1.35 && full <= 1.55, `Expected 1.35..1.55, got ${full}`);
  assert.ok(reduced > 1.0 && reduced < full);
});
