import { PlayerColor } from '../board/PieceState';
import { PieceStyleId, PIECE_STYLES, normalizePieceStyleId } from '../board/PieceCatalog';
import { pickRandomBotNames } from '../players/playerNames';
import { Player, PlayerType } from '../players/Player';
import { GameConfig, getDefaultGameConfig } from '../core/GameConfig';

export type TournamentStage = 'ROUND_1' | 'SEMIFINAL' | 'FINAL';

/** FRIENDS = local pass-and-play humans; BOTS = random opponents drawn every stage. */
export type TournamentFormat = 'FRIENDS' | 'BOTS';

export type TournamentStatus =
  | 'IN_PROGRESS'
  | 'ADVANCE_READY'
  | 'REPESCAGEM_OFFERED'
  | 'ELIMINATED'
  | 'CHAMPION';

export interface TournamentSeatTemplate {
  color: PlayerColor;
  name: string;
  type: PlayerType;
  pieceStyle: PieceStyleId;
}

export interface TournamentBracketMatch {
  round: TournamentStage;
  /** Entrant indices into bracket.entrants (null = not decided yet). */
  a: number | null;
  b: number | null;
  winner: number | null;
}

export interface TournamentBracket {
  /** 8 entrants: index humanIndex is the human, the rest are bots. */
  entrants: TournamentSeatTemplate[];
  humanIndex: number;
  /** 4 quarter-finals (ROUND_1), 2 semi-finals (SEMIFINAL), 1 final (FINAL). */
  matches: TournamentBracketMatch[];
}

export interface TournamentState {
  schemaVersion: number;
  id: string;
  stage: TournamentStage;
  status: TournamentStatus;
  playerCount: 2 | 3 | 4;
  powersEnabled: boolean;
  format?: TournamentFormat;
  /** Fixed single-elimination bracket (BOTS Cup of 8). */
  bracket?: TournamentBracket;
  secondChanceUsed: boolean;
  bonusFinalStartCharge: boolean;
  lastHumanRank: number | null;
  lastStepsMissingToThrone: number;
  seats: TournamentSeatTemplate[];
  qualifiedBotNames: string[];
  updatedAt: number;
}

export const TOURNAMENT_SCHEMA_VERSION = 1;

export const TOURNAMENT_STAGE_ORDER: TournamentStage[] = ['ROUND_1', 'SEMIFINAL', 'FINAL'];

export function getTournamentStageIndex(stage: TournamentStage): number {
  return TOURNAMENT_STAGE_ORDER.indexOf(stage);
}

export function getNextTournamentStage(stage: TournamentStage): TournamentStage | null {
  const idx = getTournamentStageIndex(stage);
  if (idx < 0 || idx >= TOURNAMENT_STAGE_ORDER.length - 1) return null;
  return TOURNAMENT_STAGE_ORDER[idx + 1];
}

