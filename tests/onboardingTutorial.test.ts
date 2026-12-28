import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_GAME_MODES,
  computeTutorialCardPlacement,
  detectPreferredLanguage,
  getTutorialStepsForMode,
} from '../src/game/core/ArenaTutorialSteps';
import { t } from '../src/services/I18nService';
import { StorageService } from '../src/services/StorageService';

function createMockLocalStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

test('all 5 game modes define valid localized tutorial steps in pt-BR and en-US', () => {
  for (const mode of ALL_GAME_MODES) {
    const steps = getTutorialStepsForMode(mode);
    assert.ok(steps.length >= 3, `${mode} should have at least 3 tutorial steps`);
    assert.ok(steps.length <= 5, `${mode} should stay concise (<= 5 steps)`);

    const ids = new Set<string>();
    for (const step of steps) {
      assert.ok(!ids.has(step.id), `duplicate step id ${step.id} in ${mode}`);
      ids.add(step.id);
      assert.ok(step.selector.length > 0, `empty selector in ${step.id}`);

      const ptTitle = t(step.titleKey, undefined, 'pt-BR');
      const enTitle = t(step.titleKey, undefined, 'en-US');
      const ptBody = t(step.bodyKey, undefined, 'pt-BR');
      const enBody = t(step.bodyKey, undefined, 'en-US');

      assert.notEqual(ptTitle, step.titleKey, `missing pt-BR title for ${step.titleKey}`);
      assert.notEqual(enTitle, step.titleKey, `missing en-US title for ${step.titleKey}`);
      assert.notEqual(ptBody, step.bodyKey, `missing pt-BR body for ${step.bodyKey}`);
      assert.notEqual(enBody, step.bodyKey, `missing en-US body for ${step.bodyKey}`);
      assert.ok(ptTitle.trim().length > 0 && enTitle.trim().length > 0);
      assert.ok(ptBody.trim().length > 0 && enBody.trim().length > 0);
    }
  }
});

test('mode-specific tutorials cover each mode unique anchor', () => {
  assert.ok(getTutorialStepsForMode('Blitz').some((s) => s.selector === '#blitz-timer-row'));
  assert.ok(getTutorialStepsForMode('Power').some((s) => s.selector === '#power-dock'));
  assert.ok(getTutorialStepsForMode('Power').some((s) => s.selector === '#power-surge'));
  assert.ok(getTutorialStepsForMode('Power').some((s) => s.selector === '#btn-power-legend'));
  assert.ok(getTutorialStepsForMode('Tournament').some((s) => s.selector === '.tourney-stepper'));
  assert.ok(getTutorialStepsForMode('Tournament').some((s) => s.selector === '.tourney-cutoff-badge'));
});

test('detectPreferredLanguage selects supported locales with pt-BR fallback', () => {
  assert.equal(detectPreferredLanguage('pt-BR'), 'pt-BR');
  assert.equal(detectPreferredLanguage('pt-PT'), 'pt-BR');
  assert.equal(detectPreferredLanguage('en-US'), 'en-US');
  assert.equal(detectPreferredLanguage('en-GB'), 'en-US');
  assert.equal(detectPreferredLanguage('es-ES'), 'pt-BR');
  assert.equal(detectPreferredLanguage(''), 'pt-BR');
  assert.equal(detectPreferredLanguage(null), 'pt-BR');
});

test('computeTutorialCardPlacement keeps coachmark inside compact phone and desktop viewports', () => {
  // Bottom target on compact 320x568 phone -> card places above target
  const placedTop = computeTutorialCardPlacement({
    target: { left: 12, top: 430, width: 296, height: 120 },
    viewportWidth: 320,
    viewportHeight: 568,
    cardHeight: 168,
    preferredPlacement: 'top',
  });
  assert.equal(placedTop.placement, 'top');
  assert.ok(placedTop.top >= 12);
  assert.ok(placedTop.left >= 12);
  assert.ok(placedTop.left + placedTop.width <= 320 - 12);
  assert.ok(placedTop.top + 168 <= 430);

  // Top target on desktop 1280x720 -> card places below target
  const placedBottom = computeTutorialCardPlacement({
    target: { left: 900, top: 14, width: 180, height: 42 },
    viewportWidth: 1280,
    viewportHeight: 720,
    cardHeight: 160,
    preferredPlacement: 'bottom',
  });
  assert.equal(placedBottom.placement, 'bottom');
  assert.ok(placedBottom.top >= 14 + 42);
  assert.ok(placedBottom.left >= 12 && placedBottom.left + placedBottom.width <= 1280 - 12);
  assert.ok(placedBottom.arrowLeft !== null);

  // Missing target falls back to centered card without arrow
  const centered = computeTutorialCardPlacement({
    target: null,
    viewportWidth: 390,
    viewportHeight: 844,
    cardHeight: 180,
    preferredPlacement: 'bottom',
  });
  assert.equal(centered.placement, 'center');
  assert.equal(centered.arrowLeft, null);
  assert.ok(centered.top > 200 && centered.top < 450);

  // Tall board target on 1280x720 desktop docks cleanly to the right/left with zero overlap
  const dockedSide = computeTutorialCardPlacement({
    target: { left: 333, top: 38, width: 596, height: 533 },
    viewportWidth: 1280,
    viewportHeight: 720,
    cardHeight: 199,
    preferredPlacement: 'bottom',
  });
  assert.ok(dockedSide.placement === 'right' || dockedSide.placement === 'left');
  assert.ok(dockedSide.arrowTop !== null && dockedSide.arrowTop !== undefined);
  assert.ok(dockedSide.left >= 333 + 596 || dockedSide.left + dockedSide.width <= 333);
});

test('StorageService tracks first-launch language selection and per-mode tutorials independently', () => {
  const prevLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const mockStorage = createMockLocalStorage();
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });

  try {
    const storage = StorageService.getInstance();
    // Brand-new player sees language gate and all mode tutorials
    assert.equal(storage.hasSelectedLanguage(), false);
    assert.equal(storage.hasSeenModeTutorial('Classic'), false);
    assert.equal(storage.hasSeenModeTutorial('Power'), false);

    // Mark language chosen
    storage.markLanguageSelected();
    assert.equal(storage.hasSelectedLanguage(), true);

    // Seen state is tracked independently per mode
    storage.markModeTutorialSeen('Classic');
    assert.equal(storage.hasSeenModeTutorial('Classic'), true);
    assert.equal(storage.hasSeenModeTutorial('Blitz'), false);
    assert.equal(storage.hasSeenModeTutorial('Power'), false);

    storage.markModeTutorialSeen('Power');
    assert.equal(storage.hasSeenModeTutorial('Power'), true);

    // Resetting tutorials clears modes but keeps languageSelected intact
    storage.resetModeTutorials();
    assert.equal(storage.hasSelectedLanguage(), true);
    assert.equal(storage.hasSeenModeTutorial('Classic'), false);
    assert.equal(storage.hasSeenModeTutorial('Power'), false);

    // Returning user with saved settings (no onboarding key yet) skips language gate
    mockStorage.clear();
    mockStorage.setItem('ludo_arena_settings', JSON.stringify({ language: 'en-US' }));
    assert.equal(storage.hasSelectedLanguage(), true);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      value: prevLocalStorage,
      configurable: true,
      writable: true,
    });
  }
});
