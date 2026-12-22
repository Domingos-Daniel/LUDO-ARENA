import test from 'node:test';
import assert from 'node:assert/strict';
import { SAFE_CELL_INDICES } from '../src/game/board/BoardPath';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';
import { getGuardianTerrainCell, getGuardianTerrainCells, getGuardianTerrainProfile, getPortalDestinationCell, getTerrainBoostSteps, isValidGuardianTerrainLayout } from '../src/game/modes/PowerTerrain';
import { RandomService } from '../src/services/RandomService';

test('each Power sector has three rune cells without replacing safe Ludo squares', () => {
  const colors = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
  const cells = colors.map(getGuardianTerrainCells);
  assert.deepEqual(cells, [[4, 6, 10], [17, 19, 23], [30, 32, 36], [43, 45, 49]]);
  assert.deepEqual(colors.map(getGuardianTerrainCell), [4, 17, 30, 43]);
  assert.equal(new Set(cells.flat()).size, 12);
  assert.ok(isValidGuardianTerrainLayout());
  assert.ok(cells.flat().every((cell) => !SAFE_CELL_INDICES.includes(cell)));
  assert.deepEqual([0, 1, 2].map((index) => getGuardianTerrainProfile('PHOENIX', index).effect), ['BOOST', 'FATALITY', 'PORTAL']);
  assert.deepEqual([0, 1, 2].map((index) => getGuardianTerrainProfile('ONI', index).effect), ['WALL', 'TRAP', 'FATALITY']);
  assert.equal(getPortalDestinationCell(10, [10, 32]), 32);
  assert.equal(getPortalDestinationCell(10, [10]), null);
});

test('terrain boost reports the exact number of remaining cells at the end of the track', () => {
  assert.equal(getTerrainBoostSteps(48), 2);
  assert.equal(getTerrainBoostSteps(49), 1);
  assert.equal(getTerrainBoostSteps(50), 0);
});

test('KILL_TRAP immediately eliminates on contact, uses no Fatality, and a shield absorbs it', async () => {
  const run = async (shielded: boolean) => {
    const config = getDefaultGameConfig('Power', 2);
    config.powersEnabled = false;
    const human = createPlayer('human', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
    const owner = createPlayer('owner', 'Guardião', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'GOLEM');
    const piece = human.pieces[0];
    piece.state = PieceState.BOARD;
    piece.boardPosition = 30;
    piece.progress = 30;
    piece.shielded = shielded;
    const engine = new GameEngine(config, [human, owner]);
    engine.setSpeedMultiplier(3);
    let quickCapture = false;
    let fatality = false;
    engine.getEvents().on(GameEventType.PIECE_CAPTURED, (event) => { quickCapture = event.reason === 'KILL_TRAP' && !event.fatalityHandled; });
    engine.getEvents().on(GameEventType.FATALITY_STARTED, () => { fatality = true; });
    engine.start();
    RandomService.getInstance().forceNextRoll(2);
    engine.rollDice();
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal(engine.movePiece(piece.id), true);
    const deadline = Date.now() + 1200;
    while (engine.getState().phase === 'ANIMATING_MOVE' && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 20));
    const result = { state: piece.state, shielded: piece.shielded, quickCapture, fatality, lost: human.stats.piecesLost, captured: owner.stats.piecesCaptured, engine };
    return result;
  };

  const lethal = await run(false);
  assert.equal(lethal.state, PieceState.BASE, 'unshielded piece is sent to base immediately');
  assert.equal(lethal.quickCapture, true, 'lethal trap uses the brief capture pop');
  assert.equal(lethal.fatality, false, 'lethal trap does not play a full Fatality');
  assert.equal(lethal.lost, 1);
  assert.equal(lethal.captured, 1);
  lethal.engine.destroy();

  const protectedPiece = await run(true);
  assert.equal(protectedPiece.state, PieceState.BOARD, 'shield saves the piece');
  assert.equal(protectedPiece.shielded, false, 'shield is consumed by the lethal rune');
  assert.equal(protectedPiece.quickCapture, false);
  assert.equal(protectedPiece.lost, 0);
  protectedPiece.engine.destroy();
});

