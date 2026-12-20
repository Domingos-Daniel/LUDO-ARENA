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
