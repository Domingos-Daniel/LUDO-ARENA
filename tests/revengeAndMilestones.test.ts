import test from 'node:test';
import assert from 'node:assert/strict';
import { WinManager } from '../src/game/core/WinManager';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { TurnPhase } from '../src/game/core/GameState';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { COLOR_PATHS, SAFE_CELL_INDICES } from '../src/game/board/BoardPath';
import { MoveValidator } from '../src/game/core/MoveValidator';
import { BotBrain } from '../src/game/bots/BotBrain';
import { RandomService } from '../src/services/RandomService';
import {
  applyKillAndRevengeRewards,
  evaluateKillMilestones,
  MAX_GUARDIAN_DICE_CHARGES,
} from '../src/game/core/KillStreakRewards';

type FakeTask = {
  id: number;
  due: number;
  callback: (...args: any[]) => void;
  args: any[];
  interval?: number;
  cancelled: boolean;
};

function withFakeTimers<T>(fn: (advanceBy: (ms: number) => void) => T): T {
  const original = {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  };
  let now = 0;
  let nextId = 1;
  const tasks: FakeTask[] = [];
  const schedule = (callback: (...args: any[]) => void, delay: number, args: any[], interval?: number) => {
    const task: FakeTask = {
      id: nextId++,
      due: now + Math.max(0, Number(delay) || 0),
      callback,
      args,
      interval,
      cancelled: false,
    };
    tasks.push(task);
    return task as unknown as ReturnType<typeof setTimeout>;
  };
  const cancel = (handle: ReturnType<typeof setTimeout>) => {
    if (handle && typeof handle === 'object' && 'cancelled' in handle) {
      (handle as unknown as FakeTask).cancelled = true;
    }
  };
  globalThis.setTimeout = ((cb: (...args: any[]) => void, d?: number, ...args: any[]) =>
    schedule(cb, d ?? 0, args)) as typeof setTimeout;
  globalThis.clearTimeout = cancel as typeof clearTimeout;
  globalThis.setInterval = ((cb: (...args: any[]) => void, d?: number, ...args: any[]) =>
    schedule(cb, d ?? 0, args, Math.max(1, Number(d) || 1))) as typeof setInterval;
  globalThis.clearInterval = cancel as typeof clearInterval;

  const advanceBy = (ms: number) => {
    const target = now + ms;
    while (true) {
      tasks.sort((a, b) => a.due - b.due || a.id - b.id);
      const nextIdx = tasks.findIndex((task) => !task.cancelled && task.due <= target);
      if (nextIdx < 0) break;
      const [task] = tasks.splice(nextIdx, 1);
      now = task.due;
      if (task.interval && !task.cancelled) {
        task.due = now + task.interval;
        tasks.push(task);
      }
      task.callback(...task.args);
    }
    now = target;
  };

  try {
    return fn(advanceBy);
  } finally {
    RandomService.getInstance().clearForcedRolls();
    globalThis.setTimeout = original.setTimeout;
    globalThis.clearTimeout = original.clearTimeout;
    globalThis.setInterval = original.setInterval;
    globalThis.clearInterval = original.clearInterval;
  }
}

