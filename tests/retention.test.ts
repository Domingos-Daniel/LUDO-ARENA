import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game/core/GameEngine';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';
import { PlayerColor } from '../src/game/board/PieceState';
import { RandomService } from '../src/services/RandomService';
import { StorageService } from '../src/services/StorageService';

test('Guardian Dice reroll e nudge ajustam valor e consomem cargas', async () => {
  const config = getDefaultGameConfig('Classic');
  const p1 = createPlayer('p1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'Bot Luna', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM');
  const engine = new GameEngine(config, [p1, p2]);

  engine.start();
  assert.equal(p1.guardianDiceCharges, 3);

  RandomService.getInstance().forceNextRoll(6);
  engine.rollDice();
  // Wait for dice settle timeout
  await new Promise((r) => setTimeout(r, 600));

  assert.equal(engine.getState().lastDiceValue, 6);
  const successNudge = engine.nudgeGuardianDice(-1);
  assert.equal(successNudge, true);
  assert.equal(p1.guardianDiceCharges, 2);
  assert.equal(engine.getState().lastDiceValue, 5);

  // Wait for nudge roll animation to settle back to SELECTING_PIECE before rerolling
  await new Promise((r) => setTimeout(r, 600));
  const successReroll = engine.rerollGuardianDice();
  assert.equal(successReroll, true);
  assert.equal(p1.guardianDiceCharges, 1);

  engine.destroy();
});

test('StorageService registra e persiste Maestria de Guardião', () => {
  const storage = StorageService.getInstance();
  storage.recordGuardianMatch('PHOENIX', true, 2);

  const mastery = storage.getGuardianMastery();
  assert.equal(mastery.version, 1);
  assert.equal(mastery.records['PHOENIX']?.gamesPlayed, 1);
  assert.equal(mastery.records['PHOENIX']?.wins, 1);
  assert.equal(mastery.records['PHOENIX']?.captures, 2);
});
