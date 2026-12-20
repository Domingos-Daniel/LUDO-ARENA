import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BASE_DICE_ROLL_MS,
  clampDiceSpeed,
  getBotMoveDelayMs,
  getBotPreRollDelayMs,
  getDiceRollDurationMs,
  getExtraTurnDelayMs,
  getHumanAutoMoveDelayMs,
  getInterTurnDelayMs,
  getNoMovesDelayMs,
  getPostMoveSettleMs,
} from '../src/game/core/diceTiming';
import {
  SAVED_MATCH_SCHEMA_VERSION,
  computeDiceRollStats,
  formatMatchDuration,
  isValidSavedMatchSnapshot,
} from '../src/game/core/SavedMatch';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { TurnPhase } from '../src/game/core/GameState';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { PieceState } from '../src/game/board/PieceState';
import { RandomService } from '../src/services/RandomService';
import { StorageService } from '../src/services/StorageService';

test('diceTiming scales smoothly across 0.5x to 3x speed multipliers', () => {
  assert.equal(clampDiceSpeed(0.1), 0.5);
  assert.equal(clampDiceSpeed(10), 3);
  assert.equal(clampDiceSpeed(Number.NaN), 1);

  assert.equal(getDiceRollDurationMs(1), BASE_DICE_ROLL_MS);
  assert.ok(getDiceRollDurationMs(2) < getDiceRollDurationMs(1));
  assert.ok(getDiceRollDurationMs(3) >= 220);

  // Confirm inter-turn gap stays crisp (< 500ms at 1x)
  assert.ok(getInterTurnDelayMs(1) <= 400);
  assert.ok(getBotPreRollDelayMs(1) <= 500);
  assert.ok(getBotMoveDelayMs(1) <= 250);
  assert.ok(getHumanAutoMoveDelayMs(1) <= 200);
  assert.ok(getNoMovesDelayMs(1) <= 500);
  assert.ok(getExtraTurnDelayMs(1) <= 250);
  assert.ok(getPostMoveSettleMs(1) <= 200);
});

test('SavedMatch formatMatchDuration and computeDiceRollStats compute exact stats', () => {
  assert.equal(formatMatchDuration(0), '00:00');
  assert.equal(formatMatchDuration(65_000), '01:05');
  assert.equal(formatMatchDuration(3_723_000), '1:02:03');

  const stats = computeDiceRollStats([2, 1, 0, 3, 2, 4]);
  assert.equal(stats.total, 12);
  assert.equal(stats.sixes, 4);
  assert.equal(stats.maxCount, 4);
  // (2*1 + 1*2 + 0*3 + 3*4 + 2*5 + 4*6) / 12 = 50 / 12 = 4.166 -> 4.2
  assert.equal(stats.average, 4.2);

  assert.equal(isValidSavedMatchSnapshot(null), false);
  assert.equal(isValidSavedMatchSnapshot({ schemaVersion: 999 }), false);
});

