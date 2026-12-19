import { GameEventBus, GameEventType } from './GameEvents';
import { GameState, TurnPhase } from './GameState';
import { GameConfig, getDefaultGameConfig } from './GameConfig';
import { Player, createPlayer } from '../players/Player';
import { PlayerColor, PieceModel, PieceState } from '../board/PieceState';
import { COLOR_PATHS, SAFE_CELL_INDICES } from '../board/BoardPath';
import { PieceStyleId, normalizePieceStyleId } from '../board/PieceCatalog';
import { DiceManager } from './DiceManager';
import { MoveValidator, MoveEvaluation } from './MoveValidator';
import { CaptureManager } from './CaptureManager';
import { WinManager } from './WinManager';
import { BotBrain } from '../bots/BotBrain';
import { BoardModel, BoardPixelCoord } from '../board/BoardModel';
import {
  ActiveFatalitySequence,
  FatalityDirector,
  FatalityMode,
} from '../fatality/FatalityDirector';
import { applyOverdriveGain, OverdriveAction } from '../fatality/OverdriveMeter';
import { getStepHopDurationMs } from '../board/guardians.config';
import { StorageService } from '../../services/StorageService';
import { t } from '../../services/I18nService';

export class GameEngine {
  private events: GameEventBus;
  private config: GameConfig;
  private state: GameState;
  private diceManager: DiceManager;
  private moveValidator: MoveValidator;
  private captureManager: CaptureManager;
  private winManager: WinManager;
  private botBrain: BotBrain;
  private boardModel: BoardModel;
  private fatalityDirector: FatalityDirector;

  private timerInterval: any = null;
  private botTimeout: any = null;
  private captureTimeout: any = null;
  private endTurnTimeout: any = null;
  private debugForceKillTimeout: any = null;
  private turnToken = 0;
  private waitingForWinnerChoice = false;
  private concludeTimeout: any = null;
  private pendingPostFatalityAction: (() => void) | null = null;
  private fatalityModeOverride: FatalityMode | null = null;
  private speedMultiplier: number = 1;

