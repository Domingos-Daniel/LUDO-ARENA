import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeFrameTimestamps } from '../src/game/core/FramePerformanceMonitor';
import { POWER_CATALOG, PowerId } from '../src/game/modes/PowerCatalog';
import { PIECE_STYLES } from '../src/game/board/PieceCatalog';
import { getGuardianTerrainProfile } from '../src/game/modes/PowerTerrain';

test('summarizeFrameTimestamps handles empty or single-sample inputs cleanly', () => {
  const empty = summarizeFrameTimestamps([]);
  assert.equal(empty.sampleCount, 0);
  assert.equal(empty.avgFps, 0);
  assert.equal(empty.smoothScorePct, 100);

  const single = summarizeFrameTimestamps([1000]);
  assert.equal(single.sampleCount, 0);
  assert.equal(single.smoothScorePct, 100);
});

test('summarizeFrameTimestamps scores steady 60fps cadence at 100% smoothness', () => {
  const stamps: number[] = [];
  for (let i = 0; i <= 60; i++) {
    stamps.push(i * 16.6667);
  }
  const summary = summarizeFrameTimestamps(stamps);
  assert.equal(summary.sampleCount, 60);
  assert.ok(summary.avgFps >= 59.5 && summary.avgFps <= 60.5);
  assert.equal(summary.droppedFrames24ms, 0);
  assert.equal(summary.droppedFrames40ms, 0);
  assert.equal(summary.smoothScorePct, 100);
});

test('summarizeFrameTimestamps flags mild (>24ms) and severe (>40ms) frame spikes accurately', () => {
  // 10 intervals: 8 smooth (~16.7ms), 1 mild spike (30ms), 1 severe spike (52ms)
  const deltas = [16.7, 16.7, 30, 16.7, 16.7, 52, 16.7, 16.7, 16.7, 16.7];
  const stamps = [0];
  for (const dt of deltas) {
    stamps.push(stamps[stamps.length - 1] + dt);
  }
  const summary = summarizeFrameTimestamps(stamps);
  assert.equal(summary.sampleCount, 10);
  assert.equal(summary.droppedFrames24ms, 2);
  assert.equal(summary.droppedFrames40ms, 1);
  assert.equal(summary.maxFrameMs, 52);
  assert.equal(summary.smoothScorePct, 80);
  assert.ok(summary.p95FrameMs >= 30);
});

test('all Power Catalog abilities ship distinct dual-layer 22x22 SVG icons', () => {
  const powerIds: PowerId[] = [
    'IMPULSE',
    'WALL',
    'MIST_SHIELD',
    'SWAP',
    'YARD_MAGNET',
    'GUARDIAN_FURY',
  ];
  const icons = powerIds.map((id) => POWER_CATALOG[id].iconSvg.trim());
  assert.equal(new Set(icons).size, powerIds.length);
  for (const icon of icons) {
    assert.ok(icon.includes('<svg') && icon.includes('viewBox="0 0 24 24"'));
    assert.ok(icon.includes('fill-opacity'));
  }
});

test('every Guardian exposes three valid Power Terrain rune profiles', () => {
  assert.equal(PIECE_STYLES.length, 6);
  for (const style of PIECE_STYLES) {
    const effects = [0, 1, 2].map((idx) => getGuardianTerrainProfile(style.id, idx).effect);
    assert.equal(effects.length, 3);
    assert.ok(effects.every((e) => typeof e === 'string' && e.length > 0));
  }
});
