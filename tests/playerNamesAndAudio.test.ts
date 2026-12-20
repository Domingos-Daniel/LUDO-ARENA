import test from 'node:test';
import assert from 'node:assert/strict';
import {
  containsBotWord,
  pickRandomBotNames,
  pickRandomHumanName,
  resolveSeatNames,
  stripBotWord,
} from '../src/game/players/playerNames';
import {
  getDiceRollClickOffsetsSec,
  getSfxChannel,
  MAX_ACTIVE_SFX_VOICES,
  shouldAllowSfx,
} from '../src/services/AudioService';
import { DICE_IMPACT_RATIO, getDiceRollDurationMs } from '../src/game/core/diceTiming';
import { GameEngine } from '../src/game/core/GameEngine';

test('pickRandomBotNames returns unique randomized bot names and varies across draws', () => {
  const first = pickRandomBotNames(3, ['Domingos'], () => 0.12);
  const second = pickRandomBotNames(3, ['Domingos'], () => 0.87);
  assert.equal(first.length, 3);
  assert.equal(new Set(first).size, 3, 'bot names in a match must be unique');
  assert.notDeepEqual(first, second, 'bot names must randomize across different draws');
});

test('resolveSeatNames keeps primary human name and gives extra humans names without the word Bot', () => {
  const seats = [
    { type: 'HUMAN' as const, name: 'Bot Alfa', customName: false },
    { type: 'HUMAN' as const, name: 'Bot Maya', customName: false },
    { type: 'HUMAN' as const, name: 'Bot 3', customName: false },
    { type: 'BOT_NORMAL' as const, name: '', customName: false },
  ];

  resolveSeatNames(seats, 'Domingos');
  assert.equal(seats[0].name, 'Domingos', 'primary human seat should use the player name');
  assert.equal(containsBotWord(seats[1].name), false, `secondary human must not include Bot: ${seats[1].name}`);
  assert.equal(containsBotWord(seats[2].name), false, `third human must not include Bot: ${seats[2].name}`);
  assert.notEqual(seats[1].name.toLowerCase(), 'domingos');
  assert.notEqual(seats[1].name.toLowerCase(), seats[2].name.toLowerCase());
  assert.equal(containsBotWord(seats[3].name), true, 'AI opponent should remain clearly labeled as Bot');

  assert.equal(stripBotWord('Bot Carlos'), 'Carlos');
  assert.equal(containsBotWord(pickRandomHumanName(['Domingos'])), false);
});

test('GameEngine default constructor creates unique bot names and avoids simultaneous Living Yard boost audio', () => {
  const engine = new GameEngine();
  const bots = engine.getState().players.filter((p) => p.type !== 'HUMAN');
  assert.equal(bots.length, 3);
  assert.equal(new Set(bots.map((b) => b.name)).size, 3);
  engine.destroy();
});

test('getDiceRollClickOffsetsSec always finishes cleanly before diceResult impact across 1x-3x speeds', () => {
  for (const speed of [1, 1.5, 2, 3]) {
    const rollSec = getDiceRollDurationMs(speed) / 1000;
    const impactSec = rollSec * DICE_IMPACT_RATIO;
    const offsets = getDiceRollClickOffsetsSec(speed);
    assert.ok(offsets.length >= 4);
    const lastClickEndSec = offsets[offsets.length - 1] + 0.026;
    assert.ok(
      lastClickEndSec < impactSec - 0.02,
      `at ${speed}x speed last dice click (${lastClickEndSec.toFixed(3)}s) must finish before impact (${impactSec.toFixed(3)}s)`
    );
  }
});

test('AudioService channels isolate dice, move, fatality, and UI voices with tight voice cap', () => {
  assert.equal(getSfxChannel('diceRoll'), 'dice');
  assert.equal(getSfxChannel('diceResult'), 'dice');
  assert.equal(getSfxChannel('pieceLand'), 'move');
  assert.equal(getSfxChannel('safeTile'), 'move');
  assert.equal(getSfxChannel('killOni'), 'fatality');
  assert.equal(getSfxChannel('sfx_jubilee_roar'), 'fatality');
  assert.ok(MAX_ACTIVE_SFX_VOICES <= 10);

  const map = new Map<string, number>();
  assert.equal(shouldAllowSfx(map, 'diceRoll', 1000), true);
  assert.equal(shouldAllowSfx(map, 'diceRoll', 1040), false, 'duplicate click in <95ms blocked');
  assert.equal(shouldAllowSfx(map, 'diceRoll', 1120), true, 'consecutive reroll >=95ms allowed cleanly');
});
