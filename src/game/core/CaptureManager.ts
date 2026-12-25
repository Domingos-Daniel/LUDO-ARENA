import { PieceModel, PieceState } from '../board/PieceState';
import { Player } from '../players/Player';

export interface CaptureResult {
  hasCaptured: boolean;
  capturedPiece?: PieceModel;
  capturedPlayer?: Player;
  capturedPieces: Array<{ piece: PieceModel; player: Player }>;
  shieldBlocks: Array<{ piece: PieceModel; player: Player }>;
  bonusTurnAwarded: boolean;
}

export class CaptureManager {
  private extraTurnOnCapture: boolean;

  constructor(extraTurnOnCapture: boolean = true) {
    this.extraTurnOnCapture = extraTurnOnCapture;
  }

  public executeCapture(
    targetBoardPos: number,
    actingPlayer: Player,
    allPlayers: Player[]
  ): CaptureResult {
    const capturedPieces: Array<{ piece: PieceModel; player: Player }> = [];
    const shieldBlocks: Array<{ piece: PieceModel; player: Player }> = [];

    for (const opponent of allPlayers) {
      if (opponent.id === actingPlayer.id) continue;

      const atTarget = opponent.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === targetBoardPos
      );

      if (atTarget.length === 1 && atTarget[0].shielded && !atTarget[0].isWall) {
        // Mist Shield absorbs 1 capture attempt and shatters
        atTarget[0].shielded = false;
        shieldBlocks.push({ piece: atTarget[0], player: opponent });
        continue;
      }

      // Only single, unshielded, non-wall opponent pieces can be captured
      if (atTarget.length === 1 && !atTarget[0].shielded && !atTarget[0].isWall) {
        const opPiece = atTarget[0];
        opPiece.state = PieceState.BASE;
        opPiece.boardPosition = -1;
        opPiece.homeProgress = -1;
        opPiece.progress = 0;
        opPiece.shielded = false;
        opPiece.isWall = false;
        opPiece.frozen = false;
        opPiece.frozenUntilTurn = undefined;

        actingPlayer.stats.piecesCaptured++;
        opponent.stats.piecesLost++;

        capturedPieces.push({ piece: opPiece, player: opponent });
      }
    }

    if (capturedPieces.length > 0) {
      return {
        hasCaptured: true,
        capturedPiece: capturedPieces[0].piece,
        capturedPlayer: capturedPieces[0].player,
        capturedPieces,
        shieldBlocks,
        bonusTurnAwarded: this.extraTurnOnCapture,
      };
    }

    return {
      hasCaptured: false,
      capturedPieces: [],
      shieldBlocks,
      bonusTurnAwarded: false,
    };
  }
}
