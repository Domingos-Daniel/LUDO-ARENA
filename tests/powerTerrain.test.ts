import test from 'node:test';
import assert from 'node:assert/strict';
import { SAFE_CELL_INDICES } from '../src/game/board/BoardPath';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';
import { getGuardianTerrainCell, getGuardianTerrainCells, getGuardianTerrainProfile, getPortalDestinationCell, isValidGuardianTerrainLayout } from '../src/game/modes/PowerTerrain';
import { RandomService } from '../src/services/RandomService';

test('each Power sector has three rune cells without replacing safe Ludo squares', () => {
  const colors = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
  const cells = colors.map(getGuardianTerrainCells);
  assert.deepEqual(cells, [[4, 6, 10], [17, 19, 23], [30, 32, 36], [43, 45, 49]]);
  assert.deepEqual(colors.map(getGuardianTerrainCell), [4, 17, 30, 43]);
  assert.equal(new Set(cells.flat()).size, 12);
  assert.ok(isValidGuardianTerrainLayout());
  assert.ok(cells.flat().every((cell) => !SAFE_CELL_INDICES.includes(cell)));
  assert.deepEqual([0, 1, 2].map((index) => getGuardianTerrainProfile('PHOENIX', index).effect), ['BOOST', 'SHIELD', 'PORTAL']);
  assert.deepEqual([0, 1, 2].map((index) => getGuardianTerrainProfile('ONI', index).effect), ['WALL', 'TRAP', 'POISON']);
  assert.equal(getPortalDestinationCell(10, [10, 32]), 32);
  assert.equal(getPortalDestinationCell(10, [10]), null);
});

test('Power terrain effects are consistent for owners and visitors, including poison and portals', async () => {
  const runLanding = async (pieceStart: number, pieceProgress: number, dice: number, ownerColor: PlayerColor, ownerStyle: 'PHOENIX' | 'ONI' | 'LEVIATHAN' | 'WYRM', actorStyle: 'PHOENIX' | 'ONI' | 'WYRM' = 'PHOENIX') => {
    const config = getDefaultGameConfig('Power', 2);
    config.powersEnabled = false;
    const human = createPlayer('human', 'Você', PlayerColor.RED, 'HUMAN', 4, actorStyle);
    const guardianOwner = createPlayer('owner', 'Guardião', ownerColor, 'BOT_NORMAL', 4, ownerStyle);
    const piece = human.pieces[0];
    piece.state = PieceState.BOARD;
    piece.boardPosition = pieceStart;
    piece.progress = pieceProgress;
    const engine = new GameEngine(config, [human, guardianOwner]);
    engine.setSpeedMultiplier(3);
    let terrain: any;
    engine.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (event) => { terrain = event; });
    engine.start();
    RandomService.getInstance().forceNextRoll(dice);
    engine.rollDice();
    await new Promise((resolve) => setTimeout(resolve, 650));
    const result = { position: piece.boardPosition, progress: piece.progress, state: piece.state, shielded: piece.shielded, isWall: piece.isWall, frozen: piece.frozen, terrain };
    engine.destroy();
    return result;
  };

  const blessed = await runLanding(2, 2, 2, PlayerColor.RED, 'PHOENIX');
  assert.equal(blessed.position, 6, 'Phoenix rune lands at cell 4, then grants +2');
  assert.equal(blessed.progress, 6);
  assert.equal(blessed.terrain?.effect, 'BOOST');
  assert.equal(blessed.terrain?.isOwner, true);

  const blessedSecondRune = await runLanding(4, 4, 2, PlayerColor.RED, 'PHOENIX');
  assert.equal(blessedSecondRune.position, 6, 'the second rune in the sector grants its distinct blessing');
  assert.equal(blessedSecondRune.terrain?.cellIndex, 6);
  assert.equal(blessedSecondRune.terrain?.effect, 'SHIELD');
  assert.equal(blessedSecondRune.shielded, true);

  const wall = await runLanding(2, 2, 2, PlayerColor.RED, 'ONI', 'ONI');
  assert.equal(wall.terrain?.effect, 'WALL');
  assert.equal(wall.isWall, true);

  const ownerTrap = await runLanding(4, 4, 2, PlayerColor.RED, 'ONI', 'ONI');
  assert.equal(ownerTrap.position, 4, 'a trap can affect its own territory owner');
  assert.equal(ownerTrap.progress, 4);
  assert.equal(ownerTrap.terrain?.effect, 'TRAP');
  assert.equal(ownerTrap.terrain?.isOwner, true);

  const trapped = await runLanding(30, 30, 2, PlayerColor.YELLOW, 'ONI');
  assert.equal(trapped.position, 30, 'a visitor triggers the exact same trap effect');
  assert.equal(trapped.progress, 30);
  assert.equal(trapped.terrain?.effect, 'TRAP');
  assert.equal(trapped.terrain?.isOwner, false);

  const poisoned = await runLanding(2, 2, 2, PlayerColor.RED, 'WYRM', 'WYRM');
  assert.equal(poisoned.position, 4);
  assert.equal(poisoned.terrain?.effect, 'POISON');
  assert.equal(poisoned.frozen, true);

  const portal = await runLanding(8, 8, 2, PlayerColor.YELLOW, 'LEVIATHAN');
  assert.equal(portal.terrain?.effect, 'PORTAL');
  assert.equal(portal.terrain?.fromPosition, 10);
  assert.equal(portal.terrain?.toPosition, 32);
  assert.equal(portal.position, 32);
});
