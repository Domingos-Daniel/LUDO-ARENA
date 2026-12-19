import test from 'node:test';
import assert from 'node:assert/strict';
import { SAFE_CELL_INDICES } from '../src/game/board/BoardPath';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { createPlayer } from '../src/game/players/Player';
import { getGuardianTerrainCell, getGuardianTerrainProfile } from '../src/game/modes/PowerTerrain';
import { RandomService } from '../src/services/RandomService';

test('Guardian Power landmarks are evenly spaced and never replace safe Ludo squares', () => {
  const cells = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE].map(getGuardianTerrainCell);
  assert.deepEqual(cells, [4, 17, 30, 43]);
  assert.equal(new Set(cells).size, 4);
  assert.ok(cells.every((cell) => !SAFE_CELL_INDICES.includes(cell)));
  assert.deepEqual(getGuardianTerrainProfile('PHOENIX').blessing, 'BOOST');
  assert.deepEqual(getGuardianTerrainProfile('LEVIATHAN').blessing, 'SHIELD');
  assert.deepEqual(getGuardianTerrainProfile('ONI').blessing, 'WALL');
});

test('Power mode grants the home Guardian blessing and retreats visitors without capturing', async () => {
  const runLanding = async (pieceStart: number, pieceProgress: number, dice: number, ownerColor: PlayerColor, ownerStyle: 'PHOENIX' | 'ONI') => {
    const config = getDefaultGameConfig('Power', 2);
    config.powersEnabled = false;
    const human = createPlayer('human', 'Você', PlayerColor.RED, 'HUMAN', 4, 'PHOENIX');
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
    const result = { position: piece.boardPosition, progress: piece.progress, state: piece.state, terrain };
    engine.destroy();
    return result;
  };

  const blessed = await runLanding(2, 2, 2, PlayerColor.RED, 'PHOENIX');
  assert.equal(blessed.position, 6, 'Phoenix rune lands at cell 4, then grants +2');
  assert.equal(blessed.progress, 6);
  assert.equal(blessed.terrain?.effect, 'BOOST');
  assert.equal(blessed.terrain?.isOwner, true);

  const trapped = await runLanding(28, 28, 2, PlayerColor.YELLOW, 'ONI');
  assert.equal(trapped.position, 29, 'Oni territory trap moves a visitor back one cell');
  assert.equal(trapped.progress, 29);
  assert.equal(trapped.terrain?.effect, 'TRAP');
  assert.equal(trapped.terrain?.isOwner, false);
});