test('Power terrain effects are distinct, consumable, lethal, and respawn after three rounds', async () => {
  const runLanding = async (pieceStart: number, pieceProgress: number, dice: number, ownerColor: PlayerColor, ownerStyle: 'PHOENIX' | 'ONI' | 'LEVIATHAN' | 'WYRM', actorStyle: 'PHOENIX' | 'ONI' | 'WYRM' = 'PHOENIX', victimPosition?: number, victimShielded = false, actorShielded = false) => {
    const config = getDefaultGameConfig('Power', 2);
    config.powersEnabled = false;
    const human = createPlayer('human', 'Você', PlayerColor.RED, 'HUMAN', 4, actorStyle);
    const rivalColor = ownerColor === PlayerColor.RED ? PlayerColor.YELLOW : ownerColor;
    const guardianOwner = createPlayer('owner', 'Guardião', rivalColor, 'BOT_NORMAL', 4, ownerStyle);
    const victim = guardianOwner.pieces[0];
    if (victimPosition !== undefined) {
      victim.state = PieceState.BOARD;
      victim.boardPosition = victimPosition;
      victim.progress = victimPosition;
      victim.shielded = victimShielded;
    }
    const piece = human.pieces[0];
    piece.state = PieceState.BOARD;
    piece.boardPosition = pieceStart;
    piece.progress = pieceProgress;
    piece.shielded = actorShielded;
    const engine = new GameEngine(config, [human, guardianOwner]);
    engine.setSpeedMultiplier(3);
    let terrain: any;
    let terrainTurn: number | null = null;
    let fatalityStarted = false;
    engine.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (event) => {
      terrain = event;
      terrainTurn = engine.getState().currentTurn;
    });
    engine.getEvents().on(GameEventType.FATALITY_STARTED, () => { fatalityStarted = true; });
    engine.start();
    engine.setFatalityMode('REDUCED');
    RandomService.getInstance().forceNextRoll(dice);
    engine.rollDice();
    const landingDeadline = Date.now() + 3000;
    while (!terrain && Date.now() < landingDeadline) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    const result = { position: piece.boardPosition, progress: piece.progress, state: piece.state, shielded: piece.shielded, isWall: piece.isWall, frozen: piece.frozen, frozenUntilTurn: piece.frozenUntilTurn, terrainTurn, victimState: victim.state, victimPosition: victim.boardPosition, victimShielded: victim.shielded, captured: human.stats.piecesCaptured, fatalityStarted, terrain, engine };
    return result;
  };

  const blessed = await runLanding(2, 2, 2, PlayerColor.RED, 'PHOENIX');
  assert.equal(blessed.position, 6, 'Phoenix rune lands at cell 4, then grants +2');
  assert.equal(blessed.progress, 6);
  assert.equal(blessed.terrain?.effect, 'BOOST');
  assert.equal(blessed.terrain?.isOwner, true);
  blessed.engine.destroy();

  const noTargetFatality = await runLanding(4, 4, 2, PlayerColor.RED, 'PHOENIX');
  assert.equal(noTargetFatality.position, 8, 'a fatality rune gives a +2 boost when no rival is close enough');
  assert.equal(noTargetFatality.terrain?.effect, 'BOOST');
  noTargetFatality.engine.destroy();

  const fatality = await runLanding(4, 4, 2, PlayerColor.YELLOW, 'ONI', 'PHOENIX', 7);
  assert.equal(fatality.terrain?.effect, 'FATALITY');
  assert.equal(fatality.fatalityStarted, true);
  assert.equal(fatality.victimState, PieceState.BASE);
  assert.equal(fatality.victimPosition, -1);
  assert.equal(fatality.captured, 1);
  fatality.engine.destroy();

  const shieldedFatality = await runLanding(4, 4, 2, PlayerColor.YELLOW, 'ONI', 'PHOENIX', 7, true);
  assert.equal(shieldedFatality.terrain?.effect, 'FATALITY');
  assert.equal(shieldedFatality.terrain?.blockedByShield, true, 'a shield absorbs one Fatality hit');
  assert.equal(shieldedFatality.victimState, PieceState.BOARD, 'the shielded rival remains on the track');
  assert.equal(shieldedFatality.victimShielded, false, 'the consumed shield is removed');
  assert.equal(shieldedFatality.captured, 0);
  shieldedFatality.engine.destroy();

  const blessedSecondRune = await runLanding(15, 15, 2, PlayerColor.GREEN, 'LEVIATHAN');
  assert.equal(blessedSecondRune.position, 17, 'the second guardian territory can grant a different protective effect');
  assert.equal(blessedSecondRune.terrain?.cellIndex, 17);
  assert.equal(blessedSecondRune.terrain?.effect, 'SHIELD');
  assert.equal(blessedSecondRune.shielded, true);
  blessedSecondRune.engine.destroy();

  const wall = await runLanding(2, 2, 2, PlayerColor.RED, 'ONI', 'ONI');
  assert.equal(wall.terrain?.effect, 'WALL');
  assert.equal(wall.isWall, true);
  wall.engine.destroy();

  const ownerTrap = await runLanding(4, 4, 2, PlayerColor.RED, 'ONI', 'ONI');
  assert.equal(ownerTrap.position, 4, 'a trap can affect its own territory owner');
  assert.equal(ownerTrap.progress, 4);
  assert.equal(ownerTrap.terrain?.effect, 'TRAP');
  assert.equal(ownerTrap.terrain?.isOwner, true);
  ownerTrap.engine.destroy();

  const shieldedTrap = await runLanding(4, 4, 2, PlayerColor.RED, 'ONI', 'ONI', undefined, false, true);
  assert.equal(shieldedTrap.terrain?.effect, 'TRAP');
  assert.equal(shieldedTrap.terrain?.blockedByShield, true, 'the shield cancels the next trap');
  assert.equal(shieldedTrap.progress, 6, 'the trapped piece does not move backwards');
  assert.equal(shieldedTrap.shielded, false, 'the trap consumes the shield');
  shieldedTrap.engine.destroy();

  const trapped = await runLanding(30, 30, 2, PlayerColor.YELLOW, 'ONI');
  assert.equal(trapped.position, 30, 'a visitor triggers the exact same trap effect');
  assert.equal(trapped.progress, 30);
  assert.equal(trapped.terrain?.effect, 'TRAP');
  assert.equal(trapped.terrain?.isOwner, false);
  trapped.engine.destroy();

  const poisoned = await runLanding(2, 2, 2, PlayerColor.RED, 'WYRM', 'WYRM');
  assert.equal(poisoned.position, 4);
  assert.equal(poisoned.terrain?.effect, 'POISON');
  assert.equal(poisoned.frozen, true);
  assert.equal(poisoned.frozenUntilTurn, (poisoned.terrainTurn ?? 0) + 2, 'poison freezes the piece through its next own turn');
  poisoned.engine.destroy();

  const portal = await runLanding(8, 8, 2, PlayerColor.YELLOW, 'LEVIATHAN');
  assert.equal(portal.terrain?.effect, 'PORTAL');
  assert.equal(portal.terrain?.fromPosition, 10);
  assert.equal(portal.terrain?.toPosition, 32);
  assert.equal(portal.position, 32);
  portal.engine.destroy();

  const respawn = await runLanding(4, 4, 2, PlayerColor.YELLOW, 'ONI', 'PHOENIX');
  const initialMarkers = respawn.engine.getActiveGuardianTerrainMarkers();
  const consumedId = respawn.terrain?.markerId;
  const consumedCell = respawn.terrain?.cellIndex;
  assert.equal(initialMarkers.length, 5, 'one marker disappears as soon as its effect is used');
  assert.ok(!initialMarkers.some((marker) => marker.id === consumedId));
  const beforeAdvance = respawn.engine.getActiveGuardianTerrainMarkers().length;
  assert.equal(beforeAdvance, 5);
  assert.equal(respawn.engine.debugAdvanceGuardianTerrainRounds(2), 0, 'the effect stays absent before the third full round');
  assert.equal(respawn.engine.getActiveGuardianTerrainMarkers().length, 5);
  assert.equal(respawn.engine.debugAdvanceGuardianTerrainRounds(1), 1);
  const returned = respawn.engine.getActiveGuardianTerrainMarkers().find((marker) => marker.id === consumedId);
  assert.ok(returned, 'the same Guardian power returns after three rounds');
  assert.notEqual(returned?.cellIndex, consumedCell);
  assert.ok(!SAFE_CELL_INDICES.includes(returned!.cellIndex));
  respawn.engine.destroy();
});