export function createTournamentState(params: {
  playerCount: 2 | 3 | 4;
  seats: TournamentSeatTemplate[];
  powersEnabled?: boolean;
  format?: TournamentFormat;
}): TournamentState {
  const base: TournamentState = {
    schemaVersion: TOURNAMENT_SCHEMA_VERSION,
    id: `cup-${Date.now()}`,
    stage: 'ROUND_1',
    status: 'IN_PROGRESS',
    playerCount: params.playerCount,
    powersEnabled: Boolean(params.powersEnabled),
    format: params.format,
    secondChanceUsed: false,
    bonusFinalStartCharge: false,
    lastHumanRank: null,
    lastStepsMissingToThrone: 0,
    seats: params.seats.map((s) => ({
      ...s,
      pieceStyle: normalizePieceStyleId(s.pieceStyle),
    })),
    qualifiedBotNames: [],
    updatedAt: Date.now(),
  };
  if (base.format === 'BOTS') {
    const humanSeat = params.seats.find((seat) => seat.type === 'HUMAN') ?? params.seats[0];
    if (humanSeat) return createBracketTournamentState(humanSeat, Boolean(params.powersEnabled));
  }
  return base;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * BOTS cup: draw the whole 8-entrant bracket ONCE (you + 7 bots). Opponents never use the
 * human's Guardian. Winners advance: the Semi-final opponent is the winner of the paired
 * quarter-final, not a fresh draw.
 */
function createBracketTournamentState(
  humanSeat: TournamentSeatTemplate,
  powersEnabled: boolean
): TournamentState {
  const humanStyle = normalizePieceStyleId(humanSeat.pieceStyle);
  const pool = TOURNAMENT_STYLE_POOL.filter((id) => id !== humanStyle);
  const names = pickRandomBotNames(7, [humanSeat.name]);
  const entrants: TournamentSeatTemplate[] = [
    { color: PlayerColor.BLUE, name: humanSeat.name, type: 'HUMAN', pieceStyle: humanStyle },
  ];
  for (let i = 0; i < 7; i++) {
    const style = pool[Math.floor(Math.random() * pool.length)] ?? pool[0] ?? humanStyle;
    const type: PlayerType = i < 3 ? 'BOT_HARD' : 'BOT_NORMAL';
    entrants.push({ color: PlayerColor.RED, name: names[i], type, pieceStyle: style });
  }
  const slots = shuffleInPlace([0, 1, 2, 3, 4, 5, 6, 7]);
  const matches: TournamentBracketMatch[] = [];
  for (let i = 0; i < 4; i++) {
    matches.push({ round: 'ROUND_1', a: slots[i * 2], b: slots[i * 2 + 1], winner: null });
  }
  for (let i = 0; i < 2; i++) matches.push({ round: 'SEMIFINAL', a: null, b: null, winner: null });
  matches.push({ round: 'FINAL', a: null, b: null, winner: null });

  const humanMatch = matches.find((m) => m.a === 0 || m.b === 0) ?? matches[0];
  const opponentIdx = humanMatch.a === 0 ? humanMatch.b : humanMatch.a;
  const seats: TournamentSeatTemplate[] = [
    { ...entrants[0], color: PlayerColor.BLUE },
    { ...entrants[opponentIdx ?? 1], color: PlayerColor.GREEN },
  ];

  return {
    schemaVersion: TOURNAMENT_SCHEMA_VERSION,
    id: `cup-${Date.now()}`,
    stage: 'ROUND_1',
    status: 'IN_PROGRESS',
    playerCount: 2,
    powersEnabled,
    format: 'BOTS',
    bracket: { entrants, humanIndex: 0, matches },
    secondChanceUsed: false,
    bonusFinalStartCharge: false,
    lastHumanRank: null,
    lastStepsMissingToThrone: 0,
    seats,
    qualifiedBotNames: [],
    updatedAt: Date.now(),
  };
}

function fillBracketProgression(matches: TournamentBracketMatch[]): void {
  if (matches[0].winner != null && matches[1].winner != null) {
    matches[4].a = matches[0].winner;
    matches[4].b = matches[1].winner;
  }
  if (matches[2].winner != null && matches[3].winner != null) {
    matches[5].a = matches[2].winner;
    matches[5].b = matches[3].winner;
  }
  if (matches[4].winner != null && matches[5].winner != null) {
    matches[6].a = matches[4].winner;
    matches[6].b = matches[5].winner;
  }
}

function botWinWeight(type: PlayerType): number {
  return type === 'BOT_HARD' ? 1.4 : type === 'BOT_NORMAL' ? 1 : 0.8;
}

function simulateBracketMatch(match: TournamentBracketMatch, entrants: TournamentSeatTemplate[]): void {
  if (match.winner != null || match.a == null || match.b == null) return;
  if (entrants[match.a].type === 'HUMAN' || entrants[match.b].type === 'HUMAN') return;
  const wa = botWinWeight(entrants[match.a].type);
  const wb = botWinWeight(entrants[match.b].type);
  match.winner = Math.random() * (wa + wb) < wa ? match.a : match.b;
}

function resolveBracketMatchResult(
  state: TournamentState,
  sortedStandings: Player[],
  humanPlayerId?: string
): TournamentResolution {
  const bracket = state.bracket as TournamentBracket;
  const humanIdx = bracket.humanIndex;
  const resolvedHumanIdx = sortedStandings.findIndex((p) =>
    humanPlayerId ? p.id === humanPlayerId : p.type === 'HUMAN'
  );
  const humanRankIdx = resolvedHumanIdx >= 0 ? resolvedHumanIdx : 0;
  const humanRank = humanRankIdx + 1;
  const humanPlayer = sortedStandings[humanRankIdx];
  const stepsMissing = computeStepsRemainingToThrone(humanPlayer);
  const won = humanRank === 1;

  const matches = bracket.matches.map((m) => ({ ...m }));
  const currentIdx = matches.findIndex(
    (m) => m.round === state.stage && (m.a === humanIdx || m.b === humanIdx) && m.winner == null
  );
  if (currentIdx >= 0) {
    const current = matches[currentIdx];
    current.winner = won ? humanIdx : current.a === humanIdx ? current.b : current.a;
  }
  for (const m of matches) {
    if (m.round === state.stage) simulateBracketMatch(m, bracket.entrants);
  }
  fillBracketProgression(matches);

  const updated: TournamentState = {
    ...state,
    bracket: { ...bracket, matches },
    lastHumanRank: humanRank,
    lastStepsMissingToThrone: humanRank === 1 ? 0 : stepsMissing,
    updatedAt: Date.now(),
  };

  if (state.stage === 'FINAL') {
    updated.status = won ? 'CHAMPION' : 'ELIMINATED';
    return {
      nextState: updated,
      humanRank,
      stepsMissingToThrone: updated.lastStepsMissingToThrone,
      advanced: won,
      canSecondChance: false,
      isChampion: won,
    };
  }
  if (won) {
    updated.status = 'ADVANCE_READY';
    return {
      nextState: updated,
      humanRank,
      stepsMissingToThrone: updated.lastStepsMissingToThrone,
      advanced: true,
      canSecondChance: false,
      isChampion: false,
    };
  }
  updated.status = 'ELIMINATED';
  return {
    nextState: updated,
    humanRank,
    stepsMissingToThrone: updated.lastStepsMissingToThrone,
    advanced: false,
    canSecondChance: false,
    isChampion: false,
  };
}

function advanceBracketStage(state: TournamentState): TournamentState {
  const next = getNextTournamentStage(state.stage);
  if (!next) return state;
  const bracket = state.bracket as TournamentBracket;
  const humanIdx = bracket.humanIndex;
  const nextMatch = bracket.matches.find(
    (m) => m.round === next && (m.a === humanIdx || m.b === humanIdx)
  );
  if (!nextMatch) {
    return { ...state, stage: next, status: 'IN_PROGRESS', updatedAt: Date.now() };
  }
  const opponentIdx = nextMatch.a === humanIdx ? nextMatch.b : nextMatch.a;
  const humanSeat: TournamentSeatTemplate = { ...bracket.entrants[humanIdx], color: PlayerColor.BLUE };
  const opponentSeat: TournamentSeatTemplate | null = opponentIdx != null
    ? { ...bracket.entrants[opponentIdx], color: PlayerColor.GREEN }
    : null;
  return {
    ...state,
    stage: next,
    status: 'IN_PROGRESS',
    seats: opponentSeat ? [humanSeat, opponentSeat] : [humanSeat],
    updatedAt: Date.now(),
  };
}

const TOURNAMENT_STYLE_POOL: PieceStyleId[] = PIECE_STYLES.map((style) => style.id);

/**
 * Computes exact remaining board/home steps for a player's pieces to reach the Center Throne.
 * Each piece has max progress 56 (50 main track + 5 home path + 1 center entry).
 */
export function computeStepsRemainingToThrone(player: Player | undefined): number {
  if (!player || !Array.isArray(player.pieces) || player.pieces.length === 0) return 0;
  const maxProgress = player.pieces.length * 56;
  const currentProgress = player.pieces.reduce((sum, pc) => sum + Math.max(0, Math.min(56, pc.progress || 0)), 0);
  return Math.max(0, maxProgress - currentProgress);
}

export function buildTournamentMatchConfig(state: TournamentState): GameConfig {
  const base = getDefaultGameConfig('Tournament', state.playerCount);
  base.powersEnabled = state.powersEnabled;
  base.tournamentStage = state.stage;
  if (state.bonusFinalStartCharge && (state.stage === 'SEMIFINAL' || state.stage === 'FINAL')) {
    base.finalBonusCharge = true;
  }
  if (state.stage === 'FINAL') {
    base.finalStartDeployed = true;
    base.timerEnabled = true;
    base.turnTimeLimitSeconds = 18;
  }
  return base;
}

export interface TournamentResolution {
  nextState: TournamentState;
  humanRank: number;
  stepsMissingToThrone: number;
  advanced: boolean;
  canSecondChance: boolean;
  isChampion: boolean;
}

export function resolveTournamentMatchResult(
  state: TournamentState,
  sortedStandings: Player[],
  humanPlayerId?: string
): TournamentResolution {
  if (state.bracket) return resolveBracketMatchResult(state, sortedStandings, humanPlayerId);
  const resolvedHumanIdx = sortedStandings.findIndex((p) =>
    humanPlayerId ? p.id === humanPlayerId : p.type === 'HUMAN'
  );
  const humanIdx = resolvedHumanIdx >= 0 ? resolvedHumanIdx : 0;
  const humanRank = humanIdx + 1;
  const humanPlayer = sortedStandings[humanIdx];
  const stepsMissing = computeStepsRemainingToThrone(humanPlayer);

  // Advancement rule: Top 2 advance in 3-4 player tables; 1st advances in 2-player duels
  const passThreshold = state.playerCount >= 3 ? 2 : 1;
  const qualified = humanRank <= passThreshold;

  const updated: TournamentState = {
    ...state,
    lastHumanRank: humanRank,
    lastStepsMissingToThrone: humanRank === 1 ? 0 : stepsMissing,
    updatedAt: Date.now(),
  };

  if (state.stage === 'FINAL') {
    const isChampion = humanRank === 1;
    updated.status = isChampion ? 'CHAMPION' : 'ELIMINATED';
    return {
      nextState: updated,
      humanRank,
      stepsMissingToThrone: updated.lastStepsMissingToThrone,
      advanced: isChampion,
      canSecondChance: false,
      isChampion,
    };
  }

  if (qualified) {
    updated.status = 'ADVANCE_READY';
    if (state.playerCount === 2 && humanRank === 1) {
      updated.bonusFinalStartCharge = true;
    }
    return {
      nextState: updated,
      humanRank,
      stepsMissingToThrone: updated.lastStepsMissingToThrone,
      advanced: true,
      canSecondChance: false,
      isChampion: false,
    };
  }

  // Human placed below cutoff. In ROUND_1, if human finished last and hasn't used Repescagem, offer Segunda Chance!
  const isLastPlace = humanRank >= state.playerCount;
  const canSecondChance = state.stage === 'ROUND_1' && isLastPlace && !state.secondChanceUsed;
  updated.status = canSecondChance ? 'REPESCAGEM_OFFERED' : 'ELIMINATED';

  return {
    nextState: updated,
    humanRank,
    stepsMissingToThrone: updated.lastStepsMissingToThrone,
    advanced: false,
    canSecondChance,
    isChampion: false,
  };
}

export function advanceTournamentStage(state: TournamentState): TournamentState {
  if (state.bracket) return advanceBracketStage(state);
  const next = getNextTournamentStage(state.stage);
  if (!next) return state;
  return {
    ...state,
    stage: next,
    status: 'IN_PROGRESS',
    updatedAt: Date.now(),
  };
}

export function resolveSecondChanceDuel(
  state: TournamentState,
  humanRoll: number,
  botRoll: number
): { won: boolean; nextState: TournamentState } {
  const won = humanRoll >= botRoll;
  const nextState: TournamentState = {
    ...state,
    secondChanceUsed: true,
    stage: won ? 'SEMIFINAL' : state.stage,
    status: won ? 'IN_PROGRESS' : 'ELIMINATED',
    updatedAt: Date.now(),
  };
  return { won, nextState };
}

export function isValidTournamentState(raw: unknown): raw is TournamentState {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<TournamentState>;
  return (
    obj.schemaVersion === TOURNAMENT_SCHEMA_VERSION &&
    typeof obj.id === 'string' &&
    (obj.stage === 'ROUND_1' || obj.stage === 'SEMIFINAL' || obj.stage === 'FINAL') &&
    Array.isArray(obj.seats) &&
    obj.seats.length >= 2 &&
    (obj.playerCount === 2 || obj.playerCount === 3 || obj.playerCount === 4)
  );
}

/**
 * Returns the next scheduled rival entrant in an 8-entrant BOTS bracket, if decided.
 */
export function getTournamentNextOpponent(state: TournamentState): TournamentSeatTemplate | null {
  if (!state.bracket) return null;
  const humanIdx = state.bracket.humanIndex;
  const targetStage =
    state.status === 'ADVANCE_READY' ? getNextTournamentStage(state.stage) : state.stage;
  if (!targetStage) return null;
  const match = state.bracket.matches.find(
    (m) => m.round === targetStage && (m.a === humanIdx || m.b === humanIdx)
  );
  if (!match) return null;
  const oppIdx = match.a === humanIdx ? match.b : match.a;
  if (oppIdx == null) return null;
  return state.bracket.entrants[oppIdx] ?? null;
}

export interface TournamentBracketSummary {
  stageOrderIndex: number;
  matchesWonByHuman: number;
  totalMatchesToCrown: number;
  eliminatedEntrantIndices: number[];
  nextOpponent: TournamentSeatTemplate | null;
}

export function getTournamentBracketSummary(state: TournamentState): TournamentBracketSummary | null {
  if (!state.bracket) return null;
  const humanIdx = state.bracket.humanIndex;
  const eliminated = new Set<number>();
  let matchesWonByHuman = 0;

  for (const m of state.bracket.matches) {
    if (m.winner == null) continue;
    if (m.winner === humanIdx) matchesWonByHuman += 1;
    if (m.a != null && m.a !== m.winner) eliminated.add(m.a);
    if (m.b != null && m.b !== m.winner) eliminated.add(m.b);
  }

  return {
    stageOrderIndex: getTournamentStageIndex(state.stage),
    matchesWonByHuman,
    totalMatchesToCrown: 3,
    eliminatedEntrantIndices: Array.from(eliminated),
    nextOpponent: getTournamentNextOpponent(state),
  };
}

export interface TournamentDefeatedOpponent {
  stage: TournamentStage;
  opponent: TournamentSeatTemplate;
  human: TournamentSeatTemplate;
}

/**
 * Returns the rivals defeated by the human player in progression order
 * (ROUND_1 -> SEMIFINAL -> FINAL) for the Champion Fatality montage.
 */
export function getTournamentDefeatedOpponents(
  state: TournamentState
): TournamentDefeatedOpponent[] {
  if (state.bracket) {
    const { entrants, humanIndex, matches } = state.bracket;
    const human = entrants[humanIndex];
    if (!human) return [];
    const results: TournamentDefeatedOpponent[] = [];
    for (const stage of TOURNAMENT_STAGE_ORDER) {
      const match = matches.find(
        (m) => m.round === stage && (m.a === humanIndex || m.b === humanIndex) && m.winner === humanIndex
      );
      if (!match) continue;
      const oppIdx = match.a === humanIndex ? match.b : match.a;
      const opponent = oppIdx != null ? entrants[oppIdx] : undefined;
      if (opponent) {
        results.push({ stage, opponent, human });
      }
    }
    return results;
  }

  const human = state.seats.find((s) => s.type === 'HUMAN') ?? state.seats[0];
  if (!human) return [];
  const rivals = state.seats.filter((s) => s !== human);
  return rivals.map((opponent, idx) => ({
    stage: TOURNAMENT_STAGE_ORDER[Math.min(idx, TOURNAMENT_STAGE_ORDER.length - 1)] ?? 'FINAL',
    opponent,
    human,
  }));
}

/**
 * Builds a fresh Cup rematch preserving format (BOTS 8-entrant bracket vs FRIENDS pass-and-play),
 * player count, powers toggle, and the human player's Guardian.
 */
export function createTournamentRematchState(previous: TournamentState): TournamentState {
  const format: TournamentFormat | undefined = previous.bracket
    ? 'BOTS'
    : previous.format;
  const humanSeat =
    previous.bracket?.entrants[previous.bracket.humanIndex] ??
    previous.seats.find((s) => s.type === 'HUMAN') ??
    previous.seats[0];
  const seats = format === 'BOTS' && humanSeat ? [humanSeat] : previous.seats;
  return createTournamentState({
    playerCount: previous.playerCount,
    seats,
    powersEnabled: previous.powersEnabled,
    format,
  });
}

