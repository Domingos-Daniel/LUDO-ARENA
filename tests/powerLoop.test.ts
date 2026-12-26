import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game/core/GameEngine';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { GameEventType } from '../src/game/core/GameEvents';
import { createPlayer } from '../src/game/players/Player';
import { PlayerColor } from '../src/game/board/PieceState';
import {
  ALL_POWER_IDS,
  createBotPowerHand,
  normalizePowerHand,
} from '../src/game/modes/PowerCatalog';
import { t, TranslationKey } from '../src/services/I18nService';
import {
  createGuardianTerrainMarkers,
  getGuardianTerrainProfile,
  isLethalTerrainMarker,
  MAX_LETHAL_TERRAIN_MARKERS,
} from '../src/game/modes/PowerTerrain';

test('Power arena never has more than 2 FATALITY runes at once (4 players)', () => {
  const players = [
    createPlayer('p1', 'Oni', PlayerColor.RED, 'HUMAN', 4, 'ONI'),
    createPlayer('p2', 'Leviathan', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'LEVIATHAN'),
    createPlayer('p3', 'Phoenix', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'PHOENIX'),
    createPlayer('p4', 'Wyrm', PlayerColor.BLUE, 'BOT_NORMAL', 4, 'WYRM'),
  ];
  const markers = createGuardianTerrainMarkers(players);
  const lethal = markers.filter(isLethalTerrainMarker);
  assert.equal(MAX_LETHAL_TERRAIN_MARKERS, 2);
  assert.ok(lethal.length <= 2, `expected <=2 FATALITY runes, got ${lethal.length}`);
  assert.ok(markers.length >= 8, 'non-lethal runes are still present');
  // Portal runes must survive the cap (needed by portal gameplay).
  assert.ok(
    markers.filter((m) => getGuardianTerrainProfile(m.ownerStyle, m.runeIndex).effect === 'PORTAL').length >= 2
  );
});

test('Power mode: a full Overdrive meter triggers SOBRECARGA and recharges powers + Guardian Dice', () => {
  const config = getDefaultGameConfig('Power', 2);
  const p1 = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI');
  const engine = new GameEngine(config, [p1, p2]);

  p1.powers.forEach((slot) => (slot.charges = 0));
  p1.guardianDiceCharges = 0;
  p1.overdrive = 95;

  let surged: any = null;
  engine.getEvents().on(GameEventType.POWER_SURGE, (data: any) => {
    surged = data;
  });

  (engine as any).updatePlayerOverdrive(p1, 'ROLL');

  assert.equal(p1.overdrive, 0, 'the meter resets after the surge');
  assert.ok(surged, 'POWER_SURGE was emitted');
  assert.ok(p1.powers.every((slot) => slot.charges === slot.maxCharges), 'all powers recharged');
  assert.equal(p1.guardianDiceCharges, 3, 'Guardian Dice refilled to 3');
  engine.destroy();
});

test('Power mode: full Overdrive does NOT spam POWER_SURGE when all powers and dice are already full', () => {
  const config = getDefaultGameConfig('Power', 2);
  const p1 = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI');
  const engine = new GameEngine(config, [p1, p2]);

  p1.powers.forEach((slot) => (slot.charges = slot.maxCharges));
  p1.guardianDiceCharges = 3;
  p1.overdrive = 95;

  let surgeCount = 0;
  engine.getEvents().on(GameEventType.POWER_SURGE, () => {
    surgeCount += 1;
  });

  (engine as any).updatePlayerOverdrive(p1, 'ROLL');
  assert.equal(surgeCount, 0, 'should not emit POWER_SURGE when nothing is spent');
  assert.equal(p1.overdrive, 100, 'meter stays primed at 100% until spent');

  // Calling again while still full should also not spam
  (engine as any).updatePlayerOverdrive(p1, 'ROLL');
  assert.equal(surgeCount, 0, 'still no spam on subsequent rolls');
  engine.destroy();
});

test('Frozen piece unfreezes even if currentTurn advances past frozenUntilTurn (no permanent freeze)', () => {
  const config = getDefaultGameConfig('Power', 2);
  const p1 = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI');
  const engine = new GameEngine(config, [p1, p2]);

  const piece = p1.pieces[0];
  piece.frozen = true;
  piece.frozenUntilTurn = 3;
  (engine as any).state.activePlayerIndex = 0;
  (engine as any).state.currentTurn = 10; // Skipped past frozenUntilTurn

  (engine as any).endTurn(false);
  assert.equal(piece.frozen, false, 'piece must unfreeze when currentTurn >= frozenUntilTurn');
  assert.equal(piece.frozenUntilTurn, undefined, 'frozenUntilTurn must be cleared');
  engine.destroy();
});

test('Classic mode keeps the plain Overdrive meter (no Power Surge)', () => {
  const config = getDefaultGameConfig('Classic', 2);
  const p1 = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI');
  const engine = new GameEngine(config, [p1, p2]);
  let surged = false;
  engine.getEvents().on(GameEventType.POWER_SURGE, () => (surged = true));
  p1.overdrive = 95;
  (engine as any).updatePlayerOverdrive(p1, 'ROLL');
  assert.equal(p1.overdrive, 100);
  assert.equal(surged, false);
  engine.destroy();
});