test('own shield does not cancel FATALITY rune execution against an unshielded rival', async () => {
  const config = getDefaultGameConfig('Power', 2);
  config.powersEnabled = false;
  const actor = createPlayer('human', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const rival = createPlayer('owner', 'Rival', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'ONI');
  actor.pieces[0].state = PieceState.BOARD;
  actor.pieces[0].boardPosition = 4;
  actor.pieces[0].progress = 4;
  actor.pieces[0].shielded = true;
  rival.pieces[0].state = PieceState.BOARD;
  rival.pieces[0].boardPosition = 7;
  rival.pieces[0].progress = 7;

  const engine = new GameEngine(config, [actor, rival]);
  engine.setSpeedMultiplier(3);
  engine.setFatalityMode('REDUCED');
  let triggered: any = null;
  engine.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (ev) => { triggered = ev; });

  engine.start();
  RandomService.getInstance().forceNextRoll(2); // 4 -> 6 (Red Phoenix FATALITY rune)
  engine.rollDice();
  const deadline = Date.now() + 2500;
  while (!triggered && Date.now() < deadline) await new Promise((r) => setTimeout(r, 20));

  assert.equal(triggered?.effect, 'FATALITY');
  assert.equal(triggered?.blockedByShield, false, 'own shield must NOT cancel FATALITY rune');
  assert.equal(actor.pieces[0].shielded, true, 'own shield must be preserved when executing a rival');
  assert.equal(rival.pieces[0].state, PieceState.BASE, 'unshielded rival must be eliminated');
  assert.equal(actor.stats.piecesCaptured, 1);
  engine.destroy();
});