test('GameEngine exportSnapshot/fromSnapshot round-trips state and recovers in-flight phases', () => {
  const rng = RandomService.getInstance();
  rng.forceNextRoll(6, 4);

  const config = getDefaultGameConfig('Classic');
  const engine = new GameEngine(config);
  engine.setSpeedMultiplier(2);
  engine.start();

  // Roll a 6 and record dice histogram
  const rolled = engine.rollDice();
  assert.equal(rolled, 6);
  assert.equal(engine.getState().diceRolls[5], 1);
  assert.equal(engine.getState().phase, TurnPhase.ROLLING);

  // Exporting while ROLLING safely recovers to WAITING_FOR_ROLL
  const midRollSnap = engine.exportSnapshot();
  assert.equal(midRollSnap.schemaVersion, SAVED_MATCH_SCHEMA_VERSION);
  assert.equal(midRollSnap.phase, TurnPhase.WAITING_FOR_ROLL);
  assert.equal(midRollSnap.lastDiceValue, null);
  assert.equal(isValidSavedMatchSnapshot(midRollSnap), true);

  // Place a pawn manually and snapshot via StorageService
  const human = engine.getState().players[0];
  human.pieces[0].state = PieceState.BOARD;
  human.pieces[0].boardPosition = 4;
  human.pieces[0].progress = 5;
  human.stats.piecesCaptured = 2;
  human.stats.piecesLost = 1;

  const snap = engine.exportSnapshot();
  const storage = StorageService.getInstance();
  storage.saveMatch(snap);
  const loaded = storage.getSavedMatch();
  assert.ok(loaded);
  assert.equal(loaded.players[0].stats.piecesCaptured, 2);
  assert.equal(loaded.players[0].stats.piecesLost, 1);
  assert.equal(loaded.speedMultiplier, 2);

  const restored = GameEngine.fromSnapshot(loaded);
  assert.equal(restored.getState().players[0].pieces[0].boardPosition, 4);
  assert.equal(restored.getState().diceRolls[5], 1);
  assert.equal(restored.getSpeedMultiplier(), 2);

  let startedResumed = false;
  restored.getEvents().on(GameEventType.GAME_STARTED, (payload: { resumed?: boolean }) => {
    startedResumed = Boolean(payload?.resumed);
  });
  restored.startResumed();
  assert.equal(startedResumed, true);

  // Clean up
  storage.clearSavedMatch();
  assert.equal(storage.getSavedMatch(), null);
  engine.destroy();
  restored.destroy();
  rng.clearForcedRolls();
});

test('GameEngine records GAME_FINISHED elapsedMs & diceRolls and StorageService tracks guardian mastery', () => {
  const storage = StorageService.getInstance();
  const before = storage.getGuardianMastery().records['PHOENIX'] || { gamesPlayed: 0, wins: 0, captures: 0 };
  storage.recordGuardianMatch('PHOENIX', true, 3);
  const after = storage.getGuardianMastery().records['PHOENIX'];
  assert.equal(after.gamesPlayed, before.gamesPlayed + 1);
  assert.equal(after.wins, before.wins + 1);
  assert.equal(after.captures, before.captures + 3);

  const engine = new GameEngine(getDefaultGameConfig('Quick'));
  engine.setSpeedMultiplier(3);
  let finishPayload: { elapsedMs?: number; diceRolls?: number[] } | null = null;
  engine.getEvents().on(GameEventType.GAME_FINISHED, (payload: { elapsedMs?: number; diceRolls?: number[] }) => {
    finishPayload = payload;
  });
  engine.start();
  engine.rollDice();
  engine.finishMatchNow();
  assert.ok(finishPayload);
  const fp = finishPayload as { elapsedMs?: number; diceRolls?: number[] };
  assert.equal(typeof fp.elapsedMs, 'number');
  assert.ok(Array.isArray(fp.diceRolls) && fp.diceRolls.length === 6);
  assert.equal(fp.diceRolls.reduce((a, b) => a + b, 0), 1);
  engine.destroy();
});

test('GameEngine rerollGuardianDice waits for dice roll duration before emitting VALID_MOVES_UPDATED', async () => {
  const rng = RandomService.getInstance();
  rng.forceNextRoll(2, 5);
  const engine = new GameEngine(getDefaultGameConfig('Quick'));
  engine.setSpeedMultiplier(3);
  engine.start();

  // Quick mode deploys pawn 0 automatically, so roll 2 leaves SELECTING_PIECE cleanly
  engine.rollDice();
  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(3) + 40));

  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);

  let unlockedImmediately = false;
  let unlockedAfterSettle = false;
  engine.getEvents().on(GameEventType.VALID_MOVES_UPDATED, () => {
    if (engine.getState().phase === TurnPhase.SELECTING_PIECE) {
      unlockedAfterSettle = true;
    }
  });

  const ok = engine.rerollGuardianDice();
  assert.equal(ok, true);
  // Immediately after calling reroll, phase must still be ROLLING (not unlocked yet!)
  unlockedImmediately = engine.getState().phase === TurnPhase.SELECTING_PIECE;
  assert.equal(unlockedImmediately, false);
  assert.equal(engine.getState().phase, TurnPhase.ROLLING);

  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(3) + 40));
  assert.equal(unlockedAfterSettle, true);

  engine.destroy();
  rng.clearForcedRolls();
});
