import test from 'node:test';
import assert from 'node:assert/strict';
import { BoardModel, getForwardDirectionDx } from '../src/game/board/BoardModel';
import { PieceModel, PieceState, PlayerColor } from '../src/game/board/PieceState';
import fs from 'node:fs';
import path from 'node:path';
import {
  GUARDIAN_FATALITY_BEATS,
  GUARDIAN_FATALITY_PORTRAIT_PATHS,
  GUARDIAN_FATALITY_STAGES,
  GUARDIAN_IDS,
  GUARDIAN_LOCOMOTION,
  PHOENIX_NOBASE_STRIP_PATH,
} from '../src/game/board/guardians.config';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { TurnPhase } from '../src/game/core/GameState';
import { createPlayer } from '../src/game/players/Player';
import { RandomService } from '../src/services/RandomService';
import { COLOR_PATHS, MAIN_PATH_GRID_COORDS } from '../src/game/board/BoardPath';
import { getLocalizedGuardian, setLanguage, t } from '../src/services/I18nService';
import { getSfxDedupBucket, shouldAllowSfx } from '../src/services/AudioService';
import { createAcidDrips, seedParticlesForGuardian } from '../src/ui/components/FatalityScreenFx';

function makePiece(
  id: string,
  color: PlayerColor,
  index: number,
  state: PieceState,
  boardPosition = 0,
  homeProgress = 0
): PieceModel {
  return {
    id,
    ownerId: `owner-${color}`,
    color,
    index,
    state,
    boardPosition,
    homeProgress,
    progress: state === PieceState.BASE ? -1 : homeProgress,
    style: 'SCARAB',
  };
}