  constructor(
    config: GameConfig = getDefaultGameConfig(),
    players: Player[] = [],
    events: GameEventBus = new GameEventBus()
  ) {
    this.events = events;
    this.config = config;
    this.boardModel = new BoardModel(720);
    this.diceManager = new DiceManager();
    this.moveValidator = new MoveValidator(config);
    this.captureManager = new CaptureManager(config.extraTurnOnCapture);
    this.winManager = new WinManager();
    this.botBrain = new BotBrain(this.moveValidator);
    this.fatalityDirector = new FatalityDirector();

    // Default 4 players if none provided
    if (players.length === 0) {
      let humanStyle: PieceStyleId = 'PHOENIX';
      try {
        humanStyle = normalizePieceStyleId(StorageService.getInstance().getPieceStyle());
      } catch {
        humanStyle = 'PHOENIX';
      }
      const fallbackPool: PieceStyleId[] = ['WYRM', 'SCARAB', 'LEVIATHAN', 'PHOENIX', 'ONI', 'GOLEM'];
      const usedStyles = new Set<PieceStyleId>([humanStyle]);
      const pickBotStyle = (preferred: PieceStyleId): PieceStyleId => {
        const chosen = usedStyles.has(preferred)
          ? fallbackPool.find((candidate) => !usedStyles.has(candidate)) || preferred
          : preferred;
        usedStyles.add(chosen);
        return chosen;
      };
      players = [
        createPlayer('p1', t('defaultPlayerName'), PlayerColor.RED, 'HUMAN', config.piecesPerPlayer, humanStyle),
        createPlayer('p2', 'Bot Luna', PlayerColor.GREEN, 'BOT_NORMAL', config.piecesPerPlayer, pickBotStyle('WYRM')),
        createPlayer('p3', 'Bot Thor', PlayerColor.YELLOW, 'BOT_NORMAL', config.piecesPerPlayer, pickBotStyle('SCARAB')),
        createPlayer('p4', 'Bot Maya', PlayerColor.BLUE, 'BOT_NORMAL', config.piecesPerPlayer, pickBotStyle('LEVIATHAN')),
      ];
    }

    if (config.mode === 'Quick') {
      players.forEach((p) => {
        const firstPiece = p.pieces[0];
        if (firstPiece) {
          firstPiece.state = PieceState.BOARD;
          firstPiece.boardPosition = COLOR_PATHS[p.color].startIndex;
          firstPiece.progress = 1;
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
    };
  }

  public getEvents(): GameEventBus {
    return this.events;
  }

  public getState(): Readonly<GameState> {
    return this.state;
  }

  public getBoardModel(): BoardModel {
    return this.boardModel;
  }

  public getActivePlayer(): Player {
    return this.state.players[this.state.activePlayerIndex];
  }

  public getFatalityDirector(): FatalityDirector {
    return this.fatalityDirector;
  }

  public isInputBlocked(): boolean {
    return this.fatalityDirector.isInputLocked();
  }

  public setFatalityMode(mode: FatalityMode | null): void {
    this.fatalityModeOverride = mode;
  }

  public getFatalityMode(): FatalityMode {
    if (this.fatalityModeOverride) {
      return this.fatalityModeOverride;
    }
    try {
      return StorageService.getInstance().getSettings().fatalityMode || 'ALWAYS';
    } catch {
      return 'ALWAYS';
    }
  }

  public skipFatality(): boolean {
    return this.fatalityDirector.skip();
  }

  public cancelFatality(): boolean {
    return this.fatalityDirector.cancel();
  }

  /**
   * Start or restart the game
   */
  public start(): void {
    this.state.phase = TurnPhase.WAITING_FOR_ROLL;
    this.state.currentTurn = 1;
    this.state.activePlayerIndex = 0;
    this.state.winnerPlayerId = null;
    this.state.finishRankings = [];
    this.waitingForWinnerChoice = false;

    this.events.emit(GameEventType.GAME_STARTED, {
      players: this.state.players,
      config: this.config,
    });

    this.startTurn();
  }

  /**
   * Start a new turn for the current active player
   */
  private startTurn(): void {
    if (this.state.phase === TurnPhase.GAME_OVER || this.waitingForWinnerChoice) return;

    // Guarantee we never hand a turn to a player who already finished all pieces
    if (this.getActivePlayer()?.isWinner) {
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

    activePlayer.stats.turnsPlayed++;

    this.events.emit(GameEventType.TURN_STARTED, {
      turn: this.state.currentTurn,
      player: activePlayer,
      activePlayerIndex: this.state.activePlayerIndex,
    });

    // Start timer if blitz
    if (this.config.timerEnabled) {
      this.startTurnTimer();
    }

    // If active player is a bot, schedule automated roll with natural pacing
    if (activePlayer.type !== 'HUMAN') {
      this.botTimeout = setTimeout(() => {
        if (myToken !== this.turnToken || this.state.phase !== TurnPhase.WAITING_FOR_ROLL) return;
        this.rollDice();
      }, Math.round(1300 / this.speedMultiplier));
    }
  }

  public setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.5, Math.min(3, multiplier));
  }

  public getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  /**
   * Roll the die for active player
   */
  public rollDice(): number | null {
    if (
      this.isInputBlocked() ||
      this.waitingForWinnerChoice ||
      this.getActivePlayer()?.isWinner ||
      this.state.phase !== TurnPhase.WAITING_FOR_ROLL
    ) {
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
            reason: t('reasonLivingYardFury'),
          });
        }
      } else {
        activePlayer.consecutiveBaseMisses = 0;
      }
    } else {
      activePlayer.consecutiveBaseMisses = 0;
    }

    this.state.lastDiceValue = value;

    if (value === 6) {
      activePlayer.stats.sixesRolled++;
      this.state.consecutiveSixes++;
      this.updatePlayerOverdrive(activePlayer, 'ROLL_SIX');
    } else {
      this.state.consecutiveSixes = 0;
      this.updatePlayerOverdrive(activePlayer, 'ROLL');
    }

    this.events.emit(GameEventType.DICE_ROLLED, {
      player: activePlayer,
      value,
      consecutiveSixes: this.state.consecutiveSixes,
    });

    const myToken = this.turnToken;
    const rollSettleMs = Math.round(580 / this.speedMultiplier);

    // 3 consecutive sixes penalty rule: resolve cleanly right after dice lands
    if (this.config.extraTurnOnSix && this.state.consecutiveSixes >= this.config.maxConsecutiveSixes) {
      this.state.consecutiveSixes = 0;
      this.botTimeout = setTimeout(() => {
        if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: value,
          reason: t('reasonThreeSixesLost'),
        });
        this.botTimeout = setTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.endTurn(false, t('reasonThreeSixesPenalty'));
        }, Math.round(950 / this.speedMultiplier));
      }, rollSettleMs);
      return value;
    }

    // Calculate valid moves upfront, then emit & activate selection right as the dice lands
    const validPieces = this.moveValidator.getValidMoves(activePlayer, value, this.state.players);
    this.state.validPieceIds = validPieces.map((p) => p.id);

    this.botTimeout = setTimeout(() => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;

      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: value,
        validPieces,
        validPieceIds: this.state.validPieceIds,
      });

      if (validPieces.length === 0) {
        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: value,
        });

        this.botTimeout = setTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.endTurn(false);
        }, Math.round(850 / this.speedMultiplier));
        return;
      }

      this.state.phase = TurnPhase.SELECTING_PIECE;

      // Auto-move immediately whenever a human player has only 1 valid movable piece
      if (activePlayer.type === 'HUMAN' && validPieces.length === 1) {
        const solePiece = validPieces[0];
        this.botTimeout = setTimeout(() => {
          if (
            myToken === this.turnToken &&
            this.state.phase === TurnPhase.SELECTING_PIECE &&
            this.getActivePlayer().id === activePlayer.id
          ) {
            this.movePiece(solePiece.id);
          }
        }, Math.round(280 / this.speedMultiplier));
      }

      // If bot, choose and execute move after dice result has settled
      if (activePlayer.type !== 'HUMAN') {
        this.botTimeout = setTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase !== TurnPhase.SELECTING_PIECE) return;
          const chosen = this.botBrain.selectBestMove(activePlayer, validPieces, value, this.state.players);
          if (chosen) {
            this.movePiece(chosen.id);
          } else {
            this.endTurn(false);
          }
        }, Math.round(420 / this.speedMultiplier));
      }
    }, rollSettleMs);

    return value;
  }

  /**
   * Execute movement for selected piece
   */
  public movePiece(pieceId: string): boolean {
    if (this.isInputBlocked() || this.state.phase !== TurnPhase.SELECTING_PIECE) {
      return false;
    }

    const activePlayer = this.getActivePlayer();
    const piece = activePlayer.pieces.find((p) => p.id === pieceId);
    if (!piece) return false;

    const diceValue = this.state.lastDiceValue;
    if (diceValue === null) return false;

    const evaluation: MoveEvaluation = this.moveValidator.evaluateMove(
      piece,
      diceValue,
      this.state.players
    );

    if (!evaluation.canMove) {
      return false;
    }

    this.state.phase = TurnPhase.ANIMATING_MOVE;

    // Calculate path steps for visual board animation
    const steps: BoardPixelCoord[] = this.boardModel.getStepsForPieceMove(piece, diceValue);

    // Update piece state
    const previousState = piece.state;
    piece.state = evaluation.targetState;
    piece.boardPosition = evaluation.targetBoardPosition;
    piece.homeProgress = evaluation.targetHomeProgress;
    piece.progress = evaluation.targetProgress;

    this.updatePlayerOverdrive(activePlayer, 'MOVE_STEP', Math.max(1, steps.length));

    this.events.emit(GameEventType.PIECE_MOVED, {
      player: activePlayer,
      piece,
      previousState,
      diceValue,
      steps,
      targetState: evaluation.targetState,
      targetPosition: evaluation.targetBoardPosition,
      targetHomeProgress: evaluation.targetHomeProgress,
    });

    // Handle captures and bonus turn
    let bonusTurn = diceValue === 6 && this.config.extraTurnOnSix;
    let hasCaptureImpact = false;
    const isBaseExit = previousState === 'BASE';
    const hopLandMs = isBaseExit
      ? getStepHopDurationMs(true, this.speedMultiplier)
      : Math.max(1, steps.length) * getStepHopDurationMs(false, this.speedMultiplier);

    const myToken = this.turnToken;
    const finalizeMoveTurn = () => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      if (bonusTurn) {
        this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
          player: activePlayer,
          reason: diceValue === 6 ? t('reasonRolledSix') : t('reasonCaptureOrFinish'),
        });
        this.botTimeout = setTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
            this.startTurn();
          }
        }, Math.round(380 / this.speedMultiplier));
      } else {
        this.endTurn(false);
      }
    };

    if (evaluation.willCapture && evaluation.targetBoardPosition >= 0) {
      const targetSnapshot = this.snapshotTargetVictims(evaluation.targetBoardPosition, activePlayer);
      const captureResult = this.captureManager.executeCapture(
        evaluation.targetBoardPosition,
        activePlayer,
        this.state.players
      );

      if (captureResult.hasCaptured) {
        hasCaptureImpact = true;
        const impactCoord = steps[steps.length - 1];
        if (captureResult.bonusTurnAwarded) {
          bonusTurn = true;
        }

        const primaryCapture = captureResult.capturedPieces[0];
        const snap = targetSnapshot.get(primaryCapture.piece.id);

        this.captureTimeout = setTimeout(() => {
          if (this.state.phase === TurnPhase.GAME_OVER) return;

          this.triggerCaptureSequence({
            actingPlayer: activePlayer,
            attackerPieceId: piece.id,
            attackerStyle: activePlayer.pieceStyle,
            capturedPieces: captureResult.capturedPieces,
            impactCoord,
            victimProgress: snap?.progress ?? 0,
            isLeader: snap?.isLeader ?? false,
            forced: false,
            onDone: finalizeMoveTurn,
          });
        }, hopLandMs);
      }
    }

    // Check if piece reached finish
    if (evaluation.willFinish) {
      activePlayer.stats.piecesFinished++;
      this.updatePlayerOverdrive(activePlayer, 'FINISH_PIECE');
      this.events.emit(GameEventType.PIECE_FINISHED, {
        player: activePlayer,
        piece,
      });

      // Bonus turn for finishing a piece!
      bonusTurn = true;

      // Check player win condition (all pieces inside the Center Throne!)
      if (this.winManager.checkPlayerWin(activePlayer)) {
        const animFinishDelay = hopLandMs + Math.round(180 / this.speedMultiplier);
        this.clearTurnTimer();
        this.botTimeout = setTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.handlePlayerCompletedMatch(activePlayer);
        }, animFinishDelay);
        return true;
      }
    }

    // If no capture occurred, resolve turn normally right after piece landing
    if (!hasCaptureImpact) {
      const animDuration = hopLandMs + Math.round(240 / this.speedMultiplier);
      this.botTimeout = setTimeout(finalizeMoveTurn, animDuration);
    }

    return true;
  }

  private handlePlayerCompletedMatch(winner: Player): void {
    if (this.state.phase === TurnPhase.GAME_OVER) return;

    this.clearTurnTimer();
    const rank = this.winManager.registerWinner(winner, this.state.finishRankings);
    const isComplete = this.winManager.isGameComplete(this.state.players, this.state.finishRankings);
    const unfinishedCount = this.state.players.filter((p) => !p.isWinner).length;
    const canContinue = !isComplete && unfinishedCount >= 2;

    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
    this.events.emit(GameEventType.PLAYER_FINISHED, {
      player: winner,
      rank,
      unfinishedCount,
      canContinue,
      totalTurns: this.state.currentTurn,
    });

    if (canContinue) {
      // Pause turns until player chooses "Continuar sem <vencedor>" or "Ver Resultados"
      this.waitingForWinnerChoice = true;
      this.state.phase = TurnPhase.TURN_END;
    } else {
      const champion =
        this.state.players.find((p) => p.id === this.state.finishRankings[0]) || winner;
      this.waitingForWinnerChoice = false;
      this.state.phase = TurnPhase.TURN_END;
      this.concludeTimeout = setTimeout(() => {
        this.concludeTimeout = null;
        this.concludeGame(champion);
      }, 1700);
    }
  }

  /**
   * Resume a 3-4 player match after someone won, keeping all finished winners out of turn rotation.
   */
  public continueAfterWinner(): boolean {
    if (!this.waitingForWinnerChoice || this.state.phase === TurnPhase.GAME_OVER) {
      return false;
    }
    this.waitingForWinnerChoice = false;
    this.endTurn(false, t('reasonContinueNoWinner'));
    return true;
  }

  /**
   * End the match immediately and display final podium / results.
   */
  public finishMatchNow(): void {
    if (this.state.phase === TurnPhase.GAME_OVER) return;
    this.waitingForWinnerChoice = false;
    const champion =
      this.state.players.find((p) => p.id === this.state.finishRankings[0]) ||
      this.getActivePlayer();
    this.concludeGame(champion);
  }

  private snapshotTargetVictims(
    targetBoardPos: number,
    actingPlayer: Player
  ): Map<string, { progress: number; isLeader: boolean }> {
    const map = new Map<string, { progress: number; isLeader: boolean }>();
    const playerTotals = this.state.players.map((p) => ({
      id: p.id,
      total: p.pieces.reduce((s, pc) => s + pc.progress, 0),
    }));
    const maxOpponentTotal = Math.max(
      0,
      ...playerTotals.filter((pt) => pt.id !== actingPlayer.id).map((pt) => pt.total)
    );

    for (const opponent of this.state.players) {
      if (opponent.id === actingPlayer.id) continue;
      const oppTotal = playerTotals.find((pt) => pt.id === opponent.id)?.total ?? 0;
      const isLeader = maxOpponentTotal > 0 && oppTotal >= maxOpponentTotal;

      opponent.pieces.forEach((pc) => {
        if (pc.state === PieceState.BOARD && pc.boardPosition === targetBoardPos) {
          map.set(pc.id, { progress: pc.progress, isLeader });
        }
      });
    }
    return map;
  }

  private triggerCaptureSequence(params: {
    actingPlayer: Player;
    attackerPieceId: string;
    attackerStyle: PieceStyleId;
    capturedPieces: Array<{ piece: PieceModel; player: Player }>;
    impactCoord?: BoardPixelCoord;
    victimProgress: number;
    isLeader: boolean;
    forced: boolean;
    onDone: () => void;
  }): void {
    const {
      actingPlayer,
      attackerPieceId,
      attackerStyle,
      capturedPieces,
      impactCoord,
      victimProgress,
      isLeader,
      forced,
      onDone,
    } = params;

    const primary = capturedPieces[0];
    if (!primary) {
      onDone();
      return;
    }

    const mode = this.getFatalityMode();
    const alliedBoardPieceIds = actingPlayer.pieces
      .filter((pc) => pc.id !== attackerPieceId && pc.state === PieceState.BOARD)
      .map((pc) => pc.id);

    this.pendingPostFatalityAction = onDone;

    this.fatalityDirector.setCallbacks({
      onStart: (sequence: ActiveFatalitySequence) => {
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
          reduced: sequence.reduced,
        });
      },
      onClimax: (sequence: ActiveFatalitySequence) => {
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
        });
      },
      onComplete: (sequence: ActiveFatalitySequence, reason) => {
        capturedPieces.forEach((cap) => {
          this.events.emit(GameEventType.PIECE_CAPTURED, {
            actingPlayer,
            attackerPieceId,
            attackerStyle,
            capturedPiece: cap.piece,
            capturedPlayer: cap.player,
            impactCoord,
            fatalityHandled: true,
            reason,
          });
        });
        this.events.emit(GameEventType.FATALITY_ENDED, {
          sequence,
          reason,
          guardian: sequence.guardian,
          allyJubileePieceIds: sequence.allyJubileePieceIds,
        });
        this.updatePlayerOverdrive(actingPlayer, 'FATALITY_UNLEASHED');

        const next = this.pendingPostFatalityAction;
        this.pendingPostFatalityAction = null;
        if (next && this.state.phase !== TurnPhase.GAME_OVER) {
          next();
        }
      },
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
      forced,
      impactCoord,
      mode,
      speedMultiplier: this.speedMultiplier,
    });

    if (!startedSeq) {
      this.updatePlayerOverdrive(actingPlayer, 'CAPTURE');
      // Fatality disabled or skipped by CRITICAL_ONLY threshold: emit quick capture & advance
      capturedPieces.forEach((cap) => {
        this.events.emit(GameEventType.PIECE_CAPTURED, {
          actingPlayer,
          attackerPieceId,
          attackerStyle,
          capturedPiece: cap.piece,
          capturedPlayer: cap.player,
          impactCoord,
          fatalityHandled: false,
        });
      });

      const next = this.pendingPostFatalityAction;
      this.pendingPostFatalityAction = null;
      this.botTimeout = setTimeout(() => {
        if (next && this.state.phase !== TurnPhase.GAME_OVER) {
          next();
        }
      }, Math.round(320 / this.speedMultiplier));
    }
  }

  /**
   * End current turn and switch to next eligible player with natural inter-turn pause
   */
  private endTurn(wasTimeout: boolean = false, reason?: string): void {
    if (this.state.phase === TurnPhase.GAME_OVER) return;

    this.clearTurnTimer();
    const myToken = ++this.turnToken;
    this.state.phase = TurnPhase.TURN_END;

    this.events.emit(GameEventType.TURN_ENDED, {
      player: this.getActivePlayer(),
      wasTimeout,
      reason,
    });

    // Advance to next player who hasn't already won
    let nextIndex = (this.state.activePlayerIndex + 1) % this.state.players.length;
    let attempts = 0;
    while (this.state.players[nextIndex].isWinner && attempts < this.state.players.length) {
      nextIndex = (nextIndex + 1) % this.state.players.length;
      attempts++;
    }

    this.state.activePlayerIndex = nextIndex;
    this.state.currentTurn++;

    // Tracked inter-turn pause so fast actions or debug triggers never leave orphan turn timers
    this.endTurnTimeout = setTimeout(() => {
      this.endTurnTimeout = null;
      if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
        this.startTurn();
      }
    }, Math.round(700 / this.speedMultiplier));
  }

  public getMoveTargetPixel(pieceId: string): BoardPixelCoord | null {
    const diceValue = this.state.lastDiceValue;
    if (diceValue === null) return null;
    const activePlayer = this.getActivePlayer();
    const piece = activePlayer.pieces.find((p) => p.id === pieceId);
    if (!piece) return null;
    const steps = this.boardModel.getStepsForPieceMove(piece, diceValue);
    return steps.length > 0 ? steps[steps.length - 1] : null;
  }

  private concludeGame(winner?: Player): void {
    this.clearTurnTimer();
    this.state.phase = TurnPhase.GAME_OVER;
    const resolvedWinner =
      winner ||
      this.state.players.find((p) => p.id === this.state.finishRankings[0]) ||
      this.state.players[0];
    if (!resolvedWinner) return;
    this.state.winnerPlayerId = resolvedWinner.id;

    const rankings = this.state.finishRankings
      .map((id) => this.state.players.find((p) => p.id === id))
      .filter((p): p is Player => Boolean(p));

    this.events.emit(GameEventType.GAME_FINISHED, {
      winner: resolvedWinner,
      rankings: rankings.length > 0 ? rankings : [resolvedWinner],
      allPlayers: this.state.players,
      totalTurns: this.state.currentTurn,
    });
  }

  private startTurnTimer(): void {
    this.clearTurnTimer();
    this.timerInterval = setInterval(() => {
      this.state.turnTimeRemaining--;
      this.events.emit(GameEventType.TIMER_TICK, {
        secondsLeft: this.state.turnTimeRemaining,
      });

      if (this.state.turnTimeRemaining <= 0) {
        this.clearTurnTimer();
        this.events.emit(GameEventType.TIMER_EXPIRED, {
          player: this.getActivePlayer(),
        });
        this.handleTimerExpired();
      }
    }, 1000);
  }

  private handleTimerExpired(): void {
    const activePlayer = this.getActivePlayer();
    if (this.state.phase === TurnPhase.WAITING_FOR_ROLL) {
      // Auto roll or forfeit turn
      this.rollDice();
    } else if (this.state.phase === TurnPhase.SELECTING_PIECE) {
      // Auto pick first valid move
      const validPieces = this.state.validPieceIds
        .map((id) => activePlayer.pieces.find((p) => p.id === id))
        .filter((p): p is PieceModel => !!p);

      if (validPieces.length > 0) {
        this.movePiece(validPieces[0].id);
      } else {
        this.endTurn(true, t('reasonTimeout'));
      }
    }
  }

  private clearTurnTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.botTimeout) {
      clearTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    if (this.captureTimeout) {
      clearTimeout(this.captureTimeout);
      this.captureTimeout = null;
    }
    if (this.endTurnTimeout) {
      clearTimeout(this.endTurnTimeout);
      this.endTurnTimeout = null;
    }
    if (this.debugForceKillTimeout) {
      clearTimeout(this.debugForceKillTimeout);
      this.debugForceKillTimeout = null;
    }
    if (this.concludeTimeout) {
      clearTimeout(this.concludeTimeout);
      this.concludeTimeout = null;
    }
  }

  /**
   * Debug helper: place 1, 2, 3, or 4 pieces onto a single visible track cell
   * so stack layout, scaling, and the x2/x3/x4 badge can be inspected instantly.
   */
  public debugPlaceStackOnCell(count: 1 | 2 | 3 | 4): { cellIndex: number; count: number } {
    this.clearTurnTimer();
    this.turnToken++;
    this.waitingForWinnerChoice = false;

    const anchorPlayer =
      this.state.players.find((p) => p.type === 'HUMAN' && !p.isWinner) ||
      this.getActivePlayer();
    const cellIndex = (COLOR_PATHS[anchorPlayer.color].startIndex + 3) % 52;

    // Reset any prior demo pieces sitting on that square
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

    // Mix distinct players/colors so overlapping spacing is crystal clear
    const candidates: PieceModel[] = [];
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

  /**
   * Debug helper: send all pieces of the first unfinished human (or active) player
   * straight into the Center Throne and execute the real win/celebration flow.
   */
  public debugForceWin(): Player | null {
    if (this.state.phase === TurnPhase.GAME_OVER) return null;

    const target =
      this.state.players.find((p) => p.type === 'HUMAN' && !p.isWinner) ||
      this.state.players.find((p) => !p.isWinner);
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
      piece: target.pieces[target.pieces.length - 1],
    });
    this.handlePlayerCompletedMatch(target);
    return target;
  }

  public debugForceKill(overrideStyle?: PieceStyleId): {
    attackerName: string;
    victimName: string;
    style: PieceStyleId;
  } | null {
    if (this.state.phase === TurnPhase.GAME_OVER) return null;

    const attackerPlayer =
      this.state.players.find((p) => p.type === 'HUMAN' && p.pieces.some((pc) => pc.state !== PieceState.FINISHED)) ||
      this.state.players.find((p) => p.pieces.some((pc) => pc.state !== PieceState.FINISHED));

    if (!attackerPlayer) return null;

    const attackerPiece =
      attackerPlayer.pieces.find((pc) => pc.state === PieceState.BOARD) ||
      attackerPlayer.pieces.find((pc) => pc.state !== PieceState.FINISHED);

    const victimPlayer = this.state.players.find(
      (p) => p.id !== attackerPlayer.id && p.pieces.some((pc) => pc.state !== PieceState.FINISHED)
    );
    if (!attackerPiece || !victimPlayer) return null;

    const pathInfo = COLOR_PATHS[attackerPlayer.color];
    const candidateOffsets = [4, 5, 6, 7, 9, 10, 11];
    let targetBoardPos = (pathInfo.startIndex + 4) % 52;

    for (const offset of candidateOffsets) {
      const candidate = (pathInfo.startIndex + offset) % 52;
      if (SAFE_CELL_INDICES.includes(candidate)) continue;
      const blockers = this.state.players
        .filter((p) => p.id !== attackerPlayer.id)
        .flatMap((p) => p.pieces)
        .filter((pc) => pc.state === PieceState.BOARD && pc.boardPosition === candidate);
      if (blockers.length <= 1) {
        targetBoardPos = candidate;
        break;
      }
    }

    // Prefer an already-isolated victim at targetBoardPos or place a victim cleanly on targetBoardPos
    let victimPiece: PieceModel | undefined;
    for (const opp of this.state.players) {
      if (opp.id === attackerPlayer.id) continue;
      const found = opp.pieces.find((pc) => pc.state === PieceState.BOARD && pc.boardPosition === targetBoardPos);
      if (found) {
        victimPiece = found;
        break;
      }
    }

    if (!victimPiece) {
      victimPiece =
        victimPlayer.pieces.find((pc) => pc.state === PieceState.BASE) ||
        victimPlayer.pieces.find((pc) => pc.state !== PieceState.FINISHED);
    }
    if (!victimPiece) return null;

    const preHopPos = (targetBoardPos + 50) % 52;

    // Position victim on target cell & attacker 2 squares behind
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

    // Cancel any running timers cleanly & invalidate stale turn callbacks
    this.clearTurnTimer();
    const myToken = ++this.turnToken;
    if (attackerIndex >= 0) {
      this.state.activePlayerIndex = attackerIndex;
    }
    this.state.phase = TurnPhase.ANIMATING_MOVE;

    const speed = this.speedMultiplier;
    const hopLandMs = 2 * getStepHopDurationMs(false, speed);

    // Emit position sync via VALID_MOVES_UPDATED? Better: let BoardScene sync cleanly via TURN_STARTED only after completion;
    // here we move attacker directly along its 2 steps without emitting a bogus TURN_ENDED mid-flight.
    this.debugForceKillTimeout = setTimeout(() => {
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
        targetHomeProgress: -1,
      });

      this.captureTimeout = setTimeout(() => {
        if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
        const captureResult = this.captureManager.executeCapture(
          targetBoardPos,
          attackerPlayer,
          this.state.players
        );

        const impactCoord = steps[steps.length - 1];
        if (captureResult.hasCaptured) {
          this.triggerCaptureSequence({
            actingPlayer: attackerPlayer,
            attackerPieceId: attackerPiece.id,
            attackerStyle: styleToUse,
            capturedPieces: captureResult.capturedPieces,
            impactCoord,
            victimProgress: Math.max(24, victimPiece.progress),
            isLeader: true,
            forced: true,
            onDone: () => {
              if (myToken === this.turnToken && this.getState().phase !== TurnPhase.GAME_OVER) {
                this.startTurn();
              }
            },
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
    };
  }

  private updatePlayerOverdrive(player: Player, action: OverdriveAction, amount: number = 1): void {
    player.overdrive = applyOverdriveGain(player.overdrive, action, amount);
    this.events.emit(GameEventType.OVERDRIVE_UPDATED, {
      player,
      overdrive: player.overdrive,
      action,
    });
  }

  public rerollGuardianDice(): boolean {
    const activePlayer = this.getActivePlayer();
    if (
      activePlayer.type !== 'HUMAN' ||
      activePlayer.guardianDiceCharges <= 0 ||
      this.state.phase !== TurnPhase.SELECTING_PIECE
    ) {
      return false;
    }

    // Cancel any pending auto-move timer so rerolling never collides with a scheduled move
    if (this.botTimeout) {
      clearTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    const myToken = this.turnToken;

    activePlayer.guardianDiceCharges--;
    const newValue = this.diceManager.roll();
    this.state.lastDiceValue = newValue;
    const validPieces = this.moveValidator.getValidMoves(activePlayer, newValue, this.state.players);
    this.state.validPieceIds = validPieces.map((p) => p.id);

    this.events.emit(GameEventType.DICE_ROLLED, {
      player: activePlayer,
      value: newValue,
      consecutiveSixes: this.state.consecutiveSixes,
    });
    this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
      player: activePlayer,
      diceValue: newValue,
      validPieces,
      validPieceIds: this.state.validPieceIds,
    });

    if (validPieces.length === 0) {
      this.events.emit(GameEventType.NO_VALID_MOVES, {
        player: activePlayer,
        diceValue: newValue,
      });
      this.botTimeout = setTimeout(() => {
        if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
          this.endTurn(false);
        }
      }, Math.round(700 / this.speedMultiplier));
    } else if (validPieces.length === 1) {
      const solePiece = validPieces[0];
      this.botTimeout = setTimeout(() => {
        if (
          myToken === this.turnToken &&
          this.state.phase === TurnPhase.SELECTING_PIECE &&
          this.getActivePlayer().id === activePlayer.id
        ) {
          this.movePiece(solePiece.id);
        }
      }, Math.round(320 / this.speedMultiplier));
    }
    return true;
  }

  public nudgeGuardianDice(delta: 1 | -1): boolean {
    const activePlayer = this.getActivePlayer();
    if (
      activePlayer.type !== 'HUMAN' ||
      activePlayer.guardianDiceCharges <= 0 ||
      this.state.phase !== TurnPhase.SELECTING_PIECE ||
      this.state.lastDiceValue === null
    ) {
      return false;
    }
    const newVal = Math.max(1, Math.min(6, this.state.lastDiceValue + delta));
    if (newVal === this.state.lastDiceValue) return false;

    if (this.botTimeout) {
      clearTimeout(this.botTimeout);
      this.botTimeout = null;
    }
    const myToken = this.turnToken;

    activePlayer.guardianDiceCharges--;
    this.state.lastDiceValue = newVal;
    const validPieces = this.moveValidator.getValidMoves(activePlayer, newVal, this.state.players);
    this.state.validPieceIds = validPieces.map((p) => p.id);

    this.events.emit(GameEventType.DICE_ROLLED, {
      player: activePlayer,
      value: newVal,
      consecutiveSixes: this.state.consecutiveSixes,
    });
    this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
      player: activePlayer,
      diceValue: newVal,
      validPieces,
      validPieceIds: this.state.validPieceIds,
    });

    if (validPieces.length === 0) {
      this.events.emit(GameEventType.NO_VALID_MOVES, {
        player: activePlayer,
        diceValue: newVal,
      });
      this.botTimeout = setTimeout(() => {
        if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
          this.endTurn(false);
        }
      }, Math.round(700 / this.speedMultiplier));
    } else if (validPieces.length === 1) {
      const solePiece = validPieces[0];
      this.botTimeout = setTimeout(() => {
        if (
          myToken === this.turnToken &&
          this.state.phase === TurnPhase.SELECTING_PIECE &&
          this.getActivePlayer().id === activePlayer.id
        ) {
          this.movePiece(solePiece.id);
        }
      }, Math.round(320 / this.speedMultiplier));
    }
    return true;
  }

  public destroy(): void {
    this.turnToken++;
    this.clearTurnTimer();
    this.pendingPostFatalityAction = null;
    this.fatalityDirector.destroy();
    this.events.clear();
  }
}
