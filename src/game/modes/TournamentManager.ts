import { PlayerColor } from '../board/PieceState';
import { PieceStyleId, normalizePieceStyleId } from '../board/PieceCatalog';
import { Player, PlayerType } from '../players/Player';
import { GameConfig, getDefaultGameConfig } from '../core/GameConfig';

export type TournamentStage = 'ROUND_1' | 'SEMIFINAL' | 'FINAL';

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

export interface TournamentState {
  schemaVersion: number;
  id: string;
  stage: TournamentStage;
  status: TournamentStatus;
  playerCount: 2 | 3 | 4;
  powersEnabled: boolean;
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
}): TournamentState {
  return {
    schemaVersion: TOURNAMENT_SCHEMA_VERSION,
    id: `cup-${Date.now()}`,
    stage: 'ROUND_1',
    status: 'IN_PROGRESS',
    playerCount: params.playerCount,
    powersEnabled: Boolean(params.powersEnabled),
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
}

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