test('BOOST and PORTAL displacements capture a single rival or bounce off a Wall instead of leaving two enemies stacked', async () => {
  // Case 1: BOOST (cell 4 -> cell 6) lands on unshielded rival at cell 6 -> must capture!
  const cfg1 = getDefaultGameConfig('Power', 2);
  cfg1.powersEnabled = false;
  const actor1 = createPlayer('p1', 'P1', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const rival1 = createPlayer('p2', 'P2', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'ONI');
  actor1.pieces[0].state = PieceState.BOARD;
  actor1.pieces[0].boardPosition = 2;
  actor1.pieces[0].progress = 2;
  rival1.pieces[0].state = PieceState.BOARD;
  rival1.pieces[0].boardPosition = 6;
  rival1.pieces[0].progress = 32;
  const engine1 = new GameEngine(cfg1, [actor1, rival1]);
  engine1.setSpeedMultiplier(3);
  engine1.setFatalityMode('OFF');
  let ev1: any = null;
  engine1.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (ev) => { ev1 = ev; });
  engine1.start();
  RandomService.getInstance().forceNextRoll(2);
  engine1.rollDice();
  const d1 = Date.now() + 2500;
  while (!ev1 && Date.now() < d1) await new Promise((r) => setTimeout(r, 20));
  assert.equal(ev1?.effect, 'BOOST');
  assert.equal(rival1.pieces[0].state, PieceState.BASE, 'BOOST landing on rival must eliminate them');
  assert.equal(actor1.pieces[0].boardPosition, 6);
  engine1.destroy();

  // Case 2: BOOST (cell 4 -> cell 6) hits a rival Wall at cell 6 -> must NOT stack illegally on cell 6!
  const cfg2 = getDefaultGameConfig('Power', 2);
  cfg2.powersEnabled = false;
  const actor2 = createPlayer('p1', 'P1', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const rival2 = createPlayer('p2', 'P2', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'ONI');
  actor2.pieces[0].state = PieceState.BOARD;
  actor2.pieces[0].boardPosition = 2;
  actor2.pieces[0].progress = 2;
  rival2.pieces[0].state = PieceState.BOARD;
  rival2.pieces[0].boardPosition = 6;
  rival2.pieces[0].progress = 32;
  rival2.pieces[0].isWall = true;
  const engine2 = new GameEngine(cfg2, [actor2, rival2]);
  engine2.setSpeedMultiplier(3);
  let ev2: any = null;
  engine2.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (ev) => { ev2 = ev; });
  engine2.start();
  RandomService.getInstance().forceNextRoll(2);
  engine2.rollDice();
  const d2 = Date.now() + 2500;
  while (!ev2 && Date.now() < d2) await new Promise((r) => setTimeout(r, 20));
  assert.notEqual(actor2.pieces[0].boardPosition, rival2.pieces[0].boardPosition, 'BOOST must never leave two enemies on a blocked Wall cell');
  assert.equal(rival2.pieces[0].state, PieceState.BOARD);
  engine2.destroy();

  // Case 3: PORTAL (cell 10 -> cell 32) lands on unshielded rival at cell 32 -> must capture!
  const cfg3 = getDefaultGameConfig('Power', 2);
  cfg3.powersEnabled = false;
  const actor3 = createPlayer('p1', 'P1', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const rival3 = createPlayer('p2', 'P2', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'LEVIATHAN');
  actor3.pieces[0].state = PieceState.BOARD;
  actor3.pieces[0].boardPosition = 8;
  actor3.pieces[0].progress = 8;
  rival3.pieces[0].state = PieceState.BOARD;
  rival3.pieces[0].boardPosition = 32;
  rival3.pieces[0].progress = 6;
  const engine3 = new GameEngine(cfg3, [actor3, rival3]);
  engine3.setSpeedMultiplier(3);
  engine3.setFatalityMode('OFF');
  let ev3: any = null;
  engine3.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (ev) => { ev3 = ev; });
  engine3.start();
  RandomService.getInstance().forceNextRoll(2);
  engine3.rollDice();
  const d3 = Date.now() + 2500;
  while (!ev3 && Date.now() < d3) await new Promise((r) => setTimeout(r, 20));
  assert.equal(ev3?.effect, 'PORTAL');
  assert.equal(rival3.pieces[0].state, PieceState.BASE, 'PORTAL landing on rival must eliminate them');
  assert.equal(actor3.pieces[0].boardPosition, 32);
  engine3.destroy();
});