test('WinManager.canContinueMatch skips Continue when lone human finishes against bots, but keeps it for multi-human or bot 1st', () => {
  const wm = new WinManager();

  // Case 1: Solo human + 3 bots; human finishes 1st -> must NOT ask to continue watching bots
  const soloPlayers = [
    createPlayer('h1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4),
    createPlayer('b1', 'Bot 1', PlayerColor.GREEN, 'BOT_NORMAL', 4),
    createPlayer('b2', 'Bot 2', PlayerColor.YELLOW, 'BOT_NORMAL', 4),
    createPlayer('b3', 'Bot 3', PlayerColor.BLUE, 'BOT_NORMAL', 4),
  ];
  const soloRanks: string[] = [];
  wm.registerWinner(soloPlayers[0], soloRanks);
  assert.equal(wm.isGameComplete(soloPlayers, soloRanks), false);
  assert.equal(
    wm.canContinueMatch(soloPlayers, soloRanks),
    false,
    'Solo human winning 1st should not be offered Continue to watch bots'
  );

  // Case 2: Solo human + 3 bots; Bot 1 finishes 1st -> human is still playing, so Continue IS offered
  const botFirstPlayers = [
    createPlayer('h1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4),
    createPlayer('b1', 'Bot 1', PlayerColor.GREEN, 'BOT_NORMAL', 4),
    createPlayer('b2', 'Bot 2', PlayerColor.YELLOW, 'BOT_NORMAL', 4),
    createPlayer('b3', 'Bot 3', PlayerColor.BLUE, 'BOT_NORMAL', 4),
  ];
  const botFirstRanks: string[] = [];
  wm.registerWinner(botFirstPlayers[1], botFirstRanks);
  assert.equal(
    wm.canContinueMatch(botFirstPlayers, botFirstRanks),
    true,
    'When a bot finishes 1st and human still plays, Continue must remain available'
  );

  // Case 3: 2 Humans + 2 bots; Human 1 finishes 1st -> Human 2 still plays, so Continue IS offered
  const multiHuman = [
    createPlayer('h1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4),
    createPlayer('h2', 'Jogador 2', PlayerColor.GREEN, 'HUMAN', 4),
    createPlayer('b1', 'Bot 1', PlayerColor.YELLOW, 'BOT_NORMAL', 4),
    createPlayer('b2', 'Bot 2', PlayerColor.BLUE, 'BOT_NORMAL', 4),
  ];
  const multiRanks: string[] = [];
  wm.registerWinner(multiHuman[0], multiRanks);
  assert.equal(
    wm.canContinueMatch(multiHuman, multiRanks),
    true,
    'When another human player remains unfinished, Continue must remain available'
  );
});

test('GameEngine concludes match directly when lone human finishes 1st against bots via debugForceWin', () => {
  withFakeTimers((advanceBy) => {
    const cfg = getDefaultGameConfig('Classic', 4);
    const players = [
      createPlayer('h1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4),
      createPlayer('b1', 'Bot Luna', PlayerColor.GREEN, 'BOT_NORMAL', 4),
      createPlayer('b2', 'Bot Thor', PlayerColor.YELLOW, 'BOT_NORMAL', 4),
      createPlayer('b3', 'Bot Maya', PlayerColor.BLUE, 'BOT_NORMAL', 4),
    ];
    const engine = new GameEngine(cfg, players);
    let finishedPayload: any = null;
    let gameOverPayload: any = null;
    engine.getEvents().on(GameEventType.PLAYER_FINISHED, (payload) => {
      finishedPayload = payload;
    });
    engine.getEvents().on(GameEventType.GAME_FINISHED, (payload) => {
      gameOverPayload = payload;
    });

    engine.start();
    const winner = engine.debugForceWin();
    assert.ok(winner);
    assert.equal(winner.id, 'h1');
    assert.ok(finishedPayload);
    assert.equal(finishedPayload.canContinue, false, 'Solo human win must emit canContinue=false');
    assert.equal(
      engine.continueAfterWinner(),
      false,
      'continueAfterWinner must be disabled when no human remains'
    );

    advanceBy(2000);
    assert.ok(gameOverPayload, 'Match must auto-conclude into GAME_FINISHED');
    assert.equal(engine.getState().phase, TurnPhase.GAME_OVER);
    assert.equal(gameOverPayload.winner.id, 'h1');
    engine.destroy();
  });
});

test('KillStreakRewards evaluates thresholds 3, 6, 10, 14 and caps dice charges at 3', () => {
  assert.deepEqual(evaluateKillMilestones(0, 2), []);

  const m3 = evaluateKillMilestones(2, 3);
  assert.equal(m3.length, 1);
  assert.equal(m3[0].tier, 'HUNTER');
  assert.equal(m3[0].extraRollsAwarded, 0);
  assert.equal(m3[0].diceChargesAwarded, 1);

  const m6 = evaluateKillMilestones(5, 6);
  assert.equal(m6.length, 1);
  assert.equal(m6[0].tier, 'RAMPAGE');
  assert.equal(m6[0].extraRollsAwarded, 1);
  assert.equal(m6[0].diceChargesAwarded, 1);

  const m10 = evaluateKillMilestones(9, 10);
  assert.equal(m10.length, 1);
  assert.equal(m10[0].tier, 'APEX');
  assert.equal(m10[0].extraRollsAwarded, 2);
  assert.equal(m10[0].refillDiceCharges, true);

  const m14 = evaluateKillMilestones(13, 14);
  assert.equal(m14.length, 1);
  assert.equal(m14[0].threshold, 14);
  assert.equal(m14[0].extraRollsAwarded, 2);

  // Applying jump 5 -> 6 with a revenge kill: +1 extra roll, +1 (milestone) +1 (revenge) = +2 dice charges capped at 3
  const player = createPlayer('p1', 'P1', PlayerColor.RED, 'HUMAN', 4);
  player.guardianDiceCharges = 2;
  const summary = applyKillAndRevengeRewards(player, 5, 6, true);
  assert.equal(summary.extraRollsAdded, 1);
  assert.equal(summary.diceChargesAdded, 1); // capped from 2 -> 3
  assert.equal(player.pendingExtraRolls, 1);
  assert.equal(player.guardianDiceCharges, MAX_GUARDIAN_DICE_CHARGES);
});

test('GameEngine records Vingança targets on capture, triggers CRITICAL_ONLY Fatality & awards +1 dice charge on payback, plus grants extra rolls at 6 kills', () => {
  withFakeTimers((advanceBy) => {
    const cfg = getDefaultGameConfig('Classic', 2);
    const players = [
      createPlayer('h1', 'Jogador 1', PlayerColor.RED, 'HUMAN', 4),
      createPlayer('h2', 'Jogador 2', PlayerColor.GREEN, 'HUMAN', 4),
    ];
    const engine = new GameEngine(cfg, players);
    engine.setFatalityMode('CRITICAL_ONLY');
    engine.setSpeedMultiplier(2);

    const fatalityEvents: any[] = [];
    const milestoneEvents: any[] = [];
    const extraTurnEvents: any[] = [];

    engine.getEvents().on(GameEventType.FATALITY_STARTED, (ev) => fatalityEvents.push(ev));
    engine.getEvents().on(GameEventType.KILL_MILESTONE_AWARDED, (ev) => milestoneEvents.push(ev));
    engine.getEvents().on(GameEventType.EXTRA_TURN_AWARDED, (ev) => extraTurnEvents.push(ev));

    // Helper: pick an unsafe cell along Red's path (offset 4 -> track cell 4, not safe)
    const unsafeCell = (COLOR_PATHS[PlayerColor.RED].startIndex + 4) % 52;
    assert.equal(SAFE_CELL_INDICES.includes(unsafeCell), false);

    // Step 1: Player 2 captures Player 1's piece -> Player 1 marks Player 2 as Vingança target
    engine.start();
    // Place a second piece on the board for both players so single-piece auto-move doesn't fire before manual movePiece()
    players[0].pieces[0].state = PieceState.BOARD;
    players[0].pieces[0].boardPosition = unsafeCell;
    players[0].pieces[0].progress = 4;
    players[0].pieces[1].state = PieceState.BOARD;
    players[0].pieces[1].boardPosition = COLOR_PATHS[PlayerColor.RED].startIndex;
    players[0].pieces[1].progress = 0;

    players[1].pieces[0].state = PieceState.BOARD;
    players[1].pieces[0].boardPosition = (unsafeCell + 50) % 52;
    players[1].pieces[0].progress = 41;
    players[1].pieces[1].state = PieceState.BOARD;
    players[1].pieces[1].boardPosition = COLOR_PATHS[PlayerColor.GREEN].startIndex;
    players[1].pieces[1].progress = 0;

    (engine as any).state.activePlayerIndex = 1;
    (engine as any).startTurn();
    RandomService.getInstance().forceNextRoll(2);
    assert.equal(engine.rollDice(), 2);
    advanceBy(500); // settle roll
    assert.equal(engine.movePiece(players[1].pieces[0].id), true);
    advanceBy(4000); // finish hop + capture/fatality + extra turn for capture

    assert.equal(
      players[0].revengeTargetIds.includes(players[1].id),
      true,
      'Victim player must mark attacker as Vingança target'
    );

    // Step 2: Now Player 1 is at 5 kills and guardianDiceCharges=1; executes payback capture on Player 2!
    // Put Player 2 at low progress (4) so ONLY revenge qualifies it for CRITICAL_ONLY Fatality!
    players[0].stats.piecesCaptured = 5;
    players[0].guardianDiceCharges = 1;
    players[1].pieces[0].state = PieceState.BOARD;
    players[1].pieces[0].boardPosition = unsafeCell;
    players[1].pieces[0].progress = 4;

    players[0].pieces[0].state = PieceState.BOARD;
    players[0].pieces[0].boardPosition = (unsafeCell + 50) % 52;
    players[0].pieces[0].progress = 2;

    fatalityEvents.length = 0;
    milestoneEvents.length = 0;
    extraTurnEvents.length = 0;

    (engine as any).clearTurnTimer();
    (engine as any).turnToken++;
    (engine as any).state.activePlayerIndex = 0;
    (engine as any).startTurn();
    RandomService.getInstance().forceNextRoll(2);
    assert.equal(engine.rollDice(), 2);
    advanceBy(500);
    assert.equal(engine.movePiece(players[0].pieces[0].id), true);
    advanceBy(6000); // hop + full Vingança fatality + capture bonus extra turn

    const revengeFatality = fatalityEvents.find((ev) => ev.isRevenge === true);
    assert.ok(revengeFatality, 'Vingança capture must trigger FATALITY_STARTED with isRevenge=true under CRITICAL_ONLY');
    assert.equal(players[0].revengeTargetIds.includes(players[1].id), false, 'Completed revenge clears target');
    assert.equal(players[1].revengeTargetIds.includes(players[0].id), true, 'New victim marks Player 1 for revenge');
    assert.equal(players[0].stats.piecesCaptured, 6);
    assert.equal(players[0].guardianDiceCharges, 3, '1 + 1 (revenge) + 1 (6-kill milestone) = 3 charges');
    assert.equal(players[0].pendingExtraRolls, 1, 'Crossing 6 kills must bank +1 extra roll');
    assert.ok(
      milestoneEvents.some((ev) => ev.milestone.threshold === 6),
      'KILL_MILESTONE_AWARDED must fire for threshold 6'
    );

    // Step 3: Player 1 takes their capture bonus turn, rolls a 1 (non-6, non-capture, non-finish).
    // The banked pendingExtraRolls (1) must immediately grant ANOTHER roll to Player 1!
    extraTurnEvents.length = 0;
    assert.equal(engine.getActivePlayer().id, players[0].id);
    assert.equal(engine.getState().phase, TurnPhase.WAITING_FOR_ROLL);

    RandomService.getInstance().forceNextRoll(1);
    assert.equal(engine.rollDice(), 1);
    advanceBy(500);
    // Sole active piece or manual move
    if (engine.getState().phase === TurnPhase.SELECTING_PIECE) {
      engine.movePiece(players[0].pieces[0].id);
    }
    advanceBy(2500);

    assert.equal(players[0].pendingExtraRolls, 0, 'Banked kill-streak extra roll must be consumed');
    assert.equal(engine.getActivePlayer().id, players[0].id, 'Player 1 must retain turn via kill-streak extra roll');
    assert.equal(engine.getState().phase, TurnPhase.WAITING_FOR_ROLL);
    assert.ok(extraTurnEvents.length >= 1, 'EXTRA_TURN_AWARDED must fire for kill-streak extra roll');

    engine.destroy();
  });
});

test('BotBrain hunts Vingança capture over normal capture, while preserving willFinish focus', () => {
  const cfg = getDefaultGameConfig('Classic', 4);
  const mv = new MoveValidator(cfg);
  const brain = new BotBrain(mv);

  const bot = createPlayer('bot1', 'Luna', PlayerColor.RED, 'BOT_HARD', 4);
  const nemesis = createPlayer('nem', 'Thor', PlayerColor.GREEN, 'HUMAN', 4);
  const other = createPlayer('oth', 'Maya', PlayerColor.YELLOW, 'HUMAN', 4);
  bot.revengeTargetIds = [nemesis.id];
  const all = [bot, nemesis, other];

  // Setup:
  // bot piece 0 at progress 1 (boardPos 1) can move +3 to unsafe cell 4 -> captures 'other'
  // bot piece 1 at progress 8 (boardPos 8) can move +3 to unsafe cell 11 -> captures 'nemesis' (revenge!)
  bot.pieces[0].state = PieceState.BOARD;
  bot.pieces[0].boardPosition = (COLOR_PATHS[PlayerColor.RED].startIndex + 1) % 52;
  bot.pieces[0].progress = 1;
  other.pieces[0].state = PieceState.BOARD;
  other.pieces[0].boardPosition = (COLOR_PATHS[PlayerColor.RED].startIndex + 4) % 52;
  other.pieces[0].progress = 10;

  bot.pieces[1].state = PieceState.BOARD;
  bot.pieces[1].boardPosition = (COLOR_PATHS[PlayerColor.RED].startIndex + 8) % 52;
  bot.pieces[1].progress = 8;
  nemesis.pieces[0].state = PieceState.BOARD;
  nemesis.pieces[0].boardPosition = (COLOR_PATHS[PlayerColor.RED].startIndex + 11) % 52;
  nemesis.pieces[0].progress = 10;

  const pickedCapture = brain.selectBestMove(bot, [bot.pieces[0], bot.pieces[1]], 3, all, 3);
  assert.equal(
    pickedCapture?.id,
    bot.pieces[1].id,
    'Hard bot must prefer capturing its Vingança target over a normal rival'
  );

  // Also check Normal bot prefers revenge capture
  bot.type = 'BOT_NORMAL';
  const pickedNormal = brain.selectBestMove(bot, [bot.pieces[0], bot.pieces[1]], 3, all, 3);
  assert.equal(
    pickedNormal?.id,
    bot.pieces[1].id,
    'Normal bot must prefer capturing its Vingança target over a normal rival'
  );

  // Now put bot.pieces[0] 3 steps from finishing (HOME_PATH progress 2 -> 5/56 = FINISHED!)
  // Bot must NOT lose focus on winning/finishing a piece even when a revenge capture is available
  bot.pieces[0].state = PieceState.HOME_PATH;
  bot.pieces[0].boardPosition = -1;
  bot.pieces[0].homeProgress = 2;
  bot.pieces[0].progress = 53;

  bot.type = 'BOT_HARD';
  const pickedFinishHard = brain.selectBestMove(bot, [bot.pieces[0], bot.pieces[1]], 3, all, 3);
  assert.equal(
    pickedFinishHard?.id,
    bot.pieces[0].id,
    'Hard bot must keep focus on finishing a piece over chasing revenge'
  );

  bot.type = 'BOT_NORMAL';
  const pickedFinishNormal = brain.selectBestMove(bot, [bot.pieces[0], bot.pieces[1]], 3, all, 3);
  assert.equal(
    pickedFinishNormal?.id,
    bot.pieces[0].id,
    'Normal bot must keep focus on finishing a piece over chasing revenge'
  );
});

test('BotBrain does not sacrifice safe tiles just to stalk a Vingança target', () => {
  const cfg = getDefaultGameConfig('Classic', 4);
  const mv = new MoveValidator(cfg);
  const brain = new BotBrain(mv);

  const bot = createPlayer('bot1', 'Luna', PlayerColor.RED, 'BOT_NORMAL', 4);
  const nemesis = createPlayer('nem', 'Thor', PlayerColor.GREEN, 'HUMAN', 4);
  bot.revengeTargetIds = [nemesis.id];
  const all = [bot, nemesis];

  const redStart = COLOR_PATHS[PlayerColor.RED].startIndex;
  // Find a safe cell reachable by a roll of 2 from piece 0
  let safeOrigin = redStart;
  for (let i = 0; i < 52; i++) {
    if (mv.isCellSafe((i + 2) % 52) && !mv.isCellSafe(i)) {
      safeOrigin = i;
      break;
    }
  }
  bot.pieces[0].state = PieceState.BOARD;
  bot.pieces[0].boardPosition = safeOrigin;
  bot.pieces[0].progress = 12;

  // Piece 1 can move +2 onto an unsafe tile that stalks nemesis (3 tiles ahead)
  const stalkOrigin = (safeOrigin + 20) % 52;
  const stalkTarget = (stalkOrigin + 2) % 52;
  bot.pieces[1].state = PieceState.BOARD;
  bot.pieces[1].boardPosition = stalkOrigin;
  bot.pieces[1].progress = 10;

  nemesis.pieces[0].state = PieceState.BOARD;
  nemesis.pieces[0].boardPosition = (stalkTarget + 3) % 52;
  nemesis.pieces[0].progress = 15;

  const picked = brain.selectBestMove(bot, [bot.pieces[0], bot.pieces[1]], 2, all, 2);
  assert.equal(
    picked?.id,
    bot.pieces[0].id,
    'Normal bot must prioritize safe-tile safety over stalking a revenge target'
  );
});

test('GameEngine escalates pacing dynamically as matches grow longer and near endgame', () => {
  const engine = new GameEngine(getDefaultGameConfig('Classic', 4));
  const state = (engine as any).state;

  state.currentTurn = 2;
  assert.equal(engine.getDynamicTempoFactor(), 1, 'Opening turns stay at baseline 1.0x tempo');

  state.currentTurn = 36;
  const midTempo = engine.getDynamicTempoFactor();
  assert.ok(midTempo > 1.15 && midTempo < 1.35, `Mid-game tempo should ramp up smoothly, got ${midTempo}`);

  state.currentTurn = 80;
  state.players[0].stats.piecesFinished = 3;
  const endgameTempo = engine.getDynamicTempoFactor();
  assert.ok(endgameTempo > midTempo && endgameTempo <= 1.45, `Endgame tempo should accelerate further up to 1.45x, got ${endgameTempo}`);
  assert.ok(engine.getEffectiveSpeedMultiplier() <= 3, 'Effective speed stays clamped at 3x');

  engine.destroy();
});

test('GameEngine caps revengeTargetIds to 1 active rival so Revenge stays focused', () => {
  const cfg = getDefaultGameConfig('Classic', 3);
  const victim = createPlayer('v', 'V', PlayerColor.RED, 'HUMAN', 4);
  const a1 = createPlayer('a1', 'A1', PlayerColor.GREEN, 'BOT_NORMAL', 4);
  const a2 = createPlayer('a2', 'A2', PlayerColor.YELLOW, 'BOT_NORMAL', 4);
  const engine = new GameEngine(cfg, [victim, a1, a2]);

  (engine as any).resolveCaptureCombatProgression(a1, [{ piece: victim.pieces[0], player: victim }], 0);
  assert.deepEqual(victim.revengeTargetIds, ['a1']);

  (engine as any).resolveCaptureCombatProgression(a2, [{ piece: victim.pieces[1], player: victim }], 0);
  assert.deepEqual(victim.revengeTargetIds, ['a2'], 'Only the latest attacker should remain marked for revenge');

  engine.destroy();
});
