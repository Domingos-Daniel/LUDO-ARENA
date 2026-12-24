import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveArenaPerformanceProfile } from '../src/game/core/ArenaPerformanceProfile';

test('resolveArenaPerformanceProfile activates mobile_balanced on narrow phone viewports', () => {
  const profile = resolveArenaPerformanceProfile({
    viewportWidth: 390,
    viewportHeight: 844,
    userAgent: 'Mozilla/5.0 (Linux; Android 14)',
    maxTouchPoints: 5,
    deviceMemory: 8,
    hardwareConcurrency: 8,
  });

  assert.equal(profile.tier, 'mobile_balanced');
  assert.equal(profile.antialias, true);
  assert.equal(profile.antialiasGL, false);
  assert.equal(profile.maxCanvasDpr, 1.75);
  assert.equal(profile.transparentCanvas, false);
  assert.equal(profile.animateIdleYardPieces, false);
  assert.equal(profile.animateIdleFinishedPieces, false);
  assert.equal(profile.animateNonActiveBoardPieces, false);
  assert.equal(profile.animateActiveBoardSprites, true);
  assert.equal(profile.ambientBoardMotesCount, 0);
  assert.equal(profile.pulseCourtyardGlow, false);
  assert.equal(profile.pulseTerrainMarkers, false);
  assert.equal(profile.prewarmFatalityOnEnter, false);
  assert.equal(profile.liteWebAudioMusic, true);
});

test('resolveArenaPerformanceProfile activates mobile_balanced on Android WebView even at larger tablet widths', () => {
  const profile = resolveArenaPerformanceProfile({
    viewportWidth: 1024,
    viewportHeight: 600,
    userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A; wv) AppleWebKit/537.36',
    maxTouchPoints: 5,
    deviceMemory: 8,
    hardwareConcurrency: 8,
  });

  assert.equal(profile.tier, 'mobile_balanced');
  assert.equal(profile.antialias, true);
  assert.equal(profile.antialiasGL, false);
  assert.equal(profile.liteWebAudioMusic, true);
});

test('resolveArenaPerformanceProfile preserves full quality tier on spacious desktop environments', () => {
  const profile = resolveArenaPerformanceProfile({
    viewportWidth: 1440,
    viewportHeight: 900,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    maxTouchPoints: 0,
    deviceMemory: 16,
    hardwareConcurrency: 12,
  });

  assert.equal(profile.tier, 'full');
  assert.equal(profile.antialias, true);
  assert.equal(profile.antialiasGL, true);
  assert.equal(profile.maxCanvasDpr, 2);
  assert.equal(profile.transparentCanvas, true);
  assert.equal(profile.animateIdleYardPieces, true);
  assert.equal(profile.animateIdleFinishedPieces, true);
  assert.equal(profile.animateNonActiveBoardPieces, true);
  assert.equal(profile.ambientBoardMotesCount, 8);
  assert.equal(profile.pulseCourtyardGlow, true);
  assert.equal(profile.pulseTerrainMarkers, true);
  assert.equal(profile.prewarmFatalityOnEnter, true);
  assert.equal(profile.liteWebAudioMusic, false);
});

test('resolveArenaPerformanceProfile falls back to mobile_balanced on low-memory devices', () => {
  const profile = resolveArenaPerformanceProfile({
    viewportWidth: 1280,
    viewportHeight: 800,
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
    maxTouchPoints: 0,
    deviceMemory: 4,
    hardwareConcurrency: 8,
  });

  assert.equal(profile.tier, 'mobile_balanced');
});
