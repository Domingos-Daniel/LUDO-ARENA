import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_POWER_IDS,
  createBotPowerHand,
  createInitialPowerSlots,
  normalizePowerHand,
} from '../src/game/modes/PowerCatalog';
import {
  TOURNAMENT_SCHEMA_VERSION,
  advanceTournamentStage,
  buildTournamentMatchConfig,
  computeStepsRemainingToThrone,
  createTournamentState,
  resolveSecondChanceDuel,
  resolveTournamentMatchResult,
} from '../src/game/modes/TournamentManager';
import { COLOR_PATHS } from '../src/game/board/BoardPath';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { BotBrain } from '../src/game/bots/BotBrain';
import { CaptureManager } from '../src/game/core/CaptureManager';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { TurnPhase } from '../src/game/core/GameState';
import { MoveValidator } from '../src/game/core/MoveValidator';
import { createPlayer } from '../src/game/players/Player';
import { RandomService } from '../src/services/RandomService';
import { StorageService } from '../src/services/StorageService';

test('PowerCatalog normalizes 3 unique powers, builds slots, and rotates bot presets', () => {
  const normalized = normalizePowerHand(['WALL', 'WALL', 'SWAP', 'IMPULSE', 'GUARDIAN_FURY']);
  assert.deepEqual(normalized, ['WALL', 'SWAP', 'IMPULSE']);

  const filled = normalizePowerHand(['GUARDIAN_FURY']);
  assert.equal(filled.length, 3);
  assert.equal(new Set(filled).size, 3);
  assert.equal(filled[0], 'GUARDIAN_FURY');

  const slots = createInitialPowerSlots(['IMPULSE', 'WALL', 'SWAP']);
  assert.equal(slots.length, 3);
  assert.ok(slots.every((s) => s.charges === 1 && s.maxCharges === 1));

  const bot0 = createBotPowerHand(0);
  const bot1 = createBotPowerHand(1);
  assert.equal(bot0.length, 3);
  assert.equal(bot1.length, 3);
  assert.ok(bot0.every((id) => ALL_POWER_IDS.includes(id)));
});

test('IMPULSE adds +2 steps to board pawns without bypassing base exit roll of 6', async () => {
  const config = getDefaultGameConfig('Power', 2);
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX', ['IMPULSE', 'WALL', 'MIST_SHIELD']);
  const p2 = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'ONI', ['IMPULSE', 'WALL', 'SWAP']);

  // Put p1.pieces[0] on board at RED start + 2; keep pieces[1..3] in BASE
  p1.pieces[0].state = PieceState.BOARD;
  p1.pieces[0].boardPosition = (COLOR_PATHS[PlayerColor.RED].startIndex + 2) % 52;
  p1.pieces[0].progress = 2;

  const engine = new GameEngine(config, [p1, p2]);
  engine.setSpeedMultiplier(2);
  engine.start();

  // Roll 4 -> cannot exit BASE, even with IMPULSE (+2 = 6)!
  RandomService.getInstance().forceNextRoll(4);
  engine.rollDice();
  await new Promise((r) => setTimeout(r, 350));

  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);
  assert.equal(engine.usePower('IMPULSE'), true);
  assert.equal(p1.activeImpulseBonus, 2);
  assert.equal(engine.getEffectiveDiceValue(), 6);
  // Only pieces[0] is valid; pieces[1..3] in BASE cannot exit because baseDiceValue === 4
  assert.deepEqual(engine.getState().validPieceIds, [p1.pieces[0].id]);

  // Max 1 power per turn
  assert.equal(engine.canUsePower('WALL'), false);

  await new Promise((r) => setTimeout(r, 250));
  assert.equal(p1.pieces[0].progress, 8);
  engine.destroy();
});