test('SWAP excludes rival pieces that share a cell so mixed-enemy stacks never occur', () => {
  const cfg = getDefaultGameConfig('Power', 3);
  const p1 = createPlayer('p1', 'P1', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
  const p2 = createPlayer('p2', 'P2', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'ONI');
  const p3 = createPlayer('p3', 'P3', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'WYRM');
  p1.pieces[0].state = PieceState.BOARD;
  p1.pieces[0].boardPosition = 4;
  p1.pieces[0].progress = 4;

  // Two stacked rival pieces on unsafe cell 10 -> ineligible for swap
  p2.pieces[0].state = PieceState.BOARD;
  p2.pieces[0].boardPosition = 10;
  p2.pieces[0].progress = 20;
  p2.pieces[1].state = PieceState.BOARD;
  p2.pieces[1].boardPosition = 10;
  p2.pieces[1].progress = 20;

  // Single rival piece on unsafe cell 17 -> eligible
  p3.pieces[0].state = PieceState.BOARD;
  p3.pieces[0].boardPosition = 17;
  p3.pieces[0].progress = 12;

  const engine = new GameEngine(cfg, [p1, p2, p3]);
  const targets = engine.getEligibleSwapTargets(p1);
  assert.deepEqual(targets.map((t) => t.piece.id), [p3.pieces[0].id]);
  engine.destroy();
});