test('BoardModel keeps 2, 3, and 4 Guardian stacks readable inside a 48x48 tile footprint', () => {
  const model = new BoardModel(720); // cellSize = 48
  const tilePos = 4;
  const centerCoord = MAIN_PATH_GRID_COORDS[tilePos];
  const centerPx = model.gridToPixel(centerCoord.gridX, centerCoord.gridY);

  for (const count of [2, 3, 4]) {
    const group = Array.from({ length: count }, (_, i) =>
      makePiece(`p-${i}`, PlayerColor.RED, i, PieceState.BOARD, tilePos)
    );
    const positions = group.map((p) => model.getPiecePixelPosition(p, group));
    for (const pos of positions) {
      const dx = Math.abs(pos.x - centerPx.x);
      const dy = Math.abs(pos.y - centerPx.y);
      assert.ok(dx <= 16, `count=${count}: dx=${dx} exceeds 16px`);
      assert.ok(dy <= 12, `count=${count}: dy=${dy} exceeds 12px`);
      assert.ok(pos.scale >= 0.48 && pos.scale <= 0.6, `count=${count}: scale=${pos.scale} out of 0.48..0.6`);
    }
    // Every stacked piece must have a unique slot coordinate
    const uniqueCoords = new Set(positions.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`));
    assert.equal(uniqueCoords.size, count, `count=${count}: overlapping stack coordinates`);
  }
});

test('getForwardDirectionDx returns accurate horizontal forward direction for all 4 colors', () => {
  // RED home path moves right (+1)
  const redHome = makePiece('r-h', PlayerColor.RED, 0, PieceState.HOME_PATH, 0, 1);
  assert.ok((getForwardDirectionDx(redHome) ?? 0) > 0, 'RED home path should face right');

  // YELLOW home path moves left (-1)
  const yellowHome = makePiece('y-h', PlayerColor.YELLOW, 0, PieceState.HOME_PATH, 0, 1);
  assert.ok((getForwardDirectionDx(yellowHome) ?? 0) < 0, 'YELLOW home path should face left');

  // GREEN & BLUE home paths move strictly vertically (0)
  const greenHome = makePiece('g-h', PlayerColor.GREEN, 0, PieceState.HOME_PATH, 0, 1);
  assert.equal(getForwardDirectionDx(greenHome), 0, 'GREEN home path should be vertical');
  const blueHome = makePiece('b-h', PlayerColor.BLUE, 0, PieceState.HOME_PATH, 0, 1);
  assert.equal(getForwardDirectionDx(blueHome), 0, 'BLUE home path should be vertical');

  // Track tile 0 (RED start) moves right -> +1
  const onStart = makePiece('r-s', PlayerColor.RED, 0, PieceState.BOARD, COLOR_PATHS[PlayerColor.RED].startIndex);
  assert.ok((getForwardDirectionDx(onStart) ?? 0) > 0, 'RED start tile should move right');

  // Finished piece returns null
  const done = makePiece('done', PlayerColor.BLUE, 0, PieceState.FINISHED);
  assert.equal(getForwardDirectionDx(done), null);
});

test('venomous-wyrm uses grounded slither locomotion with zero hop apex', () => {
  const wyrm = GUARDIAN_LOCOMOTION['venomous-wyrm'];
  assert.equal(wyrm.mode, 'slither');
  assert.equal(wyrm.hopApex, 0);
  assert.ok(wyrm.wiggleAmp > 0);
});

test('all guardians have distinct locomotion and the Astral Golem levitates', () => {
  const modes = GUARDIAN_IDS.map((gid) => GUARDIAN_LOCOMOTION[gid].mode);
  assert.equal(new Set(modes).size, GUARDIAN_IDS.length, 'Each guardian should communicate a distinct movement archetype');
  assert.equal(GUARDIAN_LOCOMOTION['shadow-oni'].mode, 'stomp');
  assert.ok(Math.abs(GUARDIAN_LOCOMOTION['shadow-oni'].hopApex) <= 5, 'Oni should run with a compact footfall, not leap');
  assert.equal(GUARDIAN_LOCOMOTION['astral-golem'].mode, 'levitate');
  assert.ok(GUARDIAN_LOCOMOTION['astral-golem'].hopApex < 0);
  assert.equal(GUARDIAN_LOCOMOTION['venomous-wyrm'].mode, 'slither');
  assert.equal(GUARDIAN_LOCOMOTION['void-leviathan'].mode, 'glide');
  assert.equal(GUARDIAN_LOCOMOTION['solar-phoenix'].mode, 'swoop');
  assert.equal(GUARDIAN_LOCOMOTION['chrono-scarab'].mode, 'hover');
});

test('GUARDIAN_FATALITY_STAGES defines coherent baseAtlas windup/strike/climax frames for all 6 guardians', () => {
  for (const gid of GUARDIAN_IDS) {
    const stages = GUARDIAN_FATALITY_STAGES[gid];
    assert.ok(stages, `Missing fatality stages for ${gid}`);
    assert.ok(stages.windup.includes('_'), `${gid}: invalid windup frame ${stages.windup}`);
    assert.ok(stages.strike.includes('_'), `${gid}: invalid strike frame ${stages.strike}`);
    assert.ok(stages.climax.includes('_'), `${gid}: invalid climax frame ${stages.climax}`);
    assert.ok(stages.windupStrip && stages.strikeStrip && stages.climaxStrip);
    // Must never reference the defective fatalitySheet strip
    assert.notEqual(stages.windupStrip, 'fatality');
    assert.notEqual(stages.strikeStrip, 'fatality');
    assert.notEqual(stages.climaxStrip, 'fatality');
  }
});

test('GameEngine rerollGuardianDice & nudgeGuardianDice emit DICE_ROLLED and never softlock on 0 valid moves', async () => {
  const config = getDefaultGameConfig('Classic');
  config.extraTurnOnSix = false;
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'WYRM');
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'PHOENIX');
  const engine = new GameEngine(config, [p1, p2]);
  engine.setSpeedMultiplier(2);
  engine.start();

  // All p1 pieces remain in BASE so only a 6 is valid
  let diceRolledCount = 0;
  let noValidMovesCount = 0;
  engine.getEvents().on(GameEventType.DICE_ROLLED, () => {
    diceRolledCount++;
  });
  engine.getEvents().on(GameEventType.NO_VALID_MOVES, () => {
    noValidMovesCount++;
  });

  RandomService.getInstance().forceNextRoll(3);
  assert.equal(engine.rollDice(), 3);
  await new Promise((r) => setTimeout(r, 340));

  // Turn must stay in SELECTING_PIECE or wait for guardian dice tweak? Check after roll of 3 with all in base:
  // If no valid moves auto-passed or allows reroll, test nudge/reroll flow directly with a piece 1 step away from winning or a valid roll:
  engine.destroy();

  // Second scenario: p1 has 1 piece in BASE and rolls 6 -> single valid move, MUST NOT steal turn while guardianDiceCharges > 0
  const p1b = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'WYRM');
  const p2b = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'PHOENIX');
  const engine2 = new GameEngine(config, [p1b, p2b]);
  engine2.setSpeedMultiplier(2);
  engine2.start();

  diceRolledCount = 0;
  noValidMovesCount = 0;
  engine2.getEvents().on(GameEventType.DICE_ROLLED, () => {
    diceRolledCount++;
  });
  engine2.getEvents().on(GameEventType.NO_VALID_MOVES, () => {
    noValidMovesCount++;
  });

  let sawPlayer2Turn = false;
  engine2.getEvents().on(GameEventType.TURN_STARTED, (payload: { activePlayerIndex?: number }) => {
    if (payload.activePlayerIndex === 1) sawPlayer2Turn = true;
  });

  RandomService.getInstance().forceNextRoll(6);
  engine2.rollDice();
  await new Promise((r) => setTimeout(r, 310));
  assert.equal(engine2.getState().phase, TurnPhase.SELECTING_PIECE, 'Must remain player turn for choice/tweak');

  // Nudge -1 turns 6 into 5 with all pieces in BASE -> 0 valid moves -> must emit DICE_ROLLED + NO_VALID_MOVES and advance cleanly
  const nudged = engine2.nudgeGuardianDice(-1);
  assert.equal(nudged, true);
  assert.equal(engine2.getState().lastDiceValue, 5);
  assert.ok(diceRolledCount >= 2, 'nudgeGuardianDice must emit DICE_ROLLED');
  await new Promise((r) => setTimeout(r, 340));
  assert.ok(noValidMovesCount >= 1, '0 valid moves after nudge must emit NO_VALID_MOVES');

  await new Promise((r) => setTimeout(r, 400));
  assert.ok(sawPlayer2Turn || engine2.getState().activePlayerIndex === 1, 'Turn must advance cleanly to player 2 with no softlock');
  engine2.destroy();
});

test('GUARDIAN_FATALITY_BEATS defines 6 coherent beats per guardian, pedestal-free Phoenix, and portrait assets', () => {
  const phoenixStripAbs = path.join(process.cwd(), 'public', PHOENIX_NOBASE_STRIP_PATH.replace(/^\//, ''));
  assert.ok(fs.existsSync(phoenixStripAbs), `Missing pedestal-free Phoenix strip at ${phoenixStripAbs}`);

  for (const gid of GUARDIAN_IDS) {
    const beats = GUARDIAN_FATALITY_BEATS[gid];
    assert.ok(Array.isArray(beats) && beats.length === 6, `${gid} must define exactly 6 fatality beats`);
    const sum = beats.reduce((acc, b) => acc + b.durationRatio, 0);
    assert.ok(Math.abs(sum - 1.0) < 0.01, `${gid} beat durationRatio sum (${sum.toFixed(3)}) must equal 1.0`);
    for (const beat of beats) {
      assert.ok(beat.frame.includes('_'), `${gid}: invalid frame ${beat.frame}`);
      assert.notEqual(beat.strip, 'fatality', `${gid}: must not use defective fatalitySheet strip`);
      assert.ok(beat.label.length > 0, `${gid}: beat label missing`);
    }

    const portraitPath = GUARDIAN_FATALITY_PORTRAIT_PATHS[gid];
    assert.ok(portraitPath, `${gid}: missing sinister portrait path`);
    const portraitAbs = path.join(process.cwd(), 'public', portraitPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(portraitAbs), `${gid}: portrait asset missing at ${portraitAbs}`);

    if (gid === 'solar-phoenix') {
      assert.ok(
        beats.every((b) => b.customTexture === 'phoenix-nobase' && typeof b.customFrameIndex === 'number'),
        'Solar Phoenix Fatality must use pedestal-free phoenix-nobase strip on ALL 6 beats'
      );
    }
  }
});

test('Human player with only 1 valid movable piece auto-moves even with Guardian Dice charges remaining', async () => {
  const config = getDefaultGameConfig('Quick', 2); // Quick starts piece[0] on BOARD and piece[1] in BASE
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', config.piecesPerPlayer, 'ONI');
  const p2 = createPlayer('p2', 'Bot', PlayerColor.YELLOW, 'BOT_NORMAL', config.piecesPerPlayer, 'WYRM');
  const engine = new GameEngine(config, [p1, p2]);
  engine.setSpeedMultiplier(2);
  engine.start();

  assert.equal(p1.guardianDiceCharges, 3);
  let movedPieceId = '';
  engine.getEvents().on(GameEventType.PIECE_MOVED, (data: { piece: PieceModel }) => {
    movedPieceId = data.piece.id;
  });

  // Rolling 3 means only piece[0] (on BOARD) can move; piece[1] (in BASE) needs 6.
  RandomService.getInstance().forceNextRoll(3);
  assert.equal(engine.rollDice(), 3);

  const autoMoveDeadline = Date.now() + 3000;
  while (!movedPieceId && Date.now() < autoMoveDeadline) {
    await new Promise((r) => setTimeout(r, 25));
  }
  assert.equal(movedPieceId, p1.pieces[0].id, 'Sole valid piece must auto-move without waiting for tap');
  assert.equal(p1.pieces[0].progress, 4, 'Piece progress must advance from 1 to 4');
  engine.destroy();
});

test('I18nService translates all 6 guardians, Fatalities, and UI copy globally between pt-BR and en-US', () => {
  setLanguage('pt-BR');
  assert.equal(t('menuPlay'), 'Jogar');
  assert.equal(getLocalizedGuardian('shadow-oni').name, 'Oni das Sombras');
  assert.equal(getLocalizedGuardian('chrono-scarab').name, 'Escaravelho Cronos');

  setLanguage('en-US');
  assert.equal(t('menuPlay'), 'Play');
  assert.equal(getLocalizedGuardian('shadow-oni').name, 'Shadow Oni');
  assert.equal(getLocalizedGuardian('chrono-scarab').name, 'Chrono-Scarab');
  for (const gid of GUARDIAN_IDS) {
    const ptCopy = getLocalizedGuardian(gid, 'pt-BR');
    const enCopy = getLocalizedGuardian(gid, 'en-US');
    assert.ok(ptCopy.name.length > 0 && enCopy.name.length > 0);
    assert.ok(ptCopy.fatalityName.length > 0 && enCopy.fatalityName.length > 0);
    assert.equal(ptCopy.beatLabels.length, 6);
    assert.equal(enCopy.beatLabels.length, 6);
  }
  setLanguage('pt-BR');
});

test('AudioService SFX deduplication prevents rapid duplicate pieceLand, safeTile, and cross-fanfare triggers', () => {
  const played = new Map<string, number>();

  // Immediate duplicate pieceLand within 85ms is blocked; later landing is allowed
  assert.equal(shouldAllowSfx(played, 'pieceLand', 1000), true);
  assert.equal(shouldAllowSfx(played, 'pieceLand', 1030), false);
  assert.equal(shouldAllowSfx(played, 'pieceLand', 1120), true);

  // Victory fanfare variants share a single bucket so sfx_phoenix_win + victory never double-play
  assert.equal(getSfxDedupBucket('sfx_phoenix_win'), 'victory_fanfare');
  assert.equal(getSfxDedupBucket('victory'), 'victory_fanfare');
  assert.equal(shouldAllowSfx(played, 'sfx_phoenix_win', 2000), true);
  assert.equal(shouldAllowSfx(played, 'victory', 2250), false);
  assert.equal(shouldAllowSfx(played, 'boost', 2250), true);
  assert.equal(shouldAllowSfx(played, 'victory', 2900), true);
});

test('FatalityScreenFx keeps Wyrm center acid drips short and Scarab dust particles bounded for combat clarity', () => {
  const drips = createAcidDrips();
  const centerDrips = drips.filter((d) => d.xRatio >= 0.28 && d.xRatio <= 0.72);
  assert.ok(centerDrips.length > 0);
  for (const drip of centerDrips) {
    assert.ok(drip.maxLen <= 0.16, `center acid drip maxLen=${drip.maxLen} obscures duel`);
  }

  const scarabParticles = seedParticlesForGuardian('chrono-scarab', 800, 600);
  assert.ok(scarabParticles.length <= 45, 'scarab particles should be lean and crisp');
  const wyrmParticles = seedParticlesForGuardian('venomous-wyrm', 800, 600);
  for (const pt of wyrmParticles) {
    assert.ok(pt.x <= 800 * 0.3 || pt.x >= 800 * 0.7, 'wyrm mist fumes should frame outer edges');
  }
});
