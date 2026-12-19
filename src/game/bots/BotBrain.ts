import { PieceModel, PieceState } from '../board/PieceState';
import { Player } from '../players/Player';
import { MoveValidator } from '../core/MoveValidator';
import { PowerId } from '../modes/PowerCatalog';

export interface BotDecision {
  pieceId: string;
  reason: string;
  score: number;
}

export interface BotPowerDecision {
  powerId: PowerId;
  targetPieceId?: string;
}

export class BotBrain {
  private moveValidator: MoveValidator;

  constructor(moveValidator: MoveValidator) {
    this.moveValidator = moveValidator;
  }

  /**
   * Deterministic, bounded (max 1 power per turn) tactical power choice for bots.
   */
  public selectBestPower(
    botPlayer: Player,
    phase: 'BEFORE_ROLL' | 'SELECTING_PIECE',
    diceValue: number | null,
    allPlayers: Player[]
  ): BotPowerDecision | null {
    if (botPlayer.usedPowerThisTurn || botPlayer.isWinner) return null;

    const available = new Set(
      (botPlayer.powers || []).filter((s) => s.charges > 0).map((s) => s.id)
    );
    if (available.size === 0) return null;

    const isEasy = botPlayer.type === 'BOT_EASY';

    // 1. Yard Magnet: pull pawn from base when stuck in base before rolling or on non-6
    if (available.has('YARD_MAGNET')) {
      const basePieces = botPlayer.pieces.filter((p) => p.state === PieceState.BASE);
      const activeOnBoard = botPlayer.pieces.filter((p) => p.state === PieceState.BOARD).length;
      if (basePieces.length > 0 && (activeOnBoard === 0 || (phase === 'SELECTING_PIECE' && diceValue !== 6))) {
        if (!isEasy || botPlayer.consecutiveBaseMisses >= 1) {
          return { powerId: 'YARD_MAGNET', targetPieceId: basePieces[0].id };
        }
      }
    }

    // 2. Impulse (+2): use during SELECTING_PIECE if it unlocks finish, capture, or rescues zero-move roll
    if (phase === 'SELECTING_PIECE' && diceValue !== null && available.has('IMPULSE')) {
      const boostedMoves = this.moveValidator.getValidMoves(
        botPlayer,
        diceValue + 2,
        allPlayers,
        diceValue
      );
      const unlocksFinishOrKill = boostedMoves.some((pc) => {
        const ev = this.moveValidator.evaluateMove(pc, diceValue + 2, allPlayers, diceValue);
        return ev.willFinish || ev.willCapture;
      });
      const currentMoves = this.moveValidator.getValidMoves(botPlayer, diceValue, allPlayers, diceValue);
      if (unlocksFinishOrKill || (currentMoves.length === 0 && boostedMoves.length > 0)) {
        return { powerId: 'IMPULSE' };
      }
    }

    // 3. Mist Shield: protect highest-progress threatened board piece
    if (available.has('MIST_SHIELD')) {
      const vulnerable = botPlayer.pieces
        .filter(
          (p) =>
            p.state === PieceState.BOARD &&
            !p.shielded &&
            !this.moveValidator.isCellSafe(p.boardPosition) &&
            this.isThreatenedByOpponents(p, allPlayers)
        )
        .sort((a, b) => b.progress - a.progress);
      if (vulnerable.length > 0) {
        return { powerId: 'MIST_SHIELD', targetPieceId: vulnerable[0].id };
      }
    }

    // 4. Swap: trade behind own piece for a far-ahead non-safe enemy piece
    if (phase === 'BEFORE_ROLL' && !isEasy && available.has('SWAP')) {
      const ownSwapCandidates = botPlayer.pieces
        .filter((p) => p.state === PieceState.BOARD && !this.moveValidator.isCellSafe(p.boardPosition))
        .sort((a, b) => a.progress - b.progress);
      const enemySwapTargets = allPlayers
        .filter((pl) => pl.id !== botPlayer.id)
        .flatMap((pl) => pl.pieces)
        .filter(
          (p) =>
            p.state === PieceState.BOARD &&
            !p.isWall &&
            !this.moveValidator.isCellSafe(p.boardPosition)
        )
        .sort((a, b) => b.progress - a.progress);

      if (
        ownSwapCandidates.length > 0 &&
        enemySwapTargets.length > 0 &&
        enemySwapTargets[0].progress >= ownSwapCandidates[0].progress + 10
      ) {
        return { powerId: 'SWAP', targetPieceId: enemySwapTargets[0].id };
      }
    }

    // 5. Wall: erect barrier on threatened unsafe piece if no shield was used
    if (available.has('WALL')) {
      const wallCandidate = botPlayer.pieces
        .filter(
          (p) =>
            p.state === PieceState.BOARD &&
            !p.isWall &&
            !this.moveValidator.isCellSafe(p.boardPosition) &&
            this.isThreatenedByOpponents(p, allPlayers)
        )
        .sort((a, b) => b.progress - a.progress)[0];
      if (wallCandidate) {
        return { powerId: 'WALL', targetPieceId: wallCandidate.id };
      }
    }

    // 6. Guardian Fury: arm right before executing a guaranteed capture
    if (phase === 'SELECTING_PIECE' && diceValue !== null && available.has('GUARDIAN_FURY')) {
      const effectiveDice = diceValue + botPlayer.activeImpulseBonus;
      const valid = this.moveValidator.getValidMoves(botPlayer, effectiveDice, allPlayers, diceValue);
      const canCapture = valid.some(
        (pc) => this.moveValidator.evaluateMove(pc, effectiveDice, allPlayers, diceValue).willCapture
      );
      if (canCapture) {
        return { powerId: 'GUARDIAN_FURY' };
      }
    }

    return null;
  }

