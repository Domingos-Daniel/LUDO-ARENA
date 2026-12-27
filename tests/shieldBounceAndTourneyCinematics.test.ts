import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game/core/GameEngine';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { GameEventType } from '../src/game/core/GameEvents';
import { TurnPhase } from '../src/game/core/GameState';
import { createPlayer } from '../src/game/players/Player';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { COLOR_PATHS, SAFE_CELL_INDICES } from '../src/game/board/BoardPath';
import {
  advanceTournamentStage,
  createTournamentState,
  getTournamentDefeatedOpponents,
  resolveTournamentMatchResult,
} from '../src/game/modes/TournamentManager';
import { setLanguage, t } from '../src/services/I18nService';

test('Landing on a shielded rival shatters Mist Shield and bounces attacker off the unsafe cell', async () => {
  const config = getDefaultGameConfig('Power', 2);
  const attacker = createPlayer('p1', 'Hero', PlayerColor.RED, 'HUMAN', 4, 'ONI');
  const defender = createPlayer('p2', 'Rival', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'PHOENIX');
  const engine = new GameEngine(config, [attacker, defender]);
  engine.start();

  // Pick an unsafe cell on the main track directly reachable by a roll of 3 from cell 1
  const attackerPiece = attacker.pieces[0];
  const defenderPiece = defender.pieces[0];
  let startCell = 1;
  let targetCell = (startCell + 3) % 52;
  while (SAFE_CELL_INDICES.includes(targetCell) || SAFE_CELL_INDICES.includes(startCell)) {
    startCell = (startCell + 1) % 52;
    targetCell = (startCell + 3) % 52;
  }

  attackerPiece.state = PieceState.BOARD;
  attackerPiece.boardPosition = startCell;
  attackerPiece.progress = (startCell - COLOR_PATHS[attackerPiece.color].startIndex + 52) % 52;

  defenderPiece.state = PieceState.BOARD;
  defenderPiece.boardPosition = targetCell;
  defenderPiece.progress = (targetCell - COLOR_PATHS[defenderPiece.color].startIndex + 52) % 52;
  defenderPiece.shielded = true;

  let shieldConsumed = false;
  let shieldStateAtEvent: boolean | undefined;
  let bouncedTo: number | undefined;
  let attackerPosAtEvent: number | undefined;
  let defenderPosAtEvent: number | undefined;
  engine.getEvents().on(GameEventType.SHIELD_CONSUMED, (data: any) => {
    shieldConsumed = true;
    shieldStateAtEvent = data.piece?.shielded;
    bouncedTo = data.bouncedTo;
    attackerPosAtEvent = attackerPiece.boardPosition;
    defenderPosAtEvent = defenderPiece.boardPosition;
  });

  // Set engine phase ready to move attacker with roll 3
  const state = engine.getState();
  state.activePlayerIndex = 0;
  state.phase = TurnPhase.SELECTING_PIECE;
  state.lastDiceValue = 3;
  state.validPieceIds = [attackerPiece.id];

  const moved = engine.movePiece(attackerPiece.id);
  assert.equal(moved, true, 'attacker must be allowed to strike shielded rival');

  // Wait for hopLandMs timer so shield shatter & bounce fire cleanly
  await new Promise((resolve) => setTimeout(resolve, 900));

  assert.equal(shieldConsumed, true, 'SHIELD_CONSUMED must fire on shield block');
  assert.equal(shieldStateAtEvent, false, 'Mist Shield must be consumed after absorbing the hit');
  assert.equal(defenderPiece.state, PieceState.BOARD, 'defender piece must survive the blocked hit');
  assert.equal(defenderPosAtEvent, targetCell, 'defender stays on its cell during shield block');
  assert.notEqual(
    attackerPosAtEvent,
    defenderPosAtEvent,
    'attacker must NEVER overlap a rival after hitting a Mist Shield'
  );
  assert.equal(attackerPosAtEvent, bouncedTo, 'event bouncedTo must match attacker bounced cell');

  engine.destroy();
});

test('getTournamentDefeatedOpponents returns Quarterfinal -> Semifinal -> Final rivals in order', () => {
  let state = createTournamentState({
    playerCount: 2,
    format: 'BOTS',
    powersEnabled: false,
    seats: [{ color: PlayerColor.BLUE, name: 'Champion', type: 'HUMAN', pieceStyle: 'ONI' }],
  });

  for (const expectedStage of ['ROUND_1', 'SEMIFINAL', 'FINAL'] as const) {
    assert.equal(state.stage, expectedStage);
    const human = createPlayer('h', 'Champion', PlayerColor.BLUE, 'HUMAN', 4, 'ONI');
    const bot = createPlayer('b', 'Rival', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'PHOENIX');
    human.rank = 1;
    human.isWinner = true;
    bot.rank = 2;

    const resolved = resolveTournamentMatchResult(state, [human, bot], human.id);
    state = resolved.nextState;
    if (expectedStage !== 'FINAL') {
      assert.equal(state.status, 'ADVANCE_READY');
      state = advanceTournamentStage(state);
    } else {
      assert.equal(state.status, 'CHAMPION');
    }
  }

  const defeated = getTournamentDefeatedOpponents(state);
  assert.equal(defeated.length, 3, 'Champion bracket must record all 3 defeated rivals');
  assert.deepEqual(
    defeated.map((d) => d.stage),
    ['ROUND_1', 'SEMIFINAL', 'FINAL']
  );
  defeated.forEach((d) => {
    assert.equal(d.human.name, 'Champion');
    assert.notEqual(d.opponent.type, 'HUMAN');
  });
});

test('Tournament intro, resume, montage, and compact power picker i18n keys exist in pt-BR and en-US', () => {
  const keys = [
    'powerPickShieldLabel',
    'powerPickWallLabel',
    'powerPickShieldShort',
    'powerPickWallShort',
    'powerSwapPickShort',
    'powerPickChipAria',
    'powerPickSwapChipAria',
    'powerPickTargetCount',
    'gameGuardianDiceReadyHint',
    'menuResumeTourneyBtn',
    'tourneyIntroBadge',
    'tourneyIntroStageRound1',
    'tourneyIntroStageSemi',
    'tourneyIntroStageFinal',
    'tourneyIntroVs',
    'tourneyIntroSkip',
    'tourneyIntroStart',
    'tourneyMontageTitle',
    'tourneyMontageSub',
    'tourneyMontageEliminated',
    'tourneyMontageSkip',
    'tourneyMontageFinish',
    'tourneyMontageReplayBtn',
    'tourneyMontageStep',
  ] as const;

  for (const lang of ['pt-BR', 'en-US'] as const) {
    setLanguage(lang);
    for (const key of keys) {
      const value = t(key, {
        stage: 'Semifinal',
        current: 1,
        total: 3,
        count: 2,
        power: 'Escudo',
        num: 2,
      });
      assert.ok(value && value !== key, `Missing or untranslated key ${key} in ${lang}`);
    }
    assert.ok(
      t('gameGuardianDiceReadyHint').length <= 12,
      `gameGuardianDiceReadyHint too long for mobile HUD in ${lang}`
    );
  }
  setLanguage('pt-BR');
});
