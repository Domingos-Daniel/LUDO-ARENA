import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WinManager } from '../src/game/core/WinManager';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';

test('WinManager.isGameComplete allows continuing until <= 1 unfinished player remains', () => {
  const wm = new WinManager();

  // 4-player match
  const p4 = [
    createPlayer('p1', 'P1', PlayerColor.RED, 'HUMAN', 4),
    createPlayer('p2', 'P2', PlayerColor.GREEN, 'BOT_NORMAL', 4),
    createPlayer('p3', 'P3', PlayerColor.YELLOW, 'BOT_NORMAL', 4),
    createPlayer('p4', 'P4', PlayerColor.BLUE, 'BOT_NORMAL', 4),
  ];
  const rankings4: string[] = [];

  wm.registerWinner(p4[0], rankings4);
  assert.equal(wm.isGameComplete(p4, rankings4), false, '4P match must stay open after 1st place');

  wm.registerWinner(p4[1], rankings4);
  assert.equal(wm.isGameComplete(p4, rankings4), false, '4P match must stay open after 2nd place');

  wm.registerWinner(p4[2], rankings4);
  assert.equal(wm.isGameComplete(p4, rankings4), true, '4P match completes when only 1 unfinished remains');

  // 2-player match
  const p2 = [
    createPlayer('a', 'A', PlayerColor.RED, 'HUMAN', 4),
    createPlayer('b', 'B', PlayerColor.YELLOW, 'BOT_NORMAL', 4),
  ];
  const rankings2: string[] = [];
  wm.registerWinner(p2[0], rankings2);
  assert.equal(wm.isGameComplete(p2, rankings2), true, '2P match completes immediately when 1st finishes');
});

test('GameEngine.debugForceWin pauses for choice in 4P and continueAfterWinner skips winner', () => {
  const cfg = getDefaultGameConfig('Classic', 4);
  const players = [
    createPlayer('h1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4),
    createPlayer('b1', 'Bot Luna', PlayerColor.GREEN, 'HUMAN', 4),
    createPlayer('b2', 'Bot Thor', PlayerColor.YELLOW, 'HUMAN', 4),
    createPlayer('b3', 'Bot Maya', PlayerColor.BLUE, 'HUMAN', 4),
  ];
  const engine = new GameEngine(cfg, players);

  let finishedPayload: any = null;
  let gameEndedPayload: any = null;
  engine.getEvents().on(GameEventType.PLAYER_FINISHED, (payload) => {
    finishedPayload = payload;
  });
  engine.getEvents().on(GameEventType.GAME_FINISHED, (payload) => {
    gameEndedPayload = payload;
  });

  const winner = engine.debugForceWin();
  assert.ok(winner, 'Expected a winner to be returned');
  assert.equal(winner.id, 'h1');
  assert.equal(winner.isWinner, true);
  assert.ok(finishedPayload, 'PLAYER_FINISHED event must fire');
  assert.equal(finishedPayload.rank, 1);
  assert.equal(finishedPayload.canContinue, true);
  assert.equal(finishedPayload.unfinishedCount, 3);
  assert.equal(gameEndedPayload, null, '4P match must NOT auto-end on first winner');

  // While waiting for user choice, rollDice must be blocked
  const rollWhileWaiting = engine.rollDice();
  assert.equal(rollWhileWaiting, null, 'rollDice must be blocked while winner modal awaits choice');

  // Resume without winner
  const resumed = engine.continueAfterWinner();
  assert.equal(resumed, true);
  assert.notEqual(engine.getActivePlayer().id, 'h1', 'Winner must be skipped in turn rotation');

  // Verify cycling turns skips winner permanently
  const seenIds = new Set<string>();
  for (let i = 0; i < 6; i++) {
    seenIds.add(engine.getActivePlayer().id);
    (engine as any).endTurn(false, 'advance');
  }
  assert.equal(seenIds.has('h1'), false, 'Winner must never receive another turn');

  // finishMatchNow concludes the match and emits GAME_FINISHED
  engine.finishMatchNow();
  assert.ok(gameEndedPayload, 'GAME_FINISHED must fire on finishMatchNow');
  assert.equal(gameEndedPayload.winner.id, 'h1');

  engine.destroy();
});

test('GameEngine.debugPlaceStackOnCell places 1, 2, 3, and 4 pawns onto one cell and emits BOARD_SYNC', () => {
  const cfg = getDefaultGameConfig('Classic', 4);
  const players = [
    createPlayer('h1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4),
    createPlayer('b1', 'Bot Luna', PlayerColor.GREEN, 'BOT_NORMAL', 4),
    createPlayer('b2', 'Bot Thor', PlayerColor.YELLOW, 'BOT_NORMAL', 4),
    createPlayer('b3', 'Bot Maya', PlayerColor.BLUE, 'BOT_NORMAL', 4),
  ];
  const engine = new GameEngine(cfg, players);

  let syncCount = 0;
  engine.getEvents().on(GameEventType.BOARD_SYNC, () => {
    syncCount++;
  });

  for (const targetCount of [1, 2, 3, 4] as const) {
    const res = engine.debugPlaceStackOnCell(targetCount);
    assert.equal(res.count, targetCount);

    const onCell = engine
      .getState()
      .players.flatMap((p) => p.pieces)
      .filter((pc) => pc.state === PieceState.BOARD && pc.boardPosition === res.cellIndex);
    assert.equal(
      onCell.length,
      targetCount,
      `Expected exactly ${targetCount} pieces on cell #${res.cellIndex}`
    );
  }
  assert.equal(syncCount, 4, 'Expected BOARD_SYNC for each stack placement');

  engine.destroy();
});

test('Dice3D uses a mathematically valid 3D cube with opposite faces summing to 7 and no duplicate faces', () => {
  const diceSource = fs.readFileSync(path.resolve('src/ui/components/Dice3D.ts'), 'utf8');
  assert.equal(
    diceSource.includes('obsidian-gold-dice-sheet'),
    false,
    'Dice3D must not reference the defective raster sprite sheet'
  );

  const faceValue = (cls: string): number => {
    const m = diceSource.match(new RegExp(`dice-face-3d\\s+${cls}"\\s+data-face="(\\d)"`));
    assert.ok(m, `Missing cube face ${cls}`);
    return Number(m[1]);
  };

  const front = faceValue('face-front');
  const back = faceValue('face-back');
  const right = faceValue('face-right');
  const left = faceValue('face-left');
  const top = faceValue('face-top');
  const bottom = faceValue('face-bottom');

  const all = [front, back, right, left, top, bottom].sort((a, b) => a - b);
  assert.deepEqual(all, [1, 2, 3, 4, 5, 6], 'All 6 faces must be unique 1..6');
  assert.equal(front + back, 7, 'Front and back must sum to 7');
  assert.equal(right + left, 7, 'Right and left must sum to 7');
  assert.equal(top + bottom, 7, 'Top and bottom must sum to 7');
});
