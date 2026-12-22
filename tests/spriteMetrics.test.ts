import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AnimationState,
  GUARDIAN_IDS,
  GUARDIAN_SHOWCASE_POSES,
  GUARDIAN_SPRITE_METRICS,
  computeNormalizedSpriteSize,
  getFatalityStageScale,
  getMobilePieceTargetHeightPx,
  getStepHopDurationMs,
  resolveFlipXForTarget,
  sampleOniWalkStep,
} from '../src/game/board/guardians.config';
import { getCreatureHeroPath } from '../src/game/board/PieceCatalog';
import { sampleShowcaseFlourish } from '../src/ui/components/GuardianShowcaseCanvas';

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

test('GUARDIAN_SHOWCASE_POSES uses consistent footOriginY and valid frames in each atlas JSON', () => {
  for (const gid of GUARDIAN_IDS) {
    const pose = GUARDIAN_SHOWCASE_POSES[gid];
    assert.equal(pose.footOriginY, 0.958);
    const atlasJsonPath = path.join(process.cwd(), 'public', 'assets', 'sprites', 'guardians', `${gid}-atlas.json`);
    const atlasData = JSON.parse(fs.readFileSync(atlasJsonPath, 'utf-8')) as { frames: Record<string, unknown> };
    assert.ok(atlasData.frames[pose.idleFrame], `Missing ${pose.idleFrame} in ${gid}-atlas.json`);
    assert.ok(atlasData.frames[pose.highlightFrame], `Missing ${pose.highlightFrame} in ${gid}-atlas.json`);
    assert.ok(
      getCreatureHeroPath(gid).endsWith(`${gid}_idle.png`),
      `Expected clean atlas-matched idle thumbnail for ${gid}`
    );
  }
});

test('sampleShowcaseFlourish swaps frames cleanly at jump peak with squash and brief flash (zero overlap)', () => {
  const crouch = sampleShowcaseFlourish(0.16, 1.35);
  assert.equal(crouch.pose, 'idle');
  assert.ok(crouch.scaleX > 1 && crouch.scaleY < 1, 'anticipation crouch squashes horizontally');

  const justBeforePeak = sampleShowcaseFlourish(0.33 * 1.35, 1.35);
  assert.equal(justBeforePeak.pose, 'idle');
  assert.ok(justBeforePeak.liftNorm < -0.1, 'rises near jump apex before switching');

  const atPeak = sampleShowcaseFlourish(0.35 * 1.35, 1.35);
  assert.equal(atPeak.pose, 'highlight');
  assert.ok(atPeak.flashAlpha > 0.5, 'short bright glow fires at jump-peak frame swap');

  const landing = sampleShowcaseFlourish(0.55 * 1.35, 1.35);
  assert.equal(landing.pose, 'highlight');
  assert.ok(landing.scaleX > 1 && landing.scaleY < 1, 'landing applies squash');

  const settled = sampleShowcaseFlourish(1.4, 1.35);
  assert.equal(settled.pose, 'idle');
  assert.equal(settled.scaleX, 1);
  assert.equal(settled.scaleY, 1);
  assert.equal(settled.flashAlpha, 0);
});

test('sampleOniWalkStep locks Shadow Oni walk frames step by step with grounded footfalls', () => {
  const s0a = sampleOniWalkStep(0, 0.2);
  const s0b = sampleOniWalkStep(0, 0.7);
  const s1a = sampleOniWalkStep(1, 0.2);
  const s1b = sampleOniWalkStep(1, 0.7);
  const plant = sampleOniWalkStep(0, 0.9);

  assert.equal(s0a.frameName, 'moveTile_0');
  assert.equal(s0b.frameName, 'moveTile_1');
  assert.equal(s1a.frameName, 'moveTile_2');
  assert.equal(s1b.frameName, 'moveTile_3');
  assert.ok(s0a.rollDeg * s1a.rollDeg < 0, 'body roll alternates left/right per cell step');
  assert.ok(Math.abs(s0a.liftY) <= 3 && Math.abs(s1a.liftY) <= 3, 'walk stays grounded instead of flying');
  assert.ok(plant.squashY < 1 && plant.squashX > 1, 'footfall applies subtle grounded squash on landing');

  const atlasPath = path.join(process.cwd(), 'public', 'assets', 'sprites', 'guardians', 'shadow-oni-atlas.json');
  const atlasData = JSON.parse(fs.readFileSync(atlasPath, 'utf-8')) as { frames: Record<string, unknown> };
  for (const frame of ['moveTile_0', 'moveTile_1', 'moveTile_2', 'moveTile_3']) {
    assert.ok(atlasData.frames[frame], `Missing ${frame} in shadow-oni-atlas.json`);
  }
});
