import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayerColor } from '../src/game/board/PieceState';
import { createPlayer } from '../src/game/players/Player';
import {
  advanceTournamentStage,
  createTournamentRematchState,
  createTournamentState,
  getTournamentBracketSummary,
  getTournamentNextOpponent,
  resolveTournamentMatchResult,
  TournamentState,
} from '../src/game/modes/TournamentManager';

const humanSeat = {
  color: PlayerColor.BLUE,
  name: 'Você',
  type: 'HUMAN' as const,
  pieceStyle: 'PHOENIX' as const,
};

const botsCup = () =>
  createTournamentState({ playerCount: 2, powersEnabled: false, format: 'BOTS', seats: [humanSeat] });

/** Two Player objects matching the current duel seats (human first when humanWins). */
function standingsFor(state: TournamentState, humanWins: boolean) {
  const [humanSeatNow, oppSeat] = state.seats;
  const human = createPlayer('human', humanSeatNow.name, humanSeatNow.color, 'HUMAN', 4, humanSeatNow.pieceStyle);
  const opp = createPlayer('opp', oppSeat.name, oppSeat.color, oppSeat.type, 4, oppSeat.pieceStyle);
  return humanWins ? { list: [human, opp], id: human.id } : { list: [opp, human], id: human.id };
}

test('BOTS cup builds a fixed 8-entrant bracket drawn once', () => {
  const cup = botsCup();
  const bracket = cup.bracket!;
  assert.equal(bracket.entrants.length, 8);
  assert.equal(bracket.humanIndex, 0);
  assert.equal(bracket.entrants[0].type, 'HUMAN');
  assert.equal(bracket.entrants[0].pieceStyle, 'PHOENIX');
  assert.ok(
    bracket.entrants.slice(1).every((e) => e.pieceStyle !== 'PHOENIX'),
    'no opponent uses the human Guardian'
  );
  assert.equal(bracket.matches.filter((m) => m.round === 'ROUND_1').length, 4);
  assert.equal(bracket.matches.filter((m) => m.round === 'SEMIFINAL').length, 2);
  assert.equal(bracket.matches.filter((m) => m.round === 'FINAL').length, 1);
  assert.ok(bracket.matches.slice(0, 4).every((m) => m.a != null && m.b != null));
  assert.equal(cup.playerCount, 2, 'duel per round');
  assert.equal(cup.seats.length, 2);
  const qf = bracket.matches.find((m) => m.a === 0 || m.b === 0)!;
  const oppIdx = qf.a === 0 ? qf.b! : qf.a!;
  assert.equal(cup.seats[1].name, bracket.entrants[oppIdx].name);
  assert.equal(cup.seats[1].pieceStyle, bracket.entrants[oppIdx].pieceStyle);
});

test('winning the quarter-final advances to the semifinal against the winner of the paired QF', () => {
  const cup = botsCup();
  const bracket = cup.bracket!;
  const humanQfIdx = bracket.matches.findIndex((m) => m.round === 'ROUND_1' && (m.a === 0 || m.b === 0));
  const pairedIdx = humanQfIdx % 2 === 0 ? humanQfIdx + 1 : humanQfIdx - 1;
  const pairedQf = bracket.matches[pairedIdx];

  const s1 = standingsFor(cup, true);
  const res = resolveTournamentMatchResult(cup, s1.list, s1.id);
  assert.equal(res.advanced, true);
  assert.equal(res.nextState.status, 'ADVANCE_READY');
  const resolved = res.nextState.bracket!;
  assert.equal(resolved.matches[humanQfIdx].winner, 0, 'human wins their QF');
  assert.ok(resolved.matches[pairedIdx].winner != null, 'the paired QF is simulated');
  const expectedOpponent = resolved.matches[pairedIdx].winner!;
  const sf = resolved.matches.find((m) => m.round === 'SEMIFINAL' && (m.a === 0 || m.b === 0))!;
  assert.ok(sf.a === 0 || sf.b === 0);
  const sfOpp = sf.a === 0 ? sf.b! : sf.a!;
  assert.equal(sfOpp, expectedOpponent, 'SF opponent is the winner of the paired quarter-final');

  const semi = advanceTournamentStage(res.nextState);
  assert.equal(semi.stage, 'SEMIFINAL');
  assert.equal(semi.seats.length, 2);
  assert.equal(semi.seats[0].type, 'HUMAN');
  assert.equal(semi.seats[1].name, bracket.entrants[expectedOpponent].name);
  assert.equal(semi.seats[1].pieceStyle, bracket.entrants[expectedOpponent].pieceStyle);
});