test('IMPULSE captures at its final cell and still resolves that cell Power rune', async () => {
  const config = getDefaultGameConfig('Power', 2);
  const human = createPlayer('impulse-human', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX', ['IMPULSE', 'WALL', 'MIST_SHIELD']);
  const bot = createPlayer('impulse-bot', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI', ['IMPULSE', 'WALL', 'SWAP']);

  // Red Phoenix cell 4 is both the +2 IMPULSE destination and a BOOST rune.
  human.pieces[0].state = PieceState.BOARD;
  human.pieces[0].boardPosition = 0;
  human.pieces[0].progress = 0;
  bot.pieces[0].state = PieceState.BOARD;
  bot.pieces[0].boardPosition = 4;
  bot.pieces[0].progress = 43;
  bot.pieces[1].state = PieceState.BOARD;
  bot.pieces[1].boardPosition = 7;
  bot.pieces[1].progress = 46;

  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(3);
  engine.setFatalityMode('REDUCED');
  const terrainEvents: any[] = [];
  let fatalityStarted = false;
  engine.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (event) => { terrainEvents.push(event); });
  engine.getEvents().on(GameEventType.FATALITY_STARTED, () => { fatalityStarted = true; });

  engine.start();
  RandomService.getInstance().forceNextRoll(2);
  engine.rollDice();
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);
  assert.equal(engine.usePower('IMPULSE'), true);
  assert.equal(engine.movePiece(human.pieces[0].id), true);

  const deadline = Date.now() + 2000;
  while (terrainEvents.length < 2 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(bot.pieces[0].state, PieceState.BASE, 'the unprotected rival on the impulse destination is captured');
  assert.equal(fatalityStarted, true, 'the nearby rival is eliminated by the chained Fatality rune');
  assert.deepEqual(terrainEvents.map((event) => event.effect), ['BOOST', 'FATALITY'], 'the second rune at the boost destination also activates');
  assert.equal(bot.pieces[1].state, PieceState.BASE, 'the chained Fatality removes its target');
  assert.equal(human.pieces[0].boardPosition, 7, 'the executing piece occupies the eliminated rival square');
  engine.destroy();
});

test('pause freezes in flight engine timers and the turn clock until resume', async () => {
  const config = getDefaultGameConfig('Blitz', 2);
  config.extraTurnOnSix = false;
  config.turnTimeLimitSeconds = 3;
  const human = createPlayer('pause-human', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const bot = createPlayer('pause-bot', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI');
  human.pieces[0].state = PieceState.BOARD;
  human.pieces[0].boardPosition = 1;
  human.pieces[0].progress = 1;

  const engine = new GameEngine(config, [human, bot]);
  engine.setSpeedMultiplier(3);
  engine.start();
  RandomService.getInstance().forceNextRoll(2);
  engine.rollDice();
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.equal(engine.movePiece(human.pieces[0].id), true);
  assert.equal(engine.getState().phase, TurnPhase.ANIMATING_MOVE);

  const timeRemainingAtPause = engine.getState().turnTimeRemaining;
  engine.pause();
  await new Promise((resolve) => setTimeout(resolve, 1150));
  assert.equal(engine.isPaused(), true);
  assert.equal(engine.getState().phase, TurnPhase.ANIMATING_MOVE, 'landing and turn timers stay frozen while paused');
  assert.equal(engine.getState().turnTimeRemaining, timeRemainingAtPause, 'Blitz clock does not tick while paused');
  assert.equal(engine.rollDice(), null, 'game input is blocked while paused');

  engine.resume();
  await new Promise((resolve) => setTimeout(resolve, 500));
  assert.equal(engine.isPaused(), false);
  assert.notEqual(engine.getState().phase, TurnPhase.ANIMATING_MOVE, 'the pending turn resumes after unpausing');
  engine.destroy();
});

test('WALL blocks opponent passage on a single piece, resists capture, and expires on owner next turn', () => {
  const config = getDefaultGameConfig('Power', 2);
  const validator = new MoveValidator(config);
  const captureMgr = new CaptureManager(true);

  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'GOLEM', ['WALL', 'IMPULSE', 'SWAP']);
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM', ['IMPULSE', 'WALL', 'SWAP']);

  // Unsafe tile 3
  p1.pieces[0].state = PieceState.BOARD;
  p1.pieces[0].boardPosition = 3;
  p1.pieces[0].progress = 3;
  p1.pieces[0].isWall = true;
  p1.pieces[0].shielded = true;

  // Opponent p2 at tile 1 trying to roll 4 (passing over tile 3) or 2 (landing on tile 3)
  p2.pieces[0].state = PieceState.BOARD;
  p2.pieces[0].boardPosition = 1;
  p2.pieces[0].progress = 14;

  const evalPass = validator.evaluateMove(p2.pieces[0], 4, [p1, p2], 4);
  assert.equal(evalPass.canMove, false, 'Muralha single piece must block opponent passage');

  const evalLand = validator.evaluateMove(p2.pieces[0], 2, [p1, p2], 2);
  assert.equal(evalLand.canMove, false, 'Muralha single piece must block landing on it');

  const capAttempt = captureMgr.executeCapture(3, p2, [p1, p2]);
  assert.equal(capAttempt.hasCaptured, false, 'Muralha piece cannot be captured');
  assert.equal(p1.pieces[0].state, PieceState.BOARD);
  assert.equal(p1.pieces[0].shielded, true, 'Muralha already blocks the capture, so the shield remains available');

  // Verify GameEngine clears isWall at start of owner's turn
  const engine = new GameEngine(config, [p1, p2]);
  engine.setSpeedMultiplier(2);
  engine.start();
  assert.equal(p1.pieces[0].isWall, false, 'Muralha barrier clears at start of owner turn');
  engine.destroy();
});

test('MIST_SHIELD absorbs one capture attempt and emits SHIELD_CONSUMED', async () => {
  const config = getDefaultGameConfig('Power', 2);
  config.extraTurnOnSix = false;
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'LEVIATHAN', ['MIST_SHIELD', 'IMPULSE', 'SWAP']);
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI', ['IMPULSE', 'WALL', 'SWAP']);

  // Keep this capture off Power runes so the test measures MIST_SHIELD only.
  // Tile 10 is now an intentional Fatality rune for p1's Leviathan.
  p1.pieces[0].state = PieceState.BOARD;
  p1.pieces[0].boardPosition = 4;
  p1.pieces[0].progress = 4;

  p2.pieces[0].state = PieceState.BOARD;
  p2.pieces[0].boardPosition = 9;
  p2.pieces[0].progress = 22;
  p2.pieces[0].shielded = true;

  const engine = new GameEngine(config, [p1, p2]);
  engine.setSpeedMultiplier(3);

  let shieldConsumedCount = 0;
  engine.getEvents().on(GameEventType.SHIELD_CONSUMED, (data) => {
    shieldConsumedCount++;
    assert.equal(data.piece.id, p2.pieces[0].id);
  });

  engine.start();
  RandomService.getInstance().forceNextRoll(5); // p1 rolls 5 -> lands on tile 9
  engine.rollDice();

  await new Promise((r) => setTimeout(r, 260));
  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);
  assert.equal(engine.movePiece(p1.pieces[0].id), true);

  await new Promise((r) => setTimeout(r, 550));
  assert.equal(shieldConsumedCount, 1);
  assert.equal(p2.pieces[0].shielded, false, 'Shield must shatter after absorbing capture');
  assert.equal(p2.pieces[0].state, PieceState.BOARD, 'Shielded pawn must survive on board');
  engine.destroy();
});