  /**
   * Decide which piece to move based on bot difficulty
   */
  public selectBestMove(
    botPlayer: Player,
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[],
    baseDiceValue: number = diceValue
  ): PieceModel | null {
    if (validPieces.length === 0) return null;
    if (validPieces.length === 1) return validPieces[0];

    switch (botPlayer.type) {
      case 'BOT_EASY':
        return this.decideEasy(validPieces);
      case 'BOT_NORMAL':
        return this.decideNormal(validPieces, diceValue, allPlayers, baseDiceValue);
      case 'BOT_HARD':
      default:
        return this.decideHard(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue);
    }
  }

  private decideEasy(validPieces: PieceModel[]): PieceModel {
    const randomIndex = Math.floor(Math.random() * validPieces.length);
    return validPieces[randomIndex];
  }

  private decideNormal(
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[],
    baseDiceValue: number
  ): PieceModel {
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (evaluation.willFinish) return piece;
    }

    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (evaluation.willCapture) return piece;
    }

    const basePiece = validPieces.find((p) => p.state === PieceState.BASE);
    if (basePiece && baseDiceValue === 6) return basePiece;

    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (
        evaluation.targetState === PieceState.BOARD &&
        this.moveValidator.isCellSafe(evaluation.targetBoardPosition)
      ) {
        return piece;
      }
    }

    return [...validPieces].sort((a, b) => b.progress - a.progress)[0];
  }

  private decideHard(
    _botPlayer: Player,
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[],
    baseDiceValue: number
  ): PieceModel {
    let bestPiece = validPieces[0];
    let highestScore = -Infinity;

    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      let score = 0;

      if (evaluation.willFinish) score += 1000;
      if (evaluation.willCapture) score += 500;
      if (piece.state === PieceState.BOARD && evaluation.targetState === PieceState.HOME_PATH) score += 250;
      if (piece.state === PieceState.BASE) score += 180;
      if (
        evaluation.targetState === PieceState.BOARD &&
        this.moveValidator.isCellSafe(evaluation.targetBoardPosition)
      ) {
        score += 120;
      }
      if (piece.state === PieceState.BOARD && !this.moveValidator.isCellSafe(piece.boardPosition)) {
        if (this.isThreatenedByOpponents(piece, allPlayers)) score += 150;
      }
      score += evaluation.targetProgress * 2;

      if (score > highestScore) {
        highestScore = score;
        bestPiece = piece;
      }
    }

    return bestPiece;
  }

  private isThreatenedByOpponents(piece: PieceModel, allPlayers: Player[]): boolean {
    for (const opponent of allPlayers) {
      if (opponent.id === piece.playerId) continue;

      for (const opPiece of opponent.pieces) {
        if (opPiece.state === PieceState.BOARD) {
          const dist = (piece.boardPosition - opPiece.boardPosition + 52) % 52;
          if (dist >= 1 && dist <= 6) {
            return true;
          }
        }
      }
    }
    return false;
  }
}
