var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { p as phaser_esm } from "./phaser-fGW2HAxI.js";
import { h as PlayerColor, l as PieceState, c as getGuardianConfig, G as GUARDIANS_MANIFEST, e as normalizeGuardianId, n as normalizePieceStyleId, S as StorageService, t, T as TurnPhase, k as getDefaultGameConfig, m as SAVED_MATCH_SCHEMA_VERSION, o as getNoMovesDelayMs, p as getBotMoveDelayMs, q as getHumanAutoMoveDelayMs, r as getBotPreRollDelayMs, s as getDiceRollDurationMs, u as getExtraTurnDelayMs, v as getStepHopDurationMs, w as getPostMoveSettleMs, x as getInterTurnDelayMs, y as POWER_CATALOG, z as createInitialPowerSlots, B as createBotPowerHand, C as getAtlasJsonPath, E as PHOENIX_NOBASE_TEXTURE_KEY, F as PHOENIX_NOBASE_STRIP_PATH, H as PHOENIX_NOBASE_FRAME_HEIGHT, I as PHOENIX_NOBASE_FRAME_WIDTH, D as DEFAULT_BOT_STYLES, J as GUARDIAN_SPRITE_METRICS, K as getMobilePieceTargetHeightPx, L as computeNormalizedSpriteSize, M as resolveFlipXForTarget, g as getLocalizedGuardian, A as AudioService, O as GUARDIAN_LOCOMOTION, Q as getFatalityStageScale, R as GUARDIAN_FATALITY_BEATS, U as getAtlasTextureKey, V as DICE_IMPACT_RATIO, b as getLocalizedModeName, W as formatOrdinalRank, N as NavigationService, X as GUARDIAN_FATALITY_PORTRAIT_PATHS, a as getCreatureHeroPath } from "./index-CdmhU4g6.js";
import { c as createPlayer } from "./Player-B7lpTbqt.js";
import { R as RandomService } from "./RandomService-SrMpc7YZ.js";
import { c as containsBotWord, s as stripBotWord, p as pickRandomBotNames, g as getGuardianHomePalette } from "./playerNames-BDyzcvGC.js";
import { H as HapticService } from "./HapticService-CPKpKV-k.js";
import { p as preloadFatalityAssets, w as warmFatalityScreenFx, F as FatalityScreenFx } from "./FatalityPreviewCanvas-1De4eQwW.js";
import "./GuardianShowcaseCanvas-dYGkfY4f.js";
var GameEventType = /* @__PURE__ */ ((GameEventType2) => {
  GameEventType2["GAME_STARTED"] = "GAME_STARTED";
  GameEventType2["TURN_STARTED"] = "TURN_STARTED";
  GameEventType2["DICE_ROLLED"] = "DICE_ROLLED";
  GameEventType2["VALID_MOVES_UPDATED"] = "VALID_MOVES_UPDATED";
  GameEventType2["PIECE_SELECTED"] = "PIECE_SELECTED";
  GameEventType2["PIECE_MOVED"] = "PIECE_MOVED";
  GameEventType2["PIECE_CAPTURED"] = "PIECE_CAPTURED";
  GameEventType2["FATALITY_STARTED"] = "FATALITY_STARTED";
  GameEventType2["FATALITY_CLIMAX"] = "FATALITY_CLIMAX";
  GameEventType2["FATALITY_ENDED"] = "FATALITY_ENDED";
  GameEventType2["OVERDRIVE_UPDATED"] = "OVERDRIVE_UPDATED";
  GameEventType2["PIECE_FINISHED"] = "PIECE_FINISHED";
  GameEventType2["EXTRA_TURN_AWARDED"] = "EXTRA_TURN_AWARDED";
  GameEventType2["KILL_MILESTONE_AWARDED"] = "KILL_MILESTONE_AWARDED";
  GameEventType2["NO_VALID_MOVES"] = "NO_VALID_MOVES";
  GameEventType2["TURN_ENDED"] = "TURN_ENDED";
  GameEventType2["PLAYER_FINISHED"] = "PLAYER_FINISHED";
  GameEventType2["GAME_FINISHED"] = "GAME_FINISHED";
  GameEventType2["BOARD_SYNC"] = "BOARD_SYNC";
  GameEventType2["POWER_USED"] = "POWER_USED";
  GameEventType2["POWER_TERRAIN_TRIGGERED"] = "POWER_TERRAIN_TRIGGERED";
  GameEventType2["POWER_TERRAIN_INSPECTED"] = "POWER_TERRAIN_INSPECTED";
  GameEventType2["POWER_TERRAIN_CHANGED"] = "POWER_TERRAIN_CHANGED";
  GameEventType2["SHIELD_CONSUMED"] = "SHIELD_CONSUMED";
  GameEventType2["TIMER_TICK"] = "TIMER_TICK";
  GameEventType2["TIMER_EXPIRED"] = "TIMER_EXPIRED";
  return GameEventType2;
})(GameEventType || {});
class GameEventBus {
  constructor() {
    __publicField(this, "listeners", /* @__PURE__ */ new Map());
  }
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, /* @__PURE__ */ new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }
  off(event, callback) {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(callback);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    }
  }
  emit(event, data) {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`Error in event listener for ${event}:`, err);
        }
      });
    }
  }
  clear() {
    this.listeners.clear();
  }
}
const MAIN_PATH_GRID_COORDS = [
  // RED track segment (0..12)
  { gridX: 1, gridY: 6 },
  // 0: RED START (Safe)
  { gridX: 2, gridY: 6 },
  // 1
  { gridX: 3, gridY: 6 },
  // 2
  { gridX: 4, gridY: 6 },
  // 3
  { gridX: 5, gridY: 6 },
  // 4
  { gridX: 6, gridY: 5 },
  // 5
  { gridX: 6, gridY: 4 },
  // 6
  { gridX: 6, gridY: 3 },
  // 7
  { gridX: 6, gridY: 2 },
  // 8: STAR SAFE
  { gridX: 6, gridY: 1 },
  // 9
  { gridX: 6, gridY: 0 },
  // 10
  { gridX: 7, gridY: 0 },
  // 11
  { gridX: 8, gridY: 0 },
  // 12
  // GREEN track segment (13..25)
  { gridX: 8, gridY: 1 },
  // 13: GREEN START (Safe)
  { gridX: 8, gridY: 2 },
  // 14
  { gridX: 8, gridY: 3 },
  // 15
  { gridX: 8, gridY: 4 },
  // 16
  { gridX: 8, gridY: 5 },
  // 17
  { gridX: 9, gridY: 6 },
  // 18
  { gridX: 10, gridY: 6 },
  // 19
  { gridX: 11, gridY: 6 },
  // 20
  { gridX: 12, gridY: 6 },
  // 21: STAR SAFE
  { gridX: 13, gridY: 6 },
  // 22
  { gridX: 14, gridY: 6 },
  // 23
  { gridX: 14, gridY: 7 },
  // 24
  { gridX: 14, gridY: 8 },
  // 25
  // YELLOW track segment (26..38)
  { gridX: 13, gridY: 8 },
  // 26: YELLOW START (Safe)
  { gridX: 12, gridY: 8 },
  // 27
  { gridX: 11, gridY: 8 },
  // 28
  { gridX: 10, gridY: 8 },
  // 29
  { gridX: 9, gridY: 8 },
  // 30
  { gridX: 8, gridY: 9 },
  // 31
  { gridX: 8, gridY: 10 },
  // 32
  { gridX: 8, gridY: 11 },
  // 33
  { gridX: 8, gridY: 12 },
  // 34: STAR SAFE
  { gridX: 8, gridY: 13 },
  // 35
  { gridX: 8, gridY: 14 },
  // 36
  { gridX: 7, gridY: 14 },
  // 37
  { gridX: 6, gridY: 14 },
  // 38
  // BLUE track segment (39..51)
  { gridX: 6, gridY: 13 },
  // 39: BLUE START (Safe)
  { gridX: 6, gridY: 12 },
  // 40
  { gridX: 6, gridY: 11 },
  // 41
  { gridX: 6, gridY: 10 },
  // 42
  { gridX: 6, gridY: 9 },
  // 43
  { gridX: 5, gridY: 8 },
  // 44
  { gridX: 4, gridY: 8 },
  // 45
  { gridX: 3, gridY: 8 },
  // 46
  { gridX: 2, gridY: 8 },
  // 47: STAR SAFE
  { gridX: 1, gridY: 8 },
  // 48
  { gridX: 0, gridY: 8 },
  // 49
  { gridX: 0, gridY: 7 },
  // 50
  { gridX: 0, gridY: 6 }
  // 51
];
const SAFE_CELL_INDICES = [0, 8, 13, 21, 26, 34, 39, 47];
const COLOR_PATHS = {
  [PlayerColor.RED]: {
    color: PlayerColor.RED,
    startIndex: 0,
    homeEntryTrackIndex: 50,
    homePathGridCoords: [
      { gridX: 1, gridY: 7 },
      { gridX: 2, gridY: 7 },
      { gridX: 3, gridY: 7 },
      { gridX: 4, gridY: 7 },
      { gridX: 5, gridY: 7 }
    ],
    baseCoords: [
      { gridX: 1.5, gridY: 1.5 },
      { gridX: 3.5, gridY: 1.5 },
      { gridX: 1.5, gridY: 3.5 },
      { gridX: 3.5, gridY: 3.5 }
    ],
    centerCoord: { gridX: 7, gridY: 7 }
  },
  [PlayerColor.GREEN]: {
    color: PlayerColor.GREEN,
    startIndex: 13,
    homeEntryTrackIndex: 11,
    homePathGridCoords: [
      { gridX: 7, gridY: 1 },
      { gridX: 7, gridY: 2 },
      { gridX: 7, gridY: 3 },
      { gridX: 7, gridY: 4 },
      { gridX: 7, gridY: 5 }
    ],
    baseCoords: [
      { gridX: 10.5, gridY: 1.5 },
      { gridX: 12.5, gridY: 1.5 },
      { gridX: 10.5, gridY: 3.5 },
      { gridX: 12.5, gridY: 3.5 }
    ],
    centerCoord: { gridX: 7, gridY: 7 }
  },
  [PlayerColor.YELLOW]: {
    color: PlayerColor.YELLOW,
    startIndex: 26,
    homeEntryTrackIndex: 24,
    homePathGridCoords: [
      { gridX: 13, gridY: 7 },
      { gridX: 12, gridY: 7 },
      { gridX: 11, gridY: 7 },
      { gridX: 10, gridY: 7 },
      { gridX: 9, gridY: 7 }
    ],
    baseCoords: [
      { gridX: 10.5, gridY: 10.5 },
      { gridX: 12.5, gridY: 10.5 },
      { gridX: 10.5, gridY: 12.5 },
      { gridX: 12.5, gridY: 12.5 }
    ],
    centerCoord: { gridX: 7, gridY: 7 }
  },
  [PlayerColor.BLUE]: {
    color: PlayerColor.BLUE,
    startIndex: 39,
    homeEntryTrackIndex: 37,
    homePathGridCoords: [
      { gridX: 7, gridY: 13 },
      { gridX: 7, gridY: 12 },
      { gridX: 7, gridY: 11 },
      { gridX: 7, gridY: 10 },
      { gridX: 7, gridY: 9 }
    ],
    baseCoords: [
      { gridX: 1.5, gridY: 10.5 },
      { gridX: 3.5, gridY: 10.5 },
      { gridX: 1.5, gridY: 12.5 },
      { gridX: 3.5, gridY: 12.5 }
    ],
    centerCoord: { gridX: 7, gridY: 7 }
  }
};
class DiceManager {
  constructor(randomService = RandomService.getInstance()) {
    __publicField(this, "randomService");
    __publicField(this, "currentRoll", 1);
    __publicField(this, "isRolling", false);
    this.randomService = randomService;
  }
  roll() {
    this.isRolling = true;
    this.currentRoll = this.randomService.rollDie();
    this.isRolling = false;
    return this.currentRoll;
  }
  getCurrentRoll() {
    return this.currentRoll;
  }
  getIsRolling() {
    return this.isRolling;
  }
}
class MoveValidator {
  constructor(config) {
    __publicField(this, "config");
    this.config = config;
  }
  evaluateMove(piece, diceValue, allPlayers, baseDiceValue = diceValue) {
    var _a;
    const defaultFail = {
      canMove: false,
      targetState: piece.state,
      targetBoardPosition: piece.boardPosition,
      targetHomeProgress: piece.homeProgress,
      targetProgress: piece.progress,
      willCapture: false,
      willFinish: false
    };
    if (piece.state === PieceState.FINISHED) {
      return { ...defaultFail, reason: "Peça já finalizada" };
    }
    if (piece.frozen) {
      return { ...defaultFail, reason: "Peça congelada" };
    }
    const pathInfo = COLOR_PATHS[piece.color];
    if (piece.state === PieceState.BASE) {
      if (this.config.needSixToLeaveBase && baseDiceValue !== 6) {
        return { ...defaultFail, reason: "Precisa de 6 para sair da base" };
      }
      const startCellIndex = pathInfo.startIndex;
      const ownPiecesAtStart = ((_a = allPlayers.find((p) => p.id === piece.playerId)) == null ? void 0 : _a.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === startCellIndex
      )) || [];
      if (ownPiecesAtStart.length >= 4) {
        return { ...defaultFail, reason: "Limite de peças na casa de saída atingido" };
      }
      return {
        canMove: true,
        targetState: PieceState.BOARD,
        targetBoardPosition: startCellIndex,
        targetHomeProgress: -1,
        targetProgress: 0,
        willCapture: false,
        willFinish: false
      };
    }
    if (piece.state === PieceState.HOME_PATH) {
      const nextHomeProgress = piece.homeProgress + diceValue;
      if (this.config.exactRollToFinish && nextHomeProgress > 5) {
        return { ...defaultFail, reason: "Tirou mais do que o necessário para entrar no centro" };
      }
      const willFinish = nextHomeProgress >= 5;
      return {
        canMove: true,
        targetState: willFinish ? PieceState.FINISHED : PieceState.HOME_PATH,
        targetBoardPosition: -1,
        targetHomeProgress: willFinish ? 5 : nextHomeProgress,
        targetProgress: piece.progress + diceValue,
        willCapture: false,
        willFinish
      };
    }
    if (piece.state === PieceState.BOARD) {
      const currentProgress = piece.progress;
      const newProgress = currentProgress + diceValue;
      const stepsOnMainTrack = newProgress > 50 ? Math.max(0, 50 - currentProgress) : diceValue;
      for (let s = 1; s <= stepsOnMainTrack; s++) {
        const checkPos = (piece.boardPosition + s) % 52;
        if (!this.isCellSafe(checkPos) && this.hasOpponentBlockade(checkPos, piece.playerId, allPlayers)) {
          return { ...defaultFail, reason: "Passagem bloqueada por barreira adversária" };
        }
      }
      if (newProgress > 50) {
        const homeSteps = newProgress - 51;
        if (this.config.exactRollToFinish && homeSteps > 5) {
          return { ...defaultFail, reason: "Dado maior que o percurso restante" };
        }
        const willFinish = homeSteps >= 5;
        return {
          canMove: true,
          targetState: willFinish ? PieceState.FINISHED : PieceState.HOME_PATH,
          targetBoardPosition: -1,
          targetHomeProgress: willFinish ? 5 : homeSteps,
          targetProgress: newProgress,
          willCapture: false,
          willFinish
        };
      }
      const nextBoardPos = (piece.boardPosition + diceValue) % 52;
      let willCapture = false;
      let capturedPieceId;
      if (this.config.captureEnabled && !this.isCellSafe(nextBoardPos)) {
        for (const opponent of allPlayers) {
          if (opponent.id === piece.playerId) continue;
          const enemyPiecesAtTarget = opponent.pieces.filter(
            (p) => p.state === PieceState.BOARD && p.boardPosition === nextBoardPos
          );
          if (enemyPiecesAtTarget.length === 1 && !enemyPiecesAtTarget[0].shielded && !enemyPiecesAtTarget[0].isWall) {
            willCapture = true;
            capturedPieceId = enemyPiecesAtTarget[0].id;
            break;
          }
        }
      }
      return {
        canMove: true,
        targetState: PieceState.BOARD,
        targetBoardPosition: nextBoardPos,
        targetHomeProgress: -1,
        targetProgress: newProgress,
        willCapture,
        capturedPieceId,
        willFinish: false
      };
    }
    return defaultFail;
  }
  hasOpponentBlockade(trackIndex, actingPlayerId, allPlayers) {
    for (const opponent of allPlayers) {
      if (opponent.id === actingPlayerId) continue;
      const enemiesAtCell = opponent.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === trackIndex
      );
      if (enemiesAtCell.length >= 2 || enemiesAtCell.some((p) => Boolean(p.isWall))) {
        return true;
      }
    }
    return false;
  }
  isCellSafe(trackIndex) {
    const safeCells = [0, 8, 13, 21, 26, 34, 39, 47];
    return safeCells.includes(trackIndex);
  }
  getValidMoves(player, diceValue, allPlayers, baseDiceValue = diceValue) {
    return player.pieces.filter((piece) => {
      const evalResult = this.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      return evalResult.canMove;
    });
  }
}
class CaptureManager {
  constructor(extraTurnOnCapture = true) {
    __publicField(this, "extraTurnOnCapture");
    this.extraTurnOnCapture = extraTurnOnCapture;
  }
  executeCapture(targetBoardPos, actingPlayer, allPlayers) {
    const capturedPieces = [];
    const shieldBlocks = [];
    for (const opponent of allPlayers) {
      if (opponent.id === actingPlayer.id) continue;
      const atTarget = opponent.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === targetBoardPos
      );
      if (atTarget.length === 1 && atTarget[0].shielded && !atTarget[0].isWall) {
        atTarget[0].shielded = false;
        shieldBlocks.push({ piece: atTarget[0], player: opponent });
        continue;
      }
      if (atTarget.length === 1 && !atTarget[0].shielded && !atTarget[0].isWall) {
        const opPiece = atTarget[0];
        opPiece.state = PieceState.BASE;
        opPiece.boardPosition = -1;
        opPiece.homeProgress = -1;
        opPiece.progress = 0;
        opPiece.shielded = false;
        opPiece.isWall = false;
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
        bonusTurnAwarded: this.extraTurnOnCapture
      };
    }
    return {
      hasCaptured: false,
      capturedPieces: [],
      shieldBlocks,
      bonusTurnAwarded: false
    };
  }
}
class WinManager {
  /**
   * Check if a player has successfully brought all their pieces to FINISHED state
   */
  checkPlayerWin(player) {
    if (player.pieces.length === 0) return false;
    return player.pieces.every((piece) => piece.state === PieceState.FINISHED);
  }
  /**
   * Update ranks for winners
   */
  registerWinner(player, finishRankings) {
    if (!player.isWinner) {
      player.isWinner = true;
      finishRankings.push(player.id);
      player.rank = finishRankings.length;
    }
    return player.rank;
  }
  /**
   * Check if game should terminate (only 1 or fewer players still unfinished)
   */
  isGameComplete(players, finishRankings) {
    if (players.length <= 1) return finishRankings.length >= 1;
    const unfinishedCount = players.filter((p) => !p.isWinner).length;
    return unfinishedCount <= 1;
  }
  /**
   * Only pause to ask whether to continue when >=2 players remain AND
   * either at least one HUMAN player is still playing or the table is all-bot.
   */
  canContinueMatch(players, finishRankings) {
    if (this.isGameComplete(players, finishRankings)) return false;
    const unfinished = players.filter((p) => !p.isWinner);
    if (unfinished.length < 2) return false;
    const hasAnyHuman = players.some((p) => p.type === "HUMAN");
    if (hasAnyHuman) {
      return unfinished.some((p) => p.type === "HUMAN");
    }
    return true;
  }
}
class BotBrain {
  constructor(moveValidator) {
    __publicField(this, "moveValidator");
    this.moveValidator = moveValidator;
  }
  /**
   * Deterministic, bounded (max 1 power per turn) tactical power choice for bots.
   */
  selectBestPower(botPlayer, phase, diceValue, allPlayers) {
    if (botPlayer.usedPowerThisTurn || botPlayer.isWinner) return null;
    const available = new Set(
      (botPlayer.powers || []).filter((s) => s.charges > 0).map((s) => s.id)
    );
    if (available.size === 0) return null;
    const isEasy = botPlayer.type === "BOT_EASY";
    if (available.has("YARD_MAGNET")) {
      const basePieces = botPlayer.pieces.filter((p) => p.state === PieceState.BASE);
      const activeOnBoard = botPlayer.pieces.filter((p) => p.state === PieceState.BOARD).length;
      if (basePieces.length > 0 && (activeOnBoard === 0 || phase === "SELECTING_PIECE" && diceValue !== 6)) {
        if (!isEasy || botPlayer.consecutiveBaseMisses >= 1) {
          return { powerId: "YARD_MAGNET", targetPieceId: basePieces[0].id };
        }
      }
    }
    if (phase === "SELECTING_PIECE" && diceValue !== null && available.has("IMPULSE")) {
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
      if (unlocksFinishOrKill || currentMoves.length === 0 && boostedMoves.length > 0) {
        return { powerId: "IMPULSE" };
      }
    }
    if (available.has("MIST_SHIELD")) {
      const vulnerable = botPlayer.pieces.filter(
        (p) => p.state === PieceState.BOARD && !p.shielded && !this.moveValidator.isCellSafe(p.boardPosition) && this.isThreatenedByOpponents(p, allPlayers)
      ).sort((a, b) => b.progress - a.progress);
      if (vulnerable.length > 0) {
        return { powerId: "MIST_SHIELD", targetPieceId: vulnerable[0].id };
      }
    }
    if (phase === "BEFORE_ROLL" && !isEasy && available.has("SWAP")) {
      const revengeSet = new Set(botPlayer.revengeTargetIds || []);
      const ownSwapCandidates = botPlayer.pieces.filter((p) => p.state === PieceState.BOARD && !this.moveValidator.isCellSafe(p.boardPosition)).sort((a, b) => a.progress - b.progress);
      const enemySwapTargets = allPlayers.filter((pl) => pl.id !== botPlayer.id).flatMap((pl) => pl.pieces).filter(
        (p) => p.state === PieceState.BOARD && !p.isWall && !this.moveValidator.isCellSafe(p.boardPosition)
      ).sort((a, b) => {
        const scoreA = a.progress + (revengeSet.has(a.playerId) ? 6 : 0);
        const scoreB = b.progress + (revengeSet.has(b.playerId) ? 6 : 0);
        return scoreB - scoreA;
      });
      if (ownSwapCandidates.length > 0 && enemySwapTargets.length > 0 && enemySwapTargets[0].progress >= ownSwapCandidates[0].progress + 8) {
        return { powerId: "SWAP", targetPieceId: enemySwapTargets[0].id };
      }
    }
    if (available.has("WALL")) {
      const wallCandidate = botPlayer.pieces.filter(
        (p) => p.state === PieceState.BOARD && !p.isWall && !this.moveValidator.isCellSafe(p.boardPosition) && this.isThreatenedByOpponents(p, allPlayers)
      ).sort((a, b) => b.progress - a.progress)[0];
      if (wallCandidate) {
        return { powerId: "WALL", targetPieceId: wallCandidate.id };
      }
    }
    if (phase === "SELECTING_PIECE" && diceValue !== null && available.has("GUARDIAN_FURY")) {
      const effectiveDice = diceValue + botPlayer.activeImpulseBonus;
      const valid = this.moveValidator.getValidMoves(botPlayer, effectiveDice, allPlayers, diceValue);
      const canCapture = valid.some(
        (pc) => this.moveValidator.evaluateMove(pc, effectiveDice, allPlayers, diceValue).willCapture
      );
      if (canCapture) {
        return { powerId: "GUARDIAN_FURY" };
      }
    }
    return null;
  }
  /**
   * Decide which piece to move based on bot difficulty
   */
  selectBestMove(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue = diceValue) {
    if (validPieces.length === 0) return null;
    if (validPieces.length === 1) return validPieces[0];
    switch (botPlayer.type) {
      case "BOT_EASY":
        return this.decideEasy(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue);
      case "BOT_NORMAL":
        return this.decideNormal(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue);
      case "BOT_HARD":
      default:
        return this.decideHard(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue);
    }
  }
  isRevengeCapture(botPlayer, capturedPieceId, allPlayers) {
    if (!capturedPieceId) return false;
    const revengeSet = new Set(botPlayer.revengeTargetIds || []);
    if (revengeSet.size === 0) return false;
    for (const opp of allPlayers) {
      if (!revengeSet.has(opp.id)) continue;
      if (opp.pieces.some((pc) => pc.id === capturedPieceId)) return true;
    }
    return false;
  }
  countStalkedRevengeTargets(botPlayer, boardPosition, allPlayers) {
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
  decideEasy(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue) {
    for (const piece of validPieces) {
      const ev = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (ev.willCapture && this.isRevengeCapture(botPlayer, ev.capturedPieceId, allPlayers)) {
        if (Math.random() < 0.35) return piece;
      }
    }
    const randomIndex = Math.floor(Math.random() * validPieces.length);
    return validPieces[randomIndex];
  }
  decideNormal(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue) {
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (evaluation.willFinish) return piece;
    }
    let normalCapturePiece = null;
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
    let bestSafe = null;
    let bestHunter = null;
    let bestHunterDist = 0;
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      if (evaluation.targetState === PieceState.BOARD) {
        if (this.moveValidator.isCellSafe(evaluation.targetBoardPosition) && !bestSafe) {
          bestSafe = piece;
        }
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
  decideHard(botPlayer, validPieces, diceValue, allPlayers, baseDiceValue) {
    let bestPiece = validPieces[0];
    let highestScore = -Infinity;
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers, baseDiceValue);
      let score = 0;
      if (evaluation.willFinish) score += 1e3;
      if (evaluation.willCapture) {
        score += 500;
        if (this.isRevengeCapture(botPlayer, evaluation.capturedPieceId, allPlayers)) {
          score += 180;
        }
      }
      if (piece.state === PieceState.BOARD && evaluation.targetState === PieceState.HOME_PATH) score += 250;
      if (piece.state === PieceState.BASE) score += 180;
      if (evaluation.targetState === PieceState.BOARD && this.moveValidator.isCellSafe(evaluation.targetBoardPosition)) {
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
  isThreatenedByOpponents(piece, allPlayers) {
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
var CellType = /* @__PURE__ */ ((CellType2) => {
  CellType2["NORMAL"] = "NORMAL";
  CellType2["SAFE"] = "SAFE";
  CellType2["START"] = "START";
  CellType2["HOME_PATH"] = "HOME_PATH";
  CellType2["FINAL"] = "FINAL";
  CellType2["BASE"] = "BASE";
  return CellType2;
})(CellType || {});
class BoardModel {
  constructor(size = 720) {
    __publicField(this, "size");
    // e.g. 720
    __publicField(this, "cellSize");
    // size / 15
    __publicField(this, "cells", []);
    this.size = size;
    this.cellSize = size / 15;
    this.initCells();
  }
  initCells() {
    MAIN_PATH_GRID_COORDS.forEach((coord, idx) => {
      let type = CellType.NORMAL;
      let ownerColor;
      const isSafe = SAFE_CELL_INDICES.includes(idx);
      if (idx === 0) {
        type = CellType.START;
        ownerColor = PlayerColor.RED;
      } else if (idx === 13) {
        type = CellType.START;
        ownerColor = PlayerColor.GREEN;
      } else if (idx === 26) {
        type = CellType.START;
        ownerColor = PlayerColor.YELLOW;
      } else if (idx === 39) {
        type = CellType.START;
        ownerColor = PlayerColor.BLUE;
      } else if (isSafe) {
        type = CellType.SAFE;
      }
      this.cells.push({
        id: `track-${idx}`,
        index: idx,
        type,
        isSafe,
        ownerColor,
        gridX: coord.gridX,
        gridY: coord.gridY
      });
    });
  }
  gridToPixel(gridX, gridY) {
    return {
      x: (gridX + 0.5) * this.cellSize,
      y: (gridY + 0.5) * this.cellSize
    };
  }
  getPiecePixelPosition(piece, allPieces) {
    const pathInfo = COLOR_PATHS[piece.color];
    if (piece.state === PieceState.BASE) {
      const baseCoord = pathInfo.baseCoords[piece.index] || pathInfo.baseCoords[0];
      const p = this.gridToPixel(baseCoord.gridX, baseCoord.gridY);
      return { x: p.x, y: p.y, scale: 1 };
    }
    if (piece.state === PieceState.BOARD) {
      const coord = MAIN_PATH_GRID_COORDS[piece.boardPosition];
      const p = this.gridToPixel(coord.gridX, coord.gridY);
      if (allPieces) {
        const sharing = allPieces.filter(
          (other) => other.state === PieceState.BOARD && other.boardPosition === piece.boardPosition
        );
        if (sharing.length > 1) {
          const idx = sharing.findIndex((other) => other.id === piece.id);
          const offset = this.calculateStackOffset(idx, sharing.length);
          return { x: p.x + offset.x, y: p.y + offset.y, scale: offset.scale };
        }
      }
      return { x: p.x, y: p.y, scale: 1 };
    }
    if (piece.state === PieceState.HOME_PATH) {
      const step = Math.min(piece.homeProgress, 4);
      const coord = pathInfo.homePathGridCoords[step];
      const p = this.gridToPixel(coord.gridX, coord.gridY);
      if (allPieces) {
        const sharing = allPieces.filter(
          (other) => other.state === PieceState.HOME_PATH && other.color === piece.color && other.homeProgress === piece.homeProgress
        );
        if (sharing.length > 1) {
          const idx = sharing.findIndex((other) => other.id === piece.id);
          const offset = this.calculateStackOffset(idx, sharing.length);
          return { x: p.x + offset.x, y: p.y + offset.y, scale: offset.scale };
        }
      }
      return { x: p.x, y: p.y, scale: 1 };
    }
    const center = this.gridToPixel(pathInfo.centerCoord.gridX, pathInfo.centerCoord.gridY);
    if (allPieces) {
      const finishedSameColor = allPieces.filter(
        (other) => other.state === PieceState.FINISHED && other.color === piece.color
      );
      const idx = Math.max(0, finishedSameColor.findIndex((other) => other.id === piece.id));
      const offset = this.calculateCenterOffset(piece.color, idx, finishedSameColor.length);
      return { x: center.x + offset.x, y: center.y + offset.y, scale: offset.scale };
    }
    const fallback = this.calculateCenterOffset(piece.color, 0, 1);
    return { x: center.x + fallback.x, y: center.y + fallback.y, scale: fallback.scale };
  }
  calculateStackOffset(index, total) {
    if (total === 2) {
      return index === 0 ? { x: -15, y: 2, scale: 0.6 } : { x: 15, y: 2, scale: 0.6 };
    }
    if (total === 3) {
      if (index === 0) return { x: 0, y: -10, scale: 0.54 };
      if (index === 1) return { x: -13, y: 9, scale: 0.54 };
      return { x: 13, y: 9, scale: 0.54 };
    }
    const x = index % 2 === 0 ? -12 : 12;
    const y = index < 2 ? -9 : 9;
    return { x, y, scale: 0.5 };
  }
  calculateCenterOffset(color, index, total = 1) {
    const safeTotal = Math.max(1, Math.min(4, total));
    const safeIdx = Math.max(0, Math.min(safeTotal - 1, index));
    let across = 0;
    let depth = 49;
    let scale = 0.72;
    if (safeTotal === 1) {
      across = 0;
      depth = 52;
      scale = 0.68;
    } else if (safeTotal === 2) {
      across = safeIdx === 0 ? -19 : 19;
      depth = 51;
      scale = 0.58;
    } else if (safeTotal === 3) {
      if (safeIdx === 0) {
        across = 0;
        depth = 47;
        scale = 0.52;
      } else {
        across = safeIdx === 1 ? -28 : 28;
        depth = 61;
        scale = 0.5;
      }
    } else {
      const slots = [
        [-15, 45],
        [15, 45],
        [-34, 62],
        [34, 62]
      ];
      across = slots[safeIdx][0];
      depth = slots[safeIdx][1];
      scale = 0.48;
    }
    switch (color) {
      case PlayerColor.RED:
        return { x: -depth, y: across, scale };
      case PlayerColor.GREEN:
        return { x: across, y: -depth, scale };
      case PlayerColor.YELLOW:
        return { x: depth, y: across, scale };
      case PlayerColor.BLUE:
        return { x: across, y: depth, scale };
    }
  }
  getStepsForPieceMove(piece, diceValue) {
    const pathInfo = COLOR_PATHS[piece.color];
    const steps = [];
    if (piece.state === PieceState.BASE) {
      const startCoord = MAIN_PATH_GRID_COORDS[pathInfo.startIndex];
      steps.push(this.gridToPixel(startCoord.gridX, startCoord.gridY));
      return steps;
    }
    let currPos = piece.boardPosition;
    let currState = piece.state;
    let currHomeProgress = piece.homeProgress;
    for (let i = 1; i <= diceValue; i++) {
      if (currState === PieceState.BOARD) {
        if (currPos === pathInfo.homeEntryTrackIndex) {
          currState = PieceState.HOME_PATH;
          currHomeProgress = 0;
          const homeCoord = pathInfo.homePathGridCoords[0];
          steps.push(this.gridToPixel(homeCoord.gridX, homeCoord.gridY));
        } else {
          currPos = (currPos + 1) % 52;
          const coord = MAIN_PATH_GRID_COORDS[currPos];
          steps.push(this.gridToPixel(coord.gridX, coord.gridY));
        }
      } else if (currState === PieceState.HOME_PATH) {
        currHomeProgress++;
        if (currHomeProgress >= 5) {
          steps.push(this.gridToPixel(pathInfo.centerCoord.gridX, pathInfo.centerCoord.gridY));
        } else {
          const homeCoord = pathInfo.homePathGridCoords[currHomeProgress];
          steps.push(this.gridToPixel(homeCoord.gridX, homeCoord.gridY));
        }
      }
    }
    return steps;
  }
}
function getForwardDirectionDx(piece) {
  const pathInfo = COLOR_PATHS[piece.color];
  if (piece.state === PieceState.BASE) {
    const baseCoord = pathInfo.baseCoords[piece.index] || pathInfo.baseCoords[0];
    const startCoord = MAIN_PATH_GRID_COORDS[pathInfo.startIndex];
    return startCoord.gridX - baseCoord.gridX;
  }
  if (piece.state === PieceState.BOARD) {
    const currCoord = MAIN_PATH_GRID_COORDS[piece.boardPosition];
    if (!currCoord) return null;
    if (piece.boardPosition === pathInfo.homeEntryTrackIndex) {
      const nextCoord2 = pathInfo.homePathGridCoords[0];
      return nextCoord2.gridX - currCoord.gridX;
    }
    const nextCoord = MAIN_PATH_GRID_COORDS[(piece.boardPosition + 1) % 52];
    return nextCoord.gridX - currCoord.gridX;
  }
  if (piece.state === PieceState.HOME_PATH) {
    const step = Math.min(Math.max(0, piece.homeProgress), 4);
    const currCoord = pathInfo.homePathGridCoords[step];
    const nextCoord = step >= 4 ? pathInfo.centerCoord : pathInfo.homePathGridCoords[step + 1];
    return nextCoord.gridX - currCoord.gridX;
  }
  return null;
}
class SpriteSequenceRunner {
  constructor() {
    __publicField(this, "loggedMissingKeys", /* @__PURE__ */ new Set());
  }
  resolveFrameAt(config, elapsedMs, hasAsset, onMissingAsset) {
    const frames = config.fatalityFrames;
    if (!frames || frames.length === 0) {
      const missingKey = `${config.id}:no-frames`;
      if (!this.loggedMissingKeys.has(missingKey)) {
        this.loggedMissingKeys.add(missingKey);
        console.warn(`[Fatality] Nenhum frame configurado para ${config.id}, usando fallback procedural.`);
        onMissingAsset == null ? void 0 : onMissingAsset(missingKey, config.id);
      }
      return { frame: null, frameIndex: -1, isFallback: true, missingAssetKey: missingKey };
    }
    let cursor = 0;
    let chosenIdx = frames.length - 1;
    for (let i = 0; i < frames.length; i++) {
      cursor += frames[i].durationMs;
      if (elapsedMs < cursor) {
        chosenIdx = i;
        break;
      }
    }
    const candidate = frames[chosenIdx];
    if (hasAsset && !hasAsset(candidate.key)) {
      if (!this.loggedMissingKeys.has(candidate.key)) {
        this.loggedMissingKeys.add(candidate.key);
        console.warn(
          `[Fatality] Asset ausente (${candidate.key} -> ${candidate.path}) para ${config.id}. Aplicando fallback animado.`
        );
        onMissingAsset == null ? void 0 : onMissingAsset(candidate.key, config.id);
      }
      return {
        frame: null,
        frameIndex: chosenIdx,
        isFallback: true,
        missingAssetKey: candidate.key
      };
    }
    return {
      frame: candidate,
      frameIndex: chosenIdx,
      isFallback: false
    };
  }
  clearMissingLog() {
    this.loggedMissingKeys.clear();
  }
}
class FatalityDirector {
  constructor(callbacks = {}) {
    __publicField(this, "callbacks");
    __publicField(this, "activeSequence", null);
    __publicField(this, "timers", []);
    __publicField(this, "paused", false);
    __publicField(this, "pausedAtMs", null);
    __publicField(this, "nextSequenceId", 1);
    __publicField(this, "runner", new SpriteSequenceRunner());
    this.callbacks = callbacks;
  }
  setCallbacks(callbacks) {
    this.callbacks = callbacks;
  }
  getRunner() {
    return this.runner;
  }
  isSequenceActive() {
    return this.activeSequence !== null;
  }
  isInputLocked() {
    return this.activeSequence !== null;
  }
  getActiveSequence() {
    return this.activeSequence;
  }
  /**
   * Determines whether a capture should play a full/reduced Fatality sequence under the current UX setting.
   */
  shouldTriggerFatality(mode, context) {
    if (mode === "OFF") return false;
    if (mode === "ALWAYS" || mode === "REDUCED") return true;
    return Boolean(
      context.forced || context.isCritical || context.isRevenge || context.victimNearHome || context.isLeader || typeof context.victimProgress === "number" && context.victimProgress >= 20
    );
  }
  start(context) {
    var _a, _b, _c, _d;
    const mode = context.mode || "ALWAYS";
    if (!this.shouldTriggerFatality(mode, context)) {
      return null;
    }
    if (this.activeSequence) {
      this.cancel();
    }
    const guardian = getGuardianConfig(context.guardianOrStyle);
    const manifest = GUARDIANS_MANIFEST[guardian.id];
    const speed = Math.max(0.5, Math.min(3, context.speedMultiplier || 1));
    const reduced = mode === "REDUCED";
    const stripDurationMs = manifest.animations.fatality.durationMs || guardian.duracaoMs;
    const effectiveActionMs = Math.max(guardian.duracaoMs, stripDurationMs);
    const hitstopMs = reduced ? Math.round(90 / speed) : Math.round(guardian.hitstopMs / speed);
    const choreographyMs = reduced ? Math.round(420 / speed) : Math.round(effectiveActionMs * 0.65 / speed);
    const totalDurationMs = reduced ? Math.round(950 / speed) : Math.round((effectiveActionMs + guardian.hitstopMs + 220) / speed);
    const climaxMs = Math.max(hitstopMs + 90, Math.round(totalDurationMs * 0.66));
    const allyJubileePieceIds = Array.from(
      new Set((context.alliedPieceIds || []).filter((id) => id && id !== context.attackerPieceId))
    );
    const sequence = {
      sequenceId: this.nextSequenceId++,
      guardian,
      guardianId: guardian.id,
      mode,
      stage: "HITSTOP",
      reduced,
      context,
      attackerAnimationKey: manifest.animations.fatality.key,
      allyJubileeAnimationKey: manifest.animations.allyJubilee.key,
      allyJubileePieceIds,
      hitstopMs,
      choreographyMs,
      climaxMs,
      totalDurationMs,
      climaxExecuted: false,
      startedAtMs: Date.now()
    };
    this.activeSequence = sequence;
    (_b = (_a = this.callbacks).onStart) == null ? void 0 : _b.call(_a, sequence);
    (_d = (_c = this.callbacks).onStageChange) == null ? void 0 : _d.call(_c, sequence);
    this.scheduleTimer(() => {
      var _a2, _b2;
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      sequence.stage = "CHOREOGRAPHY";
      (_b2 = (_a2 = this.callbacks).onStageChange) == null ? void 0 : _b2.call(_a2, sequence);
    }, hitstopMs);
    this.scheduleTimer(() => {
      var _a2, _b2;
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      sequence.stage = "CLIMAX";
      this.ensureClimaxExecuted(sequence);
      (_b2 = (_a2 = this.callbacks).onStageChange) == null ? void 0 : _b2.call(_a2, sequence);
    }, climaxMs);
    this.scheduleTimer(() => {
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      this.finishSequence("COMPLETED");
    }, totalDurationMs);
    return sequence;
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    const now = Date.now();
    this.pausedAtMs = now;
    this.timers.forEach((task) => {
      if (task.handle === null) return;
      globalThis.clearTimeout(task.handle);
      task.handle = null;
      task.remainingMs = Math.max(0, task.deadline - now);
    });
  }
  resume() {
    if (!this.paused) return;
    if (this.activeSequence && this.pausedAtMs !== null) {
      this.activeSequence.startedAtMs += Date.now() - this.pausedAtMs;
    }
    this.pausedAtMs = null;
    this.paused = false;
    this.timers.forEach((task) => this.armTimer(task));
  }
  scheduleTimer(callback, delayMs) {
    const task = {
      callback,
      handle: null,
      remainingMs: Math.max(0, delayMs),
      deadline: 0,
      cancelled: false
    };
    this.timers.push(task);
    if (!this.paused) this.armTimer(task);
  }
  armTimer(task) {
    if (this.paused || task.cancelled || task.handle !== null) return;
    task.deadline = Date.now() + task.remainingMs;
    task.handle = globalThis.setTimeout(() => {
      task.handle = null;
      if (task.cancelled) return;
      if (this.paused) {
        task.remainingMs = 0;
        return;
      }
      this.timers = this.timers.filter((scheduled) => scheduled !== task);
      task.callback();
    }, task.remainingMs);
  }
  skip() {
    if (!this.activeSequence) return false;
    this.finishSequence("SKIPPED");
    return true;
  }
  cancel() {
    if (!this.activeSequence) return false;
    this.finishSequence("CANCELLED");
    return true;
  }
  ensureClimaxExecuted(sequence) {
    var _a, _b;
    if (sequence.climaxExecuted) return;
    sequence.climaxExecuted = true;
    (_b = (_a = this.callbacks).onClimax) == null ? void 0 : _b.call(_a, sequence);
  }
  finishSequence(reason) {
    var _a, _b, _c, _d;
    const seq = this.activeSequence;
    if (!seq) return;
    this.clearTimers();
    this.ensureClimaxExecuted(seq);
    seq.stage = reason;
    this.activeSequence = null;
    (_b = (_a = this.callbacks).onStageChange) == null ? void 0 : _b.call(_a, seq);
    (_d = (_c = this.callbacks).onComplete) == null ? void 0 : _d.call(_c, seq, reason);
  }
  clearTimers() {
    this.timers.forEach((task) => {
      task.cancelled = true;
      if (task.handle !== null) globalThis.clearTimeout(task.handle);
    });
    this.timers = [];
  }
  destroy() {
    this.clearTimers();
    this.activeSequence = null;
  }
}
const OVERDRIVE_DELTAS = {
  ROLL: 9,
  ROLL_SIX: 16,
  MOVE_STEP: 2,
  FINISH_PIECE: 22,
  CAPTURE: 34,
  FATALITY_UNLEASHED: -100
};
function applyOverdriveGain(currentValue, action, amount = 1) {
  const safeCurrent = Number.isFinite(currentValue) ? Math.max(0, Math.min(100, currentValue)) : 0;
  if (action === "FATALITY_UNLEASHED") {
    return 0;
  }
  const delta = OVERDRIVE_DELTAS[action] * Math.max(1, amount);
  return Math.round(Math.max(0, Math.min(100, safeCurrent + delta)));
}
const MAX_GUARDIAN_DICE_CHARGES = 3;
const REVENGE_DICE_CHARGE_BONUS = 1;
function getTierForThreshold(threshold) {
  if (threshold === 3) {
    return {
      threshold,
      tier: "HUNTER",
      extraRollsAwarded: 0,
      diceChargesAwarded: 1,
      refillDiceCharges: false
    };
  }
  if (threshold === 6) {
    return {
      threshold,
      tier: "RAMPAGE",
      extraRollsAwarded: 1,
      diceChargesAwarded: 1,
      refillDiceCharges: false
    };
  }
  if (threshold === 10) {
    return {
      threshold,
      tier: "APEX",
      extraRollsAwarded: 2,
      diceChargesAwarded: MAX_GUARDIAN_DICE_CHARGES,
      refillDiceCharges: true
    };
  }
  if (threshold > 10 && (threshold - 10) % 4 === 0) {
    return {
      threshold,
      tier: "APEX",
      extraRollsAwarded: 2,
      diceChargesAwarded: 1,
      refillDiceCharges: false
    };
  }
  return null;
}
function evaluateKillMilestones(prevKills, nextKills) {
  const safePrev = Math.max(0, Math.floor(prevKills));
  const safeNext = Math.max(safePrev, Math.floor(nextKills));
  const unlocked = [];
  for (let k = safePrev + 1; k <= safeNext; k++) {
    const reward = getTierForThreshold(k);
    if (reward) unlocked.push(reward);
  }
  return unlocked;
}
function applyKillAndRevengeRewards(player, prevKills, nextKills, isRevengeKill) {
  const unlockedMilestones = evaluateKillMilestones(prevKills, nextKills);
  let extraRollsAdded = 0;
  let diceChargesAdded = 0;
  let shouldRefill = false;
  for (const milestone of unlockedMilestones) {
    extraRollsAdded += milestone.extraRollsAwarded;
    if (milestone.refillDiceCharges) {
      shouldRefill = true;
    } else {
      diceChargesAdded += milestone.diceChargesAwarded;
    }
  }
  if (isRevengeKill) {
    diceChargesAdded += REVENGE_DICE_CHARGE_BONUS;
  }
  if (extraRollsAdded > 0) {
    player.pendingExtraRolls = Math.max(0, player.pendingExtraRolls || 0) + extraRollsAdded;
  }
  const prevCharges = Math.max(0, player.guardianDiceCharges || 0);
  if (shouldRefill) {
    const nextCharges = Math.max(prevCharges, MAX_GUARDIAN_DICE_CHARGES);
    diceChargesAdded = Math.max(0, nextCharges - prevCharges);
    player.guardianDiceCharges = nextCharges;
  } else if (diceChargesAdded > 0) {
    const nextCharges = Math.min(Math.max(MAX_GUARDIAN_DICE_CHARGES, prevCharges), prevCharges + diceChargesAdded);
    diceChargesAdded = Math.max(0, nextCharges - prevCharges);
    player.guardianDiceCharges = nextCharges;
  }
  const highestMilestone = unlockedMilestones.length > 0 ? unlockedMilestones[unlockedMilestones.length - 1] : null;
  return {
    unlockedMilestones,
    highestMilestone,
    extraRollsAdded,
    diceChargesAdded
  };
}
const TERRAIN_PROFILES = {
  "chrono-scarab": { icon: "⏩", accent: 14067787, effects: ["BOOST", "KILL_TRAP", "SHIELD"], trapSteps: 2 },
  "void-leviathan": { icon: "🛡", accent: 3718648, effects: ["SHIELD", "PORTAL", "FATALITY"], trapSteps: 2 },
  "solar-phoenix": { icon: "🚀", accent: 16486972, effects: ["BOOST", "FATALITY", "PORTAL"], trapSteps: 2 },
  "shadow-oni": { icon: "🧱", accent: 10980346, effects: ["WALL", "TRAP", "FATALITY"], trapSteps: 2 },
  "astral-golem": { icon: "🛡", accent: 12891645, effects: ["SHIELD", "KILL_TRAP", "TRAP"], trapSteps: 2 },
  "venomous-wyrm": { icon: "☠", accent: 4906624, effects: ["POISON", "KILL_TRAP", "FATALITY"], trapSteps: 2 }
};
const GUARDIAN_TERRAIN_OFFSETS = [4, 6, 10];
function getGuardianTerrainCells(color) {
  const startIndex = COLOR_PATHS[color].startIndex;
  return GUARDIAN_TERRAIN_OFFSETS.map((offset) => (startIndex + offset) % 52);
}
function createGuardianTerrainMarkers(players) {
  return players.flatMap((player) => getGuardianTerrainCells(player.color).map((cellIndex, runeIndex) => ({
    id: `${player.id}:rune:${runeIndex}`,
    cellIndex,
    ownerId: player.id,
    ownerColor: player.color,
    ownerStyle: player.pieceStyle,
    runeIndex
  })));
}
function getGuardianTerrainProfile(style, runeIndex = 0) {
  const profile = TERRAIN_PROFILES[normalizeGuardianId(style)] || TERRAIN_PROFILES["solar-phoenix"];
  const index = (Math.floor(runeIndex) % profile.effects.length + profile.effects.length) % profile.effects.length;
  return {
    icon: profile.icon,
    accent: profile.accent,
    trapSteps: profile.trapSteps,
    effect: profile.effects[index]
  };
}
function getPortalDestinationCell(sourceCell, portalCells) {
  const ordered = [...new Set(portalCells)].sort((a, b) => a - b);
  if (ordered.length < 2) return null;
  const sourceIndex = ordered.indexOf(sourceCell);
  return sourceIndex < 0 ? null : ordered[(sourceIndex + 1) % ordered.length];
}
function getTerrainBoostSteps(progress) {
  const current = Math.max(0, Math.min(50, Math.floor(progress)));
  return Math.max(0, Math.min(50, current + 2) - current);
}
class GameEngine {
  constructor(config = getDefaultGameConfig(), players = [], events = new GameEventBus()) {
    __publicField(this, "events");
    __publicField(this, "config");
    __publicField(this, "state");
    __publicField(this, "diceManager");
    __publicField(this, "moveValidator");
    __publicField(this, "captureManager");
    __publicField(this, "winManager");
    __publicField(this, "botBrain");
    __publicField(this, "boardModel");
    __publicField(this, "fatalityDirector");
    __publicField(this, "timerInterval", null);
    __publicField(this, "botTimeout", null);
    __publicField(this, "captureTimeout", null);
    __publicField(this, "endTurnTimeout", null);
    __publicField(this, "debugForceKillTimeout", null);
    __publicField(this, "turnToken", 0);
    __publicField(this, "waitingForWinnerChoice", false);
    __publicField(this, "concludeTimeout", null);
    __publicField(this, "pendingPostFatalityAction", null);
    __publicField(this, "fatalityModeOverride", null);
    __publicField(this, "speedMultiplier", 1);
    __publicField(this, "terrainRound", 1);
    __publicField(this, "activeTerrainMarkers", []);
    __publicField(this, "pendingTerrainRespawns", []);
    __publicField(this, "paused", false);
    __publicField(this, "activePlayStartedAt", null);
    __publicField(this, "scheduledGameTimeouts", /* @__PURE__ */ new Set());
    this.events = events;
    this.config = config;
    this.boardModel = new BoardModel(720);
    this.diceManager = new DiceManager();
    this.moveValidator = new MoveValidator(config);
    this.captureManager = new CaptureManager(config.extraTurnOnCapture);
    this.winManager = new WinManager();
    this.botBrain = new BotBrain(this.moveValidator);
    this.fatalityDirector = new FatalityDirector();
    if (players.length === 0) {
      let humanStyle = "PHOENIX";
      try {
        humanStyle = normalizePieceStyleId(StorageService.getInstance().getPieceStyle());
      } catch {
        humanStyle = "PHOENIX";
      }
      const fallbackPool = ["WYRM", "SCARAB", "LEVIATHAN", "PHOENIX", "ONI", "GOLEM"];
      const usedStyles = /* @__PURE__ */ new Set([humanStyle]);
      const pickBotStyle = (preferred) => {
        const chosen = usedStyles.has(preferred) ? fallbackPool.find((candidate) => !usedStyles.has(candidate)) || preferred : preferred;
        usedStyles.add(chosen);
        return chosen;
      };
      let savedPlayer = t("defaultPlayerName");
      try {
        const stored = StorageService.getInstance().getPlayerName().trim();
        if (stored && stored !== "Jogador 1" && stored !== "Player 1") {
          savedPlayer = containsBotWord(stored) ? stripBotWord(stored) || t("defaultPlayerName") : stored;
        }
      } catch {
        savedPlayer = t("defaultPlayerName");
      }
      const botNames = pickRandomBotNames(3, [savedPlayer]);
      players = [
        createPlayer("p1", savedPlayer, PlayerColor.BLUE, "HUMAN", config.piecesPerPlayer, humanStyle),
        createPlayer("p2", botNames[0], PlayerColor.RED, "BOT_NORMAL", config.piecesPerPlayer, pickBotStyle("ONI"), createBotPowerHand(0)),
        createPlayer("p3", botNames[1], PlayerColor.GREEN, "BOT_NORMAL", config.piecesPerPlayer, pickBotStyle("WYRM"), createBotPowerHand(1)),
        createPlayer("p4", botNames[2], PlayerColor.YELLOW, "BOT_NORMAL", config.piecesPerPlayer, pickBotStyle("SCARAB"), createBotPowerHand(2))
      ];
    }
    if (config.mode === "Quick" || config.finalStartDeployed) {
      players.forEach((p) => {
        const firstPiece = p.pieces[0];
        if (firstPiece) {
          firstPiece.state = PieceState.BOARD;
          firstPiece.boardPosition = COLOR_PATHS[p.color].startIndex;
          firstPiece.progress = 1;
        }
      });
    }
    if (config.finalBonusCharge) {
      players.forEach((p) => {
        if (p.type === "HUMAN") {
          p.guardianDiceCharges += 1;
        }
      });
    }
    this.state = {
      config,
      players,
      activePlayerIndex: 0,
      currentTurn: 1,
      phase: TurnPhase.WAITING_FOR_ROLL,
      lastDiceValue: null,
      consecutiveSixes: 0,
      validPieceIds: [],
      winnerPlayerId: null,
      finishRankings: [],
      turnTimeRemaining: config.turnTimeLimitSeconds,
      history: [],
      elapsedMs: 0,
      diceRolls: [0, 0, 0, 0, 0, 0]
    };
    this.resetGuardianTerrain();
  }
  getEvents() {
    return this.events;
  }
  getState() {
    return this.state;
  }
  getBoardModel() {
    return this.boardModel;
  }
  getActivePlayer() {
    return this.state.players[this.state.activePlayerIndex];
  }
  isGuardianTerrainEnabled() {
    return this.config.mode === "Power";
  }
  getActiveGuardianTerrainMarkers() {
    return this.activeTerrainMarkers.map((marker) => ({ ...marker }));
  }
  resetGuardianTerrain() {
    this.terrainRound = 1;
    this.pendingTerrainRespawns = [];
    this.activeTerrainMarkers = this.isGuardianTerrainEnabled() ? createGuardianTerrainMarkers(this.state.players) : [];
  }
  getFatalityDirector() {
    return this.fatalityDirector;
  }
  isInputBlocked() {
    return this.paused || this.fatalityDirector.isInputLocked();
  }
  flushElapsedMs() {
    if (this.activePlayStartedAt !== null) {
      const delta = Date.now() - this.activePlayStartedAt;
      if (delta > 0) {
        this.state.elapsedMs += delta;
      }
      this.activePlayStartedAt = Date.now();
    }
  }
  getElapsedMs() {
    if (this.activePlayStartedAt !== null && !this.paused && this.state.phase !== TurnPhase.GAME_OVER) {
      return this.state.elapsedMs + Math.max(0, Date.now() - this.activePlayStartedAt);
    }
    return this.state.elapsedMs;
  }
  pause() {
    if (this.paused || this.state.phase === TurnPhase.GAME_OVER) return;
    this.flushElapsedMs();
    this.activePlayStartedAt = null;
    this.paused = true;
    this.fatalityDirector.pause();
    const now = Date.now();
    this.scheduledGameTimeouts.forEach((task) => {
      if (task.handle !== null) {
        globalThis.clearTimeout(task.handle);
        task.handle = null;
        task.remainingMs = Math.max(0, task.deadline - now);
      }
    });
  }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    if (this.state.phase !== TurnPhase.GAME_OVER) {
      this.activePlayStartedAt = Date.now();
    }
    this.fatalityDirector.resume();
    this.scheduledGameTimeouts.forEach((task) => this.armGameTimeout(task));
  }
  isPaused() {
    return this.paused;
  }
  exportSnapshot() {
    const safeElapsed = this.getElapsedMs();
    let recoveredPhase = this.state.phase;
    let recoveredDice = this.state.lastDiceValue;
    let recoveredValidIds = [...this.state.validPieceIds];
    if (recoveredPhase === TurnPhase.ROLLING) {
      recoveredPhase = TurnPhase.WAITING_FOR_ROLL;
      recoveredDice = null;
      recoveredValidIds = [];
    } else if (recoveredPhase === TurnPhase.ANIMATING_MOVE) {
      recoveredPhase = TurnPhase.TURN_END;
    }
    const cloneJson = (val) => JSON.parse(JSON.stringify(val));
    return {
      schemaVersion: SAVED_MATCH_SCHEMA_VERSION,
      savedAt: Date.now(),
      config: cloneJson(this.config),
      players: cloneJson(this.state.players),
      activePlayerIndex: this.state.activePlayerIndex,
      currentTurn: this.state.currentTurn,
      phase: recoveredPhase,
      lastDiceValue: recoveredDice,
      consecutiveSixes: this.state.consecutiveSixes,
      validPieceIds: recoveredValidIds,
      finishRankings: [...this.state.finishRankings],
      turnTimeRemaining: this.state.turnTimeRemaining,
      elapsedMs: safeElapsed,
      diceRolls: [...this.state.diceRolls],
      speedMultiplier: this.speedMultiplier,
      terrainRound: this.terrainRound,
      activeTerrainMarkers: cloneJson(this.activeTerrainMarkers),
      pendingTerrainRespawns: cloneJson(this.pendingTerrainRespawns)
    };
  }
  static fromSnapshot(snapshot, events = new GameEventBus()) {
    const cloneJson = (val) => JSON.parse(JSON.stringify(val));
    const config = cloneJson(snapshot.config);
    const players = cloneJson(snapshot.players);
    const engine = new GameEngine(config, players, events);
    engine.state.players = players;
    engine.state.activePlayerIndex = Math.max(0, Math.min(players.length - 1, snapshot.activePlayerIndex));
    engine.state.currentTurn = Math.max(1, snapshot.currentTurn);
    engine.state.phase = snapshot.phase === TurnPhase.ROLLING ? TurnPhase.WAITING_FOR_ROLL : snapshot.phase === TurnPhase.ANIMATING_MOVE ? TurnPhase.TURN_END : snapshot.phase;
    engine.state.lastDiceValue = engine.state.phase === TurnPhase.WAITING_FOR_ROLL ? null : snapshot.lastDiceValue;
    engine.state.consecutiveSixes = snapshot.consecutiveSixes || 0;
    engine.state.validPieceIds = engine.state.phase === TurnPhase.SELECTING_PIECE ? [...snapshot.validPieceIds || []] : [];
    engine.state.finishRankings = [...snapshot.finishRankings || []];
    engine.state.turnTimeRemaining = typeof snapshot.turnTimeRemaining === "number" && snapshot.turnTimeRemaining > 0 ? snapshot.turnTimeRemaining : config.turnTimeLimitSeconds;
    engine.state.elapsedMs = Math.max(0, snapshot.elapsedMs || 0);
    engine.state.diceRolls = Array.isArray(snapshot.diceRolls) && snapshot.diceRolls.length === 6 ? [...snapshot.diceRolls] : [0, 0, 0, 0, 0, 0];
    engine.setSpeedMultiplier(snapshot.speedMultiplier || 1);
    engine.terrainRound = Math.max(1, snapshot.terrainRound || 1);
    engine.activeTerrainMarkers = cloneJson(snapshot.activeTerrainMarkers || []);
    engine.pendingTerrainRespawns = cloneJson(snapshot.pendingTerrainRespawns || []);
    return engine;
  }
  startResumed() {
    this.activePlayStartedAt = Date.now();
    this.events.emit(GameEventType.GAME_STARTED, {
      players: this.state.players,
      config: this.config,
      resumed: true
    });
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
    const activePlayer = this.getActivePlayer();
    if (!activePlayer || this.state.phase === TurnPhase.GAME_OVER) return;
    if (this.state.phase === TurnPhase.TURN_END) {
      this.endTurn(false);
      return;
    }
    const myToken = ++this.turnToken;
    this.events.emit(GameEventType.TURN_STARTED, {
      turn: this.state.currentTurn,
      player: activePlayer,
      activePlayerIndex: this.state.activePlayerIndex,
      resumed: true
    });
    if (this.config.timerEnabled) {
      this.startTurnTimer();
    }
    if (this.state.phase === TurnPhase.SELECTING_PIECE && this.state.lastDiceValue !== null) {
      const value = this.state.lastDiceValue;
      const effective = value + activePlayer.activeImpulseBonus;
      const validPieces = this.moveValidator.getValidMoves(
        activePlayer,
        effective,
        this.state.players,
        value
      );
      this.state.validPieceIds = validPieces.map((p) => p.id);
      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: effective,
        baseDiceValue: value,
        validPieces,
        validPieceIds: this.state.validPieceIds
      });
      if (validPieces.length === 0) {
        if (activePlayer.type === "HUMAN" && this.hasRescuePower(activePlayer, value)) {
          return;
        }
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
            this.endTurn(false);
          }
        }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
        return;
      }
      if (activePlayer.type !== "HUMAN") {
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase !== TurnPhase.SELECTING_PIECE) return;
          const chosen = this.botBrain.selectBestMove(
            activePlayer,
            validPieces,
            effective,
            this.state.players,
            value
          );
          if (chosen) this.movePiece(chosen.id);
          else this.endTurn(false);
        }, getBotMoveDelayMs(this.getEffectiveSpeedMultiplier()));
      } else if (validPieces.length === 1 && (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))) {
        const sole = validPieces[0];
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase === TurnPhase.SELECTING_PIECE) {
            this.movePiece(sole.id);
          }
        }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
      }
      return;
    }
    this.state.phase = TurnPhase.WAITING_FOR_ROLL;
    if (activePlayer.type !== "HUMAN") {
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (myToken !== this.turnToken || this.state.phase !== TurnPhase.WAITING_FOR_ROLL || this.isInputBlocked()) {
          return;
        }
        this.rollDice();
      }, getBotPreRollDelayMs(this.getEffectiveSpeedMultiplier()));
    }
  }
  scheduleGameTimeout(callback, delayMs) {
    const task = {
      callback,
      handle: null,
      remainingMs: Math.max(0, delayMs),
      deadline: 0,
      cancelled: false
    };
    this.scheduledGameTimeouts.add(task);
    if (!this.paused) this.armGameTimeout(task);
    return task;
  }
  armGameTimeout(task) {
    if (this.paused || task.cancelled || task.handle !== null) return;
    task.deadline = Date.now() + task.remainingMs;
    task.handle = globalThis.setTimeout(() => {
      task.handle = null;
      if (task.cancelled) return;
      if (this.paused) {
        task.remainingMs = 0;
        return;
      }
      this.scheduledGameTimeouts.delete(task);
      task.callback();
    }, task.remainingMs);
  }
  cancelGameTimeout(task) {
    if (!task || task.cancelled) return;
    task.cancelled = true;
    if (task.handle !== null) globalThis.clearTimeout(task.handle);
    task.handle = null;
    this.scheduledGameTimeouts.delete(task);
  }
  setFatalityMode(mode) {
    this.fatalityModeOverride = mode;
  }
  getFatalityMode() {
    if (this.fatalityModeOverride) {
      return this.fatalityModeOverride;
    }
    try {
      return StorageService.getInstance().getSettings().fatalityMode || "ALWAYS";
    } catch {
      return "ALWAYS";
    }
  }
  skipFatality() {
    return this.fatalityDirector.skip();
  }
  cancelFatality() {
    return this.fatalityDirector.cancel();
  }
  /**
   * Start or restart the game
   */
  start() {
    this.state.phase = TurnPhase.WAITING_FOR_ROLL;
    this.state.currentTurn = 1;
    this.state.activePlayerIndex = 0;
    this.state.winnerPlayerId = null;
    this.state.finishRankings = [];
    this.state.elapsedMs = 0;
    this.state.diceRolls = [0, 0, 0, 0, 0, 0];
    this.waitingForWinnerChoice = false;
    this.activePlayStartedAt = Date.now();
    this.resetGuardianTerrain();
    this.events.emit(GameEventType.GAME_STARTED, {
      players: this.state.players,
      config: this.config
    });
    this.startTurn();
  }
  /**
   * Start a new turn for the current active player
   */
  startTurn() {
    var _a;
    if (this.state.phase === TurnPhase.GAME_OVER || this.waitingForWinnerChoice) return;
    if ((_a = this.getActivePlayer()) == null ? void 0 : _a.isWinner) {
      let nextIndex = (this.state.activePlayerIndex + 1) % this.state.players.length;
      let attempts = 0;
      while (this.state.players[nextIndex].isWinner && attempts < this.state.players.length) {
        nextIndex = (nextIndex + 1) % this.state.players.length;
        attempts++;
      }
      if (this.state.players[nextIndex].isWinner) {
        return;
      }
      this.state.activePlayerIndex = nextIndex;
    }
    this.clearTurnTimer();
    const myToken = ++this.turnToken;
    const activePlayer = this.getActivePlayer();
    this.state.phase = TurnPhase.WAITING_FOR_ROLL;
    this.state.lastDiceValue = null;
    this.state.validPieceIds = [];
    this.state.turnTimeRemaining = this.config.turnTimeLimitSeconds;
    activePlayer.usedPowerThisTurn = false;
    activePlayer.activeImpulseBonus = 0;
    activePlayer.furyArmed = false;
    activePlayer.pieces.forEach((pc) => {
      pc.isWall = false;
    });
    activePlayer.stats.turnsPlayed++;
    this.events.emit(GameEventType.TURN_STARTED, {
      turn: this.state.currentTurn,
      player: activePlayer,
      activePlayerIndex: this.state.activePlayerIndex
    });
    if (this.config.timerEnabled) {
      this.startTurnTimer();
    }
    if (activePlayer.type !== "HUMAN") {
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (myToken !== this.turnToken || this.state.phase !== TurnPhase.WAITING_FOR_ROLL || this.isInputBlocked()) {
          return;
        }
        if (this.config.powersEnabled && !activePlayer.usedPowerThisTurn) {
          const prePower = this.botBrain.selectBestPower(
            activePlayer,
            "BEFORE_ROLL",
            null,
            this.state.players
          );
          if (prePower) {
            this.usePower(prePower.powerId, prePower.targetPieceId);
          }
        }
        if (myToken !== this.turnToken || this.state.phase !== TurnPhase.WAITING_FOR_ROLL) return;
        this.rollDice();
      }, getBotPreRollDelayMs(this.getEffectiveSpeedMultiplier()));
    }
  }
  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = Math.max(0.5, Math.min(3, multiplier));
  }
  getSpeedMultiplier() {
    return this.speedMultiplier;
  }
  /**
   * Escalates match pacing smoothly as turns accumulate or players approach victory,
   * keeping late matches energetic instead of sluggish.
   */
  getDynamicTempoFactor() {
    const turns = Math.max(0, this.state.currentTurn || 0);
    const turnRamp = turns <= 8 ? 0 : Math.min(1, (turns - 8) / 56) * 0.34;
    const maxFinished = this.state.players.reduce(
      (max, p) => Math.max(max, p.stats.piecesFinished || 0),
      0
    );
    const endgameBonus = maxFinished >= 3 ? 0.12 : maxFinished >= 2 ? 0.06 : 0;
    return Math.min(1.45, 1 + turnRamp + endgameBonus);
  }
  getEffectiveSpeedMultiplier() {
    return Math.max(0.5, Math.min(3, this.speedMultiplier * this.getDynamicTempoFactor()));
  }
  /**
   * Roll the die for active player
   */
  rollDice() {
    var _a;
    if (this.isInputBlocked() || this.waitingForWinnerChoice || ((_a = this.getActivePlayer()) == null ? void 0 : _a.isWinner) || this.state.phase !== TurnPhase.WAITING_FOR_ROLL) {
      return null;
    }
    const activePlayer = this.getActivePlayer();
    this.state.phase = TurnPhase.ROLLING;
    let value = this.diceManager.roll();
    const allInBase = activePlayer.pieces.every((p) => p.state === PieceState.BASE);
    if (allInBase) {
      if (value !== 6) {
        activePlayer.consecutiveBaseMisses++;
        if (activePlayer.consecutiveBaseMisses >= 2) {
          value = 6;
          activePlayer.consecutiveBaseMisses = 0;
          this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
            reason: t("reasonLivingYardFury"),
            silentAudio: true
          });
        }
      } else {
        activePlayer.consecutiveBaseMisses = 0;
      }
    } else {
      activePlayer.consecutiveBaseMisses = 0;
    }
    this.state.lastDiceValue = value;
    if (value >= 1 && value <= 6) {
      this.state.diceRolls[value - 1] = (this.state.diceRolls[value - 1] || 0) + 1;
    }
    if (value === 6) {
      activePlayer.stats.sixesRolled++;
      this.state.consecutiveSixes++;
      this.updatePlayerOverdrive(activePlayer, "ROLL_SIX");
    } else {
      this.state.consecutiveSixes = 0;
      this.updatePlayerOverdrive(activePlayer, "ROLL");
    }
    this.events.emit(GameEventType.DICE_ROLLED, {
      player: activePlayer,
      value,
      consecutiveSixes: this.state.consecutiveSixes
    });
    const myToken = this.turnToken;
    const rollSettleMs = getDiceRollDurationMs(this.getEffectiveSpeedMultiplier());
    if (this.config.extraTurnOnSix && this.state.consecutiveSixes >= this.config.maxConsecutiveSixes) {
      this.state.consecutiveSixes = 0;
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: value,
          reason: t("reasonThreeSixesLost")
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.endTurn(false, t("reasonThreeSixesPenalty"));
        }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
      }, rollSettleMs);
      return value;
    }
    const initialEffectiveDice = value + activePlayer.activeImpulseBonus;
    let validPieces = this.moveValidator.getValidMoves(
      activePlayer,
      initialEffectiveDice,
      this.state.players,
      value
    );
    this.state.validPieceIds = validPieces.map((p) => p.id);
    this.botTimeout = this.scheduleGameTimeout(() => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      if (activePlayer.type !== "HUMAN" && this.config.powersEnabled && !activePlayer.usedPowerThisTurn && !this.isInputBlocked()) {
        const postPower = this.botBrain.selectBestPower(
          activePlayer,
          "SELECTING_PIECE",
          value,
          this.state.players
        );
        if (postPower) {
          this.state.phase = TurnPhase.SELECTING_PIECE;
          this.usePower(postPower.powerId, postPower.targetPieceId);
          validPieces = this.moveValidator.getValidMoves(
            activePlayer,
            value + activePlayer.activeImpulseBonus,
            this.state.players,
            value
          );
          this.state.validPieceIds = validPieces.map((p) => p.id);
        }
      }
      const effectiveDice = value + activePlayer.activeImpulseBonus;
      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: effectiveDice,
        baseDiceValue: value,
        validPieces,
        validPieceIds: this.state.validPieceIds
      });
      if (validPieces.length === 0) {
        if (activePlayer.type === "HUMAN" && this.hasRescuePower(activePlayer, value)) {
          this.state.phase = TurnPhase.SELECTING_PIECE;
          this.events.emit(GameEventType.NO_VALID_MOVES, {
            player: activePlayer,
            diceValue: effectiveDice,
            canRescueWithPower: true
          });
          return;
        }
        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: effectiveDice
        });
        if (value === 6 && this.config.extraTurnOnSix) {
          this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
            player: activePlayer,
            reason: t("reasonRolledSix")
          });
          this.botTimeout = this.scheduleGameTimeout(() => {
            if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
              this.startTurn();
            }
          }, getExtraTurnDelayMs(this.getEffectiveSpeedMultiplier()));
          return;
        }
        if ((activePlayer.pendingExtraRolls || 0) > 0) {
          activePlayer.pendingExtraRolls--;
          this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
            player: activePlayer,
            reason: t("reasonKillStreakExtraRoll", { kills: activePlayer.stats.piecesCaptured })
          });
          this.botTimeout = this.scheduleGameTimeout(() => {
            if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
              this.startTurn();
            }
          }, getExtraTurnDelayMs(this.getEffectiveSpeedMultiplier()));
          return;
        }
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.endTurn(false);
        }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
        return;
      }
      this.state.phase = TurnPhase.SELECTING_PIECE;
      const hasActivePawnOnTrack = activePlayer.pieces.some(
        (piece) => piece.state === PieceState.BOARD || piece.state === PieceState.HOME_PATH
      );
      const mandatoryBaseExit = activePlayer.type === "HUMAN" && value === 6 && !hasActivePawnOnTrack && validPieces.find((piece) => piece.state === PieceState.BASE);
      if (mandatoryBaseExit) {
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase === TurnPhase.SELECTING_PIECE && this.getActivePlayer().id === activePlayer.id) {
            this.movePiece(mandatoryBaseExit.id);
          }
        }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
        return;
      }
      if (activePlayer.type === "HUMAN" && validPieces.length === 1 && (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))) {
        const solePiece = validPieces[0];
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase === TurnPhase.SELECTING_PIECE && this.getActivePlayer().id === activePlayer.id) {
            this.movePiece(solePiece.id);
          }
        }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
      }
      if (activePlayer.type !== "HUMAN") {
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase !== TurnPhase.SELECTING_PIECE) return;
          const eff = value + activePlayer.activeImpulseBonus;
          const chosen = this.botBrain.selectBestMove(
            activePlayer,
            validPieces,
            eff,
            this.state.players,
            value
          );
          if (chosen) {
            this.movePiece(chosen.id);
          } else {
            this.endTurn(false);
          }
        }, getBotMoveDelayMs(this.getEffectiveSpeedMultiplier()));
      }
    }, rollSettleMs);
    return value;
  }
  /**
   * Execute movement for selected piece
   */
  movePiece(pieceId) {
    if (this.isInputBlocked() || this.state.phase !== TurnPhase.SELECTING_PIECE) {
      return false;
    }
    const activePlayer = this.getActivePlayer();
    const piece = activePlayer.pieces.find((p) => p.id === pieceId);
    if (!piece) return false;
    const baseDiceValue = this.state.lastDiceValue;
    if (baseDiceValue === null) return false;
    const effectiveDice = baseDiceValue + activePlayer.activeImpulseBonus;
    const evaluation = this.moveValidator.evaluateMove(
      piece,
      effectiveDice,
      this.state.players,
      baseDiceValue
    );
    if (!evaluation.canMove) {
      return false;
    }
    if (this.botTimeout) {
      this.cancelGameTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    this.state.phase = TurnPhase.ANIMATING_MOVE;
    const steps = this.boardModel.getStepsForPieceMove(piece, effectiveDice);
    const previousState = piece.state;
    piece.state = evaluation.targetState;
    piece.boardPosition = evaluation.targetBoardPosition;
    piece.homeProgress = evaluation.targetHomeProgress;
    piece.progress = evaluation.targetProgress;
    piece.isWall = false;
    this.updatePlayerOverdrive(activePlayer, "MOVE_STEP", Math.max(1, steps.length));
    this.events.emit(GameEventType.PIECE_MOVED, {
      player: activePlayer,
      piece,
      previousState,
      diceValue: effectiveDice,
      baseDiceValue,
      steps,
      targetState: evaluation.targetState,
      targetPosition: evaluation.targetBoardPosition,
      targetHomeProgress: evaluation.targetHomeProgress
    });
    let bonusTurn = baseDiceValue === 6 && this.config.extraTurnOnSix;
    let hasCaptureImpact = false;
    const isBaseExit = previousState === "BASE";
    const hopLandMs = isBaseExit ? getStepHopDurationMs(true, this.getEffectiveSpeedMultiplier()) : Math.max(1, steps.length) * getStepHopDurationMs(false, this.getEffectiveSpeedMultiplier());
    const myToken = this.turnToken;
    const finishMoveTurn = () => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      if (bonusTurn) {
        this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
          player: activePlayer,
          reason: baseDiceValue === 6 ? t("reasonRolledSix") : t("reasonCaptureOrFinish")
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) this.startTurn();
        }, getExtraTurnDelayMs(this.getEffectiveSpeedMultiplier()));
      } else if ((activePlayer.pendingExtraRolls || 0) > 0) {
        activePlayer.pendingExtraRolls--;
        this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
          player: activePlayer,
          reason: t("reasonKillStreakExtraRoll", { kills: activePlayer.stats.piecesCaptured })
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) this.startTurn();
        }, getExtraTurnDelayMs(this.getEffectiveSpeedMultiplier()));
      } else {
        this.endTurn(false);
      }
    };
    const resolveTerrainChain = (chainDepth = 0) => {
      var _a;
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      if (chainDepth >= 12 || piece.state !== PieceState.BOARD || piece.boardPosition < 0) {
        finishMoveTurn();
        return;
      }
      const positionBeforeTerrain = piece.boardPosition;
      const marker = this.activeTerrainMarkers.find((candidate) => candidate.cellIndex === positionBeforeTerrain);
      if (!marker) {
        finishMoveTurn();
        return;
      }
      const terrainEffect = getGuardianTerrainProfile(marker.ownerStyle, marker.runeIndex).effect;
      const prevTerrainKills = activePlayer.stats.piecesCaptured;
      const terrainFatality = this.resolveGuardianTerrain(activePlayer, piece, piece.state, positionBeforeTerrain, true);
      if (terrainFatality) {
        bonusTurn = true;
        const terrainCombat = this.resolveCaptureCombatProgression(
          activePlayer,
          [{ piece: terrainFatality.piece, player: terrainFatality.player }],
          prevTerrainKills
        );
        this.triggerCaptureSequence({
          actingPlayer: activePlayer,
          attackerPieceId: piece.id,
          attackerStyle: activePlayer.pieceStyle,
          capturedPieces: [{ piece: terrainFatality.piece, player: terrainFatality.player }],
          impactCoord: terrainFatality.impactCoord,
          victimProgress: terrainFatality.victimProgress,
          isLeader: terrainFatality.isLeader,
          isRevenge: terrainCombat.isRevenge,
          revengeTargetPlayerId: (_a = terrainCombat.revengeVictim) == null ? void 0 : _a.id,
          forced: true,
          onDone: () => resolveTerrainChain(chainDepth + 1)
        });
        return;
      }
      if (piece.state !== PieceState.BOARD) {
        finishMoveTurn();
        return;
      }
      const movedByTerrain = piece.boardPosition !== positionBeforeTerrain;
      const nextDelay = movedByTerrain ? terrainEffect === "PORTAL" ? 520 : 360 : 30;
      this.botTimeout = this.scheduleGameTimeout(() => resolveTerrainChain(chainDepth + 1), nextDelay);
    };
    const finalizeMoveTurn = () => resolveTerrainChain();
    if (this.config.captureEnabled && evaluation.targetState === PieceState.BOARD && evaluation.targetBoardPosition >= 0 && !this.moveValidator.isCellSafe(evaluation.targetBoardPosition)) {
      const targetSnapshot = this.snapshotTargetVictims(evaluation.targetBoardPosition, activePlayer);
      const prevKills = activePlayer.stats.piecesCaptured;
      const captureResult = this.captureManager.executeCapture(
        evaluation.targetBoardPosition,
        activePlayer,
        this.state.players
      );
      if (captureResult.shieldBlocks.length > 0) {
        this.captureTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          captureResult.shieldBlocks.forEach((blk) => {
            this.events.emit(GameEventType.SHIELD_CONSUMED, {
              actingPlayer: activePlayer,
              victimPlayer: blk.player,
              piece: blk.piece,
              boardPosition: evaluation.targetBoardPosition,
              impactCoord: steps[steps.length - 1]
            });
          });
          this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
        }, hopLandMs);
      }
      if (captureResult.hasCaptured) {
        hasCaptureImpact = true;
        const impactCoord = steps[steps.length - 1];
        if (captureResult.bonusTurnAwarded) {
          bonusTurn = true;
        }
        const primaryCapture = captureResult.capturedPieces[0];
        const snap = targetSnapshot.get(primaryCapture.piece.id);
        const forcedByFury = Boolean(activePlayer.furyArmed);
        activePlayer.furyArmed = false;
        const combat = this.resolveCaptureCombatProgression(
          activePlayer,
          captureResult.capturedPieces,
          prevKills
        );
        this.captureTimeout = this.scheduleGameTimeout(() => {
          var _a;
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.triggerCaptureSequence({
            actingPlayer: activePlayer,
            attackerPieceId: piece.id,
            attackerStyle: activePlayer.pieceStyle,
            capturedPieces: captureResult.capturedPieces,
            impactCoord,
            victimProgress: (snap == null ? void 0 : snap.progress) ?? 0,
            isLeader: (snap == null ? void 0 : snap.isLeader) ?? false,
            isRevenge: combat.isRevenge,
            revengeTargetPlayerId: (_a = combat.revengeVictim) == null ? void 0 : _a.id,
            forced: forcedByFury,
            onDone: finalizeMoveTurn
          });
        }, hopLandMs);
      }
    }
    if (evaluation.willFinish) {
      activePlayer.stats.piecesFinished++;
      this.updatePlayerOverdrive(activePlayer, "FINISH_PIECE");
      this.events.emit(GameEventType.PIECE_FINISHED, {
        player: activePlayer,
        piece
      });
      bonusTurn = true;
      if (this.winManager.checkPlayerWin(activePlayer)) {
        const animFinishDelay = hopLandMs + Math.round(180 / this.speedMultiplier);
        this.clearTurnTimer();
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.handlePlayerCompletedMatch(activePlayer);
        }, animFinishDelay);
        return true;
      }
    }
    if (!hasCaptureImpact) {
      const animDuration = hopLandMs + getPostMoveSettleMs(this.getEffectiveSpeedMultiplier());
      this.botTimeout = this.scheduleGameTimeout(finalizeMoveTurn, animDuration);
    }
    return true;
  }
  resolveGuardianTerrain(player, piece, targetState, targetPosition, allowFatality) {
    if (!this.isGuardianTerrainEnabled() || targetState !== PieceState.BOARD || targetPosition < 0) return null;
    const marker = this.activeTerrainMarkers.find((candidate) => candidate.cellIndex === targetPosition);
    if (!marker) return null;
    const owner = this.state.players.find((candidate) => candidate.id === marker.ownerId);
    if (!owner) return null;
    const runeIndex = marker.runeIndex;
    const profile = getGuardianTerrainProfile(owner.pieceStyle, runeIndex);
    const isOwner = owner.id === player.id;
    const fromPosition = targetPosition;
    let stepDelta = 0;
    let effect = profile.effect;
    let fatalityTarget = null;
    let blockedByShield = false;
    let shieldBlockedPiece = null;
    if (piece.shielded && (effect === "TRAP" || effect === "POISON" || effect === "FATALITY" || effect === "KILL_TRAP")) {
      piece.shielded = false;
      blockedByShield = true;
      shieldBlockedPiece = piece;
    }
    if (blockedByShield) ;
    else if (effect === "TRAP") {
      const nextProgress = Math.max(0, piece.progress - profile.trapSteps);
      stepDelta = nextProgress - piece.progress;
      piece.progress = nextProgress;
      piece.boardPosition = (COLOR_PATHS[piece.color].startIndex + nextProgress) % 52;
    } else if (effect === "KILL_TRAP") {
      const victimPlayer = this.state.players.find((candidate) => candidate.id === piece.playerId) ?? player;
      const coord = MAIN_PATH_GRID_COORDS[targetPosition];
      const impactCoord = coord ? { x: (coord.gridX + 0.5) * (this.boardModel.size / 15), y: (coord.gridY + 0.5) * (this.boardModel.size / 15) } : { x: 0, y: 0 };
      piece.state = PieceState.BASE;
      piece.boardPosition = -1;
      piece.homeProgress = -1;
      piece.progress = 0;
      piece.shielded = false;
      piece.isWall = false;
      victimPlayer.stats.piecesLost++;
      if (victimPlayer.id !== owner.id) {
        const previousKills = owner.stats.piecesCaptured;
        owner.stats.piecesCaptured++;
        this.resolveCaptureCombatProgression(owner, [{ piece, player: victimPlayer }], previousKills);
      }
      this.events.emit(GameEventType.PIECE_CAPTURED, {
        actingPlayer: owner,
        attackerPieceId: null,
        attackerStyle: owner.pieceStyle,
        capturedPiece: piece,
        capturedPlayer: victimPlayer,
        impactCoord,
        fatalityHandled: false,
        reason: "KILL_TRAP"
      });
    } else if (effect === "BOOST") {
      const nextProgress = piece.progress + getTerrainBoostSteps(piece.progress);
      stepDelta = nextProgress - piece.progress;
      piece.progress = nextProgress;
      piece.boardPosition = (COLOR_PATHS[piece.color].startIndex + nextProgress) % 52;
    } else if (effect === "SHIELD") {
      piece.shielded = true;
    } else if (effect === "WALL") {
      piece.isWall = true;
    } else if (effect === "POISON") {
      piece.frozen = true;
      piece.frozenUntilTurn = this.state.currentTurn + this.state.players.length;
    } else if (effect === "PORTAL") {
      const portalCells = [targetPosition, ...this.activeTerrainMarkers.filter((candidate) => getGuardianTerrainProfile(candidate.ownerStyle, candidate.runeIndex).effect === "PORTAL").map((candidate) => candidate.cellIndex)];
      const destination = getPortalDestinationCell(targetPosition, portalCells) ?? (targetPosition + 26) % 52;
      piece.boardPosition = destination;
      piece.progress = (destination - COLOR_PATHS[piece.color].startIndex + 52) % 52;
    } else if (effect === "FATALITY") {
      const distanceToRune = (rivalPiece) => Math.min(
        (rivalPiece.boardPosition - targetPosition + 52) % 52,
        (targetPosition - rivalPiece.boardPosition + 52) % 52
      );
      const nearbyTargets = allowFatality ? this.state.players.filter((candidate) => candidate.id !== player.id && !candidate.isWinner).flatMap((candidate) => candidate.pieces.filter(
        (rivalPiece) => rivalPiece.state === PieceState.BOARD && candidate.pieces.filter((ally) => ally.state === PieceState.BOARD && ally.boardPosition === rivalPiece.boardPosition).length === 1 && !SAFE_CELL_INDICES.includes(rivalPiece.boardPosition) && distanceToRune(rivalPiece) <= 5
      ).map((rivalPiece) => ({ player: candidate, piece: rivalPiece }))).sort((a, b) => distanceToRune(a.piece) - distanceToRune(b.piece)) : [];
      const target = nearbyTargets.find(({ piece: rivalPiece }) => !rivalPiece.shielded && !rivalPiece.isWall);
      const shieldedTarget = nearbyTargets.find(({ piece: rivalPiece }) => rivalPiece.shielded && !rivalPiece.isWall);
      if (target) {
        const targetPosition2 = target.piece.boardPosition;
        const victimProgress = target.piece.progress;
        const ownerProgress = target.player.pieces.reduce((sum, rivalPiece) => sum + rivalPiece.progress, 0);
        const leadingRivalProgress = Math.max(0, ...this.state.players.filter((candidate) => candidate.id !== player.id).map((candidate) => candidate.pieces.reduce((sum, rivalPiece) => sum + rivalPiece.progress, 0)));
        const victimCoord = MAIN_PATH_GRID_COORDS[target.piece.boardPosition];
        target.piece.state = PieceState.BASE;
        target.piece.boardPosition = -1;
        target.piece.homeProgress = -1;
        target.piece.progress = 0;
        target.piece.shielded = false;
        target.piece.isWall = false;
        target.player.stats.piecesLost++;
        player.stats.piecesCaptured++;
        piece.boardPosition = targetPosition2;
        piece.progress = (targetPosition2 - COLOR_PATHS[piece.color].startIndex + 52) % 52;
        fatalityTarget = {
          piece: target.piece,
          player: target.player,
          victimProgress,
          isLeader: ownerProgress >= leadingRivalProgress,
          impactCoord: {
            x: (victimCoord.gridX + 0.5) * (this.boardModel.size / 15),
            y: (victimCoord.gridY + 0.5) * (this.boardModel.size / 15)
          }
        };
      } else if (shieldedTarget) {
        shieldedTarget.piece.shielded = false;
        shieldBlockedPiece = shieldedTarget.piece;
        blockedByShield = true;
      } else {
        const nextProgress = piece.progress + getTerrainBoostSteps(piece.progress);
        stepDelta = nextProgress - piece.progress;
        if (stepDelta > 0) {
          effect = "BOOST";
          piece.progress = nextProgress;
          piece.boardPosition = (COLOR_PATHS[piece.color].startIndex + nextProgress) % 52;
        } else {
          effect = "SHIELD";
          piece.shielded = true;
        }
      }
    }
    this.activeTerrainMarkers = this.activeTerrainMarkers.filter((candidate) => candidate.id !== marker.id);
    this.pendingTerrainRespawns.push({ marker, respawnRound: this.terrainRound + 3 });
    this.events.emit(GameEventType.POWER_TERRAIN_CHANGED, {
      reason: "CONSUMED",
      markerId: marker.id,
      cellIndex: targetPosition,
      activeMarkers: this.getActiveGuardianTerrainMarkers(),
      respawnRound: this.terrainRound + 3
    });
    if (blockedByShield && shieldBlockedPiece) {
      const shieldedPlayer = this.state.players.find((candidate) => candidate.id === (shieldBlockedPiece == null ? void 0 : shieldBlockedPiece.playerId)) ?? owner;
      this.events.emit(GameEventType.SHIELD_CONSUMED, {
        actingPlayer: player,
        victimPlayer: shieldedPlayer,
        piece: shieldBlockedPiece,
        boardPosition: shieldBlockedPiece.boardPosition,
        reason: "TERRAIN",
        blockedEffect: effect
      });
    }
    this.events.emit(GameEventType.POWER_TERRAIN_TRIGGERED, {
      player,
      owner,
      piece,
      guardianId: normalizeGuardianId(owner.pieceStyle),
      cellIndex: targetPosition,
      fromPosition,
      toPosition: piece.boardPosition,
      stepDelta,
      effect,
      isOwner,
      markerId: marker.id,
      runeIndex,
      blockedByShield,
      shieldBlockedPieceId: (shieldBlockedPiece == null ? void 0 : shieldBlockedPiece.id) ?? null,
      shieldBlockedPiece
    });
    return fatalityTarget;
  }
  handlePlayerCompletedMatch(winner) {
    if (this.state.phase === TurnPhase.GAME_OVER) return;
    this.clearTurnTimer();
    const rank = this.winManager.registerWinner(winner, this.state.finishRankings);
    const unfinishedCount = this.state.players.filter((p) => !p.isWinner).length;
    const canContinue = this.winManager.canContinueMatch(this.state.players, this.state.finishRankings);
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
    this.events.emit(GameEventType.PLAYER_FINISHED, {
      player: winner,
      rank,
      unfinishedCount,
      canContinue,
      totalTurns: this.state.currentTurn
    });
    if (canContinue) {
      this.waitingForWinnerChoice = true;
      this.state.phase = TurnPhase.TURN_END;
    } else {
      const champion = this.state.players.find((p) => p.id === this.state.finishRankings[0]) || winner;
      this.waitingForWinnerChoice = false;
      this.state.phase = TurnPhase.TURN_END;
      this.concludeTimeout = this.scheduleGameTimeout(() => {
        this.concludeTimeout = null;
        this.concludeGame(champion);
      }, 1700);
    }
  }
  /**
   * Resume a 3-4 player match after someone won, keeping all finished winners out of turn rotation.
   */
  continueAfterWinner() {
    if (!this.waitingForWinnerChoice || this.state.phase === TurnPhase.GAME_OVER) {
      return false;
    }
    this.waitingForWinnerChoice = false;
    this.endTurn(false, t("reasonContinueNoWinner"));
    return true;
  }
  /**
   * End the match immediately and display final podium / results.
   */
  finishMatchNow() {
    if (this.state.phase === TurnPhase.GAME_OVER) return;
    this.clearTurnTimer();
    this.waitingForWinnerChoice = false;
    const champion = this.state.players.find((p) => p.id === this.state.finishRankings[0]) || this.getActivePlayer();
    this.concludeGame(champion);
  }
  snapshotTargetVictims(targetBoardPos, actingPlayer) {
    var _a;
    const map = /* @__PURE__ */ new Map();
    const playerTotals = this.state.players.map((p) => ({
      id: p.id,
      total: p.pieces.reduce((s, pc) => s + pc.progress, 0)
    }));
    const maxOpponentTotal = Math.max(
      0,
      ...playerTotals.filter((pt) => pt.id !== actingPlayer.id).map((pt) => pt.total)
    );
    for (const opponent of this.state.players) {
      if (opponent.id === actingPlayer.id) continue;
      const oppTotal = ((_a = playerTotals.find((pt) => pt.id === opponent.id)) == null ? void 0 : _a.total) ?? 0;
      const isLeader = maxOpponentTotal > 0 && oppTotal >= maxOpponentTotal;
      opponent.pieces.forEach((pc) => {
        if (pc.state === PieceState.BOARD && pc.boardPosition === targetBoardPos) {
          map.set(pc.id, { progress: pc.progress, isLeader });
        }
      });
    }
    return map;
  }
  resolveCaptureCombatProgression(actingPlayer, capturedPieces, prevKills) {
    const actingTargets = actingPlayer.revengeTargetIds || (actingPlayer.revengeTargetIds = []);
    let revengeVictim = null;
    for (const cap of capturedPieces) {
      if (cap.player.id === actingPlayer.id) continue;
      const idx = actingTargets.indexOf(cap.player.id);
      if (idx >= 0) {
        actingTargets.splice(idx, 1);
        if (!revengeVictim) revengeVictim = cap.player;
      }
    }
    for (const cap of capturedPieces) {
      if (cap.player.id === actingPlayer.id) continue;
      const victimTargets = cap.player.revengeTargetIds || (cap.player.revengeTargetIds = []);
      const existingIdx = victimTargets.indexOf(actingPlayer.id);
      if (existingIdx >= 0) victimTargets.splice(existingIdx, 1);
      victimTargets.unshift(actingPlayer.id);
    }
    const isRevenge = Boolean(revengeVictim);
    const rewardSummary = applyKillAndRevengeRewards(
      actingPlayer,
      prevKills,
      actingPlayer.stats.piecesCaptured,
      isRevenge
    );
    if (rewardSummary.highestMilestone) {
      this.events.emit(GameEventType.KILL_MILESTONE_AWARDED, {
        player: actingPlayer,
        kills: actingPlayer.stats.piecesCaptured,
        milestone: rewardSummary.highestMilestone,
        extraRollsAdded: rewardSummary.extraRollsAdded,
        diceChargesAdded: rewardSummary.diceChargesAdded
      });
    }
    return { isRevenge, revengeVictim };
  }
  triggerCaptureSequence(params) {
    const {
      actingPlayer,
      attackerPieceId,
      attackerStyle,
      capturedPieces,
      impactCoord,
      victimProgress,
      isLeader,
      isRevenge = false,
      revengeTargetPlayerId,
      forced,
      onDone
    } = params;
    const primary = capturedPieces[0];
    if (!primary) {
      onDone();
      return;
    }
    const mode = this.getFatalityMode();
    const alliedBoardPieceIds = actingPlayer.pieces.filter((pc) => pc.id !== attackerPieceId && pc.state === PieceState.BOARD).map((pc) => pc.id);
    this.pendingPostFatalityAction = onDone;
    this.fatalityDirector.setCallbacks({
      onStart: (sequence) => {
        this.events.emit(GameEventType.FATALITY_STARTED, {
          sequence,
          guardian: sequence.guardian,
          guardianId: sequence.guardianId,
          actingPlayer,
          attackerPieceId,
          attackerStyle,
          attackerAnimationKey: sequence.attackerAnimationKey,
          allyJubileeAnimationKey: sequence.allyJubileeAnimationKey,
          allyJubileePieceIds: sequence.allyJubileePieceIds,
          capturedPiece: primary.piece,
          capturedPlayer: primary.player,
          impactCoord,
          isRevenge,
          revengeTargetPlayerId,
          reduced: sequence.reduced
        });
      },
      onClimax: (sequence) => {
        capturedPieces.forEach((cap) => {
          cap.piece.state = PieceState.BASE;
          cap.piece.boardPosition = -1;
          cap.piece.homeProgress = -1;
          cap.piece.progress = 0;
          cap.piece.shielded = false;
        });
        this.events.emit(GameEventType.FATALITY_CLIMAX, {
          sequence,
          guardian: sequence.guardian,
          capturedPiece: primary.piece,
          capturedPlayer: primary.player,
          capturedPieces,
          isRevenge
        });
      },
      onComplete: (sequence, reason) => {
        capturedPieces.forEach((cap) => {
          this.events.emit(GameEventType.PIECE_CAPTURED, {
            actingPlayer,
            attackerPieceId,
            attackerStyle,
            capturedPiece: cap.piece,
            capturedPlayer: cap.player,
            impactCoord,
            isRevenge,
            revengeTargetPlayerId,
            fatalityHandled: true,
            reason
          });
        });
        this.events.emit(GameEventType.FATALITY_ENDED, {
          sequence,
          reason,
          guardian: sequence.guardian,
          allyJubileePieceIds: sequence.allyJubileePieceIds,
          isRevenge
        });
        this.updatePlayerOverdrive(actingPlayer, "FATALITY_UNLEASHED");
        const next = this.pendingPostFatalityAction;
        this.pendingPostFatalityAction = null;
        if (next && this.state.phase !== TurnPhase.GAME_OVER) {
          next();
        }
      }
    });
    const startedSeq = this.fatalityDirector.start({
      guardianOrStyle: attackerStyle,
      capturedPieceId: primary.piece.id,
      attackerPieceId,
      alliedPieceIds: alliedBoardPieceIds,
      attackerColor: actingPlayer.color,
      attackerName: actingPlayer.name,
      victimName: primary.player.name,
      victimProgress,
      victimNearHome: victimProgress >= 40,
      isLeader,
      isCritical: victimProgress >= 20 || isLeader,
      isRevenge,
      forced,
      impactCoord,
      mode,
      speedMultiplier: this.getEffectiveSpeedMultiplier()
    });
    if (!startedSeq) {
      this.updatePlayerOverdrive(actingPlayer, "CAPTURE");
      capturedPieces.forEach((cap) => {
        this.events.emit(GameEventType.PIECE_CAPTURED, {
          actingPlayer,
          attackerPieceId,
          attackerStyle,
          capturedPiece: cap.piece,
          capturedPlayer: cap.player,
          impactCoord,
          isRevenge,
          revengeTargetPlayerId,
          fatalityHandled: false
        });
      });
      const next = this.pendingPostFatalityAction;
      this.pendingPostFatalityAction = null;
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (next && this.state.phase !== TurnPhase.GAME_OVER) {
          next();
        }
      }, Math.round(320 / this.speedMultiplier));
    }
  }
  /**
   * End current turn and switch to next eligible player with natural inter-turn pause
   */
  endTurn(wasTimeout = false, reason) {
    if (this.state.phase === TurnPhase.GAME_OVER) return;
    const endingPlayer = this.getActivePlayer();
    endingPlayer.pieces.forEach((piece) => {
      if (piece.frozen && piece.frozenUntilTurn === this.state.currentTurn) {
        piece.frozen = false;
        piece.frozenUntilTurn = void 0;
      }
    });
    this.clearTurnTimer();
    const myToken = ++this.turnToken;
    this.state.phase = TurnPhase.TURN_END;
    this.events.emit(GameEventType.TURN_ENDED, {
      player: this.getActivePlayer(),
      wasTimeout,
      reason
    });
    let nextIndex = (this.state.activePlayerIndex + 1) % this.state.players.length;
    let attempts = 0;
    while (this.state.players[nextIndex].isWinner && attempts < this.state.players.length) {
      nextIndex = (nextIndex + 1) % this.state.players.length;
      attempts++;
    }
    const completedTableRound = nextIndex < this.state.activePlayerIndex;
    this.state.activePlayerIndex = nextIndex;
    this.state.currentTurn++;
    if (completedTableRound) this.advanceGuardianTerrainRound();
    this.endTurnTimeout = this.scheduleGameTimeout(() => {
      this.endTurnTimeout = null;
      if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
        this.startTurn();
      }
    }, getInterTurnDelayMs(this.getEffectiveSpeedMultiplier()));
  }
  advanceGuardianTerrainRound() {
    if (!this.isGuardianTerrainEnabled() || this.pendingTerrainRespawns.length === 0) return;
    this.terrainRound++;
    const dueMarkers = this.pendingTerrainRespawns.filter((entry) => entry.respawnRound <= this.terrainRound);
    this.pendingTerrainRespawns = this.pendingTerrainRespawns.filter((entry) => entry.respawnRound > this.terrainRound);
    if (dueMarkers.length === 0) return;
    const occupiedCells = new Set(this.state.players.flatMap(
      (player) => player.pieces.filter((piece) => piece.state === PieceState.BOARD).map((piece) => piece.boardPosition)
    ));
    const respawned = [];
    dueMarkers.forEach((entry) => {
      const occupiedPowerCells = new Set(this.activeTerrainMarkers.map((marker2) => marker2.cellIndex));
      const availableCells = Array.from({ length: 52 }, (_, cellIndex) => cellIndex).filter(
        (cellIndex) => !SAFE_CELL_INDICES.includes(cellIndex) && !occupiedCells.has(cellIndex) && !occupiedPowerCells.has(cellIndex)
      );
      if (availableCells.length === 0) {
        this.pendingTerrainRespawns.push({ ...entry, respawnRound: this.terrainRound + 1 });
        return;
      }
      const relocatedCells = availableCells.filter((cellIndex) => cellIndex !== entry.marker.cellIndex);
      const candidateCells = relocatedCells.length > 0 ? relocatedCells : availableCells;
      const marker = { ...entry.marker, cellIndex: RandomService.getInstance().pick(candidateCells) };
      this.activeTerrainMarkers.push(marker);
      respawned.push(marker);
    });
    if (respawned.length > 0) {
      this.events.emit(GameEventType.POWER_TERRAIN_CHANGED, {
        reason: "RESPAWNED",
        markers: respawned.map((marker) => ({ ...marker })),
        activeMarkers: this.getActiveGuardianTerrainMarkers(),
        round: this.terrainRound
      });
    }
  }
  /** Development-only shortcut for checking the three-round terrain respawn loop. */
  debugAdvanceGuardianTerrainRounds(rounds = 3) {
    if (!this.isGuardianTerrainEnabled()) return 0;
    const safeRounds = Math.max(0, Math.min(12, Math.floor(rounds)));
    const before = this.activeTerrainMarkers.length;
    for (let i = 0; i < safeRounds; i++) this.advanceGuardianTerrainRound();
    return this.activeTerrainMarkers.length - before;
  }
  getMoveTargetPixel(pieceId) {
    const diceValue = this.getEffectiveDiceValue();
    if (diceValue === null) return null;
    const activePlayer = this.getActivePlayer();
    const piece = activePlayer.pieces.find((p) => p.id === pieceId);
    if (!piece) return null;
    const steps = this.boardModel.getStepsForPieceMove(piece, diceValue);
    return steps.length > 0 ? steps[steps.length - 1] : null;
  }
  concludeGame(winner) {
    this.flushElapsedMs();
    this.activePlayStartedAt = null;
    this.clearTurnTimer();
    this.state.phase = TurnPhase.GAME_OVER;
    const resolvedWinner = winner || this.state.players.find((p) => p.id === this.state.finishRankings[0]) || this.state.players[0];
    if (!resolvedWinner) return;
    this.state.winnerPlayerId = resolvedWinner.id;
    const rankings = this.state.finishRankings.map((id) => this.state.players.find((p) => p.id === id)).filter((p) => Boolean(p));
    this.events.emit(GameEventType.GAME_FINISHED, {
      winner: resolvedWinner,
      rankings: rankings.length > 0 ? rankings : [resolvedWinner],
      allPlayers: this.state.players,
      totalTurns: this.state.currentTurn,
      elapsedMs: this.state.elapsedMs,
      diceRolls: [...this.state.diceRolls]
    });
  }
  startTurnTimer() {
    this.clearTurnTimer();
    this.timerInterval = setInterval(() => {
      if (this.paused) return;
      this.state.turnTimeRemaining--;
      this.events.emit(GameEventType.TIMER_TICK, {
        secondsLeft: this.state.turnTimeRemaining
      });
      if (this.state.turnTimeRemaining <= 0) {
        this.clearTurnTimer();
        this.events.emit(GameEventType.TIMER_EXPIRED, {
          player: this.getActivePlayer()
        });
        this.handleTimerExpired();
      }
    }, 1e3);
  }
  handleTimerExpired() {
    const activePlayer = this.getActivePlayer();
    if (this.state.phase === TurnPhase.WAITING_FOR_ROLL) {
      this.rollDice();
    } else if (this.state.phase === TurnPhase.SELECTING_PIECE) {
      const validPieces = this.state.validPieceIds.map((id) => activePlayer.pieces.find((p) => p.id === id)).filter((p) => !!p);
      if (validPieces.length > 0) {
        this.movePiece(validPieces[0].id);
      } else {
        this.endTurn(true, t("reasonTimeout"));
      }
    }
  }
  clearTurnTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.botTimeout) {
      this.cancelGameTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    if (this.captureTimeout) {
      this.cancelGameTimeout(this.captureTimeout);
      this.captureTimeout = null;
    }
    if (this.endTurnTimeout) {
      this.cancelGameTimeout(this.endTurnTimeout);
      this.endTurnTimeout = null;
    }
    if (this.debugForceKillTimeout) {
      this.cancelGameTimeout(this.debugForceKillTimeout);
      this.debugForceKillTimeout = null;
    }
    if (this.concludeTimeout) {
      this.cancelGameTimeout(this.concludeTimeout);
      this.concludeTimeout = null;
    }
  }
  /**
   * Debug helper: place 1, 2, 3, or 4 pieces onto a single visible track cell
   * so stack layout, scaling, and the x2/x3/x4 badge can be inspected instantly.
   */
  debugPlaceStackOnCell(count) {
    this.clearTurnTimer();
    this.turnToken++;
    this.waitingForWinnerChoice = false;
    const anchorPlayer = this.state.players.find((p) => p.type === "HUMAN" && !p.isWinner) || this.getActivePlayer();
    const cellIndex = (COLOR_PATHS[anchorPlayer.color].startIndex + 3) % 52;
    this.state.players.forEach((pl) => {
      pl.pieces.forEach((pc) => {
        if (pc.state === PieceState.BOARD && pc.boardPosition === cellIndex) {
          pc.state = PieceState.BASE;
          pc.boardPosition = -1;
          pc.homeProgress = -1;
          pc.progress = 0;
        }
      });
    });
    const candidates = [];
    for (let pieceIdx = 0; pieceIdx < 4; pieceIdx++) {
      for (const pl of this.state.players) {
        const pc = pl.pieces[pieceIdx];
        if (pc && pc.state !== PieceState.FINISHED && !candidates.includes(pc)) {
          candidates.push(pc);
        }
      }
    }
    const chosen = candidates.slice(0, Math.min(count, candidates.length));
    chosen.forEach((pc) => {
      pc.state = PieceState.BOARD;
      pc.boardPosition = cellIndex;
      pc.homeProgress = -1;
      pc.progress = Math.max(3, pc.progress);
      pc.shielded = false;
    });
    if (this.state.phase !== TurnPhase.GAME_OVER) {
      this.state.phase = TurnPhase.WAITING_FOR_ROLL;
    }
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players, cellIndex, count: chosen.length });
    return { cellIndex, count: chosen.length };
  }
  /** Development-only fixture: stage a human pawn one step before a friendly or rival Power rune. */
  debugPrepareGuardianTerrainLanding(targetRival, runeIndex = 0) {
    if (!this.isGuardianTerrainEnabled() || this.state.phase === TurnPhase.GAME_OVER) return null;
    const actor = this.state.players.find((player) => player.type === "HUMAN" && !player.isWinner);
    if (!actor) return null;
    const owner = targetRival ? this.state.players.find((player) => player.id !== actor.id && !player.isWinner) : actor;
    if (!owner) return null;
    const marker = this.activeTerrainMarkers.find((candidate) => candidate.ownerId === owner.id && candidate.runeIndex === runeIndex);
    if (!marker) return null;
    this.clearTurnTimer();
    this.turnToken++;
    this.waitingForWinnerChoice = false;
    const piece = actor.pieces.find((candidate) => candidate.state !== PieceState.FINISHED);
    if (!piece) return null;
    this.state.players.forEach((player) => player.pieces.forEach((candidate) => {
      if (candidate.state === PieceState.FINISHED || candidate === piece) return;
      candidate.state = PieceState.BASE;
      candidate.boardPosition = -1;
      candidate.homeProgress = -1;
      candidate.progress = 0;
      candidate.shielded = false;
      candidate.frozen = false;
      candidate.isWall = false;
    }));
    const cellIndex = marker.cellIndex;
    const sourcePosition = (cellIndex + 51) % 52;
    piece.state = PieceState.BOARD;
    piece.boardPosition = sourcePosition;
    piece.homeProgress = -1;
    piece.progress = (sourcePosition - COLOR_PATHS[actor.color].startIndex + 52) % 52;
    piece.shielded = false;
    piece.frozen = false;
    piece.isWall = false;
    this.state.activePlayerIndex = this.state.players.findIndex((player) => player.id === actor.id);
    this.state.lastDiceValue = null;
    this.state.validPieceIds = [];
    this.state.phase = TurnPhase.WAITING_FOR_ROLL;
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players, cellIndex, debugPowerTerrain: true });
    return cellIndex;
  }
  /**
   * Debug helper: send all pieces of the first unfinished human (or active) player
   * straight into the Center Throne and execute the real win/celebration flow.
   */
  debugForceWin() {
    if (this.state.phase === TurnPhase.GAME_OVER) return null;
    const target = this.state.players.find((p) => p.type === "HUMAN" && !p.isWinner) || this.state.players.find((p) => !p.isWinner);
    if (!target) return null;
    this.clearTurnTimer();
    this.turnToken++;
    this.waitingForWinnerChoice = false;
    target.pieces.forEach((pc) => {
      pc.state = PieceState.FINISHED;
      pc.boardPosition = -1;
      pc.homeProgress = 5;
      pc.progress = 56;
    });
    target.stats.piecesFinished = target.pieces.length;
    const targetIdx = this.state.players.findIndex((p) => p.id === target.id);
    if (targetIdx >= 0) {
      this.state.activePlayerIndex = targetIdx;
    }
    this.events.emit(GameEventType.PIECE_FINISHED, {
      player: target,
      piece: target.pieces[target.pieces.length - 1]
    });
    this.handlePlayerCompletedMatch(target);
    return target;
  }
  debugForceKill(overrideStyle, forceRevenge = false) {
    if (this.state.phase === TurnPhase.GAME_OVER) return null;
    const attackerPlayer = this.state.players.find((p) => p.type === "HUMAN" && p.pieces.some((pc) => pc.state !== PieceState.FINISHED)) || this.state.players.find((p) => p.pieces.some((pc) => pc.state !== PieceState.FINISHED));
    if (!attackerPlayer) return null;
    const attackerPiece = attackerPlayer.pieces.find((pc) => pc.state === PieceState.BOARD) || attackerPlayer.pieces.find((pc) => pc.state !== PieceState.FINISHED);
    const victimPlayer = this.state.players.find(
      (p) => p.id !== attackerPlayer.id && p.pieces.some((pc) => pc.state !== PieceState.FINISHED)
    );
    if (!attackerPiece || !victimPlayer) return null;
    if (forceRevenge) {
      const targets = attackerPlayer.revengeTargetIds || (attackerPlayer.revengeTargetIds = []);
      if (!targets.includes(victimPlayer.id)) {
        targets.unshift(victimPlayer.id);
      }
    }
    const pathInfo = COLOR_PATHS[attackerPlayer.color];
    const candidateOffsets = [4, 5, 6, 7, 9, 10, 11];
    let targetBoardPos = (pathInfo.startIndex + 4) % 52;
    for (const offset of candidateOffsets) {
      const candidate = (pathInfo.startIndex + offset) % 52;
      if (SAFE_CELL_INDICES.includes(candidate)) continue;
      const blockers = this.state.players.filter((p) => p.id !== attackerPlayer.id).flatMap((p) => p.pieces).filter((pc) => pc.state === PieceState.BOARD && pc.boardPosition === candidate);
      if (blockers.length <= 1) {
        targetBoardPos = candidate;
        break;
      }
    }
    let victimPiece;
    for (const opp of this.state.players) {
      if (opp.id === attackerPlayer.id) continue;
      const found = opp.pieces.find((pc) => pc.state === PieceState.BOARD && pc.boardPosition === targetBoardPos);
      if (found) {
        victimPiece = found;
        break;
      }
    }
    if (!victimPiece) {
      victimPiece = victimPlayer.pieces.find((pc) => pc.state === PieceState.BASE) || victimPlayer.pieces.find((pc) => pc.state !== PieceState.FINISHED);
    }
    if (!victimPiece) return null;
    const preHopPos = (targetBoardPos + 50) % 52;
    victimPiece.state = PieceState.BOARD;
    victimPiece.boardPosition = targetBoardPos;
    victimPiece.homeProgress = -1;
    victimPiece.shielded = false;
    victimPiece.progress = Math.max(4, victimPiece.progress);
    attackerPiece.state = PieceState.BOARD;
    attackerPiece.boardPosition = preHopPos;
    attackerPiece.homeProgress = -1;
    attackerPiece.shielded = false;
    attackerPiece.progress = Math.max(2, attackerPiece.progress);
    const styleToUse = normalizePieceStyleId(overrideStyle || attackerPlayer.pieceStyle);
    const attackerIndex = this.state.players.findIndex((p) => p.id === attackerPlayer.id);
    this.clearTurnTimer();
    const myToken = ++this.turnToken;
    if (attackerIndex >= 0) {
      this.state.activePlayerIndex = attackerIndex;
    }
    this.state.phase = TurnPhase.ANIMATING_MOVE;
    const speed = this.speedMultiplier;
    const hopLandMs = 2 * getStepHopDurationMs(false, speed);
    this.debugForceKillTimeout = this.scheduleGameTimeout(() => {
      this.debugForceKillTimeout = null;
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      const steps = this.boardModel.getStepsForPieceMove(attackerPiece, 2);
      attackerPiece.boardPosition = targetBoardPos;
      attackerPiece.progress = Math.min(50, attackerPiece.progress + 2);
      this.events.emit(GameEventType.PIECE_MOVED, {
        player: attackerPlayer,
        piece: attackerPiece,
        previousState: PieceState.BOARD,
        diceValue: 2,
        steps,
        targetState: PieceState.BOARD,
        targetPosition: targetBoardPos,
        targetHomeProgress: -1
      });
      this.captureTimeout = this.scheduleGameTimeout(() => {
        var _a;
        if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
        const prevKills = attackerPlayer.stats.piecesCaptured;
        const captureResult = this.captureManager.executeCapture(
          targetBoardPos,
          attackerPlayer,
          this.state.players
        );
        const impactCoord = steps[steps.length - 1];
        if (captureResult.hasCaptured) {
          const combat = this.resolveCaptureCombatProgression(
            attackerPlayer,
            captureResult.capturedPieces,
            prevKills
          );
          this.triggerCaptureSequence({
            actingPlayer: attackerPlayer,
            attackerPieceId: attackerPiece.id,
            attackerStyle: styleToUse,
            capturedPieces: captureResult.capturedPieces,
            impactCoord,
            victimProgress: Math.max(24, victimPiece.progress),
            isLeader: true,
            isRevenge: combat.isRevenge,
            revengeTargetPlayerId: (_a = combat.revengeVictim) == null ? void 0 : _a.id,
            forced: true,
            onDone: () => {
              if (myToken === this.turnToken && this.getState().phase !== TurnPhase.GAME_OVER) {
                this.startTurn();
              }
            }
          });
        } else if (myToken === this.turnToken && this.getState().phase !== TurnPhase.GAME_OVER) {
          this.startTurn();
        }
      }, hopLandMs);
    }, 180);
    return {
      attackerName: attackerPlayer.name,
      victimName: victimPlayer.name,
      style: styleToUse,
      isRevenge: forceRevenge || (attackerPlayer.revengeTargetIds || []).includes(victimPlayer.id)
    };
  }
  updatePlayerOverdrive(player, action, amount = 1) {
    player.overdrive = applyOverdriveGain(player.overdrive, action, amount);
    this.events.emit(GameEventType.OVERDRIVE_UPDATED, {
      player,
      overdrive: player.overdrive,
      action
    });
  }
  isPowersEnabled() {
    return Boolean(this.config.powersEnabled);
  }
  getEffectiveDiceValue() {
    if (this.state.lastDiceValue === null) return null;
    const activePlayer = this.getActivePlayer();
    return this.state.lastDiceValue + ((activePlayer == null ? void 0 : activePlayer.activeImpulseBonus) || 0);
  }
  hasUnusedPower(player = this.getActivePlayer()) {
    return (player.powers || []).some((slot) => slot.charges > 0);
  }
  hasRescuePower(player, baseDiceValue) {
    if (!this.config.powersEnabled || player.usedPowerThisTurn) return false;
    const available = new Set((player.powers || []).filter((s) => s.charges > 0).map((s) => s.id));
    if (available.has("YARD_MAGNET")) {
      const hasBase = player.pieces.some((p) => p.state === PieceState.BASE);
      const startIndex = COLOR_PATHS[player.color].startIndex;
      const onStart = player.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === startIndex
      ).length;
      if (hasBase && onStart < 4) return true;
    }
    if (available.has("IMPULSE") && player.activeImpulseBonus === 0) {
      const boosted = this.moveValidator.getValidMoves(
        player,
        baseDiceValue + 2,
        this.state.players,
        baseDiceValue
      );
      if (boosted.length > 0) return true;
    }
    return false;
  }
  passTurnAfterNoMoves() {
    const activePlayer = this.getActivePlayer();
    if (this.isInputBlocked() || activePlayer.type !== "HUMAN" || this.state.phase !== TurnPhase.SELECTING_PIECE || this.state.validPieceIds.length > 0) {
      return false;
    }
    this.endTurn(false);
    return true;
  }
  getEligibleWallTargets(player = this.getActivePlayer()) {
    return player.pieces.filter(
      (p) => p.state === PieceState.BOARD && !p.isWall && !this.moveValidator.isCellSafe(p.boardPosition)
    );
  }
  getEligibleShieldTargets(player = this.getActivePlayer()) {
    return player.pieces.filter((p) => p.state === PieceState.BOARD && !p.shielded);
  }
  getEligibleSwapTargets(player = this.getActivePlayer()) {
    const ownBoard = player.pieces.filter((p) => p.state === PieceState.BOARD);
    if (ownBoard.length === 0) return [];
    const ownPreferred = this.pickOwnSwapPiece(player);
    if (!ownPreferred) return [];
    const ownSkipCell = (COLOR_PATHS[player.color].startIndex + 51) % 52;
    const targets = [];
    for (const opponent of this.state.players) {
      if (opponent.id === player.id) continue;
      const oppSkipCell = (COLOR_PATHS[opponent.color].startIndex + 51) % 52;
      if (ownPreferred.boardPosition === oppSkipCell) continue;
      for (const pc of opponent.pieces) {
        if (pc.state === PieceState.BOARD && !pc.isWall && pc.boardPosition !== ownSkipCell && !this.moveValidator.isCellSafe(pc.boardPosition)) {
          targets.push({ piece: pc, owner: opponent });
        }
      }
    }
    return targets.sort((a, b) => b.piece.progress - a.piece.progress);
  }
  pickOwnSwapPiece(player) {
    const nonSafe = player.pieces.filter((p) => p.state === PieceState.BOARD && !this.moveValidator.isCellSafe(p.boardPosition)).sort((a, b) => a.progress - b.progress);
    if (nonSafe.length > 0) return nonSafe[0];
    const anyBoard = player.pieces.filter((p) => p.state === PieceState.BOARD).sort((a, b) => a.progress - b.progress);
    return anyBoard[0] || null;
  }
  canUsePower(powerId, targetPieceId) {
    if (!this.config.powersEnabled || this.isInputBlocked() || this.waitingForWinnerChoice) {
      return false;
    }
    const phase = this.state.phase;
    if (phase !== TurnPhase.WAITING_FOR_ROLL && phase !== TurnPhase.SELECTING_PIECE) {
      return false;
    }
    const activePlayer = this.getActivePlayer();
    if (!activePlayer || activePlayer.isWinner || activePlayer.usedPowerThisTurn) {
      return false;
    }
    const def = POWER_CATALOG[powerId];
    if (!def) return false;
    if (phase === TurnPhase.WAITING_FOR_ROLL && !def.usableBeforeRoll) return false;
    if (phase === TurnPhase.SELECTING_PIECE && !def.usableDuringSelect) return false;
    const slot = (activePlayer.powers || []).find((s) => s.id === powerId);
    if (!slot || slot.charges <= 0) return false;
    switch (powerId) {
      case "IMPULSE":
        return activePlayer.activeImpulseBonus === 0;
      case "WALL": {
        const targets = this.getEligibleWallTargets(activePlayer);
        if (targets.length === 0) return false;
        return targetPieceId ? targets.some((t2) => t2.id === targetPieceId) : true;
      }
      case "MIST_SHIELD": {
        const targets = this.getEligibleShieldTargets(activePlayer);
        if (targets.length === 0) return false;
        return targetPieceId ? targets.some((t2) => t2.id === targetPieceId) : true;
      }
      case "SWAP": {
        const targets = this.getEligibleSwapTargets(activePlayer);
        if (targets.length === 0) return false;
        return targetPieceId ? targets.some((t2) => t2.piece.id === targetPieceId) : true;
      }
      case "YARD_MAGNET": {
        const hasBase = activePlayer.pieces.some((p) => p.state === PieceState.BASE);
        if (!hasBase) return false;
        const startIndex = COLOR_PATHS[activePlayer.color].startIndex;
        const onStart = activePlayer.pieces.filter(
          (p) => p.state === PieceState.BOARD && p.boardPosition === startIndex
        ).length;
        return onStart < 4;
      }
      case "GUARDIAN_FURY":
        return !activePlayer.furyArmed;
    }
  }
  usePower(powerId, targetPieceId) {
    if (!this.canUsePower(powerId, targetPieceId)) {
      return false;
    }
    const activePlayer = this.getActivePlayer();
    const slot = activePlayer.powers.find((s) => s.id === powerId);
    if (!slot) return false;
    if (this.state.phase === TurnPhase.SELECTING_PIECE && this.botTimeout) {
      this.cancelGameTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    slot.charges--;
    activePlayer.usedPowerThisTurn = true;
    let affectedPiece;
    let secondaryPiece;
    switch (powerId) {
      case "IMPULSE": {
        activePlayer.activeImpulseBonus = 2;
        break;
      }
      case "WALL": {
        const targets = this.getEligibleWallTargets(activePlayer).sort((a, b) => b.progress - a.progress);
        const chosen = targetPieceId ? targets.find((t2) => t2.id === targetPieceId) : targets[0];
        if (!chosen) return false;
        chosen.isWall = true;
        affectedPiece = chosen;
        break;
      }
      case "MIST_SHIELD": {
        const targets = this.getEligibleShieldTargets(activePlayer).sort((a, b) => b.progress - a.progress);
        const chosen = targetPieceId ? targets.find((t2) => t2.id === targetPieceId) : targets[0];
        if (!chosen) return false;
        chosen.shielded = true;
        affectedPiece = chosen;
        break;
      }
      case "SWAP": {
        const ownPiece = this.pickOwnSwapPiece(activePlayer);
        const enemyTargets = this.getEligibleSwapTargets(activePlayer);
        const chosenTarget = targetPieceId ? enemyTargets.find((t2) => t2.piece.id === targetPieceId) : enemyTargets[0];
        if (!ownPiece || !chosenTarget) return false;
        const ownPos = ownPiece.boardPosition;
        const enemyPos = chosenTarget.piece.boardPosition;
        const ownStart = COLOR_PATHS[activePlayer.color].startIndex;
        const enemyStart = COLOR_PATHS[chosenTarget.owner.color].startIndex;
        ownPiece.boardPosition = enemyPos;
        ownPiece.progress = Math.min(50, (enemyPos - ownStart + 52) % 52);
        ownPiece.isWall = false;
        chosenTarget.piece.boardPosition = ownPos;
        chosenTarget.piece.progress = Math.min(50, (ownPos - enemyStart + 52) % 52);
        chosenTarget.piece.isWall = false;
        affectedPiece = ownPiece;
        secondaryPiece = chosenTarget.piece;
        break;
      }
      case "YARD_MAGNET": {
        const basePiece = targetPieceId ? activePlayer.pieces.find((p) => p.id === targetPieceId && p.state === PieceState.BASE) : activePlayer.pieces.find((p) => p.state === PieceState.BASE);
        if (!basePiece) return false;
        const startIndex = COLOR_PATHS[activePlayer.color].startIndex;
        const steps = this.boardModel.getStepsForPieceMove(basePiece, 6);
        basePiece.state = PieceState.BOARD;
        basePiece.boardPosition = startIndex;
        basePiece.homeProgress = -1;
        basePiece.progress = 0;
        affectedPiece = basePiece;
        this.events.emit(GameEventType.PIECE_MOVED, {
          player: activePlayer,
          piece: basePiece,
          previousState: PieceState.BASE,
          diceValue: 0,
          steps,
          targetState: PieceState.BOARD,
          targetPosition: startIndex,
          targetHomeProgress: -1
        });
        break;
      }
      case "GUARDIAN_FURY": {
        activePlayer.furyArmed = true;
        break;
      }
    }
    this.events.emit(GameEventType.POWER_USED, {
      player: activePlayer,
      powerId,
      piece: affectedPiece,
      secondaryPiece,
      phase: this.state.phase
    });
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
    if (this.state.phase === TurnPhase.SELECTING_PIECE && this.state.lastDiceValue !== null) {
      const baseDice = this.state.lastDiceValue;
      const effectiveDice = baseDice + activePlayer.activeImpulseBonus;
      const validPieces = this.moveValidator.getValidMoves(
        activePlayer,
        effectiveDice,
        this.state.players,
        baseDice
      );
      this.state.validPieceIds = validPieces.map((p) => p.id);
      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: effectiveDice,
        baseDiceValue: baseDice,
        validPieces,
        validPieceIds: this.state.validPieceIds
      });
      if (activePlayer.type === "HUMAN" && validPieces.length === 1) {
        const myToken = this.turnToken;
        const solePiece = validPieces[0];
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase === TurnPhase.SELECTING_PIECE && this.getActivePlayer().id === activePlayer.id) {
            this.movePiece(solePiece.id);
          }
        }, Math.round(320 / this.speedMultiplier));
      }
    }
    return true;
  }
  debugGrantPowers() {
    const human = this.state.players.find((p) => p.type === "HUMAN" && !p.isWinner) || this.getActivePlayer();
    if (!human) return false;
    this.config.powersEnabled = true;
    human.usedPowerThisTurn = false;
    if (!human.powers || human.powers.length === 0) {
      human.powers = createInitialPowerSlots();
    } else {
      human.powers.forEach((slot) => {
        slot.charges = Math.max(1, slot.maxCharges);
      });
    }
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
    return true;
  }
  rerollGuardianDice() {
    const activePlayer = this.getActivePlayer();
    if (activePlayer.type !== "HUMAN" || activePlayer.guardianDiceCharges <= 0 || this.state.phase !== TurnPhase.SELECTING_PIECE) {
      return false;
    }
    if (this.botTimeout) {
      this.cancelGameTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    const myToken = this.turnToken;
    activePlayer.guardianDiceCharges--;
    const newValue = this.diceManager.roll();
    this.state.lastDiceValue = newValue;
    if (newValue >= 1 && newValue <= 6) {
      this.state.diceRolls[newValue - 1] = (this.state.diceRolls[newValue - 1] || 0) + 1;
    }
    this.state.phase = TurnPhase.ROLLING;
    const effective = newValue + activePlayer.activeImpulseBonus;
    const validPieces = this.moveValidator.getValidMoves(
      activePlayer,
      effective,
      this.state.players,
      newValue
    );
    this.state.validPieceIds = validPieces.map((p) => p.id);
    this.events.emit(GameEventType.DICE_ROLLED, {
      player: activePlayer,
      value: newValue,
      consecutiveSixes: this.state.consecutiveSixes
    });
    const rollSettleMs = getDiceRollDurationMs(this.getEffectiveSpeedMultiplier());
    this.botTimeout = this.scheduleGameTimeout(() => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      this.state.phase = TurnPhase.SELECTING_PIECE;
      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: effective,
        baseDiceValue: newValue,
        validPieces,
        validPieceIds: this.state.validPieceIds
      });
      if (validPieces.length === 0) {
        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: effective
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
            this.endTurn(false);
          }
        }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
      } else if (validPieces.length === 1 && (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))) {
        const solePiece = validPieces[0];
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase === TurnPhase.SELECTING_PIECE && this.getActivePlayer().id === activePlayer.id) {
            this.movePiece(solePiece.id);
          }
        }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
      }
    }, rollSettleMs);
    return true;
  }
  nudgeGuardianDice(delta) {
    const activePlayer = this.getActivePlayer();
    if (activePlayer.type !== "HUMAN" || activePlayer.guardianDiceCharges <= 0 || this.state.phase !== TurnPhase.SELECTING_PIECE || this.state.lastDiceValue === null) {
      return false;
    }
    const newVal = Math.max(1, Math.min(6, this.state.lastDiceValue + delta));
    if (newVal === this.state.lastDiceValue) return false;
    if (this.botTimeout) {
      this.cancelGameTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    const myToken = this.turnToken;
    activePlayer.guardianDiceCharges--;
    this.state.lastDiceValue = newVal;
    this.state.phase = TurnPhase.ROLLING;
    const effective = newVal + activePlayer.activeImpulseBonus;
    const validPieces = this.moveValidator.getValidMoves(
      activePlayer,
      effective,
      this.state.players,
      newVal
    );
    this.state.validPieceIds = validPieces.map((p) => p.id);
    this.events.emit(GameEventType.DICE_ROLLED, {
      player: activePlayer,
      value: newVal,
      consecutiveSixes: this.state.consecutiveSixes
    });
    const rollSettleMs = getDiceRollDurationMs(this.getEffectiveSpeedMultiplier());
    this.botTimeout = this.scheduleGameTimeout(() => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      this.state.phase = TurnPhase.SELECTING_PIECE;
      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: effective,
        baseDiceValue: newVal,
        validPieces,
        validPieceIds: this.state.validPieceIds
      });
      if (validPieces.length === 0) {
        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: effective
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
            this.endTurn(false);
          }
        }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
      } else if (validPieces.length === 1 && (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))) {
        const solePiece = validPieces[0];
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase === TurnPhase.SELECTING_PIECE && this.getActivePlayer().id === activePlayer.id) {
            this.movePiece(solePiece.id);
          }
        }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
      }
    }, rollSettleMs);
    return true;
  }
  destroy() {
    this.flushElapsedMs();
    this.activePlayStartedAt = null;
    this.turnToken++;
    this.clearTurnTimer();
    [...this.scheduledGameTimeouts].forEach((task) => this.cancelGameTimeout(task));
    this.paused = false;
    this.pendingPostFatalityAction = null;
    this.fatalityDirector.destroy();
    this.events.clear();
  }
}
class BoardScene extends phaser_esm.Scene {
  constructor() {
    super({ key: "BoardScene" });
    __publicField(this, "engine");
    __publicField(this, "boardLayer");
    __publicField(this, "decalsLayer");
    __publicField(this, "effectsLayer");
    __publicField(this, "piecesLayer");
    __publicField(this, "fatalityVignetteLayer");
    __publicField(this, "fatalityStageLayer");
    __publicField(this, "staticBoardRT");
    __publicField(this, "pieceVisuals", /* @__PURE__ */ new Map());
    __publicField(this, "terrainMarkerVisuals", /* @__PURE__ */ new Map());
    __publicField(this, "previewDots", []);
    __publicField(this, "reachableMarkers", []);
    __publicField(this, "boardSize", 720);
    __publicField(this, "cellSize", 48);
    __publicField(this, "baseCameraZoom", 1);
    __publicField(this, "courtyardGlowGraphics", /* @__PURE__ */ new Map());
    __publicField(this, "activeGlowTween");
    __publicField(this, "activeCourtyardColor");
    __publicField(this, "activeCourtyardRolling", false);
    __publicField(this, "centerCrownGroup");
    __publicField(this, "centerSanctumPulse");
    // Active Fatality tracking for clean skip/cancel restoration
    __publicField(this, "fatalityVignette", null);
    __publicField(this, "fatalityNodes", []);
    __publicField(this, "fatalityTimers", []);
    __publicField(this, "fatalityDecals", []);
    __publicField(this, "activeFatalityAttackerId");
    __publicField(this, "activeFatalityOriginalStyle");
    __publicField(this, "activeFatalityVictimId");
    __publicField(this, "activeFatalityJubileeIds", []);
    __publicField(this, "activeFatalityImpactCoord", null);
    __publicField(this, "climaxVisualPlayed", false);
    __publicField(this, "victoryCeremonyTimer");
    __publicField(this, "onAmbiguousPieceTap");
  }
  init(data) {
    this.engine = data.engine;
    this.onAmbiguousPieceTap = data.onAmbiguousPieceTap;
    this.boardSize = this.engine.getBoardModel().size;
    this.cellSize = this.boardSize / 15;
  }
  preload() {
    const usedGuardianIds = [...new Set(this.engine.getState().players.map((player) => normalizeGuardianId(player.pieceStyle)))];
    usedGuardianIds.forEach((gid) => {
      const manifest = GUARDIANS_MANIFEST[gid];
      const baseAtlasKey = getAtlasTextureKey(gid);
      if (!this.textures.exists(baseAtlasKey)) {
        this.load.atlas(baseAtlasKey, manifest.assets.baseAtlas, getAtlasJsonPath(manifest.assets.baseAtlas));
      }
    });
    this.load.on(phaser_esm.Loader.Events.PROGRESS, (progress) => this.updateArenaLoading(progress));
    if (usedGuardianIds.includes("solar-phoenix") && !this.textures.exists(PHOENIX_NOBASE_TEXTURE_KEY)) {
      this.load.spritesheet(PHOENIX_NOBASE_TEXTURE_KEY, PHOENIX_NOBASE_STRIP_PATH, {
        frameWidth: PHOENIX_NOBASE_FRAME_WIDTH,
        frameHeight: PHOENIX_NOBASE_FRAME_HEIGHT
      });
    }
  }
  create() {
    this.boardLayer = this.add.container(0, 0).setDepth(0);
    this.decalsLayer = this.add.container(0, 0).setDepth(5);
    this.effectsLayer = this.add.container(0, 0).setDepth(10);
    this.piecesLayer = this.add.container(0, 0).setDepth(20);
    this.fatalityVignetteLayer = this.add.container(0, 0).setDepth(40);
    this.fatalityStageLayer = this.add.container(0, 0).setDepth(50);
    this.ensureProceduralTextures();
    const staticBoardContainer = this.add.container(0, 0);
    this.drawBoardBackground(staticBoardContainer);
    this.drawBases(staticBoardContainer, this.boardLayer);
    this.drawMainPathCells(staticBoardContainer);
    this.drawHomeColumns(staticBoardContainer);
    this.drawCenterVictoryTriangle(staticBoardContainer, this.boardLayer);
    this.createGuardianArenaAmbience(staticBoardContainer, this.boardLayer);
    const rtPad = 20;
    const rtSpan = this.boardSize + rtPad * 2;
    const staticRt = this.add.renderTexture(this.boardSize / 2, this.boardSize / 2, rtSpan, rtSpan);
    staticRt.draw(staticBoardContainer, rtPad, rtPad);
    staticRt.render();
    this.boardLayer.addAt(staticRt, 0);
    this.staticBoardRT = staticRt;
    staticBoardContainer.destroy(true);
    this.syncPowerTerrainMarkers();
    this.registerGuardianAnimations();
    this.createPieces();
    this.updateAllPiecePositions();
    this.setupEngineEventListeners();
    this.updateArenaLoading(1, true);
    const initialActive = this.engine.getActivePlayer();
    if (initialActive) {
      this.updateActiveCourtyardGlow(initialActive.color, false);
    }
    this.scale.on("resize", this.handleResize, this);
    this.input.on("pointerdown", this.handleBoardPointerDown, this);
    this.events.once(phaser_esm.Scenes.Events.SHUTDOWN, this.handleSceneShutdown, this);
    this.handleResize();
  }
  handleSceneShutdown() {
    this.scale.off("resize", this.handleResize, this);
    this.input.off("pointerdown", this.handleBoardPointerDown, this);
    if (this.staticBoardRT) {
      this.staticBoardRT.destroy();
      this.staticBoardRT = void 0;
    }
  }
  getSeatPalette(color) {
    var _a;
    const player = (_a = this.engine) == null ? void 0 : _a.getState().players.find((p) => p.color === color);
    const styleId = normalizePieceStyleId((player == null ? void 0 : player.pieceStyle) || DEFAULT_BOT_STYLES[color]);
    return getGuardianHomePalette(styleId);
  }
  handleResize() {
    var _a;
    const cam = this.cameras.main;
    if (!cam) return;
    const width = this.scale.width;
    const height = this.scale.height;
    const isMobileViewport = width < 700;
    const frameSpan = this.boardSize + (isMobileViewport ? 14 : 30);
    const availW = Math.max(200, width - 2);
    const availH = Math.max(200, height - 2);
    const scale = Math.min(availW / frameSpan, availH / frameSpan);
    this.baseCameraZoom = scale;
    if (!((_a = this.engine) == null ? void 0 : _a.isInputBlocked())) {
      cam.setZoom(scale);
      cam.centerOn(this.boardSize / 2, this.boardSize / 2);
    }
    this.pieceVisuals.forEach((visual) => {
      this.syncPieceHitArea(visual.container, visual.restScale);
    });
  }
  syncPieceHitArea(container, scale) {
    var _a;
    const safeZoom = Math.max(0.25, this.baseCameraZoom * Math.max(0.35, scale));
    const minBoardPx = Math.round(44 / safeZoom);
    const hitW = Math.min(84, Math.max(52, minBoardPx));
    const hitH = Math.min(92, Math.max(58, minBoardPx));
    container.setSize(hitW, hitH);
    const hitArea = (_a = container.input) == null ? void 0 : _a.hitArea;
    if (hitArea && typeof hitArea.setTo === "function") {
      hitArea.setTo(0, 0, hitW, hitH);
    }
  }
  /**
   * Authoritative tap resolver: checks ONLY validPieceIds near the tapped world coordinate
   * so neighboring/higher bot or non-movable pieces can never swallow a player's tap.
   */
  handleBoardPointerDown(pointer) {
    if (this.engine.isInputBlocked()) return;
    const state = this.engine.getState();
    if (!state.validPieceIds || state.validPieceIds.length === 0) return;
    const activePlayer = this.engine.getActivePlayer();
    if (!activePlayer || activePlayer.type !== "HUMAN") return;
    const cam = this.cameras.main;
    if (!cam) return;
    const wp = cam.getWorldPoint(pointer.x, pointer.y);
    const safeZoom = Math.max(0.28, this.baseCameraZoom || 0.5);
    const maxRadius = Math.max(42, 32 / safeZoom);
    const maxRadiusSq = maxRadius * maxRadius;
    let closestPiece = null;
    let closestDistSq = maxRadiusSq;
    for (const player of state.players) {
      for (const piece of player.pieces) {
        if (!state.validPieceIds.includes(piece.id)) continue;
        const visual = this.pieceVisuals.get(piece.id);
        if (!visual) continue;
        const cx = visual.container.x;
        const cy = visual.container.y - (piece.state === PieceState.BASE ? 4 : 10) * visual.container.scaleY;
        const dx = wp.x - cx;
        const dy = wp.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq <= closestDistSq) {
          closestDistSq = distSq;
          closestPiece = piece;
        }
      }
    }
    if (closestPiece) {
      this.handlePieceClick(closestPiece);
    }
  }
  /**
   * Generates supersampled Canvas2D textures for Exotic Realms obsidian bed, themed guardian courtyards, and center vortex
   */
  ensureProceduralTextures() {
    this.createAstralBedTexture();
    this.createCenterVortexTexture();
    this.createPieceOverlayTextures();
    const usedGuardianIds = [...new Set(this.engine.getState().players.map((p) => normalizeGuardianId(p.pieceStyle)))];
    usedGuardianIds.forEach((gid) => this.createRealmCourtyardTextureForGuardian(gid));
  }
  createPieceOverlayTextures() {
    if (!this.textures.exists("ludo-piece-shadow")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0, 1);
      g.fillEllipse(24, 9, 44, 14);
      g.generateTexture("ludo-piece-shadow", 48, 18);
      g.destroy();
    }
    if (!this.textures.exists("ludo-badge-bg")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(463138, 0.96);
      g.fillRoundedRect(1, 1, 44, 16, 8);
      g.lineStyle(1.4, 16639626, 0.92);
      g.strokeRoundedRect(1, 1, 44, 16, 8);
      g.generateTexture("ludo-badge-bg", 46, 18);
      g.destroy();
    }
    if (!this.textures.exists("ludo-piece-shield")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(15381256, 1);
      g.fillRoundedRect(2, 2, 11, 12, 3);
      g.lineStyle(1.2, 792363, 0.95);
      g.strokeRoundedRect(2, 2, 11, 12, 3);
      g.generateTexture("ludo-piece-shield", 15, 16);
      g.destroy();
    }
    if (!this.textures.exists("ludo-center-crown")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      const ox = 22;
      const oy = 22;
      g.fillStyle(264468, 0.72);
      g.fillCircle(ox, oy + 2, 19.5);
      g.lineStyle(1.2, 13938487, 0.62);
      g.strokeCircle(ox, oy, 19);
      const crownBack = [
        new phaser_esm.Math.Vector2(ox - 12.5, oy + 8.2),
        new phaser_esm.Math.Vector2(ox - 14.5, oy - 5.2),
        new phaser_esm.Math.Vector2(ox - 6.2, oy + 0.2),
        new phaser_esm.Math.Vector2(ox, oy - 11.5),
        new phaser_esm.Math.Vector2(ox + 6.2, oy + 0.2),
        new phaser_esm.Math.Vector2(ox + 14.5, oy - 5.2),
        new phaser_esm.Math.Vector2(ox + 12.5, oy + 8.2)
      ];
      g.fillStyle(9584654, 1);
      g.fillPoints(crownBack, true);
      const crownFront = [
        new phaser_esm.Math.Vector2(ox - 11.2, oy + 7.2),
        new phaser_esm.Math.Vector2(ox - 12.8, oy - 4.4),
        new phaser_esm.Math.Vector2(ox - 5.5, oy + 1.2),
        new phaser_esm.Math.Vector2(ox, oy - 9.8),
        new phaser_esm.Math.Vector2(ox + 5.5, oy + 1.2),
        new phaser_esm.Math.Vector2(ox + 12.8, oy - 4.4),
        new phaser_esm.Math.Vector2(ox + 11.2, oy + 7.2)
      ];
      g.fillStyle(16638023, 1);
      g.fillPoints(crownFront, true);
      g.lineStyle(1.4, 7421714, 1);
      g.strokePoints(crownFront, true);
      g.fillStyle(14251782, 1);
      g.fillRoundedRect(ox - 11.2, oy + 4.4, 22.4, 4.2, 2);
      g.fillStyle(16710083, 1);
      g.fillCircle(ox, oy + 6.5, 1.4);
      g.fillStyle(3718648, 1);
      g.fillCircle(ox, oy - 9.8, 2.2);
      g.fillStyle(16007006, 1);
      g.fillCircle(ox - 12.8, oy - 4.4, 1.8);
      g.fillCircle(ox + 12.8, oy - 4.4, 1.8);
      g.generateTexture("ludo-center-crown", 44, 44);
      g.destroy();
    }
    this.engine.getState().players.forEach((player) => {
      const seatPal = this.getSeatPalette(player.color);
      const gid = normalizeGuardianId(player.pieceStyle);
      const needsContrastLift = gid === "shadow-oni" || gid === "astral-golem" || gid === "chrono-scarab" || gid === "void-leviathan";
      const key = `ludo-team-base-${player.color}`;
      if (this.textures.exists(key)) this.textures.remove(key);
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(132631, needsContrastLift ? 0.72 : 0.56);
      g.fillEllipse(28, 13, 48, 19);
      g.fillStyle(seatPal.primaryHex, needsContrastLift ? 0.36 : 0.24);
      g.fillEllipse(28, 12, 42, 15);
      g.lineStyle(3.2, seatPal.accentHex, 1);
      g.strokeEllipse(28, 12, 44, 16);
      g.lineStyle(1.3, seatPal.lightHex, 0.85);
      g.strokeEllipse(28, 12, 49, 20);
      g.generateTexture(key, 56, 26);
      g.destroy();
    });
    if (!this.textures.exists("ludo-fx-spark")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(16777215, 0.35);
      g.fillCircle(8, 8, 7.5);
      g.fillStyle(16777215, 0.95);
      g.fillCircle(8, 8, 4.5);
      g.generateTexture("ludo-fx-spark", 16, 16);
      g.destroy();
    }
    if (!this.textures.exists("ludo-fx-ring")) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.lineStyle(3.2, 16777215, 0.95);
      g.strokeCircle(24, 24, 20);
      g.generateTexture("ludo-fx-ring", 48, 48);
      g.destroy();
    }
  }
  createAstralBedTexture() {
    const key = "ludo-astral-bed";
    if (this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, this.boardSize, this.boardSize);
    if (!tex) return;
    const ctx = tex.getContext();
    const baseGrad = ctx.createRadialGradient(
      this.boardSize * 0.5,
      this.boardSize * 0.5,
      this.boardSize * 0.06,
      this.boardSize * 0.5,
      this.boardSize * 0.5,
      this.boardSize * 0.78
    );
    baseGrad.addColorStop(0, "#162338");
    baseGrad.addColorStop(0.55, "#0e1728");
    baseGrad.addColorStop(1, "#080e1a");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, this.boardSize, this.boardSize);
    for (let y = 0; y < this.boardSize; y += 5) {
      const alpha = y * 17 % 10 / 320;
      ctx.fillStyle = y % 10 === 0 ? `rgba(212, 175, 55, ${alpha})` : `rgba(2, 6, 14, ${alpha * 2.2})`;
      ctx.fillRect(0, y, this.boardSize, 1.5);
    }
    tex.refresh();
  }
  createCenterVortexTexture() {
    const key = "ludo-center-vortex";
    if (this.textures.exists(key)) return;
    const size = 160;
    const cx = size / 2;
    const cy = size / 2;
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
    grad.addColorStop(0, "#1e3a5f");
    grad.addColorStop(0.38, "#0c203a");
    grad.addColorStop(0.76, "#071223");
    grad.addColorStop(1, "rgba(6, 12, 24, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(253, 230, 138, 0.56)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      const major = i % 3 === 0;
      const r0 = major ? size * 0.35 : size * 0.385;
      const r1 = size * 0.42;
      ctx.strokeStyle = major ? "rgba(253, 230, 138, 0.78)" : "rgba(212, 175, 55, 0.38)";
      ctx.lineWidth = major ? 2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(212, 175, 55, 0.28)";
    ctx.lineWidth = 1.2;
    for (let rot = 0; rot < 2; rot++) {
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const ang = k * Math.PI / 2 + rot * Math.PI / 4;
        const r = size * 0.31;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
    tex.refresh();
  }
  createRealmCourtyardTextureForGuardian(gid) {
    const key = `ludo-courtyard-${gid}`;
    if (this.textures.exists(key)) return;
    const size = Math.round(this.cellSize * 6);
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const cx = size * 0.5;
    const cy = size * 0.5;
    if (gid === "solar-phoenix") {
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.72);
      bg.addColorStop(0, "#3a160c");
      bg.addColorStop(0.55, "#1d0d0a");
      bg.addColorStop(1, "#0e0707");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = "rgba(217, 119, 6, 0.1)";
      ctx.lineWidth = 1.2;
      for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(251, 146, 60, 0.18)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(180, 83, 9, 0.16)";
      ctx.beginPath();
      for (let p = 0; p < 16; p++) {
        const ang = p * Math.PI / 8 - Math.PI / 2;
        const r = p % 2 === 0 ? size * 0.18 : size * 0.095;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.24)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const bx = rx * size;
        const by = ry * size;
        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
        glow.addColorStop(0, "rgba(254, 240, 138, 0.72)");
        glow.addColorStop(0.42, "rgba(234, 88, 12, 0.34)");
        glow.addColorStop(1, "rgba(234, 88, 12, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(180, 130, 50, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (gid === "venomous-wyrm") {
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.72);
      bg.addColorStop(0, "#1e4a34");
      bg.addColorStop(0.55, "#122f21");
      bg.addColorStop(1, "#091912");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = "rgba(74, 222, 128, 0.11)";
      ctx.lineWidth = 1.2;
      for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(134, 239, 172, 0.24)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(52, 211, 153, 0.1)";
      ctx.beginPath();
      ctx.moveTo(cx, cy - size * 0.14);
      ctx.lineTo(cx + size * 0.14, cy);
      ctx.lineTo(cx, cy + size * 0.14);
      ctx.lineTo(cx - size * 0.14, cy);
      ctx.closePath();
      ctx.fill();
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const lx = rx * size;
        const ly = ry * size;
        const lotusGlow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 20);
        lotusGlow.addColorStop(0, "rgba(187, 247, 208, 0.78)");
        lotusGlow.addColorStop(0.45, "rgba(52, 211, 153, 0.3)");
        lotusGlow.addColorStop(1, "rgba(16, 185, 129, 0)");
        ctx.fillStyle = lotusGlow;
        ctx.beginPath();
        ctx.arc(lx, ly, 20, 0, Math.PI * 2);
        ctx.fill();
        for (let p = 0; p < 6; p++) {
          const ang = p * Math.PI / 3;
          ctx.fillStyle = "rgba(167, 243, 208, 0.56)";
          ctx.beginPath();
          ctx.ellipse(
            lx + Math.cos(ang) * 5.2,
            ly + Math.sin(ang) * 5.2,
            5.5,
            2.6,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      });
    } else if (gid === "void-leviathan") {
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, "#144468");
      bg.addColorStop(0.5, "#0b2640");
      bg.addColorStop(1, "#061423");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      for (let arm = 0; arm < 3; arm++) {
        const base = arm * Math.PI * 2 / 3;
        ctx.strokeStyle = "rgba(56, 189, 248, 0.36)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let t2 = 0; t2 <= 22; t2++) {
          const p = t2 / 22;
          const r = 6 + p * (size * 0.24);
          const ang = base + p * Math.PI * 1.6;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (t2 === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(103, 232, 249, 0.28)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]].forEach(([rx, ry]) => {
        const wx = rx * size;
        const wy = ry * size;
        const mist = ctx.createRadialGradient(wx, wy, 1, wx, wy, 16);
        mist.addColorStop(0, "rgba(165, 243, 252, 0.58)");
        mist.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = mist;
        ctx.beginPath();
        ctx.arc(wx, wy, 16, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (gid === "chrono-scarab") {
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, "#362712");
      bg.addColorStop(0.55, "#1f160a");
      bg.addColorStop(1, "#0f0a06");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      const drawGear = (gx, gy, r, teeth, strokeCol, fillCol) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const ang = i * Math.PI / teeth;
          const rad = i % 2 === 0 ? r + 4 : r - 1.5;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };
      drawGear(cx, cy, size * 0.24, 16, "rgba(217, 166, 62, 0.44)", "rgba(120, 82, 24, 0.24)");
      drawGear(size * 0.13, size * 0.13, 16, 10, "rgba(217, 166, 62, 0.44)", "rgba(92, 60, 16, 0.28)");
      drawGear(size * 0.87, size * 0.13, 16, 10, "rgba(217, 166, 62, 0.44)", "rgba(92, 60, 16, 0.28)");
      drawGear(size * 0.13, size * 0.87, 16, 10, "rgba(217, 166, 62, 0.44)", "rgba(92, 60, 16, 0.28)");
      drawGear(size * 0.87, size * 0.87, 16, 10, "rgba(217, 166, 62, 0.44)", "rgba(92, 60, 16, 0.28)");
      ctx.strokeStyle = "rgba(217, 166, 62, 0.34)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(99, 179, 237, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.31, 0, Math.PI * 2);
      ctx.stroke();
    } else if (gid === "shadow-oni") {
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, "#2a1945");
      bg.addColorStop(0.55, "#170f28");
      bg.addColorStop(1, "#0b0715");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = "rgba(168, 85, 247, 0.08)";
      ctx.lineWidth = 1.2;
      for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(168, 85, 247, 0.28)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.33, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.23, 0, Math.PI * 2);
      ctx.stroke();
      for (let rot = 0; rot < 2; rot++) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = k * Math.PI / 2 + rot * Math.PI / 4;
          const r = size * 0.29;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = rot === 0 ? "rgba(192, 132, 252, 0.22)" : "rgba(74, 222, 128, 0.14)";
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const sx = rx * size;
        const sy = ry * size;
        const glow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 16);
        glow.addColorStop(0, "rgba(216, 180, 254, 0.56)");
        glow.addColorStop(0.5, "rgba(126, 34, 206, 0.26)");
        glow.addColorStop(1, "rgba(126, 34, 206, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 16, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.72);
      bg.addColorStop(0, "#281b46");
      bg.addColorStop(0.55, "#17112b");
      bg.addColorStop(1, "#0a0716");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = "rgba(192, 132, 252, 0.3)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(216, 180, 254, 0.16)";
      ctx.lineWidth = 1.2;
      for (let rot = 0; rot < 2; rot++) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = k * Math.PI / 2 + rot * Math.PI / 4;
          const px = cx + Math.cos(ang) * size * 0.29;
          const py = cy + Math.sin(ang) * size * 0.29;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].forEach(([rx, ry]) => {
        const kx = rx * size;
        const ky = ry * size;
        const glow = ctx.createRadialGradient(kx, ky, 1, kx, ky, 18);
        glow.addColorStop(0, "rgba(233, 213, 255, 0.72)");
        glow.addColorStop(0.5, "rgba(147, 51, 234, 0.32)");
        glow.addColorStop(1, "rgba(147, 51, 234, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(kx, ky, 18, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    tex.refresh();
  }
  registerGuardianAnimations() {
    const baseStates = ["idle", "offArena", "moveTile", "victoryCenter", "allyJubilee"];
    const usedGuardianIds = [...new Set(this.engine.getState().players.map((player) => normalizeGuardianId(player.pieceStyle)))];
    usedGuardianIds.forEach((gid) => {
      const manifest = GUARDIANS_MANIFEST[gid];
      const baseAtlasKey = getAtlasTextureKey(gid);
      if (this.textures.exists(baseAtlasKey)) {
        const tex = this.textures.get(baseAtlasKey);
        baseStates.forEach((state) => {
          const animSpec = manifest.animations[state];
          if (this.anims.exists(animSpec.key)) return;
          const frames = Array.from({ length: animSpec.frames }, (_, i) => `${state}_${i}`).filter((frameName) => tex.has(frameName)).map((frameName) => ({ key: baseAtlasKey, frame: frameName }));
          if (frames.length === 0) return;
          this.anims.create({
            key: animSpec.key,
            frames,
            frameRate: Math.max(4, Math.round(frames.length * 1e3 / Math.max(240, animSpec.durationMs))),
            repeat: animSpec.loop ? -1 : 0
          });
        });
      }
    });
  }
  updateArenaLoading(progress, complete = false) {
    const overlay = document.getElementById("arena-loading");
    if (!overlay) return;
    const bar = overlay.querySelector(".arena-loading-bar-fill");
    const value = Math.round(Math.max(0, Math.min(1, progress)) * 100);
    overlay.setAttribute("aria-valuenow", String(value));
    if (bar) bar.style.transform = `scaleX(${value / 100})`;
    if (complete) {
      overlay.classList.add("is-complete");
      window.setTimeout(() => overlay.remove(), 180);
    }
  }
  /**
   * Returns the uniform visible character height (in px) for a given piece state.
   */
  getTargetHeightForState(gid, state) {
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    if (!window.matchMedia("(max-width: 699px)").matches) {
      if (state === PieceState.BASE) return metrics.yardHeightPx;
      if (state === PieceState.FINISHED) return Math.round(metrics.centerHeightPx * 0.72);
      return metrics.targetHeightPx;
    }
    const area = state === PieceState.BASE ? "yard" : state === PieceState.FINISHED ? "center" : "track";
    return getMobilePieceTargetHeightPx(gid, area, this.cellSize);
  }
  /**
   * Normalizes a guardian sprite to its visible alpha bounding box height and
   * anchors its feet firmly onto (originX, footOriginY) so frames never shrink or jump.
   */
  applyNormalizedSpriteSize(visual, animState, targetHeightPx) {
    const gid = normalizeGuardianId(visual.styleId);
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    const strip = metrics.strips[animState] || metrics.strips.idle;
    const maxWidthRatio = animState === "fatality" ? 2.15 : animState === "offArena" ? 1.22 : 1.9;
    const norm = computeNormalizedSpriteSize(strip, targetHeightPx, maxWidthRatio);
    visual.pawnSprite.setOrigin(metrics.originX, norm.originY);
    visual.pawnSprite.setDisplaySize(norm.displayWidth, norm.displayHeight);
    visual.pawnSprite.setFlipX(visual.facingFlipX);
    const footY = animState === "offArena" ? 26 : animState === "victoryCenter" ? 8 : 10;
    visual.pawnSprite.y = footY;
    visual.shadow.y = footY - 2;
  }
  getRestingAnimationState(pieceId) {
    const piece = this.engine.getState().players.flatMap((p) => p.pieces).find((p) => p.id === pieceId);
    if (!piece) return "idle";
    if (piece.state === PieceState.BASE) return "offArena";
    if (piece.state === PieceState.FINISHED) return "victoryCenter";
    return "idle";
  }
  getCoherentStaticFrame(gid, animState) {
    const atlasKey = getAtlasTextureKey(gid);
    const tex = this.textures.exists(atlasKey) ? this.textures.get(atlasKey) : null;
    const hasFrame = (name) => Boolean(tex && tex.has(name));
    if (animState === "offArena") {
      if (hasFrame("offArena_3")) return "offArena_3";
      if (hasFrame("offArena_2")) return "offArena_2";
      return "idle_0";
    }
    if (animState === "victoryCenter") {
      if (hasFrame("victoryCenter_3")) return "victoryCenter_3";
      if (hasFrame("victoryCenter_2")) return "victoryCenter_2";
      if (hasFrame("victoryCenter_1")) return "victoryCenter_1";
      return "idle_0";
    }
    if (animState === "allyJubilee") {
      if (hasFrame("allyJubilee_2")) return "allyJubilee_2";
      if (hasFrame("allyJubilee_1")) return "allyJubilee_1";
      return "idle_0";
    }
    return "idle_0";
  }
  updateFacing(visual, currentX, targetX) {
    const gid = normalizeGuardianId(visual.styleId);
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    visual.facingFlipX = resolveFlipXForTarget(
      metrics.defaultFacing,
      currentX,
      targetX,
      visual.facingFlipX,
      2
    );
    visual.pawnSprite.setFlipX(visual.facingFlipX);
  }
  faceTarget(attackerVisual, targetX) {
    const gid = normalizeGuardianId(attackerVisual.styleId);
    const metrics = GUARDIAN_SPRITE_METRICS[gid];
    attackerVisual.facingFlipX = resolveFlipXForTarget(
      metrics.defaultFacing,
      attackerVisual.container.x,
      targetX,
      attackerVisual.facingFlipX,
      1
    );
    attackerVisual.pawnSprite.setFlipX(attackerVisual.facingFlipX);
  }
  reparentToLayer(obj, layer) {
    if (obj.parentContainer === layer) {
      layer.bringToTop(obj);
      return;
    }
    if (obj.parentContainer) {
      obj.parentContainer.remove(obj, false);
    }
    layer.add(obj);
    layer.bringToTop(obj);
  }
  stopLivingIdleAnimation(visual) {
    if (visual.livingTween) {
      visual.livingTween.stop();
      visual.livingTween.remove();
      visual.livingTween = void 0;
    }
    visual.pawnBody.setScale(1, 1);
    visual.pawnBody.setAngle(0);
    visual.pawnBody.y = 0;
  }
  startLivingIdleAnimation(visual, animState) {
    this.stopLivingIdleAnimation(visual);
    const gid = normalizeGuardianId(visual.styleId);
    const isFloating = gid === "solar-phoenix" || gid === "astral-golem";
    const isAquatic = gid === "void-leviathan";
    const isYard = animState === "offArena";
    const liftY = isYard ? isFloating ? -3.2 : -1.4 : isFloating ? -4.8 : -2.2;
    const breathDuration = (isYard ? 1150 : 860) + visual.pieceIndex % 4 * 110;
    const phaseDelay = visual.pieceIndex * 190 % 720;
    visual.livingTween = this.tweens.add({
      targets: visual.pawnBody,
      y: liftY,
      scaleX: isYard ? 1.022 : 1.032,
      scaleY: isYard ? 0.982 : 0.974,
      angle: isFloating ? 1.8 : isAquatic ? 1.4 : 0.9,
      yoyo: true,
      repeat: -1,
      delay: phaseDelay,
      duration: breathDuration,
      ease: "Sine.easeInOut"
    });
    const baseShadowScale = isYard ? 1.12 : 1.04;
    visual.shadow.setScale(baseShadowScale, baseShadowScale).setAlpha(isYard ? 0.44 : 0.4);
  }
  setPieceAnimationState(visual, animState, targetHeightPx, forceRestart = false, options) {
    var _a, _b, _c, _d;
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];
    const animSpec = manifest.animations[animState];
    const baseAtlas = getAtlasTextureKey(gid);
    const resolvedHeight = targetHeightPx ?? GUARDIAN_SPRITE_METRICS[gid].targetHeightPx;
    const isYard = animState === "offArena";
    const isCenter = animState === "victoryCenter";
    const teamBaseVisible = !isYard && !isCenter;
    visual.teamBase.setVisible(teamBaseVisible).setAlpha(teamBaseVisible ? 0.92 : 0);
    visual.glowRing.setScale(isYard ? 1.24 : 1.06);
    const isRestingLoop = (animState === "idle" || animState === "offArena" || animState === "victoryCenter") && !(options == null ? void 0 : options.durationOverrideMs) && (options == null ? void 0 : options.loopOverride) === void 0;
    if (isRestingLoop) {
      if (!forceRestart && visual.activeAnimState === animState && ((_a = visual.livingTween) == null ? void 0 : _a.isPlaying())) {
        if (visual.activeTargetHeight !== resolvedHeight) {
          visual.activeTargetHeight = resolvedHeight;
          this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
        }
        return;
      }
      visual.activeAnimState = animState;
      visual.activeTargetHeight = resolvedHeight;
      if (this.anims.exists(animSpec.key) && this.textures.exists(baseAtlas)) {
        const startFrameIdx = visual.pieceIndex % Math.max(1, animSpec.frames);
        const startFrameName = `${animState}_${startFrameIdx}`;
        if (this.textures.get(baseAtlas).has(startFrameName)) {
          visual.pawnSprite.setTexture(baseAtlas, startFrameName);
        }
        this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
        const isCompact = window.matchMedia("(max-width: 699px)").matches;
        const baseFps = isYard ? isCompact ? 2.6 : 3.2 : isCenter ? 4.4 : isCompact ? 3.8 : 4.5;
        visual.pawnSprite.play({
          key: animSpec.key,
          frameRate: baseFps,
          startFrame: startFrameIdx,
          repeat: -1
        });
      } else if (this.textures.exists(baseAtlas)) {
        (_b = visual.pawnSprite.anims) == null ? void 0 : _b.stop();
        visual.pawnSprite.setTexture(baseAtlas, this.getCoherentStaticFrame(gid, animState));
        this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
      }
      this.startLivingIdleAnimation(visual, animState);
      return;
    }
    this.stopLivingIdleAnimation(visual);
    if (!forceRestart && visual.activeAnimState === animState && ((_c = visual.pawnSprite.anims) == null ? void 0 : _c.isPlaying)) {
      if (visual.activeTargetHeight !== resolvedHeight) {
        visual.activeTargetHeight = resolvedHeight;
        this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
      }
      return;
    }
    visual.activeAnimState = animState;
    visual.activeTargetHeight = resolvedHeight;
    const stripDuration = Math.max(
      240,
      (options == null ? void 0 : options.durationOverrideMs) ?? animSpec.durationMs
    );
    const repeatCount = (options == null ? void 0 : options.loopOverride) !== void 0 ? options.loopOverride : animState === "moveTile" ? -1 : 0;
    if (this.anims.exists(animSpec.key) && this.textures.exists(baseAtlas)) {
      const firstFrame = `${animState}_0`;
      if (this.textures.get(baseAtlas).has(firstFrame)) {
        visual.pawnSprite.setTexture(baseAtlas, firstFrame);
      }
      this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
      const frameRate = Math.max(
        4,
        animSpec.frames * 1e3 / stripDuration
      );
      visual.pawnSprite.play({
        key: animSpec.key,
        frameRate,
        repeat: repeatCount
      });
    } else if (this.textures.exists(baseAtlas)) {
      (_d = visual.pawnSprite.anims) == null ? void 0 : _d.stop();
      visual.pawnSprite.setTexture(baseAtlas, this.getCoherentStaticFrame(gid, animState));
      this.applyNormalizedSpriteSize(visual, animState, resolvedHeight);
    }
  }
  /**
   * Exotic Realms carved antique bronze-gold outer frame with engraved runic border & diamond amethyst clasps
   */
  drawBoardBackground(targetLayer) {
    const g = this.add.graphics();
    const pad = 13;
    g.fillStyle(2037517, 1);
    g.fillRoundedRect(-pad - 2, -pad - 2, this.boardSize + (pad + 2) * 2, this.boardSize + (pad + 2) * 2, 14);
    g.fillStyle(7230244, 1);
    g.fillRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 12);
    g.lineStyle(2.2, 13938487, 0.94);
    g.strokeRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 12);
    g.fillStyle(2629395, 1);
    g.fillRoundedRect(-pad + 3.5, -pad + 3.5, this.boardSize + (pad - 3.5) * 2, this.boardSize + (pad - 3.5) * 2, 10);
    g.lineStyle(1.1, 12095284, 0.78);
    g.strokeRoundedRect(-pad + 3.5, -pad + 3.5, this.boardSize + (pad - 3.5) * 2, this.boardSize + (pad - 3.5) * 2, 10);
    g.lineStyle(1, 13081660, 0.44);
    for (let i = 34; i < this.boardSize - 34; i += 24) {
      if (Math.abs(i - this.boardSize / 2) < 28) continue;
      g.lineBetween(i, -9.5, i + 5, -5.5);
      g.lineBetween(i + 5, -9.5, i + 5, -5);
      g.lineBetween(i, this.boardSize + 5.5, i + 5, this.boardSize + 9.5);
      g.lineBetween(i + 2.5, this.boardSize + 5, i + 2.5, this.boardSize + 10);
      g.lineBetween(-9.5, i, -5.5, i + 4.5);
      g.lineBetween(this.boardSize + 5.5, i, this.boardSize + 9.5, i + 4.5);
      ctxDrawDiamondTick(g, this.boardSize + 7.5, i + 8, 1.8);
    }
    g.fillStyle(593949, 1);
    g.fillRoundedRect(-3.5, -3.5, this.boardSize + 7, this.boardSize + 7, 8);
    g.lineStyle(2.2, 13938487, 0.96);
    g.strokeRoundedRect(-1.5, -1.5, this.boardSize + 3, this.boardSize + 3, 7);
    targetLayer.add(g);
    const bedImage = this.add.image(this.boardSize / 2, this.boardSize / 2, "ludo-astral-bed");
    bedImage.setDisplaySize(this.boardSize, this.boardSize);
    targetLayer.add(bedImage);
    const clasps = this.add.graphics();
    const edgeOffset = -6.5;
    const claspSpots = [
      { x: edgeOffset, y: edgeOffset, r: 7.5 },
      { x: this.boardSize - edgeOffset, y: edgeOffset, r: 7.5 },
      { x: edgeOffset, y: this.boardSize - edgeOffset, r: 7.5 },
      { x: this.boardSize - edgeOffset, y: this.boardSize - edgeOffset, r: 7.5 },
      { x: this.boardSize / 2, y: edgeOffset, r: 7.2 },
      { x: this.boardSize / 2, y: this.boardSize - edgeOffset, r: 7.2 },
      { x: edgeOffset, y: this.boardSize / 2, r: 7.2 },
      { x: this.boardSize - edgeOffset, y: this.boardSize / 2, r: 7.2 }
    ];
    claspSpots.forEach((spot) => {
      const r = spot.r;
      const diamond = [
        new phaser_esm.Math.Vector2(spot.x, spot.y - r),
        new phaser_esm.Math.Vector2(spot.x + r, spot.y),
        new phaser_esm.Math.Vector2(spot.x, spot.y + r),
        new phaser_esm.Math.Vector2(spot.x - r, spot.y)
      ];
      clasps.fillStyle(13938487, 1);
      clasps.fillPoints(diamond, true);
      clasps.lineStyle(1.2, 4528643, 0.95);
      clasps.strokePoints(diamond, true);
      const innerGem = [
        new phaser_esm.Math.Vector2(spot.x, spot.y - r * 0.56),
        new phaser_esm.Math.Vector2(spot.x + r * 0.56, spot.y),
        new phaser_esm.Math.Vector2(spot.x, spot.y + r * 0.56),
        new phaser_esm.Math.Vector2(spot.x - r * 0.56, spot.y)
      ];
      clasps.fillStyle(8246268, 0.94);
      clasps.fillPoints(innerGem, true);
    });
    targetLayer.add(clasps);
    function ctxDrawDiamondTick(gr, dx, dy, s) {
      gr.strokeRect(dx - s, dy - s, s * 2, s * 2);
    }
  }
  /**
   * 4 Elemental Guardian Courtyards with bespoke realm terrain & clean single sunken stone pedestals (zero double discs!)
   */
  drawBases(staticTarget, dynamicTarget) {
    const players = this.engine.getState().players;
    const quadrants = [
      { color: PlayerColor.RED, x: 0, y: 0 },
      { color: PlayerColor.GREEN, x: this.cellSize * 9, y: 0 },
      { color: PlayerColor.YELLOW, x: this.cellSize * 9, y: this.cellSize * 9 },
      { color: PlayerColor.BLUE, x: 0, y: this.cellSize * 9 }
    ];
    quadrants.forEach((baseQ) => {
      const seatPal = this.getSeatPalette(baseQ.color);
      const q = {
        ...baseQ,
        hex: seatPal.primaryHex,
        lightHex: seatPal.accentHex,
        darkHex: seatPal.darkHex
      };
      const assignedPlayer = players.find((p) => p.color === q.color);
      const styleId = normalizePieceStyleId((assignedPlayer == null ? void 0 : assignedPlayer.pieceStyle) || DEFAULT_BOT_STYLES[q.color]);
      const gid = normalizeGuardianId(styleId);
      const courtyardKey = `ludo-courtyard-${gid}`;
      const g = this.add.graphics();
      const baseW = this.cellSize * 6;
      const baseH = this.cellSize * 6;
      const outerPad = 3;
      const wallPad = 11;
      g.fillStyle(q.darkHex, 1);
      g.fillRoundedRect(q.x + outerPad, q.y + outerPad, baseW - outerPad * 2, baseH - outerPad * 2, 10);
      g.lineStyle(1.6, q.hex, 0.72);
      g.strokeRoundedRect(q.x + outerPad + 1, q.y + outerPad + 1, baseW - (outerPad + 1) * 2, baseH - (outerPad + 1) * 2, 9);
      g.fillStyle(462104, 1);
      g.fillRoundedRect(q.x + wallPad - 2, q.y + wallPad - 2, baseW - (wallPad - 2) * 2, baseH - (wallPad - 2) * 2, 8);
      staticTarget.add(g);
      const innerSize = baseW - wallPad * 2;
      const courtyard = this.add.image(
        q.x + baseW / 2,
        q.y + baseH / 2,
        this.textures.exists(courtyardKey) ? courtyardKey : "ludo-astral-bed"
      );
      courtyard.setDisplaySize(innerSize, innerSize);
      staticTarget.add(courtyard);
      const trim = this.add.graphics();
      trim.lineStyle(2, 13081660, 0.94);
      trim.strokeRoundedRect(q.x + wallPad, q.y + wallPad, innerSize, innerSize, 7);
      trim.lineStyle(1, q.lightHex, 0.35);
      trim.strokeRoundedRect(q.x + wallPad + 3, q.y + wallPad + 3, innerSize - 6, innerSize - 6, 5);
      staticTarget.add(trim);
      const pathInfo = COLOR_PATHS[q.color];
      const pod = this.add.graphics();
      pathInfo.baseCoords.forEach((coord) => {
        const px = (coord.gridX + 0.5) * this.cellSize;
        const py = (coord.gridY + 0.5) * this.cellSize;
        pod.fillStyle(264210, 0.72);
        pod.fillCircle(px, py + 3, 36.5);
        pod.fillStyle(5389338, 1);
        pod.fillCircle(px, py + 2, 34);
        pod.fillStyle(11963706, 1);
        pod.fillCircle(px, py, 33.5);
        pod.fillStyle(1121326, 1);
        pod.fillCircle(px, py, 29.5);
        pod.fillStyle(q.hex, 0.16);
        pod.fillCircle(px, py, 29);
        pod.lineStyle(1.4, 16639626, 0.5);
        pod.strokeCircle(px, py, 31);
      });
      staticTarget.add(pod);
      const glow = this.add.graphics();
      glow.fillStyle(q.lightHex, 0.12);
      glow.fillRoundedRect(q.x + outerPad, q.y + outerPad, baseW - outerPad * 2, baseH - outerPad * 2, 10);
      glow.lineStyle(8, q.lightHex, 0.45);
      glow.strokeRoundedRect(q.x + outerPad + 1, q.y + outerPad + 1, baseW - (outerPad + 1) * 2, baseH - (outerPad + 1) * 2, 10);
      glow.lineStyle(4, 16777215, 0.92);
      glow.strokeRoundedRect(q.x + outerPad + 2, q.y + outerPad + 2, baseW - (outerPad + 2) * 2, baseH - (outerPad + 2) * 2, 9);
      glow.setAlpha(0).setVisible(false);
      dynamicTarget.add(glow);
      this.courtyardGlowGraphics.set(q.color, glow);
    });
  }
  /**
   * 52-Cell Main Track with light 3D isometric stone relief, sculpted golden safe stars, and recessed enamel start tiles
   */
  drawMainPathCells(targetLayer) {
    const g = this.add.graphics();
    targetLayer.add(g);
    MAIN_PATH_GRID_COORDS.forEach((coord, index) => {
      const cx = coord.gridX * this.cellSize;
      const cy = coord.gridY * this.cellSize;
      const isSafe = SAFE_CELL_INDICES.includes(index);
      let fillHex = 14340285;
      let innerWarmHex = 15327438;
      let bevelLightHex = 16447212;
      let extrudeDarkHex = 6050629;
      let borderHex = 3879720;
      if (isSafe && index % 13 !== 0) {
        fillHex = 3617093;
        innerWarmHex = 4537942;
        bevelLightHex = 10457784;
        extrudeDarkHex = 1709348;
        borderHex = 13938487;
      }
      if (index === 0 || index === 13 || index === 26 || index === 39) {
        const startColor = index === 0 ? PlayerColor.RED : index === 13 ? PlayerColor.GREEN : index === 26 ? PlayerColor.YELLOW : PlayerColor.BLUE;
        const startPal = this.getSeatPalette(startColor);
        fillHex = startPal.primaryHex;
        innerWarmHex = startPal.innerHex;
        bevelLightHex = startPal.lightHex;
        extrudeDarkHex = startPal.darkHex;
        borderHex = 15381256;
      }
      const inset = 1.6;
      const tileW = this.cellSize - inset * 2;
      const lipDepth = 3.2;
      g.fillStyle(extrudeDarkHex, 1);
      g.fillRoundedRect(cx + inset, cy + inset + 1.5, tileW, tileW - 0.5, 5);
      g.fillStyle(fillHex, 1);
      g.fillRoundedRect(cx + inset, cy + inset, tileW, tileW - lipDepth, 5);
      g.fillStyle(innerWarmHex, 0.94);
      g.fillRoundedRect(cx + inset + 3, cy + inset + 2.5, tileW - 6, tileW - lipDepth - 5, 3);
      if (!isSafe && index % 13 !== 0) {
        const seed = index * 37 % 100;
        const vx = cx + inset + 6 + seed % 14;
        const vy = cy + inset + 5 + seed * 3 % 10;
        g.lineStyle(0.95, 12167822, 0.34);
        g.lineBetween(vx, vy, Math.min(cx + tileW - 4, vx + 14), Math.min(cy + tileW - lipDepth - 4, vy + 12));
        g.lineStyle(0.8, 10259311, 0.22);
        g.lineBetween(cx + inset + 5, cy + tileW - lipDepth - 6 - seed % 8, cx + tileW - 8, cy + inset + 8 + seed % 9);
      }
      g.lineStyle(1.15, bevelLightHex, 0.78);
      g.lineBetween(cx + inset + 4, cy + inset + 1.5, cx + inset + tileW - 4, cy + inset + 1.5);
      g.lineBetween(cx + inset + 1.5, cy + inset + 4, cx + inset + 1.5, cy + inset + tileW - lipDepth - 3);
      g.lineStyle(1.2, borderHex, 0.92);
      g.strokeRoundedRect(cx + inset, cy + inset, tileW, tileW - 1, 5);
      if (index % 13 === 0) {
        const centerX = (coord.gridX + 0.5) * this.cellSize;
        const centerY = (coord.gridY + 0.5) * this.cellSize - 1;
        g.fillStyle(16644071, 0.96);
        g.lineStyle(1.2, 1445640, 0.72);
        if (index === 0) {
          g.fillTriangle(centerX + 9, centerY, centerX - 5, centerY - 7, centerX - 5, centerY + 7);
        } else if (index === 13) {
          g.fillTriangle(centerX, centerY + 9, centerX - 7, centerY - 5, centerX + 7, centerY - 5);
        } else if (index === 26) {
          g.fillTriangle(centerX - 9, centerY, centerX + 5, centerY - 7, centerX + 5, centerY + 7);
        } else if (index === 39) {
          g.fillTriangle(centerX, centerY - 9, centerX - 7, centerY + 5, centerX + 7, centerY + 5);
        }
      }
      if (isSafe && index % 13 !== 0) {
        const sx = (coord.gridX + 0.5) * this.cellSize;
        const sy = (coord.gridY + 0.5) * this.cellSize - 1;
        g.fillStyle(1314335, 0.65);
        g.fillCircle(sx, sy + 0.5, 16);
        g.lineStyle(1.2, 13081660, 0.8);
        g.strokeCircle(sx, sy, 15.5);
        this.drawVectorStar(g, sx, sy + 1.2, 5, 12.2, 5.4, 7877903, 4528643);
        this.drawVectorStar(g, sx, sy, 5, 11.8, 5.2, 16638023, 11817737);
      }
    });
  }
  syncPowerTerrainMarkers(animateIds = /* @__PURE__ */ new Set()) {
    const active = this.engine.getActiveGuardianTerrainMarkers();
    const byId = new Map(active.map((marker) => [marker.id, marker]));
    this.terrainMarkerVisuals.forEach((visual, id) => {
      const next = byId.get(id);
      if (!next || next.cellIndex !== visual.cellIndex) {
        visual.container.destroy(true);
        this.terrainMarkerVisuals.delete(id);
      }
    });
    active.forEach((marker) => {
      if (!this.terrainMarkerVisuals.has(marker.id)) this.createPowerTerrainMarker(marker, animateIds.has(marker.id));
    });
  }
  createPowerTerrainMarker(markerData, animateSpawn = false) {
    const coord = MAIN_PATH_GRID_COORDS[markerData.cellIndex];
    const owner = this.engine.getState().players.find((player) => player.id === markerData.ownerId);
    if (!coord || !owner) return;
    const effect = getGuardianTerrainProfile(markerData.ownerStyle, markerData.runeIndex).effect;
    const mobile = window.matchMedia("(max-width: 699px)").matches;
    const x = (coord.gridX + 0.5) * this.cellSize;
    const y = (coord.gridY + 0.5) * this.cellSize;
    const radius = this.cellSize * (mobile ? 0.43 : 0.37);
    const accents = {
      BOOST: 2278750,
      SHIELD: 3718648,
      WALL: 16436245,
      TRAP: 15680580,
      POISON: 8702998,
      PORTAL: 10980346,
      FATALITY: 16724312,
      KILL_TRAP: 16726832
    };
    const accent = accents[effect];
    const container = this.add.container(x, y).setDepth(8);
    const aura = this.add.circle(0, 0, radius * 1.42, accent, mobile ? 0.22 : 0.18);
    const plate = this.add.circle(0, 0, radius, 528671, 0.98).setStrokeStyle(mobile ? 2.5 : 3, accent, 1);
    const inner = this.add.circle(0, 0, radius * 0.8, accent, 0.22).setStrokeStyle(1, 16775132, 0.74);
    const icon = this.drawTerrainIcon(effect, radius * (mobile ? 0.86 : 0.78));
    const hitArea = this.add.zone(0, 0, Math.max(this.cellSize * 1.15, mobile ? 30 : this.cellSize), this.cellSize * 1.15).setInteractive({ useHandCursor: true });
    hitArea.on("pointerdown", () => {
      this.engine.getEvents().emit(GameEventType.POWER_TERRAIN_INSPECTED, {
        guardian: getLocalizedGuardian(markerData.ownerStyle).name,
        effect,
        cellIndex: markerData.cellIndex
      });
    });
    container.add([aura, plate, inner, icon, hitArea]);
    this.boardLayer.add(container);
    this.terrainMarkerVisuals.set(markerData.id, { container, cellIndex: markerData.cellIndex });
    if (animateSpawn) {
      container.setAlpha(0).setScale(0.35);
      this.tweens.add({ targets: container, alpha: 1, scale: 1, duration: 460, ease: "Back.easeOut" });
      this.spawnPowerRingPulse(x, y, accent);
      AudioService.getInstance().playSfx("powerUse");
      HapticService.getInstance().light();
    }
    const duration = effect === "FATALITY" ? 560 : effect === "PORTAL" ? 1250 : effect === "TRAP" || effect === "KILL_TRAP" ? 840 : 1500;
    this.tweens.add({
      targets: aura,
      alpha: { from: effect === "FATALITY" ? 0.24 : 0.1, to: effect === "FATALITY" ? 0.72 : 0.42 },
      scale: { from: effect === "FATALITY" ? 0.78 : 0.86, to: effect === "FATALITY" ? 1.14 : 1.08 },
      duration,
      yoyo: true,
      repeat: -1,
      ease: effect === "FATALITY" ? "Sine.easeInOut" : "Quad.easeInOut"
    });
    if (effect === "PORTAL" || effect === "TRAP") {
      this.tweens.add({ targets: inner, angle: effect === "PORTAL" ? 360 : -90, duration, repeat: -1, ease: "Linear" });
    }
    if (effect === "FATALITY") {
      this.tweens.add({ targets: icon, scale: { from: 0.88, to: 1.18 }, duration: 560, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }
  drawTerrainIcon(effect, size) {
    const icon = this.add.graphics();
    const white = 16775400;
    const line = Math.max(1.8, size * 0.16);
    icon.lineStyle(line, white, 1);
    icon.fillStyle(white, 1);
    switch (effect) {
      case "BOOST": {
        icon.fillPoints([
          new phaser_esm.Math.Vector2(-size * 0.12, -size * 0.58),
          new phaser_esm.Math.Vector2(size * 0.37, -size * 0.09),
          new phaser_esm.Math.Vector2(size * 0.08, -size * 0.04),
          new phaser_esm.Math.Vector2(size * 0.2, size * 0.52),
          new phaser_esm.Math.Vector2(-size * 0.38, size * 0.04),
          new phaser_esm.Math.Vector2(-size * 0.05, -size * 0.04)
        ], true);
        break;
      }
      case "SHIELD": {
        const shield = [
          new phaser_esm.Math.Vector2(0, -size * 0.55),
          new phaser_esm.Math.Vector2(size * 0.45, -size * 0.38),
          new phaser_esm.Math.Vector2(size * 0.37, size * 0.18),
          new phaser_esm.Math.Vector2(0, size * 0.55),
          new phaser_esm.Math.Vector2(-size * 0.37, size * 0.18),
          new phaser_esm.Math.Vector2(-size * 0.45, -size * 0.38)
        ];
        icon.fillStyle(white, 0.22).fillPoints(shield, true).strokePoints(shield, true);
        icon.lineBetween(-size * 0.24, -size * 0.11, -size * 0.04, size * 0.1);
        icon.lineBetween(-size * 0.04, size * 0.1, size * 0.27, -size * 0.22);
        break;
      }
      case "WALL": {
        const w = size * 0.38, h = size * 0.23;
        icon.fillStyle(white, 0.3);
        icon.fillRoundedRect(-w, -h * 1.45, w * 2, h * 0.9, 1).strokeRoundedRect(-w, -h * 1.45, w * 2, h * 0.9, 1);
        icon.fillRoundedRect(-w, -h * 0.35, w * 0.92, h * 0.9, 1).strokeRoundedRect(-w, -h * 0.35, w * 0.92, h * 0.9, 1);
        icon.fillRoundedRect(w * 0.08, -h * 0.35, w * 0.92, h * 0.9, 1).strokeRoundedRect(w * 0.08, -h * 0.35, w * 0.92, h * 0.9, 1);
        icon.lineBetween(0, -h * 1.42, 0, -h * 0.58);
        break;
      }
      case "TRAP": {
        icon.lineStyle(line * 1.1, white, 1);
        icon.lineBetween(-size * 0.48, size * 0.35, size * 0.48, size * 0.35);
        icon.lineBetween(-size * 0.39, size * 0.2, -size * 0.24, -size * 0.32);
        icon.lineBetween(-size * 0.24, -size * 0.32, -size * 0.08, size * 0.2);
        icon.lineBetween(-size * 0.08, size * 0.2, size * 0.08, -size * 0.32);
        icon.lineBetween(size * 0.08, -size * 0.32, size * 0.24, size * 0.2);
        icon.lineBetween(size * 0.24, size * 0.2, size * 0.39, -size * 0.32);
        icon.lineBetween(size * 0.39, -size * 0.32, size * 0.48, size * 0.2);
        break;
      }
      case "POISON": {
        icon.fillCircle(0, -size * 0.08, size * 0.35);
        icon.fillStyle(2437645, 1).fillCircle(-size * 0.13, -size * 0.12, size * 0.065).fillCircle(size * 0.13, -size * 0.12, size * 0.065);
        icon.fillTriangle(-size * 0.12, size * 0.08, size * 0.12, size * 0.08, 0, size * 0.23);
        icon.fillStyle(white, 1).fillTriangle(-size * 0.35, size * 0.3, -size * 0.1, size * 0.3, -size * 0.27, size * 0.48);
        icon.fillTriangle(size * 0.1, size * 0.3, size * 0.35, size * 0.3, size * 0.27, size * 0.48);
        break;
      }
      case "PORTAL": {
        icon.lineStyle(line * 0.8, white, 0.95).strokeCircle(0, 0, size * 0.48);
        icon.lineStyle(line * 0.8, white, 0.75).strokeCircle(0, 0, size * 0.28);
        icon.fillStyle(white, 1).fillCircle(size * 0.08, -size * 0.05, size * 0.09);
        break;
      }
      case "FATALITY": {
        icon.lineStyle(line * 1.2, white, 1);
        icon.lineBetween(-size * 0.38, size * 0.39, size * 0.29, -size * 0.36);
        icon.lineBetween(-size * 0.29, -size * 0.36, size * 0.38, size * 0.39);
        icon.lineBetween(-size * 0.48, size * 0.31, -size * 0.25, size * 0.48);
        icon.lineBetween(size * 0.25, size * 0.48, size * 0.48, size * 0.31);
        icon.fillCircle(-size * 0.3, -size * 0.34, size * 0.08).fillCircle(size * 0.3, -size * 0.34, size * 0.08);
        break;
      }
      case "KILL_TRAP": {
        icon.lineStyle(line * 1.2, white, 1);
        icon.strokeCircle(0, 0, size * 0.43);
        icon.lineBetween(-size * 0.3, -size * 0.3, size * 0.3, size * 0.3);
        icon.lineBetween(size * 0.3, -size * 0.3, -size * 0.3, size * 0.3);
        icon.fillCircle(0, 0, size * 0.1);
        break;
      }
    }
    return icon;
  }
  drawVectorStar(g, cx, cy, points, outerR, innerR, fillHex, strokeHex) {
    const step = Math.PI / points;
    const verts = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = i * step - Math.PI / 2;
      verts.push(
        new phaser_esm.Math.Vector2(
          cx + Math.cos(angle) * r,
          cy + Math.sin(angle) * r
        )
      );
    }
    g.fillStyle(fillHex, 1);
    g.fillPoints(verts, true);
    g.lineStyle(1.3, strokeHex, 0.9);
    g.strokePoints(verts, true);
  }
  /**
   * Extruded Elemental Home Columns with antique gold borders & crisp stone numerals
   */
  drawHomeColumns(targetLayer) {
    const colors = [
      PlayerColor.RED,
      PlayerColor.GREEN,
      PlayerColor.YELLOW,
      PlayerColor.BLUE
    ];
    const g = this.add.graphics();
    targetLayer.add(g);
    colors.forEach((color) => {
      const seatPal = this.getSeatPalette(color);
      const pathInfo = COLOR_PATHS[color];
      pathInfo.homePathGridCoords.forEach((coord, stepIdx) => {
        const cx = coord.gridX * this.cellSize;
        const cy = coord.gridY * this.cellSize;
        const inset = 1.6;
        const tileW = this.cellSize - inset * 2;
        const lipDepth = 3.2;
        g.fillStyle(seatPal.darkHex, 1);
        g.fillRoundedRect(cx + inset, cy + inset + 1.5, tileW, tileW - 0.5, 5);
        g.fillStyle(seatPal.primaryHex, 1);
        g.fillRoundedRect(cx + inset, cy + inset, tileW, tileW - lipDepth, 5);
        g.fillStyle(seatPal.innerHex, 0.9);
        g.fillRoundedRect(cx + inset + 3, cy + inset + 2.5, tileW - 6, tileW - lipDepth - 5, 3);
        if (stepIdx === 4) {
          g.fillStyle(16639626, 0.18);
          g.fillRoundedRect(cx + inset + 4, cy + inset + 3.5, tileW - 8, tileW - lipDepth - 7, 3);
        }
        g.lineStyle(1, seatPal.lightHex, 0.72);
        g.lineBetween(cx + inset + 4, cy + inset + 1.5, cx + inset + tileW - 4, cy + inset + 1.5);
        g.lineStyle(stepIdx === 4 ? 1.8 : 1.3, stepIdx === 4 ? 16639626 : 13938487, 0.94);
        g.strokeRoundedRect(cx + inset, cy + inset, tileW, tileW - 1, 5);
        const center = (coord.gridX + 0.5) * this.cellSize;
        const centerY = (coord.gridY + 0.5) * this.cellSize - 1;
        const stepText = this.add.text(center, centerY, `${stepIdx + 1}`, {
          fontSize: "15px",
          fontFamily: "Plus Jakarta Sans, sans-serif",
          fontStyle: "bold",
          color: "#fdf6e3",
          stroke: "#0b1220",
          strokeThickness: 3
        }).setOrigin(0.5).setAlpha(0.95);
        targetLayer.add(stepText);
      });
    });
  }
  /**
   * Royal Sanctuary Center Throne: 4 Guardian-tinted carved chamber alcoves surrounding a
   * compact sculpted antique-gold astrolabe dais & embossed 3D Crown — maximizing room and
   * clarity for finished champions on both mobile and desktop!
   */
  drawCenterVictoryTriangle(staticTarget, dynamicTarget) {
    const cx = 7.5 * this.cellSize;
    const cy = 7.5 * this.cellSize;
    const half = 1.5 * this.cellSize;
    const redPal = this.getSeatPalette(PlayerColor.RED);
    const greenPal = this.getSeatPalette(PlayerColor.GREEN);
    const yellowPal = this.getSeatPalette(PlayerColor.YELLOW);
    const bluePal = this.getSeatPalette(PlayerColor.BLUE);
    const g = this.add.graphics();
    g.fillStyle(396312, 1);
    g.fillRect(cx - half, cy - half, half * 2, half * 2);
    const chambers = [
      {
        pts: [cx - half, cy - half, cx - half, cy + half, cx, cy],
        pal: redPal,
        innerPts: [cx - half + 5, cy - half + 11, cx - half + 5, cy + half - 11, cx - 10, cy],
        slotColor: PlayerColor.RED,
        edgeMid: [cx - half + 7, cy]
      },
      {
        pts: [cx - half, cy - half, cx + half, cy - half, cx, cy],
        pal: greenPal,
        innerPts: [cx - half + 11, cy - half + 5, cx + half - 11, cy - half + 5, cx, cy - 10],
        slotColor: PlayerColor.GREEN,
        edgeMid: [cx, cy - half + 7]
      },
      {
        pts: [cx + half, cy - half, cx + half, cy + half, cx, cy],
        pal: yellowPal,
        innerPts: [cx + half - 5, cy - half + 11, cx + half - 5, cy + half - 11, cx + 10, cy],
        slotColor: PlayerColor.YELLOW,
        edgeMid: [cx + half - 7, cy]
      },
      {
        pts: [cx - half, cy + half, cx + half, cy + half, cx, cy],
        pal: bluePal,
        innerPts: [cx - half + 11, cy + half - 5, cx + half - 11, cy + half - 5, cx, cy + 10],
        slotColor: PlayerColor.BLUE,
        edgeMid: [cx, cy + half - 7]
      }
    ];
    chambers.forEach((ch) => {
      g.fillStyle(ch.pal.darkHex, 1);
      g.fillTriangle(...ch.pts);
      g.fillStyle(ch.pal.triangleHex, 0.96);
      g.fillTriangle(...ch.innerPts);
      g.fillStyle(ch.pal.accentHex, 0.14);
      g.fillTriangle(
        ch.innerPts[0],
        ch.innerPts[1],
        ch.innerPts[2],
        ch.innerPts[3],
        ch.edgeMid[0],
        ch.edgeMid[1]
      );
      g.lineStyle(1, ch.pal.accentHex, 0.36);
      g.strokeTriangle(...ch.innerPts);
      const heroSlot = this.engine.getBoardModel().calculateCenterOffset(ch.slotColor, 0, 1);
      const sx = cx + heroSlot.x;
      const sy = cy + heroSlot.y;
      g.fillStyle(330002, 0.38);
      g.fillCircle(sx, sy + 2, 13.5);
      g.lineStyle(1.1, 16639626, 0.34);
      g.strokeCircle(sx, sy, 12.5);
    });
    g.lineStyle(3.2, 3876361, 1);
    g.strokeRect(cx - half, cy - half, half * 2, half * 2);
    g.lineStyle(2.2, 13938487, 0.96);
    g.strokeRect(cx - half + 1, cy - half + 1, half * 2 - 2, half * 2 - 2);
    g.lineStyle(4.2, 1708552, 0.9);
    g.lineBetween(cx - half, cy - half, cx + half, cy + half);
    g.lineBetween(cx - half, cy + half, cx + half, cy - half);
    g.lineStyle(1.8, 15056472, 0.95);
    g.lineBetween(cx - half, cy - half, cx + half, cy + half);
    g.lineBetween(cx - half, cy + half, cx + half, cy - half);
    [
      [cx - half + 5, cy - half + 5],
      [cx + half - 5, cy - half + 5],
      [cx - half + 5, cy + half - 5],
      [cx + half - 5, cy + half - 5]
    ].forEach(([rx, ry]) => {
      g.fillStyle(4528643, 1);
      g.fillCircle(rx, ry, 4.4);
      g.fillStyle(16639626, 1);
      g.fillCircle(rx, ry, 2.6);
    });
    staticTarget.add(g);
    const daisRadius = 29;
    const housing = this.add.graphics();
    housing.fillStyle(198418, 0.84);
    housing.fillCircle(cx, cy + 2, daisRadius + 4);
    housing.fillStyle(4862994, 1);
    housing.fillCircle(cx, cy, daisRadius + 1.5);
    housing.lineStyle(2.4, 16639626, 0.96);
    housing.strokeCircle(cx, cy, daisRadius + 1.5);
    housing.fillStyle(529190, 1);
    housing.fillCircle(cx, cy, daisRadius - 3.2);
    housing.lineStyle(1.2, 13938487, 0.65);
    housing.strokeCircle(cx, cy, daisRadius - 3.8);
    staticTarget.add(housing);
    const ringOverlay = this.add.graphics();
    const cardinalGems = [
      { x: cx - daisRadius - 0.5, y: cy, col: redPal.accentHex },
      { x: cx, y: cy - daisRadius - 0.5, col: greenPal.accentHex },
      { x: cx + daisRadius + 0.5, y: cy, col: yellowPal.accentHex },
      { x: cx, y: cy + daisRadius + 0.5, col: bluePal.accentHex }
    ];
    cardinalGems.forEach((gem) => {
      ringOverlay.fillStyle(2627588, 1);
      ringOverlay.fillCircle(gem.x, gem.y, 4.8);
      ringOverlay.fillStyle(gem.col, 1);
      ringOverlay.fillCircle(gem.x, gem.y, 3.2);
      ringOverlay.fillStyle(16777215, 0.72);
      ringOverlay.fillCircle(gem.x - 0.9, gem.y - 0.9, 1);
    });
    staticTarget.add(ringOverlay);
    const vortex = this.add.image(cx, cy, "ludo-center-vortex");
    vortex.setDisplaySize((daisRadius - 2) * 2, (daisRadius - 2) * 2);
    vortex.setAlpha(0.95);
    dynamicTarget.add(vortex);
    this.tweens.add({
      targets: vortex,
      angle: 360,
      duration: 24e3,
      repeat: -1,
      ease: "Linear"
    });
    this.centerSanctumPulse = this.add.circle(cx, cy, daisRadius + 3, 16639626, 0.08);
    this.centerSanctumPulse.setStrokeStyle(1.6, 16639626, 0.35);
    dynamicTarget.add(this.centerSanctumPulse);
    this.tweens.add({
      targets: this.centerSanctumPulse,
      alpha: 0.22,
      scale: 1.12,
      yoyo: true,
      repeat: -1,
      duration: 2e3,
      ease: "Sine.easeInOut"
    });
    const crownGroup = this.add.container(cx, cy);
    const crownImage = this.add.image(0, 0, "ludo-center-crown");
    crownGroup.add(crownImage);
    dynamicTarget.add(crownGroup);
    this.centerCrownGroup = crownGroup;
    this.tweens.add({
      targets: crownGroup,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 1850,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });
  }
  /**
   * Connects the active Guardian selected in MainMenu to the Arena lighting, border aura, and ambient motes
   */
  createGuardianArenaAmbience(staticTarget, dynamicTarget) {
    const activeStyle = StorageService.getInstance().getPieceStyle();
    const guardian = getGuardianConfig(activeStyle);
    const cx = this.boardSize / 2;
    const cy = this.boardSize / 2;
    const aura = this.add.graphics();
    aura.lineStyle(2.5, guardian.corPrimariaHex, 0.34);
    aura.strokeRoundedRect(-10, -10, this.boardSize + 20, this.boardSize + 20, 12);
    aura.lineStyle(2.2, guardian.corPrimariaHex, 0.46);
    aura.strokeCircle(cx, cy, 42);
    staticTarget.add(aura);
    const sanctumGlow = this.add.circle(cx, cy, 38, guardian.corPrimariaHex, 0.16);
    dynamicTarget.add(sanctumGlow);
    this.tweens.add({
      targets: sanctumGlow,
      alpha: 0.28,
      scale: 1.12,
      yoyo: true,
      repeat: -1,
      duration: 2100,
      ease: "Sine.easeInOut"
    });
    const perimeterSpots = [
      { x: -12, y: this.boardSize * 0.22 },
      { x: -12, y: this.boardSize * 0.78 },
      { x: this.boardSize + 12, y: this.boardSize * 0.22 },
      { x: this.boardSize + 12, y: this.boardSize * 0.78 },
      { x: this.boardSize * 0.24, y: -12 },
      { x: this.boardSize * 0.76, y: -12 },
      { x: this.boardSize * 0.24, y: this.boardSize + 12 },
      { x: this.boardSize * 0.76, y: this.boardSize + 12 }
    ];
    perimeterSpots.forEach((spot, idx) => {
      const color = idx % 2 === 0 ? guardian.corPrimariaHex : guardian.corSecundariaHex;
      const mote = this.add.circle(spot.x, spot.y, idx % 2 === 0 ? 3.2 : 2.4, color, 0.65);
      dynamicTarget.add(mote);
      this.tweens.add({
        targets: mote,
        y: spot.y - 12,
        alpha: 0.15,
        yoyo: true,
        repeat: -1,
        duration: 1800 + idx * 240,
        ease: "Sine.easeInOut"
      });
    });
  }
  /**
   * Creates mythic Guardian pieces with soft ground shadows and crisp low-profile track team rings (no double discs in yard!)
   */
  createPieces() {
    const state = this.engine.getState();
    const allPieces = state.players.flatMap((p) => p.pieces);
    state.players.forEach((player) => {
      const styleId = normalizePieceStyleId(player.pieceStyle);
      player.pieces.forEach((piece) => {
        const seatPal = this.getSeatPalette(piece.color);
        const container = this.add.container(0, 0);
        const glowRing = this.add.arc(0, 1, 28, 0, 360, false, seatPal.accentHex, 0.34);
        glowRing.setStrokeStyle(4, 16639626, 0);
        glowRing.setAlpha(0).setVisible(false);
        const shadow = this.add.image(0, 4, "ludo-piece-shadow").setAlpha(0.72);
        const teamBaseVisible = piece.state !== PieceState.BASE && piece.state !== PieceState.FINISHED;
        const teamBase = this.add.image(0, 3, `ludo-team-base-${piece.color}`);
        teamBase.setAlpha(teamBaseVisible ? 0.98 : 0).setVisible(teamBaseVisible);
        const pawnBody = this.add.container(0, 0);
        const gid = normalizeGuardianId(styleId);
        const baseAtlasKey = getAtlasTextureKey(gid);
        const initialState = piece.state === PieceState.BASE ? "offArena" : "idle";
        const initialFrame = this.getCoherentStaticFrame(gid, initialState);
        const targetHeight = this.getTargetHeightForState(gid, piece.state);
        const pawnSprite = this.add.sprite(0, 6, baseAtlasKey, initialFrame);
        pawnBody.add(pawnSprite);
        const badge = this.add.container(22, -46);
        const badgeBg = this.add.image(0, 0, "ludo-badge-bg");
        const badgePips = this.add.graphics();
        const badgeText = this.add.text(0, 0, "", {
          fontSize: "9px",
          fontFamily: "Plus Jakarta Sans, sans-serif",
          fontStyle: "bold",
          color: "#fde68a"
        }).setOrigin(0.5);
        badge.add([badgeBg, badgePips, badgeText]);
        badge.setAlpha(0).setVisible(false);
        const shieldGraphic = this.add.image(-20.5, -42, "ludo-piece-shield");
        shieldGraphic.setAlpha(0).setVisible(false);
        const powerRingGraphic = this.add.graphics();
        powerRingGraphic.setAlpha(0).setVisible(false);
        const statusGraphic = this.add.graphics();
        statusGraphic.setAlpha(0).setVisible(false);
        container.add([glowRing, shadow, teamBase, powerRingGraphic, pawnBody, badge, shieldGraphic, statusGraphic]);
        container.setSize(56, 62);
        container.setInteractive({ useHandCursor: true });
        const pos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        container.setPosition(pos.x, pos.y);
        container.setScale(pos.scale);
        container.on("pointerover", () => {
          this.showPreviewForPiece(piece);
        });
        container.on("pointerout", () => {
          this.clearPreviewDots();
        });
        this.piecesLayer.add(container);
        const visual = {
          pieceId: piece.id,
          styleId,
          color: piece.color,
          container,
          pawnBody,
          pawnSprite,
          teamBase,
          shadow,
          glowRing,
          restX: pos.x,
          restY: pos.y,
          restScale: pos.scale,
          facingFlipX: false,
          isMoving: false,
          activeMoveToken: 0,
          pieceIndex: piece.index,
          badge,
          badgeText,
          badgePips,
          shieldGraphic,
          powerRingGraphic,
          statusGraphic
        };
        this.pieceVisuals.set(piece.id, visual);
        this.applyNormalizedSpriteSize(visual, initialState, targetHeight);
        this.setPieceAnimationState(visual, initialState, targetHeight, true);
      });
    });
  }
  showPreviewForPiece(piece) {
    this.clearPreviewDots();
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();
    if (activePlayer.type !== "HUMAN") return;
    if (!state.validPieceIds.includes(piece.id)) return;
    const targetPixel = this.engine.getMoveTargetPixel(piece.id);
    if (!targetPixel) return;
    const ring = this.add.circle(targetPixel.x, targetPixel.y, 18, 13938487, 0.22);
    ring.setStrokeStyle(2.8, 16245654, 0.98);
    this.effectsLayer.add(ring);
    this.previewDots.push(ring);
    this.tweens.add({
      targets: ring,
      scaleX: 1.15,
      scaleY: 1.15,
      yoyo: true,
      repeat: -1,
      duration: 420,
      ease: "Sine.easeInOut"
    });
  }
  handlePieceClick(piece) {
    if (this.engine.isInputBlocked()) return;
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();
    if (activePlayer.type !== "HUMAN") return;
    if (!state.validPieceIds.includes(piece.id)) return;
    const allPieces = state.players.flatMap((p) => p.pieces);
    const sameSpotValid = allPieces.filter((other) => {
      if (!state.validPieceIds.includes(other.id)) return false;
      if (other.id === piece.id) return true;
      if (other.state === PieceState.BOARD && piece.state === PieceState.BOARD) {
        return other.boardPosition === piece.boardPosition;
      }
      if (other.state === PieceState.HOME_PATH && piece.state === PieceState.HOME_PATH) {
        return other.color === piece.color && other.homeProgress === piece.homeProgress;
      }
      return false;
    });
    if (sameSpotValid.length > 1 && this.onAmbiguousPieceTap) {
      HapticService.getInstance().light();
      this.onAmbiguousPieceTap(sameSpotValid);
      return;
    }
    HapticService.getInstance().medium();
    this.engine.movePiece(piece.id);
  }
  updateActiveCourtyardGlow(color, isRolling) {
    var _a;
    if (this.activeCourtyardColor === color && this.activeCourtyardRolling === isRolling && ((_a = this.activeGlowTween) == null ? void 0 : _a.isPlaying())) {
      return;
    }
    this.activeCourtyardColor = color;
    this.activeCourtyardRolling = isRolling;
    if (this.activeGlowTween) {
      this.activeGlowTween.stop();
      this.activeGlowTween.remove();
      this.activeGlowTween = void 0;
    }
    this.courtyardGlowGraphics.forEach((glow, col) => {
      const isTarget = col === color;
      glow.setVisible(isTarget).setAlpha(isTarget ? isRolling ? 0.95 : 0.48 : 0);
    });
    const activeGlow = this.courtyardGlowGraphics.get(color);
    if (!activeGlow) return;
    this.activeGlowTween = this.tweens.add({
      targets: activeGlow,
      alpha: isRolling ? 0.25 : 0.14,
      duration: isRolling ? 240 : 950,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });
  }
  spawnEntryBurst(x, y, colorHex, isFinish = false) {
    const outerR = isFinish ? 64 : 46;
    const ringOuter = this.add.circle(x, y, isFinish ? 20 : 12, colorHex, 0.18);
    ringOuter.setStrokeStyle(isFinish ? 5 : 4, 16639626, 1);
    this.effectsLayer.add(ringOuter);
    const ringInner = this.add.circle(x, y, isFinish ? 14 : 8, 16777215, 0.22);
    ringInner.setStrokeStyle(3, colorHex, 1);
    this.effectsLayer.add(ringInner);
    this.tweens.add({
      targets: ringOuter,
      radius: outerR,
      alpha: 0,
      duration: isFinish ? 540 : 420,
      ease: "Cubic.easeOut",
      onComplete: () => ringOuter.destroy()
    });
    this.tweens.add({
      targets: ringInner,
      radius: outerR * 0.72,
      alpha: 0,
      duration: isFinish ? 400 : 320,
      ease: "Quad.easeOut",
      onComplete: () => ringInner.destroy()
    });
    const moteCount = isFinish ? 14 : 10;
    for (let i = 0; i < moteCount; i++) {
      const angle = Math.PI * 2 * i / moteCount + (Math.random() - 0.5) * 0.25;
      const dist = (isFinish ? 56 : 38) + Math.random() * 18;
      const mote = this.add.circle(x, y, isFinish ? 4.5 : 3.5, i % 2 === 0 ? 16639626 : colorHex, 1);
      this.effectsLayer.add(mote);
      this.tweens.add({
        targets: mote,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - (isFinish ? 10 : 4),
        scale: 0.2,
        alpha: 0,
        duration: isFinish ? 520 : 380,
        ease: "Cubic.easeOut",
        onComplete: () => mote.destroy()
      });
    }
  }
  setupEngineEventListeners() {
    const events = this.engine.getEvents();
    events.on(GameEventType.TURN_STARTED, (data) => {
      var _a, _b;
      const color = ((_a = data == null ? void 0 : data.player) == null ? void 0 : _a.color) ?? ((_b = this.engine.getActivePlayer()) == null ? void 0 : _b.color);
      if (color) this.updateActiveCourtyardGlow(color, false);
      this.tickFatalityDecals();
    });
    events.on(GameEventType.DICE_ROLLED, (data) => {
      this.updateActiveCourtyardGlow(data.player.color, true);
    });
    events.on(GameEventType.VALID_MOVES_UPDATED, (data) => {
      this.updateActiveCourtyardGlow(data.player.color, false);
      if (data.player.type === "HUMAN") {
        this.highlightValidPieces(data.validPieceIds);
      } else {
        this.clearHighlights();
      }
    });
    events.on(GameEventType.PIECE_MOVED, (data) => {
      var _a;
      this.clearHighlights();
      this.clearPreviewDots();
      const impulseSteps = Number(data.diceValue) - Number(data.baseDiceValue);
      if (impulseSteps > 0 && ((_a = data.steps) == null ? void 0 : _a.length)) {
        const destination = data.steps[data.steps.length - 1];
        this.spawnPowerCallout(
          destination.x,
          destination.y,
          t("powerImpulseMoveCue", {
            rolled: Number(data.baseDiceValue),
            extra: impulseSteps,
            total: Number(data.diceValue)
          }),
          "#fbbf24",
          1180
        );
      }
      const landedOnSafeTile = data.targetState === PieceState.BOARD && typeof data.targetPosition === "number" && SAFE_CELL_INDICES.includes(data.targetPosition);
      void this.moveStepByStep(
        data.piece.id,
        data.steps,
        data.targetState === PieceState.FINISHED,
        data.previousState === PieceState.BASE,
        landedOnSafeTile
      );
    });
    events.on(GameEventType.POWER_TERRAIN_CHANGED, (data) => {
      this.syncPowerTerrainMarkers(new Set((data.markers || []).map((marker) => marker.id)));
    });
    events.on(GameEventType.POWER_TERRAIN_TRIGGERED, (data) => {
      const displayCell = data.effect === "FATALITY" && Number.isInteger(data.toPosition) && data.toPosition >= 0 ? data.toPosition : data.cellIndex;
      const coord = MAIN_PATH_GRID_COORDS[displayCell];
      if (!coord) return;
      const x = (coord.gridX + 0.5) * this.cellSize;
      const y = (coord.gridY + 0.5) * this.cellSize;
      const profile = getGuardianTerrainProfile(data.owner.pieceStyle, data.runeIndex);
      const guardianName = getLocalizedGuardian(data.owner.pieceStyle).name;
      const boostSteps = Math.abs(Number(data.stepDelta) || 0);
      const calloutKey = data.effect === "BOOST" ? boostSteps === 1 ? "powerTerrainCalloutBOOST_ONE" : "powerTerrainCalloutBOOST_MANY" : `powerTerrainCallout${data.effect}`;
      const callout = t(calloutKey, {
        guardian: guardianName,
        steps: boostSteps || profile.trapSteps
      });
      if (data.blockedByShield) {
        const shieldedPiece = data.shieldBlockedPiece;
        const allPieces = this.engine.getState().players.flatMap((candidate) => candidate.pieces);
        const blockedPosition = shieldedPiece ? this.engine.getBoardModel().getPiecePixelPosition(shieldedPiece, allPieces) : null;
        const blockedX = (blockedPosition == null ? void 0 : blockedPosition.x) ?? x;
        const blockedY = (blockedPosition == null ? void 0 : blockedPosition.y) ?? y;
        const effectName = t(`powerTerrainName${data.effect}`);
        AudioService.getInstance().playSfx("powerShieldBlock");
        HapticService.getInstance().medium();
        this.spawnPowerRingPulse(blockedX, blockedY, 3718648);
        this.spawnPowerTerrainVfx("SHIELD", blockedX, blockedY, 3718648);
        this.spawnPowerCallout(
          blockedX,
          blockedY,
          t("powerTerrainBlockedByShield", { effect: effectName }),
          "#7dd3fc"
        );
      } else {
        AudioService.getInstance().playSfx(data.effect === "TRAP" || data.effect === "POISON" ? "powerShieldBlock" : "powerUse");
        HapticService.getInstance().medium();
        this.spawnPowerRingPulse(x, y, profile.accent);
        this.spawnPowerTerrainVfx(data.effect, x, y, profile.accent);
        this.spawnPowerCallout(x, y, callout, `#${profile.accent.toString(16).padStart(6, "0")}`);
      }
      if (data.effect === "PORTAL" && data.fromPosition !== data.toPosition) {
        const visual = this.pieceVisuals.get(data.piece.id);
        const destination = MAIN_PATH_GRID_COORDS[data.toPosition];
        if (visual && destination) {
          const destinationX = (destination.gridX + 0.5) * this.cellSize;
          const destinationY = (destination.gridY + 0.5) * this.cellSize;
          this.tweens.add({
            targets: visual.container,
            alpha: { from: 1, to: 0.12 },
            scale: { from: 1, to: 0.58 },
            duration: 220,
            yoyo: true,
            onYoyo: () => {
              visual.container.setPosition(destinationX, destinationY);
              this.spawnPowerRingPulse(destinationX, destinationY, 10980346);
            },
            onComplete: () => {
              visual.container.setAlpha(1).setScale(1);
              this.updateAllPiecePositions();
            }
          });
        }
        this.spawnPowerRingPulse(x, y, 10980346);
      } else if (data.effect === "POISON") {
        const visual = this.pieceVisuals.get(data.piece.id);
        if (visual) {
          this.tweens.add({ targets: visual.container, angle: { from: -9, to: 9 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => visual.container.setAngle(0) });
        }
        this.spawnPowerRingPulse(x, y, 8702998);
        this.updateAllPiecePositions();
      } else if (data.effect === "FATALITY") {
        this.updateAllPiecePositions();
      } else if (data.stepDelta !== 0) {
        const dir = Math.sign(data.stepDelta);
        const steps = Array.from({ length: Math.abs(data.stepDelta) }, (_, i) => {
          const trackIndex = (data.fromPosition + dir * (i + 1) + 52) % 52;
          const stepCoord = MAIN_PATH_GRID_COORDS[trackIndex];
          return { x: (stepCoord.gridX + 0.5) * this.cellSize, y: (stepCoord.gridY + 0.5) * this.cellSize };
        });
        const origin = MAIN_PATH_GRID_COORDS[data.fromPosition];
        const visual = this.pieceVisuals.get(data.piece.id);
        if (origin && visual) visual.container.setPosition((origin.gridX + 0.5) * this.cellSize, (origin.gridY + 0.5) * this.cellSize);
        if (data.effect === "BOOST" && steps.length > 0) {
          const destination = steps[steps.length - 1];
          this.spawnPowerRingPulse(destination.x, destination.y, profile.accent);
        }
        void this.moveStepByStep(data.piece.id, steps, false, false, false, false);
      } else {
        this.updateAllPiecePositions();
      }
    });
    events.on(GameEventType.FATALITY_STARTED, (data) => {
      this.playFatalitySequence(data);
    });
    events.on(GameEventType.FATALITY_CLIMAX, (data) => {
      this.executeClimaxRespawn(data.capturedPiece.id, data.sequence);
    });
    events.on(GameEventType.FATALITY_ENDED, () => {
      this.restoreCameraAndArena();
    });
    events.on(GameEventType.PIECE_CAPTURED, (data) => {
      if (!data.fatalityHandled) {
        this.playQuickCapturePop(
          data.capturedPiece.id,
          normalizePieceStyleId(data.attackerStyle),
          data.impactCoord
        );
      }
    });
    events.on(GameEventType.BOARD_SYNC, () => {
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
    });
    events.on(GameEventType.PLAYER_FINISHED, (data) => {
      var _a;
      const winnerColor = ((_a = data == null ? void 0 : data.player) == null ? void 0 : _a.color) || PlayerColor.RED;
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
      this.launchGrandVictoryConfetti(winnerColor);
      this.pulseThroneCelebration(winnerColor);
    });
    events.on(GameEventType.GAME_FINISHED, (data) => {
      var _a, _b;
      this.launchGrandVictoryConfetti(((_a = data.winner) == null ? void 0 : _a.color) || PlayerColor.RED);
      this.pulseThroneCelebration(((_b = data.winner) == null ? void 0 : _b.color) || PlayerColor.RED);
    });
    events.on(GameEventType.NO_VALID_MOVES, (data) => {
      var _a;
      if ((_a = data == null ? void 0 : data.player) == null ? void 0 : _a.color) this.updateActiveCourtyardGlow(data.player.color, false);
      this.clearHighlights();
      this.clearPreviewDots();
    });
    events.on(GameEventType.TURN_ENDED, () => {
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
    });
    events.on(
      GameEventType.POWER_USED,
      (data) => {
        const audio = AudioService.getInstance();
        const haptic = HapticService.getInstance();
        audio.playSfx(data.powerId === "SWAP" ? "powerSwap" : "powerUse");
        haptic.medium();
        const def = POWER_CATALOG[data.powerId];
        const accentHex = (def == null ? void 0 : def.accentHex) ?? 16436245;
        const calloutKey = `power${data.powerId}Callout`;
        const calloutText = t(calloutKey);
        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
        const spawnBurstForPiece = (targetPiece, withCallout = true) => {
          let x = this.boardSize / 2;
          let y = this.boardSize / 2;
          if (targetPiece) {
            const pPos = this.engine.getBoardModel().getPiecePixelPosition(targetPiece, allPieces);
            x = pPos.x;
            y = pPos.y;
          }
          this.spawnRadialBurst(x, y, 14, [accentHex, 16777215, 16639626], 78, this.engine.getSpeedMultiplier());
          this.spawnPowerRingPulse(x, y, accentHex);
          if (withCallout) {
            this.spawnPowerCallout(x, y, calloutText, (def == null ? void 0 : def.accentColor) ?? "#fde047");
          }
        };
        if (data.powerId === "SWAP" && data.piece && data.secondaryPiece) {
          spawnBurstForPiece(data.piece, true);
          spawnBurstForPiece(data.secondaryPiece, false);
        } else if (data.piece) {
          spawnBurstForPiece(data.piece, true);
        } else {
          spawnBurstForPiece(void 0, true);
        }
        this.updateAllPiecePositions();
      }
    );
    events.on(
      GameEventType.SHIELD_CONSUMED,
      (data) => {
        if (data.reason === "TERRAIN") {
          this.updateAllPiecePositions();
          return;
        }
        AudioService.getInstance().playSfx("powerShieldBlock");
        HapticService.getInstance().medium();
        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
        let x = this.boardSize / 2;
        let y = this.boardSize / 2;
        if (data.piece) {
          const pos = this.engine.getBoardModel().getPiecePixelPosition(data.piece, allPieces);
          x = pos.x;
          y = pos.y;
        }
        this.spawnRadialBurst(x, y, 16, [3718648, 14742270, 16777215], 86, this.engine.getSpeedMultiplier());
        this.spawnPowerRingPulse(x, y, 3718648);
        this.spawnPowerCallout(x, y, t("powerShieldAbsorbedCallout"), "#7dd3fc");
        this.updateAllPiecePositions();
      }
    );
  }
  spawnPowerRingPulse(x, y, colorHex) {
    const ring = this.add.circle(x, y, 12, colorHex, 0.2);
    ring.setStrokeStyle(3, 16777215, 0.95);
    this.effectsLayer.add(ring);
    this.tweens.add({
      targets: ring,
      radius: 44,
      alpha: 0,
      duration: 420,
      ease: "Cubic.easeOut",
      onComplete: () => ring.destroy()
    });
  }
  spawnPowerTerrainVfx(effect, x, y, accent) {
    const mobile = window.matchMedia("(max-width: 699px)").matches;
    const scale = mobile ? 0.82 : 1;
    const graphic = this.add.graphics({ x, y });
    graphic.setScale(scale);
    this.effectsLayer.add(graphic);
    if (effect === "BOOST") {
      graphic.lineStyle(4, 16707722, 1);
      [-10, 0, 10].forEach((offset) => {
        graphic.lineBetween(offset, 13, offset, -11);
        graphic.lineBetween(offset - 5, -5, offset, -11);
        graphic.lineBetween(offset + 5, -5, offset, -11);
      });
      this.tweens.add({ targets: graphic, y: y - 32, alpha: 0, scale: 1.35 * scale, duration: 520, ease: "Cubic.easeOut", onComplete: () => graphic.destroy() });
      return;
    }
    if (effect === "SHIELD") {
      const dome = this.add.circle(x, y, 12, 3718648, 0.08).setStrokeStyle(3, 14742270, 0.98);
      const inner = this.add.circle(x, y, 6, 8246268, 0.14).setStrokeStyle(1.5, accent, 0.94);
      this.effectsLayer.add([dome, inner]);
      this.tweens.add({ targets: dome, scale: 2.5, alpha: 0, duration: 510, ease: "Back.easeOut", onComplete: () => dome.destroy() });
      this.tweens.add({ targets: inner, scale: 1.5, alpha: 0, duration: 430, ease: "Quad.easeOut", onComplete: () => inner.destroy() });
      graphic.destroy();
      return;
    }
    if (effect === "WALL") {
      graphic.fillStyle(accent, 0.96);
      graphic.lineStyle(2.5, 16775132, 0.98);
      graphic.fillRoundedRect(-16, -15, 11, 30, 3);
      graphic.strokeRoundedRect(-16, -15, 11, 30, 3);
      graphic.fillRoundedRect(5, -15, 11, 30, 3);
      graphic.strokeRoundedRect(5, -15, 11, 30, 3);
      this.tweens.add({ targets: graphic, scaleY: 1.55 * scale, alpha: 0, duration: 560, ease: "Cubic.easeOut", onComplete: () => graphic.destroy() });
      return;
    }
    if (effect === "TRAP") {
      graphic.lineStyle(3.4, 16557477, 1);
      graphic.beginPath();
      graphic.moveTo(-18, -11);
      graphic.lineTo(-7, -5);
      graphic.lineTo(-13, 2);
      graphic.lineTo(0, 5);
      graphic.lineTo(-5, 14);
      graphic.moveTo(11, -15);
      graphic.lineTo(5, -5);
      graphic.lineTo(17, 1);
      graphic.lineTo(7, 9);
      graphic.strokePath();
      this.tweens.add({ targets: graphic, angle: 18, alpha: 0, scale: 1.5 * scale, duration: 500, ease: "Quad.easeOut", onComplete: () => graphic.destroy() });
      return;
    }
    if (effect === "POISON") {
      graphic.fillStyle(10741301, 0.9);
      graphic.lineStyle(1.5, 15531211, 0.9);
      [[-11, 5, 4], [0, -3, 5], [11, 7, 3.5]].forEach(([bx, by, radius]) => {
        graphic.fillCircle(bx, by, radius);
        graphic.strokeCircle(bx, by, radius);
      });
      this.tweens.add({ targets: graphic, y: y - 28, angle: 14, alpha: 0, duration: 650, ease: "Sine.easeOut", onComplete: () => graphic.destroy() });
      return;
    }
    if (effect === "PORTAL") {
      graphic.lineStyle(3, 15324671, 1);
      graphic.strokeEllipse(0, 0, 22, 34);
      graphic.lineStyle(2, accent, 0.96);
      graphic.strokeEllipse(0, 0, 12, 24);
      this.tweens.add({ targets: graphic, angle: 360, scale: 1.8 * scale, alpha: 0, duration: 620, ease: "Cubic.easeOut", onComplete: () => graphic.destroy() });
      return;
    }
    if (effect === "KILL_TRAP") {
      graphic.lineStyle(4, 16737884, 1);
      graphic.lineBetween(-19, -12, -7, -3);
      graphic.lineTo(-15, 5);
      graphic.lineTo(-4, 8);
      graphic.lineTo(-9, 17);
      graphic.moveTo(17, -16);
      graphic.lineTo(7, -7);
      graphic.lineTo(15, 0);
      graphic.lineTo(6, 8);
      graphic.strokePath();
      const flash = this.add.circle(x, y, 8, accent, 0.72).setStrokeStyle(2, 16775132, 0.96);
      this.effectsLayer.add(flash);
      this.tweens.add({ targets: [graphic, flash], alpha: 0, scale: 1.75 * scale, duration: 430, ease: "Cubic.easeOut", onComplete: () => {
        graphic.destroy();
        flash.destroy();
      } });
      return;
    }
    graphic.lineStyle(5, 16724312, 1);
    graphic.lineBetween(-17, -17, 17, 17);
    graphic.lineBetween(17, -17, -17, 17);
    graphic.lineStyle(2, 16775132, 1);
    graphic.strokeCircle(0, 0, 20);
    this.tweens.add({ targets: graphic, angle: 45, scale: 2.1 * scale, alpha: 0, duration: 720, ease: "Back.easeOut", onComplete: () => graphic.destroy() });
  }
  spawnPowerCallout(x, y, text, colorCss, holdMs = 980) {
    const clampedX = Math.max(72, Math.min(this.boardSize - 72, x));
    const clampedY = Math.max(36, y - 24);
    const label = this.add.text(clampedX, clampedY, text, {
      fontSize: `${Math.max(12, Math.min(15, this.cellSize * 0.54))}px`,
      fontFamily: "Cinzel, Georgia, serif",
      fontStyle: "bold",
      color: "#fff4ca",
      stroke: "#090d16",
      strokeThickness: 5
    }).setOrigin(0.5).setPadding(10, 6).setShadow(0, 2, "#000000", 5, true, true);
    const accent = Number.parseInt(colorCss.replace("#", ""), 16) || 16498468;
    const badge = this.add.graphics();
    badge.fillStyle(463654, 0.96);
    badge.lineStyle(1.7, accent, 0.98);
    badge.fillRoundedRect(-label.width / 2 - 5, -label.height / 2 - 3, label.width + 10, label.height + 6, 12);
    badge.strokeRoundedRect(-label.width / 2 - 5, -label.height / 2 - 3, label.width + 10, label.height + 6, 12);
    const callout = this.add.container(clampedX, clampedY, [badge, label]).setDepth(12e3);
    this.effectsLayer.add(callout);
    this.tweens.add({
      targets: callout,
      y: clampedY - 30,
      alpha: 0,
      scale: 1.04,
      duration: holdMs,
      ease: "Cubic.easeOut",
      onComplete: () => callout.destroy()
    });
  }
  highlightValidPieces(validIds) {
    this.clearHighlights();
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const seenTargets = /* @__PURE__ */ new Set();
    validIds.forEach((id) => {
      const visual = this.pieceVisuals.get(id);
      const piece = allPieces.find((p) => p.id === id);
      if (visual && piece) {
        const natural = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        visual.restX = natural.x;
        visual.restY = natural.y;
        visual.restScale = natural.scale;
        visual.container.setPosition(natural.x, natural.y);
        visual.container.setScale(natural.scale);
        this.piecesLayer.bringToTop(visual.container);
        visual.glowRing.setVisible(true).setAlpha(1);
        visual.glowRing.setStrokeStyle(3.8, 16639626, 1);
        const gid = normalizeGuardianId(visual.styleId);
        const targetHeight = this.getTargetHeightForState(gid, piece.state);
        this.setPieceAnimationState(visual, this.getRestingAnimationState(piece.id), targetHeight);
        this.tweens.add({
          targets: visual.container,
          y: natural.y - 6,
          scaleX: natural.scale * 1.1,
          scaleY: natural.scale * 1.1,
          yoyo: true,
          repeat: -1,
          duration: 380,
          ease: "Sine.easeInOut"
        });
        const targetPixel = this.engine.getMoveTargetPixel(id);
        if (targetPixel) {
          const coordKey = `${Math.round(targetPixel.x)}:${Math.round(targetPixel.y)}`;
          if (!seenTargets.has(coordKey)) {
            seenTargets.add(coordKey);
            const tileHighlight = this.add.rectangle(
              targetPixel.x,
              targetPixel.y - 1,
              this.cellSize - 4,
              this.cellSize - 6,
              3718648,
              0.34
            );
            tileHighlight.setStrokeStyle(3, 16638023, 0.98);
            this.effectsLayer.add(tileHighlight);
            this.reachableMarkers.push(tileHighlight);
            const targetRing = this.add.circle(targetPixel.x, targetPixel.y - 1, 14, 16638023, 0.28);
            targetRing.setStrokeStyle(2.4, 14742270, 0.98);
            this.effectsLayer.add(targetRing);
            this.reachableMarkers.push(targetRing);
            this.tweens.add({
              targets: [tileHighlight, targetRing],
              alpha: 0.72,
              scaleX: 1.09,
              scaleY: 1.09,
              yoyo: true,
              repeat: -1,
              duration: 480,
              ease: "Sine.easeInOut"
            });
          }
        }
      }
    });
  }
  clearHighlights() {
    this.clearReachableMarkers();
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    this.pieceVisuals.forEach((visual) => {
      visual.glowRing.setAlpha(0).setVisible(false);
      this.tweens.killTweensOf(visual.container);
      visual.container.setPosition(visual.restX, visual.restY);
      visual.container.setScale(visual.restScale);
      if (visual.pieceId !== this.activeFatalityAttackerId && visual.pieceId !== this.activeFatalityVictimId && !this.activeFatalityJubileeIds.includes(visual.pieceId)) {
        const piece = allPieces.find((p) => p.id === visual.pieceId);
        const gid = normalizeGuardianId(visual.styleId);
        const targetHeight = this.getTargetHeightForState(gid, (piece == null ? void 0 : piece.state) ?? PieceState.BOARD);
        this.setPieceAnimationState(visual, this.getRestingAnimationState(visual.pieceId), targetHeight);
      }
    });
  }
  clearReachableMarkers() {
    this.reachableMarkers.forEach((marker) => {
      this.tweens.killTweensOf(marker);
      marker.destroy();
    });
    this.reachableMarkers = [];
  }
  clearPreviewDots() {
    this.previewDots.forEach((dot) => {
      this.tweens.killTweensOf(dot);
      dot.destroy();
    });
    this.previewDots = [];
  }
  spawnStepDust(x, y, colorHex, isHeavy = false) {
    const count = isHeavy ? 7 : 4;
    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * (isHeavy ? 28 : 18);
      const puff = this.add.circle(
        x + spreadX,
        y + 4,
        isHeavy ? phaser_esm.Math.Between(3, 6) : phaser_esm.Math.Between(2.2, 4.2),
        i % 2 === 0 ? 16317180 : colorHex,
        isHeavy ? 0.68 : 0.48
      );
      this.effectsLayer.add(puff);
      this.tweens.add({
        targets: puff,
        x: puff.x + spreadX * 1.4,
        y: puff.y - phaser_esm.Math.Between(5, isHeavy ? 18 : 12),
        scale: 0.18,
        alpha: 0,
        duration: isHeavy ? 320 : 240,
        ease: "Quad.easeOut",
        onComplete: () => puff.destroy()
      });
    }
  }
  playLandingSquash(visual, isHeavy, speed) {
    return new Promise((resolve) => {
      if (!visual.pawnBody.scene) {
        resolve();
        return;
      }
      this.tweens.add({
        targets: visual.pawnBody,
        scaleX: isHeavy ? 1.16 : 1.1,
        scaleY: isHeavy ? 0.84 : 0.9,
        duration: Math.max(30, Math.round((isHeavy ? 58 : 42) / speed)),
        yoyo: true,
        ease: "Quad.easeOut",
        onComplete: () => {
          if (visual.pawnBody.scene) {
            visual.pawnBody.setScale(1, 1);
            visual.pawnBody.y = 0;
          }
          resolve();
        }
      });
    });
  }
  spawnSafeSanctuaryEffect(x, y) {
    const outer = this.add.circle(x, y, 10, 16639626, 0.24);
    outer.setStrokeStyle(3.2, 16436245, 0.98);
    this.effectsLayer.add(outer);
    const inner = this.add.circle(x, y, 6, 3718648, 0.2);
    inner.setStrokeStyle(2.2, 16777215, 0.95);
    this.effectsLayer.add(inner);
    this.tweens.add({
      targets: outer,
      radius: 44,
      alpha: 0,
      duration: 480,
      ease: "Cubic.easeOut",
      onComplete: () => outer.destroy()
    });
    this.tweens.add({
      targets: inner,
      radius: 30,
      alpha: 0,
      duration: 360,
      ease: "Quad.easeOut",
      onComplete: () => inner.destroy()
    });
    const label = this.add.text(x, y - 22, t("boardSafeCallout"), {
      fontSize: "12px",
      fontFamily: "Cinzel, Georgia, serif",
      fontStyle: "bold",
      color: "#fef08a",
      stroke: "#090d16",
      strokeThickness: 4
    }).setOrigin(0.5);
    this.effectsLayer.add(label);
    this.tweens.add({
      targets: label,
      y: y - 48,
      alpha: 0,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 720,
      ease: "Cubic.easeOut",
      onComplete: () => label.destroy()
    });
  }
  /**
   * True asynchronous cell-by-cell parabolic hop movement with dynamic facing,
   * split easeOutQuad/easeInQuad vertical arc, ground shadow scaling, dust puffs, and squash & stretch.
   */
  async moveStepByStep(pieceId, steps, isFinish, isBaseExit = false, landedOnSafeTile = false, syncPositionsBeforeMove = true) {
    const visual = this.pieceVisuals.get(pieceId);
    if (!visual || steps.length === 0) {
      this.updateAllPiecePositions();
      return;
    }
    const token = ++visual.activeMoveToken;
    visual.isMoving = true;
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const speed = this.engine.getSpeedMultiplier();
    const pal = this.getSeatPalette(visual.color);
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];
    const loco = GUARDIAN_LOCOMOTION[gid];
    const moveHeight = this.getTargetHeightForState(gid, PieceState.BOARD);
    if (syncPositionsBeforeMove) this.updateAllPiecePositions();
    this.stopLivingIdleAnimation(visual);
    this.tweens.killTweensOf(visual.container);
    this.tweens.killTweensOf(visual.pawnBody);
    this.tweens.killTweensOf(visual.shadow);
    this.reparentToLayer(visual.container, this.piecesLayer);
    visual.container.setScale(Math.max(visual.restScale, 1));
    visual.teamBase.setVisible(true).setAlpha(0.92);
    this.setPieceAnimationState(visual, "moveTile", moveHeight, true, {
      loopOverride: -1,
      // Keep each Guardian's authored movement cadence (4–5 frame wing,
      // glide, slither or stomp cycle) instead of squeezing the whole strip
      // into a single 215 ms cell hop. The strip then reads as locomotion
      // across several cells rather than a rapid pose flicker on every step.
      durationOverrideMs: Math.max(240, Math.round(manifest.animations.moveTile.durationMs / speed))
    });
    const isSlither = loco.mode === "slither";
    const isGlide = loco.mode === "glide";
    const isHover = loco.mode === "hover";
    const isLevitate = loco.mode === "levitate";
    const moveDuration = Math.max(1, steps.length) * getStepHopDurationMs(isBaseExit, speed);
    const moveCycleDuration = Math.max(240, Math.round(manifest.animations.moveTile.durationMs / speed));
    const startX = visual.container.x;
    const startY = visual.container.y;
    const startTime = performance.now();
    let crossedStepCount = 0;
    let facingSegment = -1;
    let lastTrailAt = -Infinity;
    if (isBaseExit) {
      this.spawnEntryBurst(startX, startY, pal.accentHex, false);
      haptic.medium();
    }
    if (steps.length > 1) {
      audio.playSfx(manifest.animations.moveTile.sfxKey || "pieceMove");
    }
    const onCellCrossed = (index) => {
      const target = steps[index];
      const isLastStep = index === steps.length - 1;
      if (loco.mode === "stomp" || isLastStep && !isSlither && !isLevitate) {
        this.spawnStepDust(target.x, target.y, pal.accentHex, isBaseExit || isFinish);
      }
      if (isBaseExit) this.spawnEntryBurst(target.x, target.y, pal.accentHex, false);
      if (isLastStep) {
        if (!isFinish) {
          if (landedOnSafeTile && !isBaseExit) {
            audio.playSfx("safeTile");
            this.spawnSafeSanctuaryEffect(target.x, target.y);
          } else {
            audio.playSfx("pieceLand");
          }
        }
      }
      if (isLastStep && !isBaseExit) haptic.light();
    };
    await new Promise((resolve) => {
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: moveDuration,
        // Ease the entire move once, not every square. This preserves momentum through the route.
        ease: "Sine.easeInOut",
        onUpdate: (tween) => {
          if (token !== visual.activeMoveToken || !visual.container.scene) return;
          if (pieceId === this.activeFatalityAttackerId || pieceId === this.activeFatalityVictimId) return;
          const progress = phaser_esm.Math.Clamp(tween.getValue() ?? 0, 0, 1);
          const routePosition = progress * steps.length;
          const segment = Math.min(steps.length - 1, Math.floor(routePosition));
          const segmentProgress = progress >= 1 ? 1 : routePosition - segment;
          const segmentStart = segment === 0 ? { x: startX, y: startY } : steps[segment - 1];
          const target = steps[segment];
          if (segment !== facingSegment) {
            this.updateFacing(visual, segmentStart.x, target.x);
            facingSegment = segment;
          }
          const curX = phaser_esm.Math.Linear(segmentStart.x, target.x, segmentProgress);
          const curY = phaser_esm.Math.Linear(segmentStart.y, target.y, segmentProgress);
          visual.container.setPosition(curX, curY);
          const elapsed = Math.max(0, performance.now() - startTime);
          const phase = elapsed / moveCycleDuration * Math.PI * 2;
          const wave = Math.sin(phase);
          const arc = Math.sin(Math.PI * progress);
          if (isSlither) {
            const stretch = Math.abs(Math.cos(phase)) * 0.035;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = 0;
            visual.pawnBody.angle = wave * 4.2;
            visual.pawnBody.setScale(1 + stretch, 1 - stretch * 0.55);
            visual.shadow.setScale(1.06 + stretch * 0.5, 1);
            visual.shadow.setAlpha(0.56);
            if (elapsed - lastTrailAt >= 150) {
              lastTrailAt = elapsed;
              const trail = this.add.image(curX, curY + 7, "ludo-fx-spark").setTint(loco.trailColor).setScale(0.7).setAlpha(0.45);
              this.effectsLayer.add(trail);
              this.tweens.add({
                targets: trail,
                alpha: 0,
                scale: 0.18,
                duration: Math.round(280 / speed),
                onComplete: () => trail.destroy()
              });
            }
          } else if (isGlide) {
            const lift = isBaseExit ? loco.baseExitApex : loco.hopApex;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = lift * arc + wave * 1.4;
            visual.pawnBody.angle = wave * 2.4;
            visual.pawnBody.setScale(1 + Math.abs(wave) * 0.018, 1 - Math.abs(wave) * 0.012);
            visual.shadow.setScale(1.06, 0.96);
            visual.shadow.setAlpha(0.5);
            if (elapsed - lastTrailAt >= 180) {
              lastTrailAt = elapsed;
              const ripple = this.add.image(curX, curY + 6, "ludo-fx-ring").setTint(12248829).setScale(0.38).setAlpha(0.7);
              this.effectsLayer.add(ripple);
              this.tweens.add({
                targets: ripple,
                scale: 0.85,
                alpha: 0,
                duration: Math.round(320 / speed),
                onComplete: () => ripple.destroy()
              });
            }
          } else if (isLevitate) {
            const entryLift = isBaseExit ? (loco.baseExitApex - loco.hopApex) * arc : 0;
            const bob = Math.sin(phase * 0.7) * loco.wiggleAmp;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = loco.hopApex + entryLift + bob;
            visual.pawnBody.angle = Math.sin(phase * 0.65) * 1.1;
            visual.pawnBody.setScale(1 + wave * 0.016, 1 - wave * 0.016);
            visual.shadow.setScale(0.9, 0.84);
            visual.shadow.setAlpha(0.36);
          } else if (isHover) {
            const entryLift = isBaseExit ? (loco.baseExitApex - loco.hopApex) * arc : 0;
            visual.pawnBody.x = 0;
            visual.pawnBody.y = loco.hopApex + entryLift + wave * loco.wiggleAmp;
            visual.pawnBody.angle = wave * 3.2;
            visual.pawnBody.setScale(1 + Math.abs(wave) * 0.018, 1 - Math.abs(wave) * 0.014);
            visual.shadow.setScale(0.96, 0.88);
            visual.shadow.setAlpha(0.42);
          } else if (loco.mode === "swoop") {
            visual.pawnBody.x = 0;
            visual.pawnBody.y = isBaseExit ? loco.baseExitApex * arc : loco.hopApex * (0.45 + 0.55 * arc);
            visual.pawnBody.angle = progress > 0.76 ? (progress - 0.76) * 24 : 0;
            visual.pawnBody.setScale(1 + Math.abs(wave) * 0.025, 1 - Math.abs(wave) * 0.018);
            visual.shadow.setScale(1 - 0.24 * arc, 1 - 0.24 * arc);
            visual.shadow.setAlpha(0.5 - 0.18 * arc);
          } else {
            const footfall = Math.max(0, Math.sin(phase * 1.6));
            visual.pawnBody.x = 0;
            visual.pawnBody.y = -2.4 * footfall;
            visual.pawnBody.angle = wave * 1.2;
            visual.pawnBody.setScale(1 + footfall * 0.018, 1 - footfall * 0.035);
            visual.shadow.setScale(1.05, 1);
            visual.shadow.setAlpha(0.56);
          }
          const completedSteps = Math.min(steps.length, Math.floor(progress * steps.length + 1e-7));
          while (crossedStepCount < completedSteps) {
            onCellCrossed(crossedStepCount++);
          }
        },
        onComplete: () => {
          if (visual.container.scene) {
            visual.container.setPosition(steps[steps.length - 1].x, steps[steps.length - 1].y);
            visual.restX = steps[steps.length - 1].x;
            visual.restY = steps[steps.length - 1].y;
            while (crossedStepCount < steps.length) onCellCrossed(crossedStepCount++);
            visual.pawnBody.x = 0;
            visual.pawnBody.y = isLevitate ? loco.hopApex : 0;
            visual.pawnBody.angle = 0;
            visual.pawnBody.setScale(1, 1);
            visual.shadow.setScale(1.06, 1.06);
            visual.shadow.setAlpha(0.56);
          }
          resolve();
        }
      });
    });
    if (token !== visual.activeMoveToken || !visual.container.scene) {
      visual.isMoving = false;
      return;
    }
    if (pieceId === this.activeFatalityAttackerId || pieceId === this.activeFatalityVictimId) {
      visual.isMoving = false;
      return;
    }
    if (loco.mode === "stomp") await this.playLandingSquash(visual, isBaseExit || isFinish, speed);
    visual.isMoving = false;
    if (token !== visual.activeMoveToken || !visual.container.scene) return;
    if (pieceId === this.activeFatalityAttackerId || pieceId === this.activeFatalityVictimId) {
      return;
    }
    if (isFinish) {
      this.playCenterVictoryCeremony(visual, speed);
    } else {
      this.setPieceAnimationState(
        visual,
        this.getRestingAnimationState(pieceId),
        this.getTargetHeightForState(gid, PieceState.BOARD),
        true
      );
      this.updateAllPiecePositions();
    }
  }
  /**
   * Celebrates a Guardian entering the Center Throne with pulse ring, 1.12x zoom, 1.3x spotlight scale,
   * complete victoryCenter animation strip, and golden/elemental particle rain.
   */
  playCenterVictoryCeremony(visual, speed) {
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const seatPal = this.getSeatPalette(visual.color);
    const gid = normalizeGuardianId(visual.styleId);
    const manifest = GUARDIANS_MANIFEST[gid];
    const cx = this.boardSize / 2;
    const cy = this.boardSize / 2;
    const centerTargetH = this.getTargetHeightForState(gid, PieceState.FINISHED);
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const finishedModel = allPieces.find((p) => p.id === visual.pieceId);
    const finalSlot = finishedModel ? this.engine.getBoardModel().getPiecePixelPosition(finishedModel, allPieces) : { x: cx, y: cy + 49, scale: 0.72 };
    audio.playSfx(manifest.animations.victoryCenter.sfxKey || "victory");
    haptic.success();
    this.reparentToLayer(visual.container, this.piecesLayer);
    visual.teamBase.setAlpha(0).setVisible(false);
    [16638023, seatPal.accentHex, 16777215].forEach((colHex, idx) => {
      const pulse = this.add.circle(cx, cy, 18 + idx * 6, colHex, 0.2 - idx * 0.04);
      pulse.setStrokeStyle(4 - idx * 0.9, colHex, 0.95);
      this.effectsLayer.add(pulse);
      this.tweens.add({
        targets: pulse,
        radius: 96 + idx * 18,
        alpha: 0,
        duration: Math.round((620 + idx * 120) / speed),
        delay: idx * 65,
        ease: "Cubic.easeOut",
        onComplete: () => pulse.destroy()
      });
    });
    const pillar = this.add.rectangle(cx, cy - 28, 34, 96, seatPal.accentHex, 0.42);
    this.effectsLayer.add(pillar);
    this.tweens.add({
      targets: pillar,
      scaleX: 0.15,
      scaleY: 1.45,
      alpha: 0,
      duration: Math.round(620 / speed),
      ease: "Cubic.easeOut",
      onComplete: () => pillar.destroy()
    });
    if (this.centerCrownGroup) {
      this.tweens.add({
        targets: this.centerCrownGroup,
        scaleX: 1.24,
        scaleY: 1.24,
        duration: Math.round(210 / speed),
        yoyo: true,
        ease: "Back.easeOut"
      });
    }
    if (this.centerSanctumPulse) {
      this.tweens.add({
        targets: this.centerSanctumPulse,
        scale: 1.48,
        alpha: 0.56,
        duration: Math.round(260 / speed),
        yoyo: true,
        ease: "Cubic.easeOut"
      });
    }
    const cam = this.cameras.main;
    const canZoom = cam && !this.activeFatalityAttackerId && !this.engine.isInputBlocked();
    if (canZoom) {
      cam.pan(cx, cy, Math.round(220 / speed), "Cubic.easeOut", true);
      cam.zoomTo(this.baseCameraZoom * 1.1, Math.round(240 / speed), "Cubic.easeOut", true);
    }
    const victoryDurationMs = Math.max(900, Math.round(manifest.animations.victoryCenter.durationMs / speed));
    this.setPieceAnimationState(visual, "victoryCenter", centerTargetH, true, {
      loopOverride: 0,
      durationOverrideMs: victoryDurationMs
    });
    this.tweens.add({
      targets: visual.container,
      x: cx,
      y: cy - 12,
      scaleX: 1.22,
      scaleY: 1.22,
      duration: Math.round(260 / speed),
      ease: "Back.easeOut"
    });
    this.spawnEntryBurst(cx, cy, seatPal.accentHex, true);
    this.spawnVictoryConfetti(cx, cy);
    for (let i = 0; i < 16; i++) {
      const drop = this.add.circle(
        cx + phaser_esm.Math.Between(-74, 74),
        cy - phaser_esm.Math.Between(76, 128),
        phaser_esm.Math.Between(2, 4.5),
        i % 3 === 0 ? 16638023 : i % 3 === 1 ? seatPal.accentHex : 16777215,
        0.92
      );
      this.effectsLayer.add(drop);
      this.tweens.add({
        targets: drop,
        y: cy + phaser_esm.Math.Between(24, 68),
        alpha: 0,
        scale: 0.25,
        duration: Math.round(phaser_esm.Math.Between(580, 920) / speed),
        delay: i * 32,
        ease: "Quad.easeIn",
        onComplete: () => drop.destroy()
      });
    }
    if (this.victoryCeremonyTimer) {
      this.victoryCeremonyTimer.remove(false);
    }
    this.victoryCeremonyTimer = this.time.delayedCall(
      Math.round(Math.min(1150, victoryDurationMs * 0.82)),
      () => {
        if (!this.activeFatalityAttackerId && this.cameras.main) {
          this.cameras.main.pan(this.boardSize / 2, this.boardSize / 2, 240, "Cubic.easeOut", true);
          this.cameras.main.zoomTo(this.baseCameraZoom, 260, "Cubic.easeOut", true);
        }
        if (visual.container.scene && visual.pieceId !== this.activeFatalityAttackerId) {
          this.tweens.add({
            targets: visual.container,
            x: finalSlot.x,
            y: finalSlot.y,
            scaleX: finalSlot.scale,
            scaleY: finalSlot.scale,
            duration: Math.round(320 / speed),
            ease: "Cubic.easeOut",
            onComplete: () => {
              if (!visual.container.scene) return;
              const settleRing = this.add.circle(finalSlot.x, finalSlot.y + 4, 8, seatPal.accentHex, 0.25);
              settleRing.setStrokeStyle(2.2, 16639626, 0.9);
              this.effectsLayer.add(settleRing);
              this.tweens.add({
                targets: settleRing,
                radius: 26,
                alpha: 0,
                duration: 380,
                ease: "Cubic.easeOut",
                onComplete: () => settleRing.destroy()
              });
              this.setPieceAnimationState(visual, "victoryCenter", centerTargetH, true);
              this.updateAllPiecePositions();
            }
          });
        }
      }
    );
  }
  updateAllPiecePositions() {
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const cellGroups = /* @__PURE__ */ new Map();
    allPieces.forEach((piece) => {
      if (piece.state === PieceState.BOARD && piece.boardPosition >= 0) {
        const list = cellGroups.get(piece.boardPosition) || [];
        list.push(piece);
        cellGroups.set(piece.boardPosition, list);
      }
    });
    allPieces.forEach((piece) => {
      var _a;
      const visual = this.pieceVisuals.get(piece.id);
      if (!visual) return;
      if (visual.isMoving) return;
      const isInActiveFatality = piece.id === this.activeFatalityAttackerId || piece.id === this.activeFatalityVictimId || this.activeFatalityJubileeIds.includes(piece.id);
      if (isInActiveFatality) return;
      const targetPos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
      visual.restX = targetPos.x;
      visual.restY = targetPos.y;
      visual.restScale = targetPos.scale;
      this.syncPieceHitArea(visual.container, targetPos.scale);
      if (Math.abs(visual.container.x - targetPos.x) > 0.4 || Math.abs(visual.container.y - targetPos.y) > 0.4 || Math.abs(visual.container.scaleX - targetPos.scale) > 5e-3) {
        this.tweens.add({
          targets: visual.container,
          x: targetPos.x,
          y: targetPos.y,
          scaleX: targetPos.scale,
          scaleY: targetPos.scale,
          duration: 180,
          ease: "Cubic.easeOut"
        });
      }
      const gid = normalizeGuardianId(visual.styleId);
      const metrics = GUARDIAN_SPRITE_METRICS[gid];
      const forwardDx = getForwardDirectionDx(piece);
      if (forwardDx !== null && Math.abs(forwardDx) > 0) {
        visual.facingFlipX = resolveFlipXForTarget(
          metrics.defaultFacing,
          0,
          forwardDx,
          visual.facingFlipX,
          0.1
        );
        visual.pawnSprite.setFlipX(visual.facingFlipX);
      }
      const restingState = piece.state === PieceState.BASE ? "offArena" : piece.state === PieceState.FINISHED ? "victoryCenter" : "idle";
      const targetHeight = this.getTargetHeightForState(gid, piece.state);
      this.setPieceAnimationState(visual, restingState, targetHeight);
      if (piece.state === PieceState.BOARD && piece.boardPosition >= 0) {
        const group = cellGroups.get(piece.boardPosition) || [];
        const isFirstInGroup = ((_a = group[0]) == null ? void 0 : _a.id) === piece.id;
        if (group.length > 1 && isFirstInGroup && visual.badge && visual.badgeText) {
          visual.badgeText.setText("");
          if (visual.badgePips) {
            visual.badgePips.clear();
            const count = Math.min(4, group.length);
            const spacing = count >= 4 ? 9 : 10;
            const startX = -((count - 1) * spacing) / 2;
            group.slice(0, 4).forEach((member, idx) => {
              const memberPal = this.getSeatPalette(member.color);
              const px = startX + idx * spacing;
              visual.badgePips.fillStyle(memberPal.accentHex, 1);
              visual.badgePips.fillCircle(px, 0, 3.8);
              visual.badgePips.lineStyle(1.1, 132631, 0.95);
              visual.badgePips.strokeCircle(px, 0, 3.8);
            });
          } else {
            visual.badgeText.setText(`x${group.length}`);
          }
          const invScale = 1 / Math.max(0.42, targetPos.scale);
          const cellOrigin = this.engine.getBoardModel().gridToPixel(
            MAIN_PATH_GRID_COORDS[piece.boardPosition].gridX,
            MAIN_PATH_GRID_COORDS[piece.boardPosition].gridY
          );
          const badgeOffsetX = 0;
          const badgeOffsetY = -Math.max(17, this.cellSize * 0.56);
          visual.badge.setScale(invScale);
          visual.badge.setPosition(
            (badgeOffsetX - (targetPos.x - cellOrigin.x)) * invScale,
            (badgeOffsetY - (targetPos.y - cellOrigin.y)) * invScale
          );
          visual.badge.setVisible(true).setAlpha(1);
          this.piecesLayer.bringToTop(visual.container);
        } else if (visual.badge) {
          visual.badge.setAlpha(0).setVisible(false);
        }
        const isSafe = SAFE_CELL_INDICES.includes(piece.boardPosition);
        if (visual.shieldGraphic) {
          const showSafeShield = isSafe && group.length === 1;
          visual.shieldGraphic.setVisible(showSafeShield).setAlpha(showSafeShield ? 0.95 : 0);
        }
        this.syncPieceStatusIndicator(visual, piece, targetPos.scale);
        if (visual.powerRingGraphic) {
          const activePlayer = this.engine.getActivePlayer();
          const hasImpulse = Boolean(activePlayer && activePlayer.id === piece.playerId && activePlayer.activeImpulseBonus > 0);
          const powerKey = piece.isWall ? "W" : piece.shielded ? "S" : piece.frozen ? "F" : hasImpulse ? "I" : "0";
          if (visual.lastPowerRingKey !== powerKey) {
            visual.lastPowerRingKey = powerKey;
            visual.powerRingGraphic.clear();
            if (powerKey === "W") {
              visual.powerRingGraphic.fillStyle(7877903, 0.36);
              visual.powerRingGraphic.fillEllipse(0, 2, 52, 20);
              visual.powerRingGraphic.lineStyle(3.2, 16096779, 0.96);
              visual.powerRingGraphic.strokeEllipse(0, 2, 52, 20);
              visual.powerRingGraphic.lineStyle(1.6, 16708551, 0.9);
              visual.powerRingGraphic.strokeEllipse(0, 2, 58, 24);
              visual.powerRingGraphic.setVisible(true).setAlpha(1);
            } else if (powerKey === "S") {
              visual.powerRingGraphic.fillStyle(165063, 0.24);
              visual.powerRingGraphic.fillEllipse(0, 2, 50, 19);
              visual.powerRingGraphic.lineStyle(2.8, 3718648, 0.96);
              visual.powerRingGraphic.strokeEllipse(0, 2, 50, 19);
              visual.powerRingGraphic.lineStyle(1.5, 14742270, 0.92);
              visual.powerRingGraphic.strokeEllipse(0, 2, 56, 23);
              visual.powerRingGraphic.setVisible(true).setAlpha(1);
            } else if (powerKey === "F") {
              visual.powerRingGraphic.fillStyle(1400437, 0.34);
              visual.powerRingGraphic.fillEllipse(0, 2, 52, 20);
              visual.powerRingGraphic.lineStyle(2.8, 6809849, 0.96);
              visual.powerRingGraphic.strokeEllipse(0, 2, 54, 21);
              visual.powerRingGraphic.setVisible(true).setAlpha(1);
            } else if (powerKey === "I") {
              visual.powerRingGraphic.lineStyle(2.4, 16436245, 0.9);
              visual.powerRingGraphic.strokeEllipse(0, 2, 48, 18);
              visual.powerRingGraphic.setVisible(true).setAlpha(0.9);
            } else {
              visual.powerRingGraphic.setAlpha(0).setVisible(false);
            }
          }
        }
      } else {
        if (visual.badge) visual.badge.setAlpha(0).setVisible(false);
        if (visual.shieldGraphic) visual.shieldGraphic.setAlpha(0).setVisible(false);
        if (visual.powerRingGraphic && visual.lastPowerRingKey !== "0") {
          visual.lastPowerRingKey = "0";
          visual.powerRingGraphic.clear();
          visual.powerRingGraphic.setAlpha(0).setVisible(false);
        }
        if (visual.statusGraphic && visual.lastStatusKey !== "0") {
          visual.lastStatusKey = "0";
          visual.statusGraphic.clear();
          visual.statusGraphic.setAlpha(0).setVisible(false);
        }
      }
    });
  }
  syncPieceStatusIndicator(visual, piece, targetScale) {
    const graphic = visual.statusGraphic;
    if (!graphic) return;
    const statusKey = `${piece.shielded ? 1 : 0}${piece.frozen ? 1 : 0}${piece.isWall ? 1 : 0}:${targetScale.toFixed(2)}`;
    if (visual.lastStatusKey === statusKey) return;
    visual.lastStatusKey = statusKey;
    graphic.clear();
    const statuses = [
      ...piece.shielded ? [{ kind: "shield", color: 3718648 }] : [],
      ...piece.frozen ? [{ kind: "frozen", color: 6809849 }] : [],
      ...piece.isWall ? [{ kind: "wall", color: 16096779 }] : []
    ];
    if (statuses.length === 0) {
      graphic.setAlpha(0).setVisible(false);
      return;
    }
    const inverseScale = 1 / Math.max(0.42, targetScale);
    const radius = 13;
    const spacing = 27;
    const badgeY = -Math.max(50, this.cellSize * 1.05);
    graphic.setPosition(0, 0).setScale(inverseScale).setVisible(true).setAlpha(1);
    statuses.forEach((status, index) => {
      const cx = (index - (statuses.length - 1) / 2) * spacing;
      const cy = badgeY;
      graphic.fillStyle(463654, 0.98).fillCircle(cx, cy, radius);
      graphic.lineStyle(2.1, status.color, 1).strokeCircle(cx, cy, radius);
      graphic.lineStyle(1.45, 16775132, 0.98);
      if (status.kind === "shield") {
        const points = [
          new phaser_esm.Math.Vector2(cx, cy - 8),
          new phaser_esm.Math.Vector2(cx + 6, cy - 5),
          new phaser_esm.Math.Vector2(cx + 5, cy + 2),
          new phaser_esm.Math.Vector2(cx, cy + 8),
          new phaser_esm.Math.Vector2(cx - 5, cy + 2),
          new phaser_esm.Math.Vector2(cx - 6, cy - 5)
        ];
        graphic.fillStyle(status.color, 0.34).fillPoints(points, true).strokePoints(points, true);
        graphic.lineBetween(cx - 3, cy, cx - 0.5, cy + 2.5);
        graphic.lineBetween(cx - 0.5, cy + 2.5, cx + 4, cy - 3);
      } else if (status.kind === "frozen") {
        for (let branch = 0; branch < 3; branch++) {
          const angle = branch * Math.PI / 3;
          const dx = Math.cos(angle) * 7;
          const dy = Math.sin(angle) * 7;
          graphic.lineBetween(cx - dx, cy - dy, cx + dx, cy + dy);
        }
      } else {
        graphic.fillStyle(status.color, 0.52);
        graphic.fillRoundedRect(cx - 7, cy - 6, 6, 5, 1).strokeRoundedRect(cx - 7, cy - 6, 6, 5, 1);
        graphic.fillRoundedRect(cx + 1, cy - 6, 6, 5, 1).strokeRoundedRect(cx + 1, cy - 6, 6, 5, 1);
        graphic.fillRoundedRect(cx - 3, cy + 1, 6, 5, 1).strokeRoundedRect(cx - 3, cy + 1, 6, 5, 1);
      }
    });
  }
  trackFatalityNode(node) {
    this.fatalityNodes.push(node);
    return node;
  }
  clearFatalityVisuals() {
    this.fatalityTimers.forEach((t2) => t2.remove(false));
    this.fatalityTimers = [];
    this.fatalityNodes.forEach((n) => {
      this.tweens.killTweensOf(n);
      if (n.scene) n.destroy();
    });
    this.fatalityNodes = [];
    if (this.fatalityVignette) {
      this.tweens.killTweensOf(this.fatalityVignette);
      this.fatalityVignette.destroy();
      this.fatalityVignette = null;
    }
  }
  /**
   * Quick subtle respawn when Fatalities are set to OFF or skipped by CRITICAL_ONLY threshold
   */
  playQuickCapturePop(capturedPieceId, attackerStyle, impactCoord) {
    const victimVisual = this.pieceVisuals.get(capturedPieceId);
    if (!victimVisual) return;
    const guardian = getGuardianConfig(attackerStyle);
    const ix = impactCoord ? impactCoord.x : victimVisual.container.x;
    const iy = impactCoord ? impactCoord.y : victimVisual.container.y;
    AudioService.getInstance().playSfx("capture");
    HapticService.getInstance().medium();
    this.spawnRadialBurst(ix, iy, 12, [guardian.corPrimariaHex, guardian.corSecundariaHex, 16777215], 80, this.engine.getSpeedMultiplier());
    const piece = this.engine.getState().players.flatMap((p) => p.pieces).find((p) => p.id === capturedPieceId);
    if (!piece) return;
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const basePos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
    victimVisual.restX = basePos.x;
    victimVisual.restY = basePos.y;
    victimVisual.restScale = basePos.scale;
    const victimGid = normalizeGuardianId(victimVisual.styleId);
    this.setPieceAnimationState(victimVisual, "offArena", this.getTargetHeightForState(victimGid, PieceState.BASE), true);
    this.tweens.add({
      targets: victimVisual.container,
      x: basePos.x,
      y: basePos.y,
      scaleX: basePos.scale,
      scaleY: basePos.scale,
      duration: 280,
      ease: "Cubic.easeOut"
    });
  }
  /**
   * Full Mortal-Kombat-inspired Fatality pipeline:
   * 1) Dark vignette on fatalityVignetteLayer (0.65 alpha) + smooth camera zoom (1.20-1.25x)
   * 2) Attacker & Victim elevated onto fatalityStageLayer at 1.46x scale (pop 3D effect)
   * 3) Real hitstop freeze (125-155ms) with crisp white/elemental flash + facing locked BEFORE frame 0
   * 4) Complete fatality sprite sheet animation (`fatality_0..N-1`) normalized via SpriteMetrics
   * 5) Signature floor fracture/puddle/ring decal persisting for 2 full rounds on decalsLayer
   * 6) Victim shakes, launches/dissolves at climax, and Skip/2x cleanly restores everything
   */
  playFatalitySequence(data) {
    var _a;
    this.clearFatalityVisuals();
    const { sequence, guardian, attackerPieceId, capturedPiece, impactCoord, allyJubileePieceIds } = data;
    const victimVisual = this.pieceVisuals.get(capturedPiece.id);
    if (!victimVisual) return;
    const attackerVisual = attackerPieceId ? this.pieceVisuals.get(attackerPieceId) : void 0;
    const manifest = GUARDIANS_MANIFEST[guardian.id];
    const speed = this.engine.getSpeedMultiplier();
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const stageScale = getFatalityStageScale(sequence.reduced);
    const ix = impactCoord ? impactCoord.x : victimVisual.container.x;
    const iy = impactCoord ? impactCoord.y : victimVisual.container.y;
    this.activeFatalityAttackerId = attackerPieceId;
    this.activeFatalityOriginalStyle = attackerVisual == null ? void 0 : attackerVisual.styleId;
    this.activeFatalityVictimId = capturedPiece.id;
    this.activeFatalityJubileeIds = allyJubileePieceIds ? [...allyJubileePieceIds] : [];
    this.activeFatalityImpactCoord = { x: ix, y: iy };
    this.climaxVisualPlayed = false;
    this.pieceVisuals.forEach((v) => {
      if (v.badge) {
        v.badge.setAlpha(0).setVisible(false);
      }
    });
    this.spawnSignatureFatalityDecal(ix, iy, guardian.id);
    const vignette = this.add.rectangle(
      this.boardSize / 2,
      this.boardSize / 2,
      this.boardSize + 1200,
      this.boardSize + 1200,
      132366,
      0
    );
    this.fatalityVignetteLayer.add(vignette);
    this.fatalityVignette = vignette;
    const mobile = window.matchMedia("(max-width: 699px)").matches;
    const targetAlpha = sequence.reduced ? 0.42 : mobile ? Math.min(0.76, guardian.cameraPreset.vignetteAlpha) : guardian.cameraPreset.vignetteAlpha;
    this.tweens.add({
      targets: vignette,
      alpha: targetAlpha,
      duration: Math.max(90, sequence.hitstopMs),
      ease: "Quad.easeOut"
    });
    const offsetDir = attackerVisual && attackerVisual.container.x <= ix ? -1 : 1;
    const stageSpread = mobile ? 36 : 34;
    const edgeMargin = 44;
    const rawVictimX = ix - offsetDir * stageSpread;
    const rawAttackerX = ix + offsetDir * stageSpread;
    const stageVictimX = Math.max(edgeMargin, Math.min(this.boardSize - edgeMargin, rawVictimX));
    const stageAttackerX = Math.max(edgeMargin, Math.min(this.boardSize - edgeMargin, rawAttackerX));
    const stageY = Math.max(edgeMargin + 10, Math.min(this.boardSize - edgeMargin, iy));
    victimVisual.activeMoveToken++;
    this.stopLivingIdleAnimation(victimVisual);
    this.tweens.killTweensOf(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.pawnBody);
    this.reparentToLayer(victimVisual.container, this.fatalityStageLayer);
    victimVisual.container.setPosition(stageVictimX, stageY);
    victimVisual.container.setScale(stageScale * 0.78);
    victimVisual.pawnSprite.setTint(16777215).setTintMode(phaser_esm.TintModes.FILL);
    this.fatalityTimers.push(
      this.time.delayedCall(sequence.hitstopMs, () => {
        if (victimVisual.pawnSprite.scene) {
          victimVisual.pawnSprite.clearTint().setTintMode(phaser_esm.TintModes.MULTIPLY);
        }
      })
    );
    if (attackerVisual) {
      attackerVisual.activeMoveToken++;
      attackerVisual.isMoving = false;
      this.stopLivingIdleAnimation(attackerVisual);
      this.tweens.killTweensOf(attackerVisual.container);
      this.tweens.killTweensOf(attackerVisual.pawnBody);
      attackerVisual.styleId = guardian.styleId;
      this.reparentToLayer(attackerVisual.container, this.fatalityStageLayer);
      this.fatalityStageLayer.bringToTop(attackerVisual.container);
      attackerVisual.container.setPosition(stageAttackerX, stageY);
      attackerVisual.container.setScale(sequence.reduced ? stageScale : stageScale * 1.12);
      attackerVisual.pawnBody.setAlpha(1);
      attackerVisual.pawnBody.setPosition(0, 0);
      this.faceTarget(attackerVisual, stageVictimX);
      this.faceTarget(victimVisual, stageAttackerX);
      const normH = this.getTargetHeightForState(guardian.id, PieceState.BOARD);
      const beats = GUARDIAN_FATALITY_BEATS[guardian.id];
      (_a = attackerVisual.pawnSprite.anims) == null ? void 0 : _a.stop();
      if (beats && beats[0]) {
        this.applyFatalityBeatTexture(attackerVisual, guardian.id, beats[0], normH);
      }
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        scaleX: 1.12,
        scaleY: 0.9,
        y: 3,
        duration: Math.max(70, sequence.hitstopMs),
        ease: "Sine.easeOut"
      });
    }
    const cam = this.cameras.main;
    if (cam && !sequence.reduced) {
      const targetZoom = this.baseCameraZoom * guardian.cameraPreset.zoom;
      const halfViewW = Math.min(this.boardSize * 0.45, this.scale.width / (2 * Math.max(0.25, targetZoom)));
      const halfViewH = Math.min(this.boardSize * 0.45, this.scale.height / (2 * Math.max(0.25, targetZoom)));
      const focusX = (stageAttackerX + stageVictimX) * 0.5;
      const panX = Math.max(halfViewW, Math.min(this.boardSize - halfViewW, focusX));
      const panY = Math.max(halfViewH, Math.min(this.boardSize - halfViewH, stageY));
      cam.pan(panX, panY, Math.round(240 / speed), "Cubic.easeOut", true);
      cam.zoomTo(targetZoom, Math.round(260 / speed), "Cubic.easeOut", true);
    }
    const hitstopTimer = this.time.delayedCall(sequence.hitstopMs, () => {
      var _a2;
      audio.playSfx(guardian.sfxKey);
      haptic.heavy();
      if (cam) {
        const shakeIntensity = sequence.reduced ? guardian.cameraPreset.shakeIntensity * 0.4 : guardian.cameraPreset.shakeIntensity;
        cam.shake(
          Math.round(guardian.cameraPreset.shakeDurationMs / speed),
          shakeIntensity
        );
      }
      if (attackerVisual) {
        (_a2 = attackerVisual.pawnSprite.anims) == null ? void 0 : _a2.resume();
        this.playGuardianCombatChoreography(attackerVisual, victimVisual, ix, iy, guardian, sequence, speed);
      } else {
        this.spawnFatalityCallout(ix, iy, guardian, sequence);
      }
      if (this.activeFatalityJubileeIds.length > 0) {
        if (manifest.animations.allyJubilee.sfxKey) {
          const jubileeSfx = manifest.animations.allyJubilee.sfxKey;
          this.fatalityTimers.push(
            this.time.delayedCall(Math.round(520 / speed), () => {
              audio.playSfx(jubileeSfx);
            })
          );
        }
        const jubileeDurationMs = Math.max(700, Math.round(manifest.animations.allyJubilee.durationMs / speed));
        this.activeFatalityJubileeIds.forEach((allyId, idx) => {
          const allyVisual = this.pieceVisuals.get(allyId);
          if (!allyVisual) return;
          const allyGid = normalizeGuardianId(allyVisual.styleId);
          const allyTargetH = GUARDIAN_SPRITE_METRICS[allyGid].targetHeightPx;
          this.piecesLayer.bringToTop(allyVisual.container);
          this.stopLivingIdleAnimation(allyVisual);
          this.tweens.killTweensOf(allyVisual.pawnBody);
          const startDelay = idx * 80;
          this.fatalityTimers.push(
            this.time.delayedCall(startDelay, () => {
              if (!allyVisual.container.scene) return;
              this.setPieceAnimationState(allyVisual, "allyJubilee", allyTargetH, true, {
                loopOverride: 0,
                durationOverrideMs: jubileeDurationMs
              });
              this.tweens.add({
                targets: allyVisual.pawnBody,
                y: -18,
                scaleX: 1.18,
                scaleY: 1.18,
                angle: idx % 2 === 0 ? 7 : -7,
                yoyo: true,
                repeat: sequence.reduced ? 0 : 1,
                duration: Math.round(230 / speed),
                ease: "Back.easeOut"
              });
              if (!sequence.reduced) {
                this.spawnRadialBurst(
                  allyVisual.container.x,
                  allyVisual.container.y - 16,
                  10,
                  [16639626, guardian.corPrimariaHex, guardian.corSecundariaHex, 16777215],
                  48,
                  speed
                );
              }
            })
          );
        });
      }
      this.spawnGuardianElementalVFX(ix, iy, guardian, speed, sequence.reduced);
    });
    this.fatalityTimers.push(hitstopTimer);
  }
  spawnFatalityCallout(ix, iy, guardian, sequence) {
    if (window.matchMedia("(max-width: 699px)").matches) return;
    const localized = getLocalizedGuardian(guardian.id);
    const callout = this.trackFatalityNode(
      this.add.text(ix, iy - 92, `${localized.fatalityName.toUpperCase()}!`, {
        fontSize: "15px",
        fontFamily: "Fraunces, Georgia, serif",
        fontStyle: "bold",
        color: "#fde68a",
        stroke: "#090d16",
        strokeThickness: 5
      }).setOrigin(0.5)
    );
    this.fatalityStageLayer.add(callout);
    this.tweens.add({
      targets: callout,
      y: iy - 130,
      scaleX: 1.12,
      scaleY: 1.12,
      alpha: 0,
      duration: Math.max(520, sequence.totalDurationMs - sequence.hitstopMs),
      ease: "Cubic.easeOut"
    });
  }
  applyFatalityBeatTexture(visual, gid, beat, normH) {
    if (beat.customTexture === "phoenix-nobase" && this.textures.exists(PHOENIX_NOBASE_TEXTURE_KEY)) {
      const idx = Math.max(0, Math.min(5, beat.customFrameIndex ?? 0));
      visual.pawnSprite.setTexture(PHOENIX_NOBASE_TEXTURE_KEY, idx);
      const scale = normH * 1.18 / PHOENIX_NOBASE_FRAME_HEIGHT;
      visual.pawnSprite.setDisplaySize(
        Math.round(PHOENIX_NOBASE_FRAME_WIDTH * scale),
        Math.round(PHOENIX_NOBASE_FRAME_HEIGHT * scale)
      );
      visual.pawnSprite.setOrigin(0.5, 0.93);
      return;
    }
    const baseAtlasKey = getAtlasTextureKey(gid);
    if (!this.textures.exists(baseAtlasKey)) return;
    const tex = this.textures.get(baseAtlasKey);
    const frameKey = tex.has(beat.frame) ? beat.frame : "idle_0";
    visual.pawnSprite.setTexture(baseAtlasKey, frameKey);
    this.applyNormalizedSpriteSize(visual, beat.strip, normH);
  }
  /**
   * True 60fps real-time 6-beat Guardian Fatality choreography.
   * Every beat plays cleanly from baseAtlas (or pedestal-free Phoenix strip),
   * with tailored locomotion, landing shockwaves, dust bursts, beams, and camera shake.
   */
  playGuardianCombatChoreography(attackerVisual, victimVisual, ix, iy, guardian, sequence, speed) {
    const gid = guardian.id;
    const attackStartX = attackerVisual.container.x;
    const targetVictimX = victimVisual.container.x;
    const dirSign = attackStartX <= targetVictimX ? 1 : -1;
    this.faceTarget(attackerVisual, targetVictimX);
    this.spawnFatalityCallout(ix, iy, guardian, sequence);
    if (sequence.reduced) {
      this.tweens.add({
        targets: attackerVisual.pawnBody,
        scaleX: 1.12,
        scaleY: 1.12,
        y: -10,
        angle: 0,
        alpha: 1,
        duration: Math.round(360 / speed),
        ease: "Back.easeOut"
      });
      return;
    }
    const totalActionMs = Math.max(1150, sequence.totalDurationMs - sequence.hitstopMs);
    const normH = GUARDIAN_SPRITE_METRICS[gid].targetHeightPx;
    const beats = GUARDIAN_FATALITY_BEATS[gid];
    const cam = this.cameras.main;
    this.tweens.add({
      targets: victimVisual.pawnBody,
      x: 6,
      angle: 6,
      yoyo: true,
      repeat: Math.max(6, Math.floor(totalActionMs / 95)),
      duration: Math.max(38, Math.round(48 / speed))
    });
    let elapsedMs = 0;
    beats.forEach((beat, idx) => {
      const beatDurMs = Math.max(120, Math.round(totalActionMs * beat.durationRatio));
      const startAt = idx === 0 ? 0 : elapsedMs;
      elapsedMs += beatDurMs;
      const runBeat = () => {
        if (!attackerVisual.pawnSprite.scene || !attackerVisual.container.scene) return;
        this.applyFatalityBeatTexture(attackerVisual, gid, beat, normH);
        this.faceTarget(attackerVisual, targetVictimX);
        if (beat.shake && cam) {
          cam.shake(Math.round(Math.min(480, beatDurMs * 1.1) / speed), beat.shake);
        }
        if (victimVisual.container.scene && (beat.shake || beat.fxCue === "impact" || beat.fxCue === "show")) {
          this.tweens.add({
            targets: victimVisual.pawnBody,
            x: dirSign * 9,
            scaleX: 1.16,
            scaleY: 0.82,
            angle: dirSign * 14,
            duration: Math.max(55, Math.round(85 / speed)),
            yoyo: true,
            ease: "Quad.easeOut"
          });
          victimVisual.pawnSprite.setTint(16764117).setTintMode(phaser_esm.TintModes.FILL);
          this.fatalityTimers.push(
            this.time.delayedCall(Math.max(55, Math.round(90 / speed)), () => {
              if (victimVisual.pawnSprite.scene) {
                victimVisual.pawnSprite.clearTint().setTintMode(phaser_esm.TintModes.MULTIPLY);
              }
            })
          );
        }
        this.tweens.killTweensOf(attackerVisual.pawnBody);
        if (gid === "shadow-oni") {
          if (beat.motion === "crouch") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              x: -dirSign * 10,
              y: 4,
              scaleX: 1.12,
              scaleY: 0.88,
              angle: -dirSign * 6,
              duration: Math.round(beatDurMs * 0.85),
              ease: "Sine.easeOut"
            });
          } else if (beat.motion === "charge") {
            this.tweens.add({
              targets: attackerVisual.container,
              x: phaser_esm.Math.Linear(attackStartX, ix - dirSign * 22, 0.55),
              y: iy,
              duration: Math.round(beatDurMs * 0.92),
              ease: "Quad.easeIn"
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              x: 0,
              y: -14,
              scaleX: 1.06,
              scaleY: 1.06,
              angle: -dirSign * 8,
              duration: Math.round(beatDurMs * 0.9),
              ease: "Quad.easeOut"
            });
          } else if (beat.motion === "leap") {
            const startX = attackerVisual.container.x;
            let ghosts = 0;
            this.tweens.addCounter({
              from: 0,
              to: 1,
              duration: Math.round(beatDurMs * 0.96),
              ease: "Linear",
              onUpdate: (tw) => {
                if (!attackerVisual.container.scene) return;
                const p = tw.getValue() ?? 0;
                const cx = phaser_esm.Math.Linear(startX, ix - dirSign * 12, p);
                const arc = Math.sin(p * Math.PI);
                attackerVisual.container.setPosition(cx, iy);
                attackerVisual.pawnBody.y = -82 * arc;
                attackerVisual.pawnBody.angle = phaser_esm.Math.Linear(-10 * dirSign, 10 * dirSign, p);
                attackerVisual.pawnBody.setScale(1.1 + 0.1 * arc, 1.1 + 0.1 * arc);
                if (p > 0.15 && Math.floor(p * 6) > ghosts) {
                  ghosts++;
                  const ghost = this.trackFatalityNode(
                    this.add.circle(cx, iy + attackerVisual.pawnBody.y - 14, 16, 11032055, 0.45)
                  );
                  this.fatalityStageLayer.add(ghost);
                  this.fatalityStageLayer.sendToBack(ghost);
                  this.tweens.add({
                    targets: ghost,
                    scale: 0.2,
                    alpha: 0,
                    duration: Math.round(240 / speed),
                    onComplete: () => ghost.destroy()
                  });
                }
              }
            });
          } else if (beat.motion === "slam") {
            attackerVisual.container.setPosition(ix - dirSign * 12, iy);
            attackerVisual.pawnBody.setPosition(0, 0);
            attackerVisual.pawnBody.setAngle(0);
            attackerVisual.pawnBody.setScale(1.22, 0.84);
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              scaleX: 1.04,
              scaleY: 1.04,
              duration: Math.round(beatDurMs * 0.55),
              ease: "Back.easeOut"
            });
            this.spawnRadialBurst(
              ix,
              iy + 4,
              18,
              [14202110, 11032055, 15197668, 5774471],
              108,
              speed,
              this.fatalityStageLayer
            );
            this.spawnShockwaveRing(ix, iy + 6, 12616956, 118, speed);
          } else if (beat.motion === "roar") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -14,
              scaleX: 1.14,
              scaleY: 1.14,
              angle: 0,
              yoyo: true,
              duration: Math.round(beatDurMs * 0.5),
              ease: "Back.easeOut"
            });
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 0,
              scaleX: 1.1,
              scaleY: 1.1,
              angle: dirSign * 3,
              duration: Math.round(beatDurMs * 0.75),
              ease: "Back.easeOut"
            });
          }
        } else if (gid === "solar-phoenix") {
          if (beat.motion === "hover") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -26,
              scaleX: 1.08,
              scaleY: 1.08,
              duration: Math.round(beatDurMs * 0.9),
              ease: "Sine.easeOut"
            });
          } else if (beat.motion === "swoop") {
            const targetX = idx === 1 ? ix - dirSign * 26 : ix + dirSign * 22;
            this.tweens.add({
              targets: attackerVisual.container,
              x: targetX,
              y: iy,
              duration: Math.round(beatDurMs * 0.95),
              ease: "Sine.easeInOut"
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: idx === 1 ? -62 : -44,
              angle: idx === 1 ? dirSign * 14 : -dirSign * 10,
              scaleX: 1.14,
              scaleY: 1.14,
              duration: Math.round(beatDurMs * 0.9),
              ease: "Sine.easeInOut"
            });
            this.spawnRadialBurst(ix, iy - 24, 10, [16707722, 16347926, 15680580], 76, speed, this.fatalityStageLayer);
          } else if (beat.motion === "dive") {
            this.tweens.add({
              targets: attackerVisual.container,
              x: ix,
              y: iy,
              duration: Math.round(beatDurMs * 0.6),
              ease: "Cubic.easeIn"
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -8,
              angle: 0,
              scaleX: 1.24,
              scaleY: 1.24,
              duration: Math.round(beatDurMs * 0.55),
              ease: "Back.easeOut"
            });
            this.spawnRadialBurst(ix, iy - 8, 22, [16777215, 16707722, 16347926, 14427686], 132, speed, this.fatalityStageLayer);
            this.spawnShockwaveRing(ix, iy, 16486972, 134, speed);
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: beat.motion === "ascend" ? -52 : -62,
              angle: 0,
              scaleX: 1.26,
              scaleY: 1.26,
              duration: Math.round(beatDurMs * 0.8),
              ease: "Back.easeOut"
            });
          }
        } else if (gid === "astral-golem") {
          if (beat.motion === "coil" || beat.motion === "crouch") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -6,
              scaleX: 1.05 + idx * 0.06,
              scaleY: 1.05 + idx * 0.06,
              duration: Math.round(beatDurMs * 0.85),
              ease: "Sine.easeInOut"
            });
          } else if (beat.motion === "hover" || beat.motion === "crown") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: beat.motion === "crown" ? -38 : -26,
              scaleX: 1.14,
              scaleY: 1.14,
              duration: Math.round(beatDurMs * 0.85),
              ease: "Back.easeOut"
            });
            this.spawnShockwaveRing(ix, iy - 12, 12616956, 96, speed);
          } else if (beat.motion === "beam") {
            const pillar = this.trackFatalityNode(
              this.add.rectangle(ix, iy - 140, 48, 300, 12616956, 0.82)
            );
            pillar.setStrokeStyle(3, 16777215, 0.95);
            this.fatalityStageLayer.add(pillar);
            this.tweens.add({
              targets: pillar,
              scaleX: 1.75,
              alpha: 0,
              duration: Math.round(beatDurMs * 1.15),
              ease: "Quad.easeOut",
              onComplete: () => pillar.destroy()
            });
            this.spawnRadialBurst(ix, iy - 14, 24, [16777215, 15324671, 11032055, 7020968], 140, speed, this.fatalityStageLayer);
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -46,
              scaleX: 1.24,
              scaleY: 1.24,
              duration: Math.round(beatDurMs * 0.4),
              yoyo: true,
              ease: "Back.easeOut"
            });
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -22,
              scaleX: 1.16,
              scaleY: 1.16,
              duration: Math.round(beatDurMs * 0.75),
              ease: "Back.easeOut"
            });
          }
        } else if (gid === "void-leviathan") {
          if (beat.motion === "emerge") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 6,
              scaleX: 1.04,
              scaleY: 0.96,
              duration: Math.round(beatDurMs * 0.85)
            });
          } else if (beat.motion === "charge" || beat.motion === "lunge") {
            this.tweens.add({
              targets: attackerVisual.container,
              x: ix - dirSign * 18,
              y: iy,
              duration: Math.round(beatDurMs * 0.9),
              ease: "Cubic.easeOut"
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: beat.motion === "lunge" ? -18 : -8,
              scaleX: 1.14,
              scaleY: 1.1,
              duration: Math.round(beatDurMs * 0.8),
              ease: "Sine.easeOut"
            });
            this.spawnShockwaveRing(ix, iy + 4, 3718648, 108, speed);
          } else if (beat.motion === "whirlpool") {
            this.spawnRadialBurst(ix, iy, 22, [14742270, 3718648, 1013358, 165063], 132, speed, this.fatalityStageLayer);
            this.spawnShockwaveRing(ix, iy, 8246268, 136, speed);
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -24,
              scaleX: 1.18,
              scaleY: 1.18,
              duration: Math.round(beatDurMs * 0.55),
              yoyo: true,
              ease: "Back.easeOut"
            });
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -16,
              scaleX: 1.18,
              scaleY: 1.18,
              duration: Math.round(beatDurMs * 0.75),
              ease: "Back.easeOut"
            });
          }
        } else if (gid === "venomous-wyrm") {
          if (beat.motion === "coil") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 2,
              scaleX: 1.08,
              scaleY: 0.92,
              duration: Math.round(beatDurMs * 0.85)
            });
          } else if (beat.motion === "slither" || beat.motion === "lunge") {
            this.tweens.add({
              targets: attackerVisual.container,
              x: ix - dirSign * (beat.motion === "lunge" ? 26 : 36),
              y: iy,
              duration: Math.round(beatDurMs * 0.85),
              ease: "Cubic.easeOut"
            });
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 0,
              scaleX: 1.14,
              scaleY: 0.98,
              duration: Math.round(beatDurMs * 0.7),
              ease: "Sine.easeOut"
            });
          } else if (beat.motion === "beam") {
            const curX = attackerVisual.container.x;
            const stream = this.trackFatalityNode(
              this.add.line(0, 0, curX + dirSign * 18, iy - 30, targetVictimX, iy - 16, 8702998, 0.96)
            );
            stream.setOrigin(0, 0);
            stream.setLineWidth(18, 8);
            this.fatalityStageLayer.add(stream);
            this.tweens.add({
              targets: stream,
              alpha: 0,
              duration: Math.round(beatDurMs * 1.1),
              ease: "Quad.easeOut",
              onComplete: () => stream.destroy()
            });
            this.spawnRadialBurst(targetVictimX, iy - 10, 20, [15531211, 10741301, 6660877, 1467700], 108, speed, this.fatalityStageLayer);
            this.spawnShockwaveRing(targetVictimX, iy + 2, 10741301, 114, speed);
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: 0,
              scaleX: 1.14,
              scaleY: 1.14,
              duration: Math.round(beatDurMs * 0.75),
              ease: "Back.easeOut"
            });
          }
        } else {
          if (beat.motion === "hover" || beat.motion === "charge") {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -26,
              scaleX: 1.14,
              scaleY: 1.14,
              angle: beat.motion === "charge" ? dirSign * 8 : 0,
              duration: Math.round(beatDurMs * 0.85),
              ease: "Back.easeOut"
            });
          } else if (beat.motion === "whirlpool") {
            this.spawnShockwaveRing(ix, iy, 16638023, 126, speed);
            this.spawnRadialBurst(ix, iy - 10, 18, [16707722, 14251782, 3718648], 112, speed, this.fatalityStageLayer);
          } else if (beat.motion === "beam") {
            const beam = this.trackFatalityNode(
              this.add.line(0, 0, attackerVisual.container.x + dirSign * 14, iy - 32, targetVictimX, iy - 16, 16707722, 0.96)
            );
            beam.setOrigin(0, 0);
            beam.setLineWidth(16, 6);
            this.fatalityStageLayer.add(beam);
            this.tweens.add({
              targets: beam,
              alpha: 0,
              duration: Math.round(beatDurMs * 1.1),
              ease: "Quad.easeOut",
              onComplete: () => beam.destroy()
            });
            this.spawnRadialBurst(targetVictimX, iy - 12, 22, [16777215, 16707722, 14251782, 3718648], 128, speed, this.fatalityStageLayer);
          } else {
            this.tweens.add({
              targets: attackerVisual.pawnBody,
              y: -18,
              scaleX: 1.14,
              scaleY: 1.14,
              angle: 0,
              duration: Math.round(beatDurMs * 0.75),
              ease: "Back.easeOut"
            });
          }
        }
      };
      if (startAt === 0) {
        runBeat();
      } else {
        this.fatalityTimers.push(this.time.delayedCall(startAt, runBeat));
      }
    });
  }
  spawnShockwaveRing(x, y, color, maxRadius, speed) {
    const ring = this.trackFatalityNode(this.add.image(x, y, "ludo-fx-ring").setTint(color).setScale(0.6).setAlpha(0.95));
    this.fatalityStageLayer.add(ring);
    this.tweens.add({
      targets: ring,
      scale: Math.max(1.2, maxRadius / 20),
      alpha: 0,
      duration: Math.round(460 / speed),
      ease: "Cubic.easeOut",
      onComplete: () => ring.destroy()
    });
  }
  spawnGuardianElementalVFX(x, y, guardian, speed, reduced) {
    const targetLayer = this.fatalityStageLayer;
    const mobile = window.matchMedia("(max-width: 699px)").matches;
    const detailScale = mobile ? 0.48 : 0.88;
    const flash = this.trackFatalityNode(
      this.add.image(x, y - 10, "ludo-fx-spark").setTint(16777215).setScale(2).setAlpha(mobile ? 0.42 : 0.55)
    );
    targetLayer.add(flash);
    this.tweens.add({
      targets: flash,
      scale: reduced ? 5 : mobile ? 7 : 9,
      alpha: 0,
      duration: Math.round(200 / speed),
      ease: "Quad.easeOut",
      onComplete: () => flash.destroy()
    });
    if (reduced) {
      this.spawnRadialBurst(x, y, 14, [guardian.corPrimariaHex, guardian.corSecundariaHex, 16777215], 95, speed, targetLayer);
      return;
    }
    const id = guardian.id;
    if (id === "chrono-scarab") {
      const beam = this.trackFatalityNode(this.add.rectangle(x - 36, y - 20, 150, 14, 8246268, 0.95));
      beam.setAngle(18);
      beam.setStrokeStyle(2, 16639626, 1);
      targetLayer.add(beam);
      this.tweens.add({
        targets: beam,
        scaleX: 1.45,
        scaleY: 0.15,
        alpha: 0,
        duration: Math.round(480 / speed),
        ease: "Quad.easeOut"
      });
      for (let i = 0; i < Math.ceil(16 * detailScale); i++) {
        const gear = this.trackFatalityNode(this.add.circle(x, y - 10, phaser_esm.Math.Between(5, 8), 15381256, 1));
        gear.setStrokeStyle(2, 3718648, 0.95);
        targetLayer.add(gear);
        const rad = phaser_esm.Math.DegToRad(i * 22.5 + phaser_esm.Math.Between(-5, 5));
        const dist = phaser_esm.Math.Between(65, 150);
        this.tweens.add({
          targets: gear,
          x: x + Math.cos(rad) * dist,
          y: y + Math.sin(rad) * dist,
          scale: 0.2,
          alpha: 0,
          duration: Math.round(620 / speed),
          ease: "Quad.easeOut"
        });
      }
      this.spawnRadialBurst(x, y, Math.ceil(26 * detailScale), [3718648, 14742270, 16436245, 16777215], 150, speed, targetLayer);
    } else if (id === "void-leviathan") {
      [1013358, 3003583, 6809849].forEach((cHex, idx) => {
        const swirl = this.trackFatalityNode(this.add.circle(x, y, 18 + idx * 6, cHex, 0.18));
        swirl.setStrokeStyle(5 - idx, cHex, 0.95);
        targetLayer.add(swirl);
        this.tweens.add({
          targets: swirl,
          scale: 5.5 + idx * 0.9,
          alpha: 0,
          duration: Math.round((540 + idx * 120) / speed),
          ease: "Cubic.easeOut"
        });
      });
      this.spawnRadialBurst(x, y, Math.ceil(30 * detailScale), [3003583, 10875900, 947344, 988970], 155, speed, targetLayer);
    } else if (id === "solar-phoenix") {
      [16347926, 16436245].forEach((cHex, idx) => {
        const ring = this.trackFatalityNode(this.add.image(x, y, "ludo-fx-ring").setTint(cHex).setScale(0.9).setAlpha(0.96));
        targetLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 4.8 + idx * 1.1,
          alpha: 0,
          duration: Math.round((500 + idx * 130) / speed),
          ease: "Cubic.easeOut"
        });
      });
      for (let i = 0; i < Math.ceil(20 * detailScale); i++) {
        const ember = this.trackFatalityNode(
          this.add.image(x + phaser_esm.Math.Between(-40, 40), y + 8, "ludo-fx-spark").setTint(i % 2 === 0 ? 16347926 : 16638023).setScale(phaser_esm.Math.FloatBetween(0.65, 1.3))
        );
        targetLayer.add(ember);
        this.tweens.add({
          targets: ember,
          y: y - phaser_esm.Math.Between(95, 175),
          x: ember.x + phaser_esm.Math.Between(-30, 30),
          alpha: 0,
          scale: 0.2,
          duration: Math.round(phaser_esm.Math.Between(540, 860) / speed),
          ease: "Quad.easeOut"
        });
      }
      this.spawnRadialBurst(x, y, Math.ceil(30 * detailScale), [16726784, 16347926, 16436245, 16777215], 160, speed, targetLayer);
    } else if (id === "shadow-oni") {
      (mobile ? [-22, 22] : [-32, 0, 32]).forEach((deg) => {
        const bolt = this.trackFatalityNode(this.add.rectangle(x, y - 42, 8, 148, 14202110, 0.96));
        bolt.setAngle(deg);
        bolt.setStrokeStyle(2, 8266446, 1);
        targetLayer.add(bolt);
        this.tweens.add({
          targets: bolt,
          scaleX: 0.1,
          alpha: 0,
          duration: Math.round(460 / speed),
          ease: "Quad.easeOut"
        });
      });
      const crack = this.trackFatalityNode(this.add.circle(x, y + 4, 20, 9647082, 0.28));
      crack.setStrokeStyle(5, 15324671, 1);
      targetLayer.add(crack);
      this.tweens.add({
        targets: crack,
        scale: 5.4,
        alpha: 0,
        duration: Math.round(540 / speed),
        ease: "Quad.easeOut"
      });
      this.spawnRadialBurst(x, y, Math.ceil(28 * detailScale), [11032055, 15324671, 2278750, 6583435], 155, speed, targetLayer);
    } else if (id === "astral-golem") {
      const gravPulse = this.trackFatalityNode(this.add.circle(x, y - 6, 82, 11032055, 0.24));
      gravPulse.setStrokeStyle(4, 15324671, 0.95);
      targetLayer.add(gravPulse);
      this.tweens.add({
        targets: gravPulse,
        scale: 0.18,
        duration: Math.round(240 / speed),
        ease: "Quad.easeIn",
        onComplete: () => {
          if (!gravPulse.scene) return;
          gravPulse.destroy();
          for (let i = 0; i < (mobile ? 10 : 18); i++) {
            const shard = this.trackFatalityNode(
              this.add.rectangle(
                x,
                y,
                phaser_esm.Math.Between(6, 11),
                phaser_esm.Math.Between(12, 22),
                phaser_esm.Utils.Array.GetRandom([16777215, 12616956, 9647082, 15324671])
              )
            );
            shard.setAngle(i * 20);
            targetLayer.add(shard);
            const rad = phaser_esm.Math.DegToRad(i * 20 + phaser_esm.Math.Between(-8, 8));
            const dist = phaser_esm.Math.Between(64, 155);
            this.tweens.add({
              targets: shard,
              x: x + Math.cos(rad) * dist,
              y: y + Math.sin(rad) * dist,
              angle: shard.angle + 240,
              scale: 0.15,
              alpha: 0,
              duration: Math.round(600 / speed),
              ease: "Quad.easeOut"
            });
          }
        }
      });
    } else {
      [8702998, 4906624].forEach((cHex, idx) => {
        const acidRing = this.trackFatalityNode(this.add.circle(x, y, 16, cHex, 0.28));
        acidRing.setStrokeStyle(4.5 - idx, 14285213, 1);
        targetLayer.add(acidRing);
        this.tweens.add({
          targets: acidRing,
          scale: 5.2 + idx * 1.1,
          alpha: 0,
          duration: Math.round((500 + idx * 110) / speed),
          ease: "Quad.easeOut"
        });
      });
      this.spawnRadialBurst(x, y, Math.ceil(28 * detailScale), [8702998, 12513892, 2278750, 14285213], 150, speed, targetLayer);
    }
  }
  /**
   * Executes climax blast & launch/dissolve/shatter respawn back to base (guaranteed on climax OR skip)
   */
  executeClimaxRespawn(capturedPieceId, sequence) {
    var _a, _b;
    if (this.climaxVisualPlayed) return;
    this.climaxVisualPlayed = true;
    const victimVisual = this.pieceVisuals.get(capturedPieceId);
    if (!victimVisual) return;
    const speed = this.engine.getSpeedMultiplier();
    const guardian = sequence.guardian;
    const ix = ((_a = this.activeFatalityImpactCoord) == null ? void 0 : _a.x) ?? victimVisual.container.x;
    const iy = ((_b = this.activeFatalityImpactCoord) == null ? void 0 : _b.y) ?? victimVisual.container.y;
    this.spawnRadialBurst(
      ix,
      iy,
      24,
      [guardian.corPrimariaHex, guardian.corSecundariaHex, 16777215],
      150,
      speed,
      this.fatalityStageLayer
    );
    this.tweens.killTweensOf(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.pawnBody);
    this.reparentToLayer(victimVisual.container, this.fatalityStageLayer);
    victimVisual.pawnSprite.setTint(16777215).setTintMode(phaser_esm.TintModes.FILL);
    this.fatalityTimers.push(
      this.time.delayedCall(90, () => {
        if (victimVisual.pawnSprite.scene) {
          victimVisual.pawnSprite.clearTint().setTintMode(phaser_esm.TintModes.MULTIPLY);
        }
      })
    );
    const blastHeight = guardian.styleId === "GOLEM" ? -84 : -68;
    this.tweens.add({
      targets: victimVisual.pawnBody,
      x: 42,
      y: blastHeight,
      angle: 540,
      scaleX: 0.25,
      scaleY: 0.25,
      alpha: 0.1,
      duration: Math.round(320 / speed),
      ease: "Quad.easeOut",
      onComplete: () => {
        if (!victimVisual.container.scene) return;
        victimVisual.pawnSprite.clearTint().setTintMode(phaser_esm.TintModes.MULTIPLY);
        const piece = this.engine.getState().players.flatMap((p) => p.pieces).find((p) => p.id === capturedPieceId);
        if (!piece) return;
        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
        const basePos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        victimVisual.restX = basePos.x;
        victimVisual.restY = basePos.y;
        victimVisual.restScale = basePos.scale;
        this.reparentToLayer(victimVisual.container, this.piecesLayer);
        const vGid = normalizeGuardianId(victimVisual.styleId);
        this.setPieceAnimationState(victimVisual, "offArena", this.getTargetHeightForState(vGid, PieceState.BASE), true);
        this.tweens.add({
          targets: victimVisual.container,
          x: basePos.x,
          y: basePos.y,
          scaleX: basePos.scale,
          scaleY: basePos.scale,
          duration: Math.round(320 / speed),
          ease: "Cubic.easeInOut"
        });
        this.tweens.add({
          targets: victimVisual.pawnBody,
          x: 0,
          y: 0,
          angle: 0,
          scaleX: 1,
          scaleY: 1,
          alpha: 1,
          duration: Math.round(320 / speed),
          ease: "Back.easeOut"
        });
      }
    });
  }
  /**
   * Restores camera zoom/pan, vignette, reparented stage actors, animations, and positions on complete or Skip/Cancel.
   */
  restoreCameraAndArena() {
    this.clearFatalityVisuals();
    const cam = this.cameras.main;
    if (cam) {
      cam.pan(this.boardSize / 2, this.boardSize / 2, 200, "Cubic.easeOut", true);
      cam.zoomTo(this.baseCameraZoom, 220, "Cubic.easeOut", true);
    }
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    if (this.activeFatalityAttackerId) {
      const attackerVisual = this.pieceVisuals.get(this.activeFatalityAttackerId);
      if (attackerVisual) {
        this.stopLivingIdleAnimation(attackerVisual);
        this.tweens.killTweensOf(attackerVisual.container);
        this.tweens.killTweensOf(attackerVisual.pawnBody);
        this.reparentToLayer(attackerVisual.container, this.piecesLayer);
        attackerVisual.pawnSprite.clearTint().setTintMode(phaser_esm.TintModes.MULTIPLY);
        attackerVisual.pawnBody.setPosition(0, 0);
        attackerVisual.pawnBody.setScale(1, 1);
        attackerVisual.pawnBody.angle = 0;
        attackerVisual.pawnBody.alpha = 1;
        if (this.activeFatalityOriginalStyle) {
          attackerVisual.styleId = this.activeFatalityOriginalStyle;
        }
        const aGid = normalizeGuardianId(attackerVisual.styleId);
        this.setPieceAnimationState(
          attackerVisual,
          "idle",
          this.getTargetHeightForState(aGid, PieceState.BOARD),
          true
        );
      }
    }
    if (this.activeFatalityJubileeIds.length > 0) {
      this.activeFatalityJubileeIds.forEach((allyId) => {
        const allyVisual = this.pieceVisuals.get(allyId);
        if (!allyVisual) return;
        this.stopLivingIdleAnimation(allyVisual);
        this.tweens.killTweensOf(allyVisual.pawnBody);
        allyVisual.pawnBody.setPosition(0, 0);
        allyVisual.pawnBody.setScale(1, 1);
        allyVisual.pawnBody.angle = 0;
        const piece = allPieces.find((p) => p.id === allyId);
        const allyGid = normalizeGuardianId(allyVisual.styleId);
        const targetH = this.getTargetHeightForState(allyGid, (piece == null ? void 0 : piece.state) ?? PieceState.BOARD);
        this.setPieceAnimationState(allyVisual, this.getRestingAnimationState(allyId), targetH, true);
      });
    }
    if (this.activeFatalityVictimId) {
      const victimVisual = this.pieceVisuals.get(this.activeFatalityVictimId);
      if (victimVisual) {
        this.stopLivingIdleAnimation(victimVisual);
        this.tweens.killTweensOf(victimVisual.container);
        this.tweens.killTweensOf(victimVisual.pawnBody);
        this.reparentToLayer(victimVisual.container, this.piecesLayer);
        victimVisual.pawnSprite.clearTint().setTintMode(phaser_esm.TintModes.MULTIPLY);
        victimVisual.pawnBody.setPosition(0, 0);
        victimVisual.pawnBody.setScale(1, 1);
        victimVisual.pawnBody.angle = 0;
        victimVisual.pawnBody.alpha = 1;
        const vGid = normalizeGuardianId(victimVisual.styleId);
        this.setPieceAnimationState(
          victimVisual,
          "offArena",
          this.getTargetHeightForState(vGid, PieceState.BASE),
          true
        );
      }
    }
    this.activeFatalityAttackerId = void 0;
    this.activeFatalityOriginalStyle = void 0;
    this.activeFatalityVictimId = void 0;
    this.activeFatalityJubileeIds = [];
    this.activeFatalityImpactCoord = null;
    this.updateAllPiecePositions();
  }
  spawnRadialBurst(x, y, count, colors, maxDist, speed, layer) {
    const targetLayer = layer ?? this.effectsLayer;
    const mobile = window.matchMedia("(max-width: 699px)").matches;
    const particleCount = mobile && targetLayer === this.fatalityStageLayer ? Math.max(6, Math.ceil(count * 0.55)) : count;
    for (let i = 0; i < particleCount; i++) {
      const spark = this.add.image(x, y, "ludo-fx-spark").setTint(phaser_esm.Utils.Array.GetRandom(colors)).setScale(phaser_esm.Math.FloatBetween(0.65, 1.35));
      if (targetLayer === this.fatalityStageLayer) spark.setDepth(-1);
      targetLayer.add(spark);
      const rad = phaser_esm.Math.DegToRad(phaser_esm.Math.Between(0, 360));
      const dist = phaser_esm.Math.Between(36, maxDist);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(rad) * dist,
        y: y + Math.sin(rad) * dist,
        scale: 0.15,
        alpha: 0,
        duration: Math.round(phaser_esm.Math.Between(320, 560) / speed),
        ease: "Quad.easeOut",
        onComplete: () => spark.destroy()
      });
    }
  }
  pulseThroneCelebration(winnerColor) {
    const pal = this.getSeatPalette(winnerColor);
    const center = this.boardSize / 2;
    [0, 180, 380].forEach((delay, idx) => {
      this.time.delayedCall(delay, () => {
        const ring = this.add.circle(center, center, 22 + idx * 6, 16638023, 0.16);
        ring.setStrokeStyle(4 - idx * 0.6, idx % 2 === 0 ? 16707722 : pal.accentHex, 1);
        this.effectsLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 4.4 + idx * 0.8,
          alpha: 0,
          duration: 780,
          ease: "Cubic.easeOut",
          onComplete: () => ring.destroy()
        });
      });
    });
  }
  /**
   * Triumphant multi-wave arena fireworks & fluttering confetti ribbons when a winner is crowned
   */
  launchGrandVictoryConfetti(winnerColor) {
    const pal = this.getSeatPalette(winnerColor);
    const center = this.boardSize / 2;
    const colors = [16046718, 13938487, pal.accentHex, 16777215, 2278750, 15087942, 3900150];
    this.cameras.main.shake(320, 0.01);
    const origins = [
      { x: center, y: center, delay: 0 },
      { x: this.boardSize * 0.22, y: this.boardSize * 0.22, delay: 220 },
      { x: this.boardSize * 0.78, y: this.boardSize * 0.22, delay: 380 },
      { x: this.boardSize * 0.22, y: this.boardSize * 0.78, delay: 540 },
      { x: this.boardSize * 0.78, y: this.boardSize * 0.78, delay: 700 },
      { x: center, y: center * 0.85, delay: 920 }
    ];
    origins.forEach((o) => {
      this.time.delayedCall(o.delay, () => {
        const ring = this.add.circle(o.x, o.y, 12, pal.accentHex, 0.2);
        ring.setStrokeStyle(3.5, 16046718, 1);
        this.effectsLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 6,
          alpha: 0,
          duration: 620,
          ease: "Quad.easeOut",
          onComplete: () => ring.destroy()
        });
        for (let i = 0; i < 34; i++) {
          const ribbon = this.add.rectangle(
            o.x,
            o.y,
            phaser_esm.Math.Between(6, 11),
            phaser_esm.Math.Between(10, 16),
            phaser_esm.Utils.Array.GetRandom(colors)
          );
          ribbon.setAngle(phaser_esm.Math.Between(0, 360));
          this.effectsLayer.add(ribbon);
          const rad = phaser_esm.Math.DegToRad(phaser_esm.Math.Between(0, 360));
          const dist = phaser_esm.Math.Between(80, 260);
          this.tweens.add({
            targets: ribbon,
            x: o.x + Math.cos(rad) * dist,
            y: o.y + Math.sin(rad) * dist + 55,
            angle: ribbon.angle + phaser_esm.Math.Between(-320, 320),
            scaleY: 0.25,
            alpha: 0,
            duration: phaser_esm.Math.Between(900, 1450),
            ease: "Cubic.easeOut",
            onComplete: () => ribbon.destroy()
          });
        }
      });
    });
  }
  spawnVictoryConfetti(x, y) {
    const colors = [15914354, 13938487, 13116211, 1409085, 1920728, 16513006];
    for (let i = 0; i < 36; i++) {
      const ribbon = this.add.rectangle(
        x,
        y,
        phaser_esm.Math.Between(5, 9),
        phaser_esm.Math.Between(8, 14),
        phaser_esm.Utils.Array.GetRandom(colors)
      );
      ribbon.setAngle(phaser_esm.Math.Between(0, 360));
      this.effectsLayer.add(ribbon);
      const rad = phaser_esm.Math.DegToRad(phaser_esm.Math.Between(0, 360));
      const dist = phaser_esm.Math.Between(50, 155);
      this.tweens.add({
        targets: ribbon,
        x: x + Math.cos(rad) * dist,
        y: y + Math.sin(rad) * dist + 22,
        angle: ribbon.angle + phaser_esm.Math.Between(-240, 240),
        alpha: 0,
        scale: 0.25,
        duration: phaser_esm.Math.Between(550, 980),
        ease: "Quad.easeOut",
        onComplete: () => ribbon.destroy()
      });
    }
  }
  /**
   * Decrements deterministic TTL on active Fatality ground decals (2 full rounds = playerCount * 2 turns)
   */
  tickFatalityDecals() {
    if (this.fatalityDecals.length === 0) return;
    const remaining = [];
    this.fatalityDecals.forEach((entry) => {
      entry.turnsRemaining -= 1;
      if (entry.turnsRemaining <= 0) {
        this.tweens.killTweensOf(entry.node);
        this.tweens.add({
          targets: entry.node,
          alpha: 0,
          scale: 0.85,
          duration: 420,
          ease: "Quad.easeOut",
          onComplete: () => {
            if (entry.node.scene) entry.node.destroy();
          }
        });
      } else {
        remaining.push(entry);
      }
    });
    this.fatalityDecals = remaining;
  }
  /**
   * Draws signature elemental ground fracture / puddle / temporal rings beneath pieces on decalsLayer.
   * Persists for 2 full rounds (playerCount * 2 turns), capped at 6 FIFO decals.
   */
  spawnSignatureFatalityDecal(x, y, gid) {
    if (!this.decalsLayer) return;
    const container = this.add.container(x, y);
    const g = this.add.graphics();
    if (gid === "shadow-oni") {
      g.fillStyle(1970222, 0.85);
      g.fillCircle(0, 0, 26);
      g.lineStyle(2.5, 11032055, 0.92);
      const cracks = [
        [0, 0, -28, -20, -40, -10],
        [0, 0, 26, -22, 42, -8],
        [0, 0, -20, 26, -34, 34],
        [0, 0, 22, 24, 38, 30],
        [0, 0, 4, -30, -8, -42],
        [0, 0, -4, 30, 12, 42]
      ];
      cracks.forEach(([x0, y0, x1, y1, x2, y2]) => {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.lineTo(x2, y2);
        g.strokePath();
      });
      g.lineStyle(1.4, 15984895, 0.9);
      g.strokeCircle(0, 0, 14);
    } else if (gid === "venomous-wyrm") {
      g.fillStyle(1715717, 0.8);
      g.fillEllipse(0, 2, 58, 42);
      g.fillStyle(6660877, 0.72);
      g.fillEllipse(0, 0, 50, 34);
      g.fillStyle(10741301, 0.55);
      g.fillEllipse(-8, -4, 24, 15);
      g.fillCircle(14, 6, 8);
      g.lineStyle(1.8, 14285213, 0.88);
      g.strokeCircle(-10, -3, 4.5);
      g.strokeCircle(12, 5, 3.8);
      g.strokeCircle(2, -9, 3);
    } else if (gid === "solar-phoenix") {
      g.fillStyle(2034182, 0.88);
      g.fillCircle(0, 0, 32);
      g.fillStyle(14427686, 0.58);
      g.fillCircle(0, 0, 22);
      g.fillStyle(16347926, 0.72);
      g.fillCircle(0, 0, 13);
      g.lineStyle(2.2, 16638023, 0.92);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.2;
        g.lineBetween(Math.cos(a) * 10, Math.sin(a) * 10, Math.cos(a) * 34, Math.sin(a) * 34);
      }
    } else if (gid === "void-leviathan") {
      g.fillStyle(269609, 0.86);
      g.fillCircle(0, 0, 32);
      [26, 18, 10].forEach((r, idx) => {
        g.lineStyle(2.6 - idx * 0.4, idx === 0 ? 1013358 : idx === 1 ? 3003583 : 10875900, 0.88);
        g.strokeCircle(0, 0, r);
      });
    } else if (gid === "astral-golem") {
      g.fillStyle(1707822, 0.86);
      g.fillCircle(0, 0, 28);
      g.lineStyle(2, 12616956, 0.9);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        g.fillStyle(i % 2 === 0 ? 11032055 : 15324671, 0.76);
        g.fillTriangle(
          Math.cos(a - 0.18) * 12,
          Math.sin(a - 0.18) * 12,
          Math.cos(a + 0.18) * 12,
          Math.sin(a + 0.18) * 12,
          Math.cos(a) * 32,
          Math.sin(a) * 32
        );
      }
      g.strokeCircle(0, 0, 14);
    } else {
      g.fillStyle(596526, 0.82);
      g.fillCircle(0, 0, 30);
      g.lineStyle(2.2, 15381256, 0.92);
      g.strokeCircle(0, 0, 28);
      g.lineStyle(1.6, 3718648, 0.9);
      g.strokeCircle(0, 0, 19);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        g.lineBetween(Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * 28, Math.sin(a) * 28);
      }
      g.lineBetween(0, 0, 14, -8);
      g.lineBetween(0, 0, -6, 12);
    }
    container.add(g);
    this.decalsLayer.add(container);
    const playerCount = Math.max(2, this.engine.getState().players.length || 4);
    this.fatalityDecals.push({
      node: container,
      turnsRemaining: playerCount * 2
    });
    if (this.fatalityDecals.length > 6) {
      const old = this.fatalityDecals.shift();
      if (old && old.node.scene) {
        this.tweens.killTweensOf(old.node);
        old.node.destroy();
      }
    }
    this.tweens.add({
      targets: container,
      alpha: 0.72,
      yoyo: true,
      repeat: -1,
      duration: 1100,
      ease: "Sine.easeInOut"
    });
  }
}
class Dice3D {
  constructor(options = {}) {
    __publicField(this, "container");
    __publicField(this, "wrapperEl");
    __publicField(this, "sceneEl");
    __publicField(this, "cubeEl");
    __publicField(this, "shadowEl");
    __publicField(this, "isRolling", false);
    __publicField(this, "canRoll", false);
    __publicField(this, "currentValue", 1);
    __publicField(this, "onRollClick");
    __publicField(this, "rafId", null);
    __publicField(this, "safetyTimer", null);
    __publicField(this, "landPulseTimer", null);
    __publicField(this, "visibilityResumeHandler", null);
    // Cumulative 3D Euler angles so every roll tumbles forward naturally from its resting pose
    __publicField(this, "rotX", 0);
    __publicField(this, "rotY", 0);
    __publicField(this, "rotZ", 0);
    this.onRollClick = options.onRollClick;
    this.container = document.createElement("div");
    this.container.className = "dice-3d-stage";
    this.buildDom();
  }
  getElement() {
    return this.container;
  }
  buildDom() {
    this.container.innerHTML = `
      <div class="dice-3d-wrapper" id="dice-3d-wrapper">
        <div class="dice-3d-shadow" id="dice-shadow"></div>
        <div class="dice-3d-scene" id="dice-scene">
          <div class="dice-3d-tilt">
            <div class="dice-3d-cube theme-RED" id="dice-cube">
              <!-- Face 1 (Front) — opposite 6 (Back) -->
              <div class="dice-face-3d face-front" data-face="1">
                <span class="pip pip-center ruby-gold"></span>
              </div>
              <!-- Face 6 (Back) — opposite 1 (Front) -->
              <div class="dice-face-3d face-back" data-face="6">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-mid-left"></span>
                <span class="pip pip-mid-right"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 3 (Right) — opposite 4 (Left) -->
              <div class="dice-face-3d face-right" data-face="3">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-center"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 4 (Left) — opposite 3 (Right) -->
              <div class="dice-face-3d face-left" data-face="4">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 5 (Top) — opposite 2 (Bottom) -->
              <div class="dice-face-3d face-top" data-face="5">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-center"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 2 (Bottom) — opposite 5 (Top) -->
              <div class="dice-face-3d face-bottom" data-face="2">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    this.wrapperEl = this.container.querySelector("#dice-3d-wrapper");
    this.sceneEl = this.container.querySelector("#dice-scene");
    this.cubeEl = this.container.querySelector("#dice-cube");
    this.shadowEl = this.container.querySelector("#dice-shadow");
    this.applyRotation(0, 0, 0);
    this.wrapperEl.setAttribute("role", "button");
    this.wrapperEl.setAttribute("aria-label", t("diceRollAria"));
    this.wrapperEl.addEventListener("click", () => {
      if (this.canRoll && !this.isRolling && this.onRollClick) {
        this.onRollClick();
      }
    });
  }
  setCanRoll(can) {
    var _a;
    this.canRoll = can;
    (_a = this.wrapperEl) == null ? void 0 : _a.classList.toggle("can-roll", can);
  }
  setPlayerTheme(color, accentGlow) {
    if (this.cubeEl) {
      this.cubeEl.className = `dice-3d-cube theme-${color.toUpperCase()}`;
      if (accentGlow) {
        this.cubeEl.style.setProperty("--dice-rim-glow", accentGlow);
      } else {
        this.cubeEl.style.removeProperty("--dice-rim-glow");
      }
    }
  }
  triggerExtraTurnGlow() {
    if (!this.wrapperEl) return;
    this.wrapperEl.classList.remove("extra-turn");
    void this.wrapperEl.offsetWidth;
    this.wrapperEl.classList.add("extra-turn");
    setTimeout(() => {
      var _a;
      (_a = this.wrapperEl) == null ? void 0 : _a.classList.remove("extra-turn");
    }, 640);
  }
  getCurrentValue() {
    return this.currentValue;
  }
  clearPendingRoll() {
    var _a;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (this.landPulseTimer !== null) {
      clearTimeout(this.landPulseTimer);
      this.landPulseTimer = null;
    }
    if (this.visibilityResumeHandler) {
      document.removeEventListener("visibilitychange", this.visibilityResumeHandler);
      this.visibilityResumeHandler = null;
    }
    (_a = this.wrapperEl) == null ? void 0 : _a.classList.remove("rolling", "landed");
  }
  /**
   * True 3D gravity-arc toss synchronized with GameEngine via getDiceRollDurationMs().
   * Includes a wall-clock safety deadline so a single slow GPU frame never strands the die mid-air.
   */
  rollTo(targetValue, onComplete, speedMultiplier = 1) {
    var _a;
    this.clearPendingRoll();
    this.sceneEl.style.transform = "";
    this.sceneEl.style.transition = "";
    this.shadowEl.style.transform = "";
    this.shadowEl.style.opacity = "";
    this.isRolling = false;
    const finalValue = Math.max(1, Math.min(6, Math.round(targetValue)));
    this.isRolling = true;
    this.currentValue = finalValue;
    this.setCanRoll(false);
    (_a = this.wrapperEl) == null ? void 0 : _a.classList.add("rolling");
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    audio.playSfx("diceRoll", { speedMultiplier });
    haptic.light();
    const baseAngles = {
      1: { x: 0, y: 0 },
      2: { x: 90, y: 0 },
      3: { x: 0, y: -90 },
      4: { x: 0, y: 90 },
      5: { x: -90, y: 0 },
      6: { x: 180, y: 0 }
    };
    const target = baseAngles[finalValue] || { x: 0, y: 0 };
    const startX = this.rotX;
    const startY = this.rotY;
    const startZ = this.rotZ;
    const dirX = Math.random() > 0.25 ? 1 : -1;
    const dirY = Math.random() > 0.5 ? 1 : -1;
    const endX = Math.round(startX / 360) * 360 + dirX * 360 + target.x;
    const endY = Math.round(startY / 360) * 360 + dirY * 360 + target.y;
    const endZ = Math.round(startZ / 360) * 360;
    const totalDuration = getDiceRollDurationMs(speedMultiplier);
    const impactRatio = DICE_IMPACT_RATIO;
    const isNarrow = typeof window !== "undefined" && window.innerWidth < 900;
    const peakHeight = isNarrow ? 16 : 26;
    const reboundHeight = isNarrow ? 4 : 6;
    let impactTriggered = false;
    let completed = false;
    const finishRoll = () => {
      var _a2, _b, _c;
      if (completed) return;
      completed = true;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.safetyTimer !== null) {
        clearTimeout(this.safetyTimer);
        this.safetyTimer = null;
      }
      if (this.visibilityResumeHandler) {
        document.removeEventListener("visibilitychange", this.visibilityResumeHandler);
        this.visibilityResumeHandler = null;
      }
      if (!impactTriggered) {
        impactTriggered = true;
        audio.playSfx("diceResult");
        haptic.medium();
      }
      (_a2 = this.wrapperEl) == null ? void 0 : _a2.classList.remove("rolling");
      this.applyRotation(endX, endY, endZ);
      this.sceneEl.style.transform = "";
      this.sceneEl.style.transition = "";
      this.shadowEl.style.transform = "";
      this.shadowEl.style.opacity = "";
      this.isRolling = false;
      (_b = this.wrapperEl) == null ? void 0 : _b.setAttribute("aria-label", t("diceFaceAria", { value: finalValue }));
      (_c = this.wrapperEl) == null ? void 0 : _c.classList.add("landed");
      this.landPulseTimer = setTimeout(() => {
        var _a3;
        this.landPulseTimer = null;
        (_a3 = this.wrapperEl) == null ? void 0 : _a3.classList.remove("landed");
      }, 220);
      if (onComplete) onComplete();
    };
    const startTime = performance.now();
    const finishAfterBackgroundPause = () => {
      if (document.visibilityState !== "visible" || completed) return;
      finishRoll();
    };
    this.visibilityResumeHandler = finishAfterBackgroundPause;
    this.sceneEl.style.transition = "none";
    this.cubeEl.style.transition = "none";
    this.safetyTimer = setTimeout(finishRoll, totalDuration + 40);
    const tick = (now) => {
      if (completed) return;
      const elapsed = Math.max(0, now - startTime);
      const t2 = Math.min(1, elapsed / totalDuration);
      let liftY = 0;
      let scaleXZ = 1;
      let scaleY = 1;
      let curX = endX;
      let curY = endY;
      let curZ = endZ;
      if (t2 < impactRatio) {
        const u = t2 / impactRatio;
        const arcU = Math.pow(u, 0.92);
        liftY = -4 * peakHeight * arcU * (1 - arcU);
        const spinEase = 1 - Math.pow(1 - u, 4);
        curX = startX + (endX - startX) * spinEase;
        curY = startY + (endY - startY) * spinEase;
        curZ = startZ + (endZ - startZ) * spinEase + Math.sin(u * Math.PI) * (dirX * 14);
        const airScale = 1 + 0.13 * Math.sin(u * Math.PI);
        scaleXZ = airScale;
        scaleY = airScale;
      } else {
        if (!impactTriggered) {
          impactTriggered = true;
          audio.playSfx("diceResult");
          haptic.medium();
        }
        const b = (t2 - impactRatio) / (1 - impactRatio);
        if (b < 0.34) {
          const c = Math.sin(b / 0.34 * Math.PI);
          scaleXZ = 1 + 0.08 * c;
          scaleY = 1 - 0.1 * c;
          liftY = 1.4 * c;
          const wobble = c * c;
          curX = endX + dirX * 3.2 * wobble;
          curY = endY - dirY * 2.2 * wobble;
          curZ = endZ;
        } else {
          const h = (b - 0.34) / 0.66;
          const damping = Math.exp(-4.6 * h);
          liftY = -4 * reboundHeight * h * (1 - h) * (1 - 0.35 * h);
          const settle = Math.sin(h * Math.PI * 2.2) * damping * 4.5;
          curX = endX + dirX * settle;
          curY = endY + dirY * settle * 0.4;
          curZ = endZ;
        }
      }
      const heightRatio = Math.min(1, Math.abs(liftY) / peakHeight);
      const shadowScale = 1 - 0.42 * heightRatio;
      const shadowOpacity = 0.88 - 0.52 * heightRatio;
      this.sceneEl.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${scaleXZ.toFixed(3)}, ${scaleY.toFixed(3)})`;
      this.shadowEl.style.transform = `scale(${shadowScale.toFixed(3)})`;
      this.shadowEl.style.opacity = shadowOpacity.toFixed(3);
      this.cubeEl.style.transform = `rotateX(${curX.toFixed(2)}deg) rotateY(${curY.toFixed(2)}deg) rotateZ(${curZ.toFixed(2)}deg)`;
      if (t2 < 1) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        finishRoll();
      }
    };
    document.addEventListener("visibilitychange", finishAfterBackgroundPause);
    this.rafId = requestAnimationFrame(tick);
  }
  applyRotation(x, y, z) {
    this.rotX = x;
    this.rotY = y;
    this.rotZ = z;
    this.cubeEl.style.transform = `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;
  }
}
const SWORD_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/>
    <line x1="13" y1="19" x2="19" y2="13"/>
    <line x1="16" y1="16" x2="20" y2="20"/>
  </svg>
`;
const FLAG_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
    <line x1="4" y1="22" x2="4" y2="15"/>
  </svg>
`;
const SKULL_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="9" cy="12" r="1"/>
    <circle cx="15" cy="12" r="1"/>
    <path d="M8 20v2h8v-2"/>
    <path d="m12.5 17-.5-1-.5 1h1z"/>
    <path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>
  </svg>
`;
const MUSIC_ON_SVG = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
  </svg>
`;
const MUSIC_OFF_SVG = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
    <line x1="3" y1="3" x2="21" y2="21"/>
  </svg>
`;
function createGameScreen(config, players, resumeSnapshot) {
  var _a, _b, _c, _d, _e, _f;
  const container = document.createElement("div");
  container.className = "screen-view game-screen active";
  container.id = "screen-game";
  const engine = resumeSnapshot ? GameEngine.fromSnapshot(resumeSnapshot) : new GameEngine(config, players);
  const currentConfig = engine.getState().config;
  const pRed = engine.getState().players.find((p) => p.color === PlayerColor.RED);
  const pGreen = engine.getState().players.find((p) => p.color === PlayerColor.GREEN);
  const pBlue = engine.getState().players.find((p) => p.color === PlayerColor.BLUE);
  const pYellow = engine.getState().players.find((p) => p.color === PlayerColor.YELLOW);
  const topSolo = Boolean(pRed) !== Boolean(pGreen);
  const bottomSolo = Boolean(pBlue) !== Boolean(pYellow);
  const isPowersEnabled = engine.isPowersEnabled();
  const isPowerTerrainEnabled = engine.isGuardianTerrainEnabled();
  const isTournamentMode = currentConfig.mode === "Tournament";
  const activeTourneyStage = currentConfig.tournamentStage || "ROUND_1";
  container.classList.toggle("has-powers", isPowersEnabled);
  container.classList.toggle("has-power-terrain", isPowerTerrainEnabled);
  container.classList.toggle("is-tournament", isTournamentMode);
  const stageIdx = activeTourneyStage === "FINAL" ? 2 : activeTourneyStage === "SEMIFINAL" ? 1 : 0;
  const tourneyCutoffText = activeTourneyStage === "FINAL" ? t("tourneyBadgeFinalBoost") : engine.getState().players.length === 2 ? t("tourneyBadgeDuel") : engine.getState().players.length >= 3 ? t("tourneyBadgeTop2") : t("tourneyBadgeTop1");
  const tournamentHudHtml = isTournamentMode ? `
      <div class="tournament-hud-strip" id="tournament-hud-strip">
        <div class="tourney-stepper" aria-label="${getLocalizedModeName("Tournament")}">
          <span class="tourney-step ${stageIdx === 0 ? "active" : "done"}">${t("tourneyStep1Short")}</span>
          <span class="tourney-step-dot" aria-hidden="true">·</span>
          <span class="tourney-step ${stageIdx === 1 ? "active" : stageIdx > 1 ? "done" : ""}">${t("tourneyStep2Short")}</span>
          <span class="tourney-step-dot" aria-hidden="true">·</span>
          <span class="tourney-step ${stageIdx === 2 ? "active" : ""}">${t("tourneyStep3Short")}</span>
        </div>
        <span class="tourney-cutoff-badge">${tourneyCutoffText}</span>
      </div>
    ` : "";
  function renderCornerCard(player, slotClass, isRight, isSoloRow) {
    if (!player) {
      return `<div class="player-corner-placeholder ${slotClass}"></div>`;
    }
    const isHuman = player.type === "HUMAN";
    const displayName = player.name || (isHuman ? t("you") : t("bot"));
    const creatureLoc = getLocalizedGuardian(player.pieceStyle);
    const heroPath = getCreatureHeroPath(player.pieceStyle);
    const homePalette = getGuardianHomePalette(player.pieceStyle);
    const soloClass = isSoloRow ? "is-solo-row" : "";
    return `
      <div class="player-corner-hud ${slotClass} ${isRight ? "is-right" : ""} ${soloClass}" id="corner-hud-${player.color}" data-color="${player.color}" style="--player-tint: ${homePalette.primary}; --player-glow: ${homePalette.accent};">
        <div class="hud-avatar-medallion" title="${creatureLoc.name} · ${creatureLoc.fatalityName}">
          <img class="hud-creature-portrait" src="${heroPath}" alt="${creatureLoc.name}" />
        </div>
        <div class="hud-player-meta">
          <div class="hud-name-line">
            <span class="hud-player-name">${displayName}</span>
            <span class="hud-player-pct tabular-nums" id="stat-pct-${player.color}">0%</span>
          </div>
          <div class="hud-progress-track">
            <div class="hud-progress-fill" id="stat-bar-${player.color}"></div>
          </div>
          <div class="hud-stats-inline tabular-nums">
            <span class="hud-stat-chip" title="${t("gameFinishedTitle")}">
              ${FLAG_ICON_SVG}
              <span id="stat-finished-${player.color}">P ${player.stats.piecesFinished}/${player.pieces.length}</span>
            </span>
            <span class="hud-stat-chip hud-captures-chip" title="${t("gameCapturesTitle")}">
              ${SWORD_ICON_SVG}
              <span id="stat-kills-${player.color}">${player.stats.piecesCaptured}</span>
            </span>
            <span class="hud-stat-chip hud-deaths-chip" title="${t("gameDeathsTitle")}">
              ${SKULL_ICON_SVG}
              <span id="stat-deaths-${player.color}">${player.stats.piecesLost ?? 0}</span>
            </span>
            <span class="hud-revenge-badge" id="revenge-badge-${player.color}" title="${t("hudRevengeTitle")}" hidden>${t("hudRevengeBadge")}</span>
            <span class="hud-extra-roll-pill tabular-nums" id="extra-roll-badge-${player.color}" hidden></span>
            <span class="hud-turn-badge" id="turn-badge-${player.color}"></span>
          </div>
        </div>
      </div>
    `;
  }
  container.innerHTML = `
    ${renderCornerCard(pRed, "corner-slot-tl", false, topSolo)}
    ${renderCornerCard(pGreen, "corner-slot-tr", true, topSolo)}

    <main class="game-board-viewport" id="game-board-container">
      <div class="arena-loading-overlay" id="arena-loading" role="progressbar" aria-label="${t("gameArenaLoading")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <span class="arena-loading-mark" aria-hidden="true">✦</span>
        <span class="arena-loading-label">${t("gameArenaLoading")}</span>
        <span class="arena-loading-track"><span class="arena-loading-bar-fill"></span></span>
      </div>
      ${isPowerTerrainEnabled ? `
        <aside class="power-cell-help" id="power-cell-help" role="dialog" aria-live="polite" aria-labelledby="power-cell-help-title" hidden>
          <div class="power-cell-help-copy">
            <strong id="power-cell-help-title"></strong>
            <span id="power-cell-help-text"></span>
          </div>
          <button type="button" id="power-cell-help-close" aria-label="${t("close")}">×</button>
        </aside>
      ` : ""}
    </main>

    ${renderCornerCard(pBlue, "corner-slot-bl", false, bottomSolo)}
    ${renderCornerCard(pYellow, "corner-slot-br", true, bottomSolo)}

    ${isPowersEnabled ? `
      <section class="power-dock" id="power-dock" aria-label="${t("powerDockLabel")}">
        <div class="power-dock-top-row">
          <span class="power-dock-hint" id="power-dock-hint">${t("powerHintReady")}</span>
          <button type="button" class="btn-power-pass" id="btn-power-pass" hidden>${t("powerPassTurnBtn")}</button>
        </div>
        <div class="power-swap-strip" id="power-target-strip" hidden>
          <span class="power-swap-label" id="power-target-label">${t("powerSwapPickLabel")}</span>
          <div class="power-swap-pills" id="power-target-pills"></div>
          <button type="button" class="btn-power-cancel" id="btn-power-target-cancel">${t("powerSwapCancelBtn")}</button>
        </div>
        <div class="power-dock-cards" id="power-dock-cards"></div>
      </section>
    ` : ""}

    <aside class="dice-tray-dock" aria-label="${t("gameDiceTrayAria")}">
      <div class="dice-tray-card" id="dice-tray-card">
        <div class="dice-felt-well" id="dice-felt-well"></div>
        <div class="dice-tray-info">
          <span class="dice-tray-turn-label" id="tray-turn-player">${t("gamePreparing")}</span>
          <span class="dice-tray-status" id="hud-turn-banner">${t("gameLoading")}</span>
          <details class="guardian-dice-options" id="guardian-dice-options">
            <summary aria-describedby="guardian-dice-help">${t("gameGuardianDiceOptions")} <span class="guardian-dice-charges tabular-nums" id="guardian-dice-charges">3/3</span></summary>
            <p class="guardian-dice-help" id="guardian-dice-help" role="tooltip">${t("gameGuardianDiceHelp")}</p>
            <div class="guardian-dice-controls" id="guardian-dice-controls">
            <button class="btn-dice-tweak" id="btn-dice-reroll" title="${t("gameRerollTitle")}">${t("gameReroll")}</button>
            <button class="btn-dice-tweak" id="btn-dice-minus" title="${t("gameMinusTitle")}">-1</button>
            <button class="btn-dice-tweak" id="btn-dice-plus" title="${t("gamePlusTitle")}">+1</button>
            </div>
          </details>
        </div>
        <button class="dice-tray-action-btn" id="btn-roll-dice-tray" disabled>${t("gameRoll")}</button>
      </div>
    </aside>

    <section class="game-controls-panel" aria-label="${t("gameMatchControlsAria")}">
      <div class="controls-meta-block">
        <span class="controls-mode-title">Ludo · ${getLocalizedModeName(currentConfig.mode)}</span>
        <span class="controls-mode-sub">${isPowerTerrainEnabled ? t("gamePowerTerrainHint") : t("gamePlayersPieces", {
    players: engine.getState().players.length,
    pieces: currentConfig.piecesPerPlayer
  })}</span>
      </div>

      ${tournamentHudHtml}

      <div class="blitz-timer-readout ${currentConfig.timerEnabled ? "visible" : ""}" id="blitz-timer-row">
        <span class="blitz-timer-label">${t("gameTurnTimer")}</span>
        <span class="blitz-timer-val tabular-nums" id="blitz-timer-val">${currentConfig.turnTimeLimitSeconds}s</span>
      </div>

      <div class="controls-btn-row">
        <button class="btn-table-action" id="btn-pause-game" aria-label="${t("gamePauseAria")}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          <span>${t("gamePause")}</span>
        </button>

        <details class="game-utility-menu">
          <summary class="btn-table-action" aria-label="${t("gameMoreOptions")}">⋯</summary>
          <div class="game-utility-popover">
        <button class="btn-table-action" id="btn-toggle-speed" aria-label="${t("gameSpeedAria")}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span class="tabular-nums" id="speed-label">1x</span>
        </button>

        <button class="btn-table-action ${AudioService.getInstance().isMusicMuted() ? "" : "music-active"}" id="btn-toggle-music-game" aria-label="${t("gameMusicAria")}" title="${t("menuMusicTitle")}">
          ${AudioService.getInstance().isMusicMuted() ? MUSIC_OFF_SVG : MUSIC_ON_SVG}
        </button>

        ${""}
          </div>
        </details>
      </div>
    </section>

    <div class="fatality-vignette" id="fatality-vignette" aria-hidden="true"></div>

    <div class="fatality-revenge-arena-callout" id="fatality-revenge-arena-callout" aria-hidden="true" hidden>
      <span class="fatality-revenge-arena-text">${t("fatalityRevengeStamp")}</span>
    </div>

    <div class="fatality-banner-overlay" id="fatality-banner-overlay" aria-live="assertive">
      <div class="fatality-banner-card" id="fatality-banner-card">
        <div class="fatality-banner-crest">
          <img id="fatality-banner-avatar" src="" alt="" />
          <span class="fatality-portrait-gleam" aria-hidden="true"></span>
          <span class="fatality-portrait-slash" aria-hidden="true"></span>
        </div>
        <div class="fatality-banner-copy">
          <div class="fatality-banner-tag-row">
            <span class="fatality-banner-tag" id="fatality-banner-tag">FATALITY</span>
            <span class="fatality-revenge-stamp" id="fatality-revenge-stamp" hidden>${t("fatalityRevengeStamp")}</span>
          </div>
          <span class="fatality-banner-guardian" id="fatality-banner-guardian"></span>
          <span class="fatality-banner-move" id="fatality-banner-move"></span>
        </div>
        <button type="button" class="fatality-skip-btn" id="btn-skip-fatality" aria-label="${t("gameSkipAria")}">${t("gameSkip")}</button>
      </div>
    </div>

    <div class="piece-picker-backdrop" id="piece-picker-backdrop" hidden>
      <div class="piece-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="piece-picker-title">
        <h3 class="piece-picker-title" id="piece-picker-title">${t("pickerTitle")}</h3>
        <div class="piece-picker-list" id="piece-picker-list"></div>
        <button type="button" class="piece-picker-cancel" id="piece-picker-cancel">${t("pickerCancel")}</button>
      </div>
    </div>

    <div class="modal-backdrop" id="winner-modal">
      <div class="modal-card winner-modal-card">
        <div class="winner-crown-crest" aria-hidden="true">👑</div>
        <div class="winner-hero-wrap">
          <img id="winner-modal-hero" src="" alt="" />
        </div>
        <span class="winner-rank-pill" id="winner-modal-rank">${formatOrdinalRank(1)}${t("gameRankSuffix")}</span>
        <h3 class="modal-title" id="winner-modal-title"></h3>
        <p class="modal-desc" id="winner-modal-desc"></p>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-winner-continue"></button>
          <button class="btn-secondary" id="btn-winner-results">${t("gameViewResults")}</button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop" id="pause-modal">
      <div class="modal-card">
        <h3 class="modal-title">${t("gamePauseTitle")}</h3>
        <p class="modal-desc">${t("gamePauseDesc")}</p>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-resume-game">${t("gameResumeBtn")}</button>
          <button class="btn-secondary" id="btn-surrender-game">${t("gameAbandonBtn")}</button>
        </div>
      </div>
    </div>
  `;
  let updatePowerDockUI = () => {
  };
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();
  const activeArenaGuardian = getGuardianConfig(storage.getPieceStyle());
  container.style.setProperty("--arena-guardian-glow", activeArenaGuardian.corPrimaria);
  const warmFatalityTimer = window.setTimeout(() => {
    const matchGuardians = [...new Set(engine.getState().players.map((p) => normalizeGuardianId(p.pieceStyle)))];
    preloadFatalityAssets(activeArenaGuardian.id, matchGuardians);
    warmFatalityScreenFx(matchGuardians);
  }, 550);
  const turnBannerEl = container.querySelector("#hud-turn-banner");
  const transientTipEl = document.createElement("div");
  transientTipEl.className = "game-transient-tip";
  transientTipEl.setAttribute("role", "status");
  transientTipEl.setAttribute("aria-live", "polite");
  container.appendChild(transientTipEl);
  let transientTipTimeout = 0;
  const showTransientGameTip = (message) => {
    window.clearTimeout(transientTipTimeout);
    transientTipEl.textContent = message;
    transientTipEl.classList.add("visible");
    transientTipTimeout = window.setTimeout(() => transientTipEl.classList.remove("visible"), 5e3);
  };
  const trayPlayerEl = container.querySelector("#tray-turn-player");
  const trayCardEl = container.querySelector("#dice-tray-card");
  const diceWellEl = container.querySelector("#dice-felt-well");
  const rollBtnEl = container.querySelector("#btn-roll-dice-tray");
  const speedLabelEl = container.querySelector("#speed-label");
  const btnToggleSpeed = container.querySelector("#btn-toggle-speed");
  const blitzTimerValEl = container.querySelector("#blitz-timer-val");
  const fatalityVignetteEl = container.querySelector("#fatality-vignette");
  const fatalityOverlayElRef = container.querySelector("#fatality-banner-overlay");
  const fatalityScreenFx = new FatalityScreenFx();
  container.insertBefore(fatalityScreenFx.el, fatalityOverlayElRef);
  const fatalityCardEl = container.querySelector("#fatality-banner-card");
  const fatalityAvatarEl = container.querySelector("#fatality-banner-avatar");
  const fatalityTagEl = container.querySelector("#fatality-banner-tag");
  const fatalityRevengeStampEl = container.querySelector("#fatality-revenge-stamp");
  const fatalityRevengeCalloutEl = container.querySelector("#fatality-revenge-arena-callout");
  const fatalityGuardianEl = container.querySelector("#fatality-banner-guardian");
  const fatalityMoveEl = container.querySelector("#fatality-banner-move");
  const skipFatalityBtn = container.querySelector("#btn-skip-fatality");
  skipFatalityBtn == null ? void 0 : skipFatalityBtn.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    fatalityScreenFx.stop();
    engine.skipFatality();
  });
  const handleRollAttempt = () => {
    if (engine.isInputBlocked()) return;
    const active = engine.getActivePlayer();
    if (active.type !== "HUMAN") return;
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    trayCardEl.classList.remove("can-roll");
    engine.rollDice();
  };
  const dice3D = new Dice3D({
    onRollClick: handleRollAttempt
  });
  diceWellEl.appendChild(dice3D.getElement());
  diceWellEl.addEventListener("click", (e) => {
    if (e.target === diceWellEl && !rollBtnEl.disabled && !engine.isInputBlocked()) {
      handleRollAttempt();
    }
  });
  rollBtnEl.addEventListener("click", handleRollAttempt);
  const handleKeyDown = (e) => {
    if (e.code === "Space" && !e.repeat) {
      if (engine.isInputBlocked()) {
        e.preventDefault();
        engine.skipFatality();
        return;
      }
      const pauseModal2 = container.querySelector("#pause-modal");
      const winnerModal2 = container.querySelector("#winner-modal");
      if ((pauseModal2 == null ? void 0 : pauseModal2.classList.contains("open")) || (winnerModal2 == null ? void 0 : winnerModal2.classList.contains("open"))) return;
      if (!rollBtnEl.disabled) {
        e.preventDefault();
        handleRollAttempt();
      }
    }
  };
  window.addEventListener("keydown", handleKeyDown);
  let currentSpeed = engine.getSpeedMultiplier() >= 2 ? 2 : 1;
  if (speedLabelEl) speedLabelEl.textContent = `${currentSpeed}x`;
  btnToggleSpeed == null ? void 0 : btnToggleSpeed.classList.toggle("speed-active", currentSpeed === 2);
  btnToggleSpeed == null ? void 0 : btnToggleSpeed.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    currentSpeed = currentSpeed === 1 ? 2 : 1;
    engine.setSpeedMultiplier(currentSpeed);
    if (speedLabelEl) speedLabelEl.textContent = `${currentSpeed}x`;
    btnToggleSpeed.classList.toggle("speed-active", currentSpeed === 2);
    persistMatchSnapshot();
  });
  const btnToggleMusic = container.querySelector("#btn-toggle-music-game");
  btnToggleMusic == null ? void 0 : btnToggleMusic.addEventListener("click", () => {
    haptic.light();
    const isNowPlaying = audio.toggleMusic();
    btnToggleMusic.innerHTML = isNowPlaying ? MUSIC_ON_SVG : MUSIC_OFF_SVG;
    btnToggleMusic.classList.toggle("music-active", isNowPlaying);
    if (isNowPlaying) audio.playSfx("button");
  });
  const updateStatsHud = () => {
    const state = engine.getState();
    const activePlayer = engine.getActivePlayer();
    const referenceHuman = (activePlayer == null ? void 0 : activePlayer.type) === "HUMAN" ? activePlayer : state.players.find((p) => p.type === "HUMAN" && !p.isWinner) || activePlayer;
    const referenceTargets = new Set((referenceHuman == null ? void 0 : referenceHuman.revengeTargetIds) || []);
    state.players.forEach((player) => {
      const cardEl = container.querySelector(`#corner-hud-${player.color}`);
      const kEl = container.querySelector(`#stat-kills-${player.color}`);
      const dEl = container.querySelector(`#stat-deaths-${player.color}`);
      const fEl = container.querySelector(`#stat-finished-${player.color}`);
      const pctEl = container.querySelector(`#stat-pct-${player.color}`);
      const barEl = container.querySelector(`#stat-bar-${player.color}`);
      const revengeEl = container.querySelector(`#revenge-badge-${player.color}`);
      const extraRollEl = container.querySelector(`#extra-roll-badge-${player.color}`);
      const maxTotal = Math.max(1, player.pieces.length * 56);
      const currentProgress = player.pieces.reduce((sum, p) => sum + p.progress, 0);
      const pct = Math.min(100, Math.round(currentProgress / maxTotal * 100));
      if (kEl) kEl.textContent = `${player.stats.piecesCaptured}`;
      if (dEl) dEl.textContent = `${player.stats.piecesLost ?? 0}`;
      if (fEl) fEl.textContent = `P ${player.stats.piecesFinished}/${player.pieces.length}`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (barEl) barEl.style.width = `${pct}%`;
      const isRevengeTarget = Boolean(referenceHuman) && player.id !== referenceHuman.id && !player.isWinner && referenceTargets.has(player.id);
      cardEl == null ? void 0 : cardEl.classList.toggle("is-revenge-target", isRevengeTarget);
      if (revengeEl) revengeEl.hidden = !isRevengeTarget;
      const extraRolls = Math.max(0, player.pendingExtraRolls || 0);
      if (extraRollEl) {
        extraRollEl.hidden = extraRolls <= 0;
        if (extraRolls > 0) {
          extraRollEl.textContent = t("hudExtraRollBadge", { count: extraRolls });
        }
      }
    });
  };
  const getWinnerRankLabel = (player) => {
    const rankings = engine.getState().finishRankings;
    const idx = rankings.indexOf(player.id);
    const rank = idx >= 0 ? idx + 1 : 1;
    return `🏆 ${formatOrdinalRank(rank)}`;
  };
  const syncWinnerCardBadges = () => {
    engine.getState().players.forEach((player) => {
      const card = container.querySelector(`#corner-hud-${player.color}`);
      const badge = container.querySelector(`#turn-badge-${player.color}`);
      if (player.isWinner) {
        card == null ? void 0 : card.classList.add("is-winner");
        card == null ? void 0 : card.classList.remove("active", "rolling");
        if (badge) badge.textContent = getWinnerRankLabel(player);
      }
    });
  };
  const clearRollingIndicators = () => {
    [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE].forEach((color) => {
      var _a2;
      (_a2 = container.querySelector(`#corner-hud-${color}`)) == null ? void 0 : _a2.classList.remove("rolling");
      const badge = container.querySelector(`#turn-badge-${color}`);
      const owner = engine.getState().players.find((p) => p.color === color);
      if (badge && owner) {
        badge.textContent = owner.isWinner ? getWinnerRankLabel(owner) : owner.type === "HUMAN" ? t("gameBadgeYourTurn") : t("gameBadgeTurn");
      }
    });
    trayCardEl == null ? void 0 : trayCardEl.classList.remove("rolling");
  };
  const setRollingIndicator = (player) => {
    clearRollingIndicators();
    const card = container.querySelector(`#corner-hud-${player.color}`);
    card == null ? void 0 : card.classList.add("active", "rolling");
    const badge = container.querySelector(`#turn-badge-${player.color}`);
    if (badge) badge.textContent = t("gameBadgeRolling");
    const activePalette = getGuardianHomePalette(player.pieceStyle);
    trayCardEl == null ? void 0 : trayCardEl.setAttribute("data-active-color", player.color);
    trayCardEl == null ? void 0 : trayCardEl.style.setProperty("--active-tray-tint", activePalette.accent);
    dice3D.setPlayerTheme(player.color, activePalette.accent);
    trayCardEl == null ? void 0 : trayCardEl.classList.add("rolling");
  };
  const updateHudTurn = () => {
    const active = engine.getActivePlayer();
    [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE].forEach((color) => {
      const card = container.querySelector(`#corner-hud-${color}`);
      card == null ? void 0 : card.classList.remove("active", "rolling");
      const badge = container.querySelector(`#turn-badge-${color}`);
      if (badge) badge.textContent = "";
    });
    syncWinnerCardBadges();
    const activeCard = container.querySelector(`#corner-hud-${active.color}`);
    if (!active.isWinner) {
      activeCard == null ? void 0 : activeCard.classList.add("active");
      const activeBadge = container.querySelector(`#turn-badge-${active.color}`);
      if (activeBadge) {
        activeBadge.textContent = active.type === "HUMAN" ? t("gameBadgeYourTurn") : t("gameBadgeTurn");
      }
    }
    const activePalette = getGuardianHomePalette(active.pieceStyle);
    trayCardEl == null ? void 0 : trayCardEl.classList.remove("rolling");
    trayCardEl == null ? void 0 : trayCardEl.setAttribute("data-active-color", active.color);
    trayCardEl == null ? void 0 : trayCardEl.style.setProperty("--active-tray-tint", activePalette.accent);
    dice3D.setPlayerTheme(active.color, activePalette.accent);
    if (trayPlayerEl) {
      trayPlayerEl.textContent = active.type === "HUMAN" ? t("gameTrayHumanTurn", { name: active.name }) : t("gameTrayBotTurn", { name: active.name });
    }
    if (active.type === "HUMAN") {
      turnBannerEl.textContent = t("gameTapToRoll");
      dice3D.setCanRoll(true);
      rollBtnEl.disabled = false;
      trayCardEl.classList.add("can-roll");
    } else {
      turnBannerEl.textContent = t("gameWaitingRoll");
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove("can-roll");
    }
    if (blitzTimerValEl && currentConfig.timerEnabled) {
      blitzTimerValEl.textContent = `${currentConfig.turnTimeLimitSeconds}s`;
    }
    updateStatsHud();
    updateGuardianDiceUI();
    updatePowerDockUI();
  };
  let phaserGame = null;
  let resultsNavTimer = null;
  let powerCellHelpTimer = null;
  let phaserInitRaf = requestAnimationFrame(() => {
    phaserInitRaf = requestAnimationFrame(() => {
      const boardContainer = container.querySelector("#game-board-container");
      if (!boardContainer) return;
      const width = boardContainer.clientWidth || 360;
      const height = boardContainer.clientHeight || 360;
      phaserGame = new phaser_esm.Game({
        type: phaser_esm.AUTO,
        parent: boardContainer,
        width,
        height,
        transparent: true,
        render: {
          antialias: true,
          roundPixels: true,
          powerPreference: "high-performance"
        },
        scene: [BoardScene],
        scale: {
          mode: phaser_esm.Scale.RESIZE,
          autoCenter: phaser_esm.Scale.CENTER_BOTH
        }
      });
      const pickerBackdrop = container.querySelector("#piece-picker-backdrop");
      const pickerList = container.querySelector("#piece-picker-list");
      const pickerCancel = container.querySelector("#piece-picker-cancel");
      const closePiecePicker = () => {
        if (pickerBackdrop) pickerBackdrop.hidden = true;
        if (pickerList) pickerList.innerHTML = "";
      };
      pickerCancel == null ? void 0 : pickerCancel.addEventListener("click", closePiecePicker);
      pickerBackdrop == null ? void 0 : pickerBackdrop.addEventListener("click", (ev) => {
        if (ev.target === pickerBackdrop) closePiecePicker();
      });
      const openPiecePicker = (candidates) => {
        if (!pickerBackdrop || !pickerList) return;
        pickerList.innerHTML = "";
        candidates.forEach((cand) => {
          const owner = engine.getState().players.find((p) => p.id === cand.playerId);
          if (!owner) return;
          const loc = getLocalizedGuardian(normalizeGuardianId(owner.pieceStyle));
          const pal = getGuardianHomePalette(owner.pieceStyle);
          const posText = cand.state === PieceState.BASE ? t("pickerPieceBase") : cand.state === PieceState.HOME_PATH ? t("pickerPieceHome", { step: cand.homeProgress + 1 }) : t("pickerPieceTrack", { pos: cand.boardPosition + 1 });
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "piece-picker-item";
          btn.style.setProperty("--picker-accent", pal.accent);
          btn.innerHTML = `
            <span class="piece-picker-dot" style="background:${pal.accent}"></span>
            <img class="piece-picker-thumb" src="${getCreatureHeroPath(owner.pieceStyle)}" alt="" />
            <span class="piece-picker-copy">
              <strong>${loc.name} #${cand.index + 1}</strong>
              <small>${owner.name} · ${posText}</small>
            </span>
          `;
          btn.addEventListener("click", () => {
            closePiecePicker();
            if (engine.isInputBlocked()) return;
            haptic.medium();
            engine.movePiece(cand.id);
          });
          pickerList.appendChild(btn);
        });
        pickerBackdrop.hidden = false;
      };
      phaserGame.scene.start("BoardScene", { engine, onAmbiguousPieceTap: openPiecePicker });
      if (resumeSnapshot) {
        engine.startResumed();
      } else {
        engine.start();
      }
    });
  });
  let matchFinished = false;
  let lastSaveAt = 0;
  const persistMatchSnapshot = (force = false) => {
    if (matchFinished || engine.getState().phase === TurnPhase.GAME_OVER) return;
    const now = Date.now();
    if (!force && now - lastSaveAt < 250) return;
    lastSaveAt = now;
    storage.saveMatch(engine.exportSnapshot());
  };
  const handleVisibilitySave = () => {
    if (document.visibilityState === "hidden") {
      persistMatchSnapshot(true);
    }
  };
  const handlePageHideSave = () => {
    persistMatchSnapshot(true);
  };
  document.addEventListener("visibilitychange", handleVisibilitySave);
  window.addEventListener("pagehide", handlePageHideSave);
  const cleanupGame = () => {
    cancelAnimationFrame(phaserInitRaf);
    clearTimeout(warmFatalityTimer);
    if (powerCellHelpTimer) {
      clearTimeout(powerCellHelpTimer);
      powerCellHelpTimer = null;
    }
    if (resultsNavTimer) {
      clearTimeout(resultsNavTimer);
      resultsNavTimer = null;
    }
    window.removeEventListener("keydown", handleKeyDown);
    document.removeEventListener("visibilitychange", handleVisibilitySave);
    window.removeEventListener("pagehide", handlePageHideSave);
    fatalityScreenFx.destroy();
    if (phaserGame) {
      phaserGame.destroy(true);
      phaserGame = null;
    }
    audio.setArenaTempoScale(1);
    engine.destroy();
  };
  const events = engine.getEvents();
  events.on(GameEventType.TURN_STARTED, () => {
    const tempo = engine.getDynamicTempoFactor();
    audio.setArenaTempoScale(1 + (tempo - 1) * 0.4);
    updateHudTurn();
    persistMatchSnapshot(true);
  });
  const powerCellHelp = container.querySelector("#power-cell-help");
  const powerCellHelpTitle = container.querySelector("#power-cell-help-title");
  const powerCellHelpText = container.querySelector("#power-cell-help-text");
  const closePowerCellHelp = () => {
    if (powerCellHelpTimer) {
      clearTimeout(powerCellHelpTimer);
      powerCellHelpTimer = null;
    }
    if (powerCellHelp) powerCellHelp.hidden = true;
  };
  (_a = container.querySelector("#power-cell-help-close")) == null ? void 0 : _a.addEventListener("click", closePowerCellHelp);
  events.on(GameEventType.POWER_TERRAIN_INSPECTED, (data) => {
    if (!powerCellHelp || !powerCellHelpTitle || !powerCellHelpText) return;
    const effectName = t(`powerTerrainName${data.effect}`);
    const description = t(`powerTerrainHelp${data.effect}`);
    powerCellHelpTitle.textContent = `${data.guardian} · ${effectName}`;
    powerCellHelpText.textContent = description;
    powerCellHelp.hidden = false;
    if (powerCellHelpTimer) clearTimeout(powerCellHelpTimer);
    powerCellHelpTimer = setTimeout(closePowerCellHelp, 4200);
  });
  events.on(GameEventType.TIMER_TICK, (data) => {
    if (blitzTimerValEl) {
      blitzTimerValEl.textContent = `${Math.max(0, data.secondsLeft)}s`;
    }
  });
  events.on(GameEventType.DICE_ROLLED, (data) => {
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    trayCardEl.classList.remove("can-roll");
    setRollingIndicator(data.player);
    if (trayPlayerEl) {
      trayPlayerEl.textContent = t("gameTrayRolling", { name: data.player.name });
    }
    turnBannerEl.textContent = t("gameRollingDice");
    dice3D.rollTo(
      data.value,
      () => {
        clearRollingIndicators();
        if (data.player.type !== "HUMAN" && turnBannerEl.textContent === t("gameRollingDice")) {
          turnBannerEl.textContent = t("gameRolledValue", { value: data.value });
        }
      },
      engine.getSpeedMultiplier()
    );
    persistMatchSnapshot();
  });
  const guardianDiceControlsEl = container.querySelector("#guardian-dice-controls");
  const btnRerollDice = container.querySelector("#btn-dice-reroll");
  const btnMinusDice = container.querySelector("#btn-dice-minus");
  const btnPlusDice = container.querySelector("#btn-dice-plus");
  const diceChargesText = container.querySelector("#guardian-dice-charges");
  const guardianDiceHelp = container.querySelector("#guardian-dice-help");
  let guardianDiceHelpTimeout = 0;
  const guardianDiceDetails = container.querySelector("#guardian-dice-options");
  guardianDiceDetails == null ? void 0 : guardianDiceDetails.addEventListener("toggle", () => {
    window.clearTimeout(guardianDiceHelpTimeout);
    guardianDiceHelp == null ? void 0 : guardianDiceHelp.classList.toggle("visible", guardianDiceDetails.open);
    if (guardianDiceDetails.open) {
      guardianDiceHelpTimeout = window.setTimeout(() => guardianDiceHelp == null ? void 0 : guardianDiceHelp.classList.remove("visible"), 5e3);
    }
  });
  btnRerollDice == null ? void 0 : btnRerollDice.addEventListener("click", () => {
    haptic.medium();
    engine.rerollGuardianDice();
    updateGuardianDiceUI();
  });
  btnMinusDice == null ? void 0 : btnMinusDice.addEventListener("click", () => {
    haptic.light();
    engine.nudgeGuardianDice(-1);
    updateGuardianDiceUI();
  });
  btnPlusDice == null ? void 0 : btnPlusDice.addEventListener("click", () => {
    haptic.light();
    engine.nudgeGuardianDice(1);
    updateGuardianDiceUI();
  });
  const updateGuardianDiceUI = () => {
    var _a2;
    const active = engine.getActivePlayer();
    const phase = engine.getState().phase;
    const show = active.type === "HUMAN" && active.guardianDiceCharges > 0 && phase === TurnPhase.SELECTING_PIECE;
    guardianDiceControlsEl == null ? void 0 : guardianDiceControlsEl.classList.toggle("visible", show);
    if (diceChargesText) diceChargesText.textContent = `${active.guardianDiceCharges}/3`;
    if (!show) (_a2 = container.querySelector("#guardian-dice-options")) == null ? void 0 : _a2.removeAttribute("open");
  };
  const powerDockHintEl = container.querySelector("#power-dock-hint");
  const powerDockCardsEl = container.querySelector("#power-dock-cards");
  const powerTargetStripEl = container.querySelector("#power-target-strip");
  const powerTargetLabelEl = container.querySelector("#power-target-label");
  const powerTargetPillsEl = container.querySelector("#power-target-pills");
  const btnPowerPassEl = container.querySelector("#btn-power-pass");
  let pendingPowerTargetMode = null;
  const closePowerTargetStrip = () => {
    pendingPowerTargetMode = null;
    if (powerTargetStripEl) powerTargetStripEl.hidden = true;
    if (powerTargetPillsEl) powerTargetPillsEl.innerHTML = "";
  };
  (_b = container.querySelector("#btn-power-target-cancel")) == null ? void 0 : _b.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    closePowerTargetStrip();
    updatePowerDockUI();
  });
  btnPowerPassEl == null ? void 0 : btnPowerPassEl.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    closePowerTargetStrip();
    engine.passTurnAfterNoMoves();
  });
  const openPowerTargetStrip = (powerId, player) => {
    if (!powerTargetStripEl || !powerTargetPillsEl || !powerTargetLabelEl) return;
    pendingPowerTargetMode = powerId;
    powerTargetPillsEl.innerHTML = "";
    const colorHexMap = {
      [PlayerColor.RED]: "#fb7185",
      [PlayerColor.GREEN]: "#4ade80",
      [PlayerColor.YELLOW]: "#fbbf24",
      [PlayerColor.BLUE]: "#60a5fa"
    };
    if (powerId === "SWAP") {
      powerTargetLabelEl.textContent = t("powerSwapPickLabel");
      const rivalTargets = engine.getEligibleSwapTargets(player);
      rivalTargets.forEach((target) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "power-swap-pill";
        btn.style.setProperty("--pill-color", colorHexMap[target.owner.color]);
        btn.innerHTML = `
          <span class="power-swap-dot" style="background:${colorHexMap[target.owner.color]}"></span>
          <span>${target.owner.name} #${target.piece.index + 1}</span>
        `;
        btn.addEventListener("click", () => {
          closePowerTargetStrip();
          engine.usePower("SWAP", target.piece.id);
          updatePowerDockUI();
        });
        powerTargetPillsEl.appendChild(btn);
      });
    } else {
      const nameKey = `power${powerId}Name`;
      powerTargetLabelEl.textContent = `${t(nameKey)}:`;
      const targets = powerId === "WALL" ? engine.getEligibleWallTargets(player) : engine.getEligibleShieldTargets(player);
      targets.forEach((pc) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "power-swap-pill";
        btn.style.setProperty("--pill-color", colorHexMap[player.color]);
        btn.innerHTML = `
          <span class="power-swap-dot" style="background:${colorHexMap[player.color]}"></span>
          <span>#${pc.index + 1}</span>
        `;
        btn.addEventListener("click", () => {
          closePowerTargetStrip();
          engine.usePower(powerId, pc.id);
          updatePowerDockUI();
        });
        powerTargetPillsEl.appendChild(btn);
      });
    }
    powerTargetStripEl.hidden = powerTargetPillsEl.children.length === 0;
  };
  updatePowerDockUI = () => {
    if (!isPowersEnabled || !powerDockCardsEl) return;
    const state = engine.getState();
    const active = engine.getActivePlayer();
    const isHumanTurn = active.type === "HUMAN" && !engine.isInputBlocked();
    const displayOwner = active.type === "HUMAN" ? active : state.players.find((p) => p.type === "HUMAN") || active;
    if (!isHumanTurn && pendingPowerTargetMode) {
      closePowerTargetStrip();
    }
    const showPass = active.type === "HUMAN" && state.phase === TurnPhase.SELECTING_PIECE && state.validPieceIds.length === 0 && !engine.isInputBlocked();
    if (btnPowerPassEl) {
      btnPowerPassEl.hidden = !showPass;
    }
    if (powerDockHintEl) {
      if (!isHumanTurn) {
        powerDockHintEl.textContent = t("powerHintWaitTurn");
      } else if (active.usedPowerThisTurn) {
        powerDockHintEl.textContent = t("powerHintUsed");
      } else {
        powerDockHintEl.textContent = t("powerHintReady");
      }
    }
    powerDockCardsEl.innerHTML = "";
    displayOwner.powers.forEach((slot) => {
      const def = POWER_CATALOG[slot.id];
      const canUse = isHumanTurn && active.id === displayOwner.id && engine.canUsePower(slot.id);
      const nameKey = `power${slot.id}Name`;
      const descKey = `power${slot.id}Desc`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `power-btn ${canUse ? "ready" : "unavailable"} ${slot.charges <= 0 ? "spent" : ""} ${pendingPowerTargetMode === slot.id ? "picking" : ""}`;
      btn.dataset.powerId = slot.id;
      btn.disabled = !canUse;
      btn.title = t(descKey);
      btn.style.setProperty("--power-accent", def.accentColor);
      btn.innerHTML = `
        <span class="power-btn-icon">${def.iconSvg}</span>
        <span class="power-btn-name">${t(nameKey)}</span>
        <span class="power-btn-charges tabular-nums">${slot.charges}/${slot.maxCharges}</span>
      `;
      btn.addEventListener("click", () => {
        if (!canUse) return;
        audio.playSfx("button");
        haptic.light();
        if (slot.id === "WALL") {
          const targets = engine.getEligibleWallTargets(displayOwner);
          if (targets.length === 1) {
            closePowerTargetStrip();
            engine.usePower("WALL", targets[0].id);
            updatePowerDockUI();
          } else if (targets.length > 1) {
            openPowerTargetStrip("WALL", displayOwner);
            updatePowerDockUI();
          }
          return;
        }
        if (slot.id === "MIST_SHIELD") {
          const targets = engine.getEligibleShieldTargets(displayOwner);
          if (targets.length === 1) {
            closePowerTargetStrip();
            engine.usePower("MIST_SHIELD", targets[0].id);
            updatePowerDockUI();
          } else if (targets.length > 1) {
            openPowerTargetStrip("MIST_SHIELD", displayOwner);
            updatePowerDockUI();
          }
          return;
        }
        if (slot.id === "SWAP") {
          openPowerTargetStrip("SWAP", displayOwner);
          updatePowerDockUI();
          return;
        }
        closePowerTargetStrip();
        engine.usePower(slot.id);
        updatePowerDockUI();
      });
      powerDockCardsEl.appendChild(btn);
    });
  };
  events.on(GameEventType.VALID_MOVES_UPDATED, (data) => {
    if (data.player.type === "HUMAN") {
      const canPauseSingleMove = isPowersEnabled && engine.hasUnusedPower(data.player);
      const hasActivePawnOnTrack = data.player.pieces.some(
        (pc) => pc.state === "BOARD" || pc.state === "HOME_PATH"
      );
      const isMandatoryBaseExit = (data.baseDiceValue ?? data.diceValue) === 6 && !hasActivePawnOnTrack && data.validPieceIds.length > 0;
      if (data.validPieceIds.length === 1 && !canPauseSingleMove || isMandatoryBaseExit) {
        turnBannerEl.textContent = t("gameAutoMove", { value: data.diceValue });
      } else if (data.validPieceIds.length >= 1) {
        turnBannerEl.textContent = t("gameSelectPiece", { value: data.diceValue });
      }
    }
    updateGuardianDiceUI();
    updatePowerDockUI();
  });
  events.on(GameEventType.NO_VALID_MOVES, (data) => {
    haptic.light();
    turnBannerEl.textContent = data.reason || t("gameNoValidMoves", { value: data.diceValue });
    updatePowerDockUI();
  });
  events.on(GameEventType.POWER_USED, () => {
    closePowerTargetStrip();
    updateStatsHud();
    updatePowerDockUI();
    persistMatchSnapshot(true);
  });
  events.on(GameEventType.POWER_TERRAIN_CHANGED, () => {
    persistMatchSnapshot();
  });
  events.on(GameEventType.EXTRA_TURN_AWARDED, (data) => {
    if (!(data == null ? void 0 : data.silentAudio)) {
      audio.playSfx("boost");
    }
    haptic.light();
    turnBannerEl.textContent = t("gameExtraTurn", { reason: data.reason });
    dice3D.triggerExtraTurnGlow();
    trayCardEl == null ? void 0 : trayCardEl.classList.remove("extra-turn-flash");
    void (trayCardEl == null ? void 0 : trayCardEl.offsetWidth);
    trayCardEl == null ? void 0 : trayCardEl.classList.add("extra-turn-flash");
    setTimeout(() => trayCardEl == null ? void 0 : trayCardEl.classList.remove("extra-turn-flash"), 680);
  });
  events.on(GameEventType.PIECE_MOVED, () => {
    updateStatsHud();
    updatePowerDockUI();
    persistMatchSnapshot();
  });
  events.on(GameEventType.OVERDRIVE_UPDATED, () => {
    updateStatsHud();
  });
  events.on(
    GameEventType.KILL_MILESTONE_AWARDED,
    (data) => {
      audio.playSfx("boost");
      haptic.success();
      if (data.milestone.tier === "APEX") {
        turnBannerEl.textContent = t("gameMilestoneApex", {
          name: data.player.name,
          kills: data.kills,
          rolls: Math.max(2, data.extraRollsAdded || data.milestone.extraRollsAwarded)
        });
      } else if (data.milestone.tier === "RAMPAGE") {
        turnBannerEl.textContent = t("gameMilestoneRampage", {
          name: data.player.name,
          kills: data.kills,
          rolls: Math.max(1, data.extraRollsAdded || data.milestone.extraRollsAwarded)
        });
      } else {
        turnBannerEl.textContent = t("gameMilestoneHunter", {
          name: data.player.name,
          kills: data.kills
        });
      }
      showTransientGameTip(turnBannerEl.textContent || "");
      updateStatsHud();
      updateGuardianDiceUI();
    }
  );
  events.on(
    GameEventType.FATALITY_STARTED,
    (data) => {
      var _a2, _b2, _c2;
      clearRollingIndicators();
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove("can-roll");
      const loc = getLocalizedGuardian(data.guardian.id);
      const isRevenge = Boolean(data.isRevenge);
      const boardSize = Math.max(1, engine.getBoardModel().size || 720);
      const impactY = ((_a2 = data.impactCoord) == null ? void 0 : _a2.y) ?? boardSize * 0.6;
      const dockBottom = impactY / boardSize < 0.56;
      turnBannerEl.textContent = isRevenge ? `${t("fatalityRevengeStamp")} · FATALITY · ${loc.fatalityName}` : `FATALITY · ${loc.fatalityName}`;
      container.classList.add("is-fatality-active");
      fatalityVignetteEl == null ? void 0 : fatalityVignetteEl.classList.add("active");
      const speed = Math.max(0.5, engine.getSpeedMultiplier() || 1);
      const rawDur = ((_b2 = data.sequence) == null ? void 0 : _b2.totalDurationMs) || data.guardian.duracaoMs + 340;
      const fxDurationMs = Math.max(1150, Math.round(rawDur / speed));
      fatalityScreenFx.start(data.guardian.id, fxDurationMs, Boolean(data.reduced));
      if (fatalityRevengeCalloutEl) {
        fatalityRevengeCalloutEl.classList.toggle("dock-bottom", dockBottom);
        fatalityRevengeCalloutEl.hidden = !isRevenge;
        fatalityRevengeCalloutEl.classList.remove("active");
        if (isRevenge) {
          requestAnimationFrame(() => {
            fatalityRevengeCalloutEl.classList.add("active");
          });
        }
      }
      if (fatalityOverlayElRef) {
        fatalityOverlayElRef.classList.toggle("dock-bottom", dockBottom);
        fatalityCardEl == null ? void 0 : fatalityCardEl.style.setProperty("--fatality-accent", data.guardian.corPrimaria);
        fatalityCardEl == null ? void 0 : fatalityCardEl.style.setProperty("--fatality-vfx", data.guardian.corVfx || data.guardian.corPrimaria);
        fatalityCardEl == null ? void 0 : fatalityCardEl.setAttribute("data-guardian", data.guardian.id);
        fatalityCardEl == null ? void 0 : fatalityCardEl.classList.toggle("is-revenge", isRevenge);
        if (fatalityRevengeStampEl) {
          fatalityRevengeStampEl.hidden = !isRevenge;
        }
        if (fatalityAvatarEl) {
          const nextPortrait = GUARDIAN_FATALITY_PORTRAIT_PATHS[data.guardian.id] || data.guardian.estados.hero;
          if (!fatalityAvatarEl.src.endsWith(nextPortrait)) {
            fatalityAvatarEl.src = nextPortrait;
          }
          fatalityAvatarEl.alt = `${loc.name} — Fatality`;
        }
        if (fatalityTagEl) {
          fatalityTagEl.textContent = ((_c2 = data.actingPlayer) == null ? void 0 : _c2.name) ? `FATALITY · ${data.actingPlayer.name.toUpperCase()}` : "FATALITY";
        }
        if (fatalityGuardianEl) fatalityGuardianEl.textContent = loc.name;
        if (fatalityMoveEl) fatalityMoveEl.textContent = loc.fatalityName;
        fatalityOverlayElRef.classList.remove("active");
        requestAnimationFrame(() => {
          fatalityOverlayElRef.classList.add("active");
        });
      }
    }
  );
  events.on(GameEventType.FATALITY_ENDED, () => {
    audio.stopFatalityAudio();
    fatalityScreenFx.stop();
    container.classList.remove("is-fatality-active");
    fatalityVignetteEl == null ? void 0 : fatalityVignetteEl.classList.remove("active");
    fatalityOverlayElRef == null ? void 0 : fatalityOverlayElRef.classList.remove("active", "dock-bottom");
    fatalityCardEl == null ? void 0 : fatalityCardEl.classList.remove("is-revenge");
    if (fatalityRevengeStampEl) fatalityRevengeStampEl.hidden = true;
    if (fatalityRevengeCalloutEl) {
      fatalityRevengeCalloutEl.classList.remove("active", "dock-bottom");
      fatalityRevengeCalloutEl.hidden = true;
    }
    updateHudTurn();
  });
  events.on(GameEventType.PIECE_CAPTURED, (data) => {
    if ((data == null ? void 0 : data.isRevenge) && engine.getFatalityMode() === "OFF" && data.actingPlayer) {
      turnBannerEl.textContent = `${t("fatalityRevengeStamp")} · ${data.actingPlayer.name}`;
    }
    updateStatsHud();
    updateGuardianDiceUI();
    persistMatchSnapshot(true);
  });
  const winnerModal = container.querySelector("#winner-modal");
  const winnerModalHero = container.querySelector("#winner-modal-hero");
  const winnerModalRank = container.querySelector("#winner-modal-rank");
  const winnerModalTitle = container.querySelector("#winner-modal-title");
  const winnerModalDesc = container.querySelector("#winner-modal-desc");
  const btnWinnerContinue = container.querySelector("#btn-winner-continue");
  const btnWinnerResults = container.querySelector("#btn-winner-results");
  btnWinnerContinue == null ? void 0 : btnWinnerContinue.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    winnerModal == null ? void 0 : winnerModal.classList.remove("open");
    engine.continueAfterWinner();
  });
  btnWinnerResults == null ? void 0 : btnWinnerResults.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.medium();
    winnerModal == null ? void 0 : winnerModal.classList.remove("open");
    engine.finishMatchNow();
  });
  events.on(GameEventType.BOARD_SYNC, () => {
    updateStatsHud();
    syncWinnerCardBadges();
  });
  events.on(
    GameEventType.PLAYER_FINISHED,
    (data) => {
      audio.playSfx("victory");
      haptic.success();
      updateStatsHud();
      syncWinnerCardBadges();
      persistMatchSnapshot(true);
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove("can-roll", "rolling");
      turnBannerEl.textContent = t("gamePlayerWonRank", { name: data.player.name, rank: data.rank });
      const heroSrc = getCreatureHeroPath(data.player.pieceStyle);
      if (winnerModalHero) {
        winnerModalHero.src = heroSrc;
        winnerModalHero.alt = data.player.name;
      }
      if (winnerModalRank) winnerModalRank.textContent = `${formatOrdinalRank(data.rank)}${t("gameRankSuffix")}`;
      if (winnerModalTitle) winnerModalTitle.textContent = t("gamePlayerWon", { name: data.player.name });
      if (data.canContinue) {
        if (winnerModalDesc) {
          winnerModalDesc.textContent = t("gameWinnerContinueDesc", { count: data.unfinishedCount });
        }
        if (btnWinnerContinue) {
          btnWinnerContinue.style.display = "";
          btnWinnerContinue.textContent = t("gameWinnerContinueBtn", { name: data.player.name });
        }
        if (btnWinnerResults) btnWinnerResults.style.display = "";
      } else {
        if (winnerModalDesc) {
          winnerModalDesc.textContent = t("gameWinnerPodiumDesc");
        }
        if (btnWinnerContinue) btnWinnerContinue.style.display = "none";
        if (btnWinnerResults) btnWinnerResults.style.display = "";
      }
      winnerModal == null ? void 0 : winnerModal.classList.add("open");
    }
  );
  events.on(GameEventType.GAME_FINISHED, (data) => {
    var _a2;
    matchFinished = true;
    storage.clearSavedMatch();
    const resolvedWinner = (data == null ? void 0 : data.winner) || ((_a2 = data == null ? void 0 : data.rankings) == null ? void 0 : _a2[0]) || engine.getState().players[0];
    const allPlayersList = Array.isArray(data == null ? void 0 : data.allPlayers) ? data.allPlayers : engine.getState().players;
    const rankingsList = Array.isArray(data == null ? void 0 : data.rankings) && data.rankings.length > 0 ? data.rankings : resolvedWinner ? [resolvedWinner] : [];
    const elapsedMs = typeof (data == null ? void 0 : data.elapsedMs) === "number" ? data.elapsedMs : engine.getElapsedMs();
    const diceRolls = Array.isArray(data == null ? void 0 : data.diceRolls) && data.diceRolls.length === 6 ? data.diceRolls : [...engine.getState().diceRolls];
    audio.playSfx("confettiPop");
    haptic.success();
    if (resolvedWinner) {
      turnBannerEl.textContent = t("gamePlayerWon", { name: resolvedWinner.name });
    }
    const prevStats = storage.getStats();
    const humanPlayers = allPlayersList.filter((p) => p.type === "HUMAN");
    const primaryHuman = humanPlayers[0];
    if (primaryHuman && resolvedWinner) {
      const isHumanWin = resolvedWinner.id === primaryHuman.id;
      storage.saveStats({
        gamesPlayed: prevStats.gamesPlayed + 1,
        gamesWon: prevStats.gamesWon + (isHumanWin ? 1 : 0),
        gamesLost: prevStats.gamesLost + (isHumanWin ? 0 : 1),
        captures: prevStats.captures + primaryHuman.stats.piecesCaptured,
        piecesFinished: prevStats.piecesFinished + primaryHuman.stats.piecesFinished,
        sixesRolled: prevStats.sixesRolled + primaryHuman.stats.sixesRolled,
        totalPlayTime: (prevStats.totalPlayTime || 0) + Math.round(elapsedMs / 1e3)
      });
      storage.recordGuardianMatch(
        primaryHuman.pieceStyle,
        isHumanWin,
        primaryHuman.stats.piecesCaptured
      );
    }
    if (resultsNavTimer) clearTimeout(resultsNavTimer);
    resultsNavTimer = setTimeout(() => {
      resultsNavTimer = null;
      winnerModal == null ? void 0 : winnerModal.classList.remove("open");
      cleanupGame();
      nav.navigate("RESULTS", {
        winner: resolvedWinner,
        rankings: rankingsList,
        allPlayers: allPlayersList,
        totalTurns: (data == null ? void 0 : data.totalTurns) ?? engine.getState().currentTurn,
        elapsedMs,
        diceRolls,
        config: currentConfig
      });
    }, 1500);
  });
  const pauseModal = container.querySelector("#pause-modal");
  (_c = container.querySelector("#btn-pause-game")) == null ? void 0 : _c.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    closePowerCellHelp();
    engine.pause();
    persistMatchSnapshot(true);
    phaserGame == null ? void 0 : phaserGame.scene.pause("BoardScene");
    document.body.dataset.state = "paused";
    pauseModal.classList.add("open");
  });
  (_d = container.querySelector("#btn-resume-game")) == null ? void 0 : _d.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    engine.resume();
    phaserGame == null ? void 0 : phaserGame.scene.resume("BoardScene");
    document.body.dataset.state = "playing";
    pauseModal.classList.remove("open");
  });
  (_e = container.querySelector("#btn-surrender-game")) == null ? void 0 : _e.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.medium();
    persistMatchSnapshot(true);
    cleanupGame();
    nav.navigate("MAIN_MENU");
  });
  (_f = container.querySelector("#btn-toggle-debug")) == null ? void 0 : _f.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
  });
  return container;
}
export {
  createGameScreen
};