test('SWAP exchanges board positions, recomputes progress, and excludes safe cells, walls, and skip cells', () => {
  const config = getDefaultGameConfig('Power', 2);
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'SCARAB', ['SWAP', 'IMPULSE', 'WALL']);
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM', ['IMPULSE', 'WALL', 'SWAP']);

  // p1 piece at tile 4 (unsafe, progress 4 from RED start 0)
  p1.pieces[0].state = PieceState.BOARD;
  p1.pieces[0].boardPosition = 4;
  p1.pieces[0].progress = 4;

  // p2 piece 0 on safe star 8 -> excluded
  p2.pieces[0].state = PieceState.BOARD;
  p2.pieces[0].boardPosition = 8;
  p2.pieces[0].progress = 47;

  // p2 piece 1 with isWall on unsafe tile 20 -> excluded
  p2.pieces[1].state = PieceState.BOARD;
  p2.pieces[1].boardPosition = 20;
  p2.pieces[1].progress = 7;
  p2.pieces[1].isWall = true;

  // p2 piece 2 on RED skip cell (51) -> excluded for RED player!
  p2.pieces[2].state = PieceState.BOARD;
  p2.pieces[2].boardPosition = (COLOR_PATHS[PlayerColor.RED].startIndex + 51) % 52;
  p2.pieces[2].progress = 38;

  // p2 piece 3 on unsafe tile 45 -> eligible!
  p2.pieces[3].state = PieceState.BOARD;
  p2.pieces[3].boardPosition = 45;
  p2.pieces[3].progress = 32;

  const engine = new GameEngine(config, [p1, p2]);
  engine.start();

  const eligible = engine.getEligibleSwapTargets(p1);
  assert.deepEqual(eligible.map((e) => e.piece.id), [p2.pieces[3].id]);

  assert.equal(engine.usePower('SWAP', p2.pieces[3].id), true);
  assert.equal(p1.pieces[0].boardPosition, 45);
  assert.equal(p1.pieces[0].progress, 45);
  assert.equal(p2.pieces[3].boardPosition, 4);
  // GREEN startIndex is 13 -> (4 - 13 + 52) % 52 === 43
  assert.equal(p2.pieces[3].progress, 43);
  engine.destroy();
});

