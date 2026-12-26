import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game/core/GameEngine';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { GameEventType } from '../src/game/core/GameEvents';
import { createPlayer } from '../src/game/players/Player';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { getGuardianTerrainProfile } from '../src/game/modes/PowerTerrain';

test('Shadow Oni piece teleported by a PORTAL rune remains on the board with valid coordinates', () => {
  const config = getDefaultGameConfig('Power', 4);
  const oni = createPlayer('p1', 'Oni', PlayerColor.RED, 'HUMAN', 4, 'ONI');
  const leviathan = createPlayer('p2', 'Leviathan', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'LEVIATHAN');
  const phoenix = createPlayer('p3', 'Phoenix', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'PHOENIX');
  const wyrm = createPlayer('p4', 'Wyrm', PlayerColor.BLUE, 'BOT_NORMAL', 4, 'WYRM');

  const engine = new GameEngine(config, [oni, leviathan, phoenix, wyrm]);
  engine.start();

  const markers = engine.getActiveGuardianTerrainMarkers();
  const portalMarkers = markers.filter(
    (m) => getGuardianTerrainProfile(m.ownerStyle, m.runeIndex).effect === 'PORTAL'
  );
  assert.ok(portalMarkers.length >= 2, 'Power match with Leviathan & Phoenix must have at least 2 PORTAL runes');

  const sourcePortal = portalMarkers[0];
  const piece = oni.pieces[0];
  piece.state = PieceState.BOARD;
  piece.boardPosition = sourcePortal.cellIndex;
  piece.progress = 10;

  let portalEvent: { effect: string; fromPosition: number; toPosition: number; pieceId: string } | null = null;
  engine.getEvents().on(GameEventType.POWER_TERRAIN_TRIGGERED, (data: any) => {
    if (data.effect === 'PORTAL') {
      portalEvent = {
        effect: data.effect,
        fromPosition: data.fromPosition,
        toPosition: data.toPosition,
        pieceId: data.piece.id,
      };
    }
  });

  // Directly invoke terrain resolution on the portal rune as happens on landing
  (engine as any).resolveGuardianTerrain(oni, piece, PieceState.BOARD, sourcePortal.cellIndex, true);

  assert.ok(portalEvent, 'PORTAL rune must emit POWER_TERRAIN_TRIGGERED');
  assert.notEqual(portalEvent!.fromPosition, portalEvent!.toPosition, 'PORTAL must move piece to a different cell');
  assert.equal(piece.state, PieceState.BOARD, 'teleported Oni piece must remain in BOARD state');
  assert.ok(
    piece.boardPosition >= 0 && piece.boardPosition < 52,
    `expected valid boardPosition 0..51, got ${piece.boardPosition}`
  );
  assert.ok(
    piece.progress >= 0 && piece.progress < 52,
    `expected valid progress 0..51, got ${piece.progress}`
  );

  // Piece must still be present in engine state with matching id
  const livePiece = engine.getState().players[0].pieces.find((p) => p.id === piece.id);
  assert.ok(livePiece, 'Oni piece must remain registered in engine state');
  assert.equal(livePiece!.boardPosition, portalEvent!.toPosition);

  engine.destroy();
});

test('PORTAL rune never teleports a late-lap piece backwards across the board', () => {
  const config = getDefaultGameConfig('Power', 4);
  const red = createPlayer('p1', 'Red', PlayerColor.RED, 'HUMAN', 4, 'ONI');
  const green = createPlayer('p2', 'Green', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'WYRM');
  const yellow = createPlayer('p3', 'Yellow', PlayerColor.YELLOW, 'BOT_NORMAL', 4, 'SCARAB');
  const blue = createPlayer('p4', 'Blue', PlayerColor.BLUE, 'BOT_NORMAL', 4, 'PHOENIX');

  const engine = new GameEngine(config, [red, green, yellow, blue]);
  engine.start();

  // Blue's Phoenix PORTAL sits at cell 49, which for Red is progress 49 (one step before Home Path)
  const piece = red.pieces[0];
  piece.state = PieceState.BOARD;
  piece.boardPosition = 49;
  piece.progress = 49;

  (engine as any).resolveGuardianTerrain(red, piece, PieceState.BOARD, 49, true);

  assert.equal(piece.state, PieceState.BOARD);
  assert.ok(piece.progress >= 49 && piece.progress <= 50, `Red must stay near Home Path (>=49), got ${piece.progress}`);

  engine.destroy();
});

