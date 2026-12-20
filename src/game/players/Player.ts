import { PlayerColor, PieceModel } from '../board/PieceState';
import { PieceStyleId, DEFAULT_BOT_STYLES, normalizePieceStyleId } from '../board/PieceCatalog';
import { PowerId, PowerSlot, createInitialPowerSlots } from '../modes/PowerCatalog';

export type PlayerType = 'HUMAN' | 'BOT_EASY' | 'BOT_NORMAL' | 'BOT_HARD';

export interface Player {
  readonly id: string;
  readonly name: string;
  readonly color: PlayerColor;
  readonly type: PlayerType;
  readonly avatar: string;
  readonly pieceStyle: PieceStyleId;
  pieces: PieceModel[];
  powers: PowerSlot[];
  usedPowerThisTurn: boolean;
  activeImpulseBonus: number;
  furyArmed: boolean;
  score: number;
  rank?: number;
  isWinner: boolean;
  consecutiveSixes: number;
  consecutiveBaseMisses: number;
  guardianDiceCharges: number;
  pendingExtraRolls: number;
  revengeTargetIds: string[];
  energy: number;
  overdrive: number;
  stats: {
    sixesRolled: number;
    piecesCaptured: number;
    piecesLost: number;
    piecesFinished: number;
    turnsPlayed: number;
  };
}

export function createPlayer(
  id: string,
  name: string,
  color: PlayerColor,
  type: PlayerType,
  piecesCount: number = 4,
  pieceStyle?: PieceStyleId,
  powerHand?: PowerId[]
): Player {
  const pieces: PieceModel[] = [];
  for (let i = 0; i < piecesCount; i++) {
    pieces.push({
      id: `${color.toLowerCase()}-piece-${i}`,
      playerId: id,
      color,
      index: i,
      state: 'BASE' as any,
      boardPosition: -1,
      homeProgress: -1,
      progress: 0,
      shielded: false,
      frozen: false,
      isWall: false,
    });
  }

  const resolvedStyle: PieceStyleId = pieceStyle
    ? normalizePieceStyleId(pieceStyle)
    : type === 'HUMAN'
      ? 'PHOENIX'
      : DEFAULT_BOT_STYLES[color];

  return {
    id,
    name,
    color,
    type,
    avatar: color.toLowerCase(),
    pieceStyle: resolvedStyle,
    pieces,
    powers: createInitialPowerSlots(powerHand),
    usedPowerThisTurn: false,
    activeImpulseBonus: 0,
    furyArmed: false,
    score: 0,
    isWinner: false,
    consecutiveSixes: 0,
    consecutiveBaseMisses: 0,
    guardianDiceCharges: 3,
    pendingExtraRolls: 0,
    revengeTargetIds: [],
    energy: 100,
    overdrive: 0,
    stats: {
      sixesRolled: 0,
      piecesCaptured: 0,
      piecesLost: 0,
      piecesFinished: 0,
      turnsPlayed: 0,
    },
  };
}