test('YARD_MAGNET deploys a pawn from BASE without 6 and supports rescue passTurnAfterNoMoves', async () => {
  const config = getDefaultGameConfig('Power', 2);
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX', ['YARD_MAGNET', 'IMPULSE', 'SWAP']);
  const p2 = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'ONI', ['IMPULSE', 'WALL', 'SWAP']);

  const engine = new GameEngine(config, [p1, p2]);
  engine.setSpeedMultiplier(3);
  engine.start();

  let rescueNotified = false;
  engine.getEvents().on(GameEventType.NO_VALID_MOVES, (data) => {
    if (data.canRescueWithPower) rescueNotified = true;
  });

  // All pawns in BASE -> roll 2 -> rescue window opens!
  RandomService.getInstance().forceNextRoll(2);
  engine.rollDice();
  await new Promise((r) => setTimeout(r, 260));

  assert.equal(rescueNotified, true);
  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);

  // Use YARD_MAGNET -> deploys pawn 0 onto RED startIndex, recomputes valid moves, and auto-moves sole piece!
  assert.equal(engine.usePower('YARD_MAGNET'), true);
  assert.equal(p1.pieces[0].state, PieceState.BOARD);

  await new Promise((r) => setTimeout(r, 260));
  assert.equal(p1.pieces[0].progress, 2, 'Deployed pawn should move by the rolled 2');
  engine.destroy();

  // Also test passing turn from rescue window
  const p1b = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX', ['YARD_MAGNET', 'IMPULSE', 'SWAP']);
  const p2b = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'ONI', ['IMPULSE', 'WALL', 'SWAP']);
  const engine2 = new GameEngine(config, [p1b, p2b]);
  engine2.setSpeedMultiplier(3);
  engine2.start();
  RandomService.getInstance().forceNextRoll(3);
  engine2.rollDice();
  await new Promise((r) => setTimeout(r, 260));
  assert.equal(engine2.passTurnAfterNoMoves(), true);
  await new Promise((r) => setTimeout(r, 350));
  assert.equal(engine2.getState().activePlayerIndex, 1);
  engine2.destroy();
});