test('losing the quarter-final eliminates the human (no fresh opponents, no second chance)', () => {
  const cup = botsCup();
  const s = standingsFor(cup, false);
  const res = resolveTournamentMatchResult(cup, s.list, s.id);
  assert.equal(res.advanced, false);
  assert.equal(res.canSecondChance, false);
  assert.equal(res.nextState.status, 'ELIMINATED');
});

test('winning QF, SF and Final makes the human champion of the 8-entrant bracket', () => {
  let state = botsCup();
  for (const stage of ['ROUND_1', 'SEMIFINAL', 'FINAL'] as const) {
    assert.equal(state.stage, stage);
    const s = standingsFor(state, true);
    const res = resolveTournamentMatchResult(state, s.list, s.id);
    if (stage === 'FINAL') {
      assert.equal(res.isChampion, true);
      assert.equal(res.nextState.status, 'CHAMPION');
      assert.equal(res.nextState.bracket!.matches[6].winner, 0);
    } else {
      assert.equal(res.advanced, true);
      state = advanceTournamentStage(res.nextState);
    }
  }
});

test('FRIENDS cup has no bracket and keeps the same human seats across stages', () => {
  const seats = [
    { color: PlayerColor.RED, name: 'Ana', type: 'HUMAN' as const, pieceStyle: 'PHOENIX' as const },
    { color: PlayerColor.GREEN, name: 'Bruno', type: 'HUMAN' as const, pieceStyle: 'WYRM' as const },
    { color: PlayerColor.YELLOW, name: 'Carla', type: 'HUMAN' as const, pieceStyle: 'SCARAB' as const },
  ];
  let cup = createTournamentState({ playerCount: 3, seats, format: 'FRIENDS' });
  assert.equal(cup.bracket, undefined);
  assert.deepEqual(cup.seats, seats);
  cup = advanceTournamentStage(cup);
  assert.equal(cup.stage, 'SEMIFINAL');
  assert.deepEqual(cup.seats, seats);
  assert.ok(cup.seats.every((s) => s.type === 'HUMAN'));
});

test('bracket summary and rematch helpers track next opponent and preserve format', () => {
  const cup = botsCup();
  const initialSummary = getTournamentBracketSummary(cup)!;
  assert.equal(initialSummary.matchesWonByHuman, 0);
  assert.equal(initialSummary.totalMatchesToCrown, 3);
  assert.ok(initialSummary.nextOpponent != null);
  assert.equal(initialSummary.nextOpponent.name, getTournamentNextOpponent(cup)?.name);

  const s1 = standingsFor(cup, true);
  const res = resolveTournamentMatchResult(cup, s1.list, s1.id);
  const afterQf = getTournamentBracketSummary(res.nextState)!;
  assert.equal(afterQf.matchesWonByHuman, 1);
  assert.ok(afterQf.eliminatedEntrantIndices.length >= 2);
  assert.ok(afterQf.nextOpponent != null);

  const botsRematch = createTournamentRematchState(res.nextState);
  assert.ok(botsRematch.bracket != null, 'BOTS Cup rematch preserves 8-entrant bracket');
  assert.equal(botsRematch.stage, 'ROUND_1');
  assert.equal(botsRematch.bracket!.entrants[0].pieceStyle, 'PHOENIX');

  const friendsCup = createTournamentState({
    playerCount: 3,
    format: 'FRIENDS',
    seats: [
      { color: PlayerColor.RED, name: 'Ana', type: 'HUMAN' as const, pieceStyle: 'PHOENIX' as const },
      { color: PlayerColor.GREEN, name: 'Bruno', type: 'HUMAN' as const, pieceStyle: 'WYRM' as const },
      { color: PlayerColor.YELLOW, name: 'Carla', type: 'HUMAN' as const, pieceStyle: 'SCARAB' as const },
    ],
  });
  const friendsRematch = createTournamentRematchState(friendsCup);
  assert.equal(friendsRematch.bracket, undefined, 'FRIENDS rematch keeps no bracket');
  assert.equal(friendsRematch.format, 'FRIENDS');
  assert.equal(friendsRematch.playerCount, 3);
});
