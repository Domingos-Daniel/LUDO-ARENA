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

    // 2. Impulse (+2): use during SELECTING_PIECE if it unlocks finish, capture (especially revenge), or rescues zero-move roll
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

    // 4. Swap: trade behind own piece for a far-ahead non-safe enemy piece (preferring revenge target)
    if (phase === 'BEFORE_ROLL' && !isEasy && available.has('SWAP')) {
      const revengeSet = new Set(botPlayer.revengeTargetIds || []);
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
        .sort((a, b) => {
          const scoreA = a.progress + (revengeSet.has(a.playerId) ? 6 : 0);
          const scoreB = b.progress + (revengeSet.has(b.playerId) ? 6 : 0);
          return scoreB - scoreA;
        });

      if (
        ownSwapCandidates.length > 0 &&
        enemySwapTargets.length > 0 &&
        enemySwapTargets[0].progress >= ownSwapCandidates[0].progress + 8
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
        return this.decideEasy(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue);
      case 'BOT_NORMAL':
        return this.decideNormal(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue);
      case 'BOT_HARD':
      default:
        return this.decideHard(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue);
    }
  }

  private isRevengeCapture(
    botPlayer: Player,
    capturedPieceId: string | undefined,
    allPlayers: Player[]
  ): boolean {
    if (!capturedPieceId) return false;
    const revengeSet = new Set(botPlayer.revengeTargetIds || []);
    if (revengeSet.size === 0) return false;
    for (const opp of allPlayers) {
      if (!revengeSet.has(opp.id)) continue;
      if (opp.pieces.some((pc) => pc.id === capturedPieceId)) return true;
    }
    return false;
  }

  private countStalkedRevengeTargets(
    botPlayer: Player,
    boardPosition: number,
    allPlayers: Player[]
  ): number {
    const revengeSet = new Set(botPlayer.revengeTargetIds || []);
    if (revengeSet.size === 0 || boardPosition < 0) return 0;
    let hits = 0;
    for (const opp of allPlayers) {
      if (!revengeSet.has(opp.id) || opp.isWinner) continue;
      for (const opPiece of opp.pieces) {
        if (opPiece.state !== PieceState.BOARD || opPiece.isWall) continue;
        if (this.moveValidator.isCellSafe(opPiece.boardPosition)) continue;
        const dist = (opPiece.boardPosition - boardPosition + 52) % 52;
        if (dist >= 1 && dist <= 6) {
          hits++;
        }
      }
    }
    return hits;
  }

  private decideEasy(
    botPlayer: Player,
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[],
    baseDiceValue: number
  ): PieceModel {
    // Easy bots take a direct revenge capture only occasionally (35% focus), otherwise random
    for (const piece of validPieces) {
      const ev = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (ev.willCapture && this.isRevengeCapture(botPlayer, ev.capturedPieceId, allPlayers)) {
        if (Math.random() < 0.35) return piece;
      }
    }
    const randomIndex = Math.floor(Math.random() * validPieces.length);
    return validPieces[randomIndex];
  }

  private decideNormal(
    botPlayer: Player,
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[],
    baseDiceValue: number
  ): PieceModel {
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (evaluation.willFinish) return piece;
    }

    // Prefer revenge capture first, then any capture
    let normalCapturePiece: PieceModel | null = null;
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (evaluation.willCapture) {
        if (this.isRevengeCapture(botPlayer, evaluation.capturedPieceId, allPlayers)) {
          return piece;
        }
        if (!normalCapturePiece) normalCapturePiece = piece;
      }
    }
    if (normalCapturePiece) return normalCapturePiece;

    const basePiece = validPieces.find((p) => p.state === PieceState.BASE);
    if (basePiece && baseDiceValue === 6) return basePiece;

    // Stalk revenge target if not sacrificing a safe-tile move
    let bestSafe: PieceModel | null = null;
    let bestHunter: PieceModel | null = null;
    let bestHunterDist = 0;

    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (evaluation.targetState === PieceState.BOARD) {
        if (this.moveValidator.isCellSafe(evaluation.targetBoardPosition) && !bestSafe) {
          bestSafe = piece;
        }
        // Only stalk revenge targets with non-deep pieces so bots finish matches instead of looping
        if (piece.progress < 42) {
          const stalkHits = this.countStalkedRevengeTargets(
            botPlayer,
            evaluation.targetBoardPosition,
            allPlayers
          );
          if (stalkHits > bestHunterDist) {
            bestHunterDist = stalkHits;
            bestHunter = piece;
          }
        }
      }
    }

    if (bestSafe) return bestSafe;
    if (bestHunter) return bestHunter;

    return [...validPieces].sort((a, b) => b.progress - a.progress)[0];
  }

  private decideHard(
    botPlayer: Player,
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

      // Stay focused on winning / finishing pieces first
      if (evaluation.willFinish) score += 1000;
      if (evaluation.willCapture) {
        score += 500;
        if (this.isRevengeCapture(botPlayer, evaluation.capturedPieceId, allPlayers)) {
          score += 180;
        }
      }
      if (piece.state === PieceState.BOARD && evaluation.targetState === PieceState.HOME_PATH) score += 250;
      if (piece.state === PieceState.BASE) score += 180;
      if (
        evaluation.targetState === PieceState.BOARD &&
        this.moveValidator.isCellSafe(evaluation.targetBoardPosition)
      ) {
        score += 120;
      }
      if (evaluation.targetState === PieceState.BOARD && piece.progress < 40) {
        const stalkHits = this.countStalkedRevengeTargets(
          botPlayer,
          evaluation.targetBoardPosition,
          allPlayers
        );
        if (stalkHits > 0) {
          score += 55 + Math.min(2, stalkHits - 1) * 15;
        }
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