test('GUARDIAN_FURY forces Fatality on low-progress capture while respecting OFF and REDUCED accessibility modes', async () => {
  const runFuryScenario = async (mode: 'CRITICAL_ONLY' | 'REDUCED' | 'OFF') => {
    const config = getDefaultGameConfig('Power', 2);
    const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'ONI', ['GUARDIAN_FURY', 'IMPULSE', 'SWAP']);
    const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM', ['IMPULSE', 'WALL', 'SWAP']);

    p1.pieces[0].state = PieceState.BOARD;
    p1.pieces[0].boardPosition = 2;
    p1.pieces[0].progress = 2;

    // Victim progress is 5 (normally below CRITICAL_ONLY threshold of 20)
    p2.pieces[0].state = PieceState.BOARD;
    p2.pieces[0].boardPosition = 5;
    p2.pieces[0].progress = 5;

    const engine = new GameEngine(config, [p1, p2]);
    engine.setSpeedMultiplier(3);
    engine.setFatalityMode(mode);

    let fatalityStarted = false;
    let wasReduced = false;
    engine.getEvents().on(GameEventType.FATALITY_STARTED, (data) => {
      fatalityStarted = true;
      wasReduced = Boolean(data.reduced);
    });

    engine.start();
    assert.equal(engine.usePower('GUARDIAN_FURY'), true);
    assert.equal(p1.furyArmed, true);

    RandomService.getInstance().forceNextRoll(3);
    engine.rollDice();

    // The player still has unused powers after GUARDIAN_FURY, so a real human
    // must choose the legal pawn instead of relying on the no-powers auto-move.
    await new Promise((r) => setTimeout(r, 240));
    assert.equal(engine.movePiece(p1.pieces[0].id), true);
    await new Promise((r) => setTimeout(r, 450));
    engine.skipFatality();
    await new Promise((r) => setTimeout(r, 120));
    engine.destroy();
    return { fatalityStarted, wasReduced };
  };

  const criticalRes = await runFuryScenario('CRITICAL_ONLY');
  assert.equal(criticalRes.fatalityStarted, true, 'GUARDIAN_FURY must force Fatality even under CRITICAL_ONLY');
  assert.equal(criticalRes.wasReduced, false);

  const reducedRes = await runFuryScenario('REDUCED');
  assert.equal(reducedRes.fatalityStarted, true);
  assert.equal(reducedRes.wasReduced, true, 'REDUCED accessibility mode must keep sequence reduced');

  const offRes = await runFuryScenario('OFF');
  assert.equal(offRes.fatalityStarted, false, 'OFF accessibility mode must disable Fatality even when armed');
});

test('BotBrain.selectBestPower selects valid tactical powers cleanly', () => {
  const config = getDefaultGameConfig('Power', 2);
  const validator = new MoveValidator(config);
  const brain = new BotBrain(validator);

  const bot = createPlayer('b1', 'Bot Thor', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'SCARAB', ['YARD_MAGNET', 'IMPULSE', 'GUARDIAN_FURY']);
  const opp = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');

  const pre = brain.selectBestPower(bot, 'BEFORE_ROLL', null, [bot, opp]);
  assert.equal(pre?.powerId, 'YARD_MAGNET');

  // Now put a bot piece on board threatening an opponent 5 tiles ahead with roll 3 -> IMPULSE (+2 = 5) unlocks capture!
  bot.powers = createInitialPowerSlots(['IMPULSE', 'GUARDIAN_FURY', 'MIST_SHIELD']);
  bot.pieces[0].state = PieceState.BOARD;
  bot.pieces[0].boardPosition = 14;
  bot.pieces[0].progress = 1;
  opp.pieces[0].state = PieceState.BOARD;
  opp.pieces[0].boardPosition = 19;
  opp.pieces[0].progress = 19;

  const post = brain.selectBestPower(bot, 'SELECTING_PIECE', 3, [bot, opp]);
  assert.equal(post?.powerId, 'IMPULSE');
});

