import test from 'node:test';
import assert from 'node:assert/strict';
import { applyOverdriveGain, isOverdriveCharged } from '../src/game/fatality/OverdriveMeter';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';
import { PlayerColor } from '../src/game/board/PieceState';
import { RandomService } from '../src/services/RandomService';

test('OverdriveMeter acumula e limita entre 0 e 100 e zera após Fatality', () => {
  let meter = 0;
  meter = applyOverdriveGain(meter, 'ROLL');
  assert.equal(meter, 9);

  meter = applyOverdriveGain(meter, 'ROLL_SIX');
  assert.equal(meter, 25);

  meter = applyOverdriveGain(meter, 'MOVE_STEP', 6);
  assert.equal(meter, 37);

  meter = applyOverdriveGain(meter, 'CAPTURE');
  assert.equal(meter, 71);
  assert.equal(isOverdriveCharged(meter), false);

  meter = applyOverdriveGain(meter, 'FINISH_PIECE');
  assert.equal(meter, 93);
  assert.equal(isOverdriveCharged(meter), true);

  meter = applyOverdriveGain(meter, 'CAPTURE');
  assert.equal(meter, 100, 'Overdrive nunca deve ultrapassar 100%');

  meter = applyOverdriveGain(meter, 'FATALITY_UNLEASHED');
  assert.equal(meter, 0, 'Overdrive deve zerar após liberar uma Fatality');
});

test('GameEngine atualiza e emite OVERDRIVE_UPDATED ao rolar o dado', () => {
  const config = getDefaultGameConfig('Classic');
  const p1 = createPlayer('p1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'Bot Luna', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM');
  const engine = new GameEngine(config, [p1, p2]);

  let emittedValue = -1;
  engine.getEvents().on(GameEventType.OVERDRIVE_UPDATED, (data) => {
    emittedValue = data.overdrive;
  });

  engine.start();
  RandomService.getInstance().forceNextRoll(6);
  engine.rollDice();

  assert.equal(p1.overdrive, 16);
  assert.equal(emittedValue, 16);
  engine.destroy();
});
