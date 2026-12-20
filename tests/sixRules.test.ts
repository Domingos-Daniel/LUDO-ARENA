import test from 'node:test';
import assert from 'node:assert/strict';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { TurnPhase } from '../src/game/core/GameState';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';
import { RandomService } from '../src/services/RandomService';

test('a six automatically deploys a reserve pawn when the player has no active pawn', async () => {
  const config = getDefaultGameConfig('Classic', 2);
  const human = createPlayer('human', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const bot = createPlayer('bot', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM');
  human.pieces.slice(1).forEach((piece) => { piece.state = PieceState.FINISHED; });
  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(3);
  engine.start();
  RandomService.getInstance().forceNextRoll(6);

  assert.equal(engine.rollDice(), 6);
  const deploymentDeadline = Date.now() + 3000;
  while (
    (human.pieces[0].state !== PieceState.BOARD || engine.getState().phase !== TurnPhase.WAITING_FOR_ROLL) &&
    Date.now() < deploymentDeadline
  ) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }

  assert.equal(human.pieces[0].state, PieceState.BOARD);
  assert.equal(engine.getActivePlayer().id, human.id, 'a six also keeps the player turn');
  assert.equal(engine.getState().phase, TurnPhase.WAITING_FOR_ROLL);
  engine.destroy();
});

test('a six keeps the turn when an exact-finish rule leaves no legal move', async () => {
  const config = getDefaultGameConfig('Classic', 2);
  const human = createPlayer('human', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const bot = createPlayer('bot', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM');
  human.pieces.forEach((piece) => { piece.state = PieceState.FINISHED; });
  human.pieces[0].state = PieceState.HOME_PATH;
  human.pieces[0].homeProgress = 0;
  human.pieces[0].progress = 51;

  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(3);
  let turnStarts = 0;
  engine.getEvents().on(GameEventType.TURN_STARTED, () => { turnStarts++; });
  engine.start();
  RandomService.getInstance().forceNextRoll(6);

  assert.equal(engine.rollDice(), 6);
  const bonusTurnDeadline = Date.now() + 3000;
  while (
    (turnStarts < 2 || engine.getState().phase !== TurnPhase.WAITING_FOR_ROLL) &&
    Date.now() < bonusTurnDeadline
  ) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }

  assert.equal(engine.getActivePlayer().id, human.id);
  assert.equal(engine.getState().phase, TurnPhase.WAITING_FOR_ROLL);
  assert.equal(turnStarts, 2, 'the same player receives another roll');
  engine.destroy();
});