test('Power rune respawn is deterministic (same sector rotation every time)', () => {
  const build = () => {
    const cfg = getDefaultGameConfig('Power', 2);
    const p1 = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
    const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI');
    const engine = new GameEngine(cfg, [p1, p2]);
    const markers = engine.getActiveGuardianTerrainMarkers();
    const target = markers.find((m) => getGuardianTerrainProfile(m.ownerStyle, m.runeIndex).effect === 'BOOST')!;
    (engine as any).activeTerrainMarkers = markers.filter((m) => m.id !== target.id);
    (engine as any).pendingTerrainRespawns = [{ marker: target, respawnRound: 4 }];
    (engine as any).terrainRound = 1;
    (engine as any).advanceGuardianTerrainRound();
    (engine as any).advanceGuardianTerrainRound();
    (engine as any).advanceGuardianTerrainRound();
    const returned = engine.getActiveGuardianTerrainMarkers().find((m) => m.id === target.id);
    engine.destroy();
    return { targetCell: target.cellIndex, returnedCell: returned?.cellIndex };
  };
  const a = build();
  const b = build();
  assert.ok(a.returnedCell !== undefined, 'the rune returned after 3 rounds');
  assert.notEqual(a.returnedCell, a.targetCell, 'respawn rotates to another cell');
  assert.equal(a.returnedCell, b.returnedCell, 'respawn is deterministic across identical matches');
});

test('Power Mode and Main Menu mode switcher i18n keys exist in pt-BR and en-US without card/deck copy', () => {
  const keys: TranslationKey[] = [
    'menuModeClassicMeta',
    'menuModeQuickMeta',
    'menuModePowerMeta',
    'menuModeBlitzMeta',
    'menuModeTournamentMeta',
    'menuModeSelectHint',
    'menuModesAllLabel',
    'menuModeSummaryClassic',
    'menuModeSummaryQuick',
    'menuModeSummaryPower',
    'menuModeSummaryBlitz',
    'menuModeSummaryTournament',
    'menuHelpPower',
    'modePowerSub',
    'modePowerDesc',
    'setupPowerTerrainHint',
    'powerDockLabel',
    'powerLegendBtn',
    'powerLegendTitle',
    'powerLegendSub',
    'powerLegendCardsHeading',
    'powerLegendCardsSub',
    'powerLegendRunesHeading',
    'powerLegendRunesSub',
  ];
  for (const id of ALL_POWER_IDS) {
    keys.push(`power${id}Name` as TranslationKey);
    keys.push(`power${id}Short` as TranslationKey);
    keys.push(`power${id}Desc` as TranslationKey);
  }
  const powerCopyKeys: TranslationKey[] = [
    'menuModePowerMeta',
    'menuModeSummaryPower',
    'menuHelpPower',
    'modePowerSub',
    'modePowerDesc',
    'setupPowerTerrainHint',
    'powerDockLabel',
    'powerLegendTitle',
    'powerLegendSub',
    'powerLegendCardsHeading',
    'powerLegendCardsSub',
  ];
  for (const lang of ['pt-BR', 'en-US'] as const) {
    for (const key of keys) {
      const value = t(key, undefined, lang);
      assert.ok(
        value && value !== key && value.trim().length > 0,
        `missing or empty translation [${lang}] ${key}`
      );
    }
    for (const pk of powerCopyKeys) {
      const value = t(pk, undefined, lang).toLowerCase();
      assert.ok(
        !/\b(carta|cartas|baralho|card|cards|deck)\b/.test(value),
        `unexpected card/deck copy in [${lang}] ${pk}: ${value}`
      );
    }
  }
});

test('createPlayer uses standardized 3-power hand [IMPULSE, MIST_SHIELD, YARD_MAGNET]; normalizePowerHand & createBotPowerHand remain valid', () => {
  const player = createPlayer('p1', 'Você', PlayerColor.BLUE, 'HUMAN', 4, 'PHOENIX');
  assert.deepEqual(
    player.powers.map((s) => s.id),
    ['IMPULSE', 'MIST_SHIELD', 'YARD_MAGNET']
  );
  assert.deepEqual(normalizePowerHand([]), ['IMPULSE', 'MIST_SHIELD', 'YARD_MAGNET']);
  assert.deepEqual(normalizePowerHand(['SWAP', 'SWAP', 'WALL']), ['SWAP', 'WALL', 'IMPULSE']);
  assert.equal(normalizePowerHand(['GUARDIAN_FURY', 'IMPULSE', 'WALL', 'SWAP']).length, 3);
  for (let i = 0; i < 6; i++) {
    const botHand = createBotPowerHand(i);
    assert.equal(botHand.length, 3);
    assert.ok(botHand.every((id) => ALL_POWER_IDS.includes(id)));
  }
});