test('TournamentManager handles 3-stage progression, Final modifiers, Segunda Chance duel, missing steps, and StorageService persistence', () => {
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'Bot Luna', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM');
  const p3 = createPlayer('p3', 'Bot Thor', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'SCARAB');
  const p4 = createPlayer('p4', 'Bot Maya', PlayerColor.BLUE, 'BOT_NORMAL', 4, 'LEVIATHAN');

  // 4-player tournament: Top 2 advance
  let cup = createTournamentState({
    playerCount: 4,
    powersEnabled: false,
    seats: [
      { color: PlayerColor.RED, name: 'Humano', type: 'HUMAN', pieceStyle: 'PHOENIX' },
      { color: PlayerColor.GREEN, name: 'Bot Luna', type: 'BOT_NORMAL', pieceStyle: 'WYRM' },
      { color: PlayerColor.YELLOW, name: 'Bot Thor', type: 'BOT_NORMAL', pieceStyle: 'SCARAB' },
      { color: PlayerColor.BLUE, name: 'Bot Maya', type: 'BOT_NORMAL', pieceStyle: 'LEVIATHAN' },
    ],
  });
  assert.equal(cup.stage, 'ROUND_1');
  assert.equal(cup.schemaVersion, TOURNAMENT_SCHEMA_VERSION);

  // p1 has 2 finished pieces (112) and 1 piece at progress 50 -> 4*56 = 224, current = 162 -> 62 steps missing
  p1.pieces[0].progress = 56;
  p1.pieces[1].progress = 56;
  p1.pieces[2].progress = 50;
  p1.pieces[3].progress = 0;
  assert.equal(computeStepsRemainingToThrone(p1), 62);

  // Place 2nd in Round 1 -> advances to Semifinal
  const r1 = resolveTournamentMatchResult(cup, [p2, p1, p3, p4], 'p1');
  assert.equal(r1.humanRank, 2);
  assert.equal(r1.advanced, true);
  assert.equal(r1.stepsMissingToThrone, 62);

  cup = advanceTournamentStage(r1.nextState);
  assert.equal(cup.stage, 'SEMIFINAL');
  assert.equal(cup.status, 'IN_PROGRESS');

  // Advance Semifinal -> Final applies finalStartDeployed + 18s timer
  const semi = resolveTournamentMatchResult(cup, [p1, p2, p3, p4], 'p1');
  assert.equal(semi.humanRank, 1);
  assert.equal(semi.stepsMissingToThrone, 0);
  cup = advanceTournamentStage(semi.nextState);
  assert.equal(cup.stage, 'FINAL');

  const finalConfig = buildTournamentMatchConfig(cup);
  assert.equal(finalConfig.finalStartDeployed, true);
  assert.equal(finalConfig.timerEnabled, true);
  assert.equal(finalConfig.turnTimeLimitSeconds, 18);

  // Win Final -> CHAMPION
  const finalWin = resolveTournamentMatchResult(cup, [p1, p2, p3, p4], 'p1');
  assert.equal(finalWin.isChampion, true);
  assert.equal(finalWin.nextState.status, 'CHAMPION');

  // Segunda Chance: last place (4th) in ROUND_1 -> REPESCAGEM_OFFERED; tie or win enters SEMIFINAL once
  const freshCup = createTournamentState({
    playerCount: 4,
    seats: cup.seats,
  });
  const lastRes = resolveTournamentMatchResult(freshCup, [p2, p3, p4, p1], 'p1');
  assert.equal(lastRes.canSecondChance, true);
  assert.equal(lastRes.nextState.status, 'REPESCAGEM_OFFERED');

  const tieWin = resolveSecondChanceDuel(lastRes.nextState, 4, 4);
  assert.equal(tieWin.won, true);
  assert.equal(tieWin.nextState.stage, 'SEMIFINAL');
  assert.equal(tieWin.nextState.secondChanceUsed, true);

  const duelLoss = resolveSecondChanceDuel(lastRes.nextState, 2, 5);
  assert.equal(duelLoss.won, false);
  assert.equal(duelLoss.nextState.status, 'ELIMINATED');

  // 2-player tournament grants finalBonusCharge on Final
  const cup2p = createTournamentState({
    playerCount: 2,
    seats: cup.seats.slice(0, 2),
  });
  const r1_2p = resolveTournamentMatchResult(cup2p, [p1, p2], 'p1');
  assert.equal(r1_2p.nextState.bonusFinalStartCharge, true);
  const semi2pCfg = buildTournamentMatchConfig(advanceTournamentStage(r1_2p.nextState));
  assert.equal(semi2pCfg.finalBonusCharge, true);

  // StorageService persistence round-trip & clear
  const storage = StorageService.getInstance();
  storage.saveTournamentState(cup);
  const loaded = storage.getTournamentState();
  assert.ok(loaded);
  assert.equal(loaded?.stage, 'FINAL');
  storage.clearTournamentState();
  assert.equal(storage.getTournamentState(), null);
});
