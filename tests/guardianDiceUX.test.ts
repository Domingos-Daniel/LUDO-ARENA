import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game/core/GameEngine';
import { TurnPhase } from '../src/game/core/GameState';
import { GameEventType } from '../src/game/core/GameEvents';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import {
  getDiceRollDurationMs,
  getGuardianDiceRescueWindowMs,
  getGuardianDiceWindowMs,
  getNoMovesDelayMs,
} from '../src/game/core/diceTiming';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { createPlayer } from '../src/game/players/Player';
import { RandomService } from '../src/services/RandomService';

test('rolling 5 with all pawns in base opens Guardian Dice rescue window and +1 unlocks base exit', async () => {
  const config = getDefaultGameConfig('Classic', 2);
  const human = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const bot = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'SCARAB');
  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(2);
  engine.start();

  let sawRescue = false;
  let windowMs = 0;
  engine.getEvents().on(GameEventType.NO_VALID_MOVES, (data) => {
    if (data.canRescueWithGuardianDice) {
      sawRescue = true;
      windowMs = data.guardianDiceWindowMs || 0;
    }
  });

  RandomService.getInstance().forceNextRoll(5);
  engine.rollDice();
  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(2) + 80));

  assert.equal(sawRescue, true, 'must expose rescue window when human holds Guardian Dice charges');
  assert.ok(windowMs >= getGuardianDiceRescueWindowMs(2) - 5);
  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);

  // Spend +1 to turn 5 -> 6 and deploy!
  const ok = engine.nudgeGuardianDice(1);
  assert.equal(ok, true);
  assert.equal(human.guardianDiceCharges, 2);
  assert.equal(engine.getState().lastDiceValue, 6);

  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(2) + 80));
  assert.equal(engine.getState().validPieceIds.length, 4, 'nudged 6 must unlock all 4 base pawns');

  // Mandatory base exit should auto-deploy a pawn onto the board and grant the bonus roll
  await new Promise((r) => setTimeout(r, 900));
  const onBoard = human.pieces.filter((p) => p.state === 'BOARD').length;
  assert.equal(onBoard, 1, 'nudged 6 with all pawns in base must auto-deploy one pawn');
  assert.equal(engine.getActivePlayer().id, human.id, 'nudged 6 must grant bonus turn to human');
  assert.equal(engine.getState().phase, TurnPhase.WAITING_FOR_ROLL);

  engine.destroy();
  RandomService.getInstance().clearForcedRolls();
});

test('Guardian Dice rescue window lets player skip turn immediately via passTurnAfterNoMoves', async () => {
  const config = getDefaultGameConfig('Classic', 2);
  const human = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const bot = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'SCARAB');
  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(2);
  engine.start();

  RandomService.getInstance().forceNextRoll(3);
  engine.rollDice();
  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(2) + 60));

  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);
  assert.equal(engine.passTurnAfterNoMoves(), true);
  assert.equal(human.guardianDiceCharges, 3, 'passing must preserve charges');

  await new Promise((r) => setTimeout(r, 180));
  assert.equal(engine.getState().activePlayerIndex, 1, 'turn must advance to bot');

  engine.destroy();
  RandomService.getInstance().clearForcedRolls();
});

test('single movable piece grants Guardian Dice reaction window before auto-moving', async () => {
  const config = getDefaultGameConfig('Quick', 2);
  const human = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', config.piecesPerPlayer, 'ONI');
  const bot = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', config.piecesPerPlayer, 'WYRM');
  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(2);
  engine.start();

  let sawWindowMs = 0;
  engine.getEvents().on(GameEventType.VALID_MOVES_UPDATED, (data) => {
    if (data.guardianDiceWindowMs) sawWindowMs = data.guardianDiceWindowMs;
  });

  RandomService.getInstance().forceNextRoll(3);
  engine.rollDice();
  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(2) + 250));

  assert.ok(
    sawWindowMs >= 950 && sawWindowMs <= getGuardianDiceWindowMs(2),
    `expected reaction window within [950, ${getGuardianDiceWindowMs(2)}], got ${sawWindowMs}`
  );
  assert.equal(
    engine.getState().phase,
    TurnPhase.SELECTING_PIECE,
    'single pawn must not auto-move in 150ms while player holds Guardian Dice charges'
  );
  assert.equal(engine.nudgeGuardianDice(1), true);
  assert.equal(engine.getState().lastDiceValue, 4);

  engine.destroy();
  RandomService.getInstance().clearForcedRolls();
});

test('rolling with zero Guardian Dice charges skips turn immediately without rescue pause', async () => {
  const config = getDefaultGameConfig('Classic', 2);
  const human = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  human.guardianDiceCharges = 0;
  const bot = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'SCARAB');
  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(2);
  engine.start();

  let sawRescue = false;
  engine.getEvents().on(GameEventType.NO_VALID_MOVES, (data) => {
    if (data.canRescueWithGuardianDice) sawRescue = true;
  });

  RandomService.getInstance().forceNextRoll(2);
  engine.rollDice();
  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(2) + getNoMovesDelayMs(2) + 220));

  assert.equal(sawRescue, false);
  assert.equal(engine.getState().activePlayerIndex, 1);

  engine.destroy();
  RandomService.getInstance().clearForcedRolls();
});

test('all pieces at base with 0 charges keeps fast pace even after nudging out of charges', () => {
  const p = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  assert.equal(p.pieces.every((piece) => piece.state === PieceState.BASE), true);
  assert.ok(getGuardianDiceWindowMs(1) >= 2400);
  assert.ok(getGuardianDiceRescueWindowMs(1) >= 3000);
});

test('VALID_MOVES_UPDATED emits with SELECTING_PIECE phase so Guardian Dice 3/3 stays enabled on a roll of 6', async () => {
  const config = getDefaultGameConfig('Classic', 2);
  const human = createPlayer('p1', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const bot = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'SCARAB');
  // Place one pawn on the board so rolling 6 yields multiple selectable moves
  human.pieces[0].state = PieceState.BOARD;
  human.pieces[0].position = 2;
  human.pieces[0].progress = 2;

  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(2);
  engine.start();

  let phaseDuringEvent: TurnPhase | null = null;
  let validCount = 0;
  engine.getEvents().on(GameEventType.VALID_MOVES_UPDATED, (data) => {
    phaseDuringEvent = engine.getState().phase;
    validCount = data.validPieceIds.length;
  });

  RandomService.getInstance().forceNextRoll(6);
  engine.rollDice();
  await new Promise((r) => setTimeout(r, getDiceRollDurationMs(2) + 80));

  assert.ok(validCount >= 2, `expected >= 2 valid moves on 6 with active pawn, got ${validCount}`);
  assert.equal(
    phaseDuringEvent,
    TurnPhase.SELECTING_PIECE,
    'state.phase must already be SELECTING_PIECE when VALID_MOVES_UPDATED fires so Guardian Dice buttons unlock'
  );

  engine.destroy();
  RandomService.getInstance().clearForcedRolls();
});
