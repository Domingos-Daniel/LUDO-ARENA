import { GameEventBus, GameEventType } from './GameEvents';
import { DiceRollHistogram, GameState, TurnPhase } from './GameState';
import { GameConfig, getDefaultGameConfig } from './GameConfig';
import { Player, createPlayer } from '../players/Player';
import { PlayerColor, PieceModel, PieceState } from '../board/PieceState';
import { COLOR_PATHS, MAIN_PATH_GRID_COORDS, SAFE_CELL_INDICES } from '../board/BoardPath';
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
import { applyKillAndRevengeRewards } from './KillStreakRewards';
import { getStepHopDurationMs, normalizeGuardianId } from '../board/guardians.config';
import { StorageService } from '../../services/StorageService';
import { t } from '../../services/I18nService';
import { containsBotWord, pickRandomBotNames, stripBotWord } from '../players/playerNames';
import {
  PowerId,
  POWER_CATALOG,
  createBotPowerHand,
  createInitialPowerSlots,
} from '../modes/PowerCatalog';
import {
  createGuardianTerrainMarkers,
  GuardianTerrainEffect,
  GuardianTerrainMarker,
  getGuardianTerrainCells,
  getGuardianTerrainProfile,
  getPortalDestinationCell,
  getTerrainBoostSteps,
  isLethalTerrainMarker,
  MAX_LETHAL_TERRAIN_MARKERS,
} from '../modes/PowerTerrain';
import {
  getBotMoveDelayMs,
  getBotPreRollDelayMs,
  getDiceRollDurationMs,
  getExtraTurnDelayMs,
  getGuardianDiceRescueWindowMs,
  getGuardianDiceWindowMs,
  getHumanAutoMoveDelayMs,
  getInterTurnDelayMs,
  getNoMovesDelayMs,
  getPostMoveSettleMs,
  getTerrainEffectDelayMs,
} from './diceTiming';
import { SAVED_MATCH_SCHEMA_VERSION, SavedMatchSnapshot } from './SavedMatch';

interface ScheduledGameTimeout {
  callback: () => void;
  handle: ReturnType<typeof setTimeout> | null;
  remainingMs: number;
  deadline: number;
  cancelled: boolean;
}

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
  private terrainRound = 1;
  private activeTerrainMarkers: GuardianTerrainMarker[] = [];
  private pendingTerrainRespawns: Array<{ marker: GuardianTerrainMarker; respawnRound: number }> = [];
  private paused = false;
  private activePlayStartedAt: number | null = null;
  private scheduledGameTimeouts = new Set<ScheduledGameTimeout>();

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
      let savedPlayer = t('defaultPlayerName');
      try {
        const stored = StorageService.getInstance().getPlayerName().trim();
        if (stored && stored !== 'Jogador 1' && stored !== 'Player 1') {
          savedPlayer = containsBotWord(stored) ? stripBotWord(stored) || t('defaultPlayerName') : stored;
        }
      } catch {
        savedPlayer = t('defaultPlayerName');
      }
      const botNames = pickRandomBotNames(3, [savedPlayer]);
      players = [
        createPlayer('p1', savedPlayer, PlayerColor.BLUE, 'HUMAN', config.piecesPerPlayer, humanStyle),
        createPlayer('p2', botNames[0], PlayerColor.RED, 'BOT_NORMAL', config.piecesPerPlayer, pickBotStyle('ONI'), createBotPowerHand(0)),
        createPlayer('p3', botNames[1], PlayerColor.GREEN, 'BOT_NORMAL', config.piecesPerPlayer, pickBotStyle('WYRM'), createBotPowerHand(1)),
        createPlayer('p4', botNames[2], PlayerColor.YELLOW, 'BOT_NORMAL', config.piecesPerPlayer, pickBotStyle('SCARAB'), createBotPowerHand(2)),
      ];
    }

    if (config.mode === 'Quick' || config.finalStartDeployed) {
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
        if (p.type === 'HUMAN') {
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
      diceRolls: [0, 0, 0, 0, 0, 0],
    };
    this.resetGuardianTerrain();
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

  public isGuardianTerrainEnabled(): boolean {
    return this.config.mode === 'Power';
  }

  public getActiveGuardianTerrainMarkers(): readonly GuardianTerrainMarker[] {
    return this.activeTerrainMarkers.map((marker) => ({ ...marker }));
  }

  private resetGuardianTerrain(): void {
    this.terrainRound = 1;
    this.pendingTerrainRespawns = [];
    this.activeTerrainMarkers = this.isGuardianTerrainEnabled()
      ? createGuardianTerrainMarkers(this.state.players)
      : [];
  }

  public getFatalityDirector(): FatalityDirector {
    return this.fatalityDirector;
  }

  public isInputBlocked(): boolean {
    return this.paused || this.fatalityDirector.isInputLocked();
  }

  private flushElapsedMs(): void {
    if (this.activePlayStartedAt !== null) {
      const delta = Date.now() - this.activePlayStartedAt;
      if (delta > 0) {
        this.state.elapsedMs += delta;
      }
      this.activePlayStartedAt = Date.now();
    }
  }

  public getElapsedMs(): number {
    if (this.activePlayStartedAt !== null && !this.paused && this.state.phase !== TurnPhase.GAME_OVER) {
      return this.state.elapsedMs + Math.max(0, Date.now() - this.activePlayStartedAt);
    }
    return this.state.elapsedMs;
  }

  public pause(): void {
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

  public resume(): void {
    if (!this.paused) return;
    this.paused = false;
    if (this.state.phase !== TurnPhase.GAME_OVER) {
      this.activePlayStartedAt = Date.now();
    }
    this.fatalityDirector.resume();
    this.scheduledGameTimeouts.forEach((task) => this.armGameTimeout(task));
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public exportSnapshot(): SavedMatchSnapshot {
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

    const cloneJson = <T>(val: T): T => JSON.parse(JSON.stringify(val));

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
      diceRolls: [...this.state.diceRolls] as DiceRollHistogram,
      speedMultiplier: this.speedMultiplier,
      terrainRound: this.terrainRound,
      activeTerrainMarkers: cloneJson(this.activeTerrainMarkers),
      pendingTerrainRespawns: cloneJson(this.pendingTerrainRespawns),
    };
  }

  public static fromSnapshot(
    snapshot: SavedMatchSnapshot,
    events: GameEventBus = new GameEventBus()
  ): GameEngine {
    const cloneJson = <T>(val: T): T => JSON.parse(JSON.stringify(val));
    const config = cloneJson(snapshot.config);
    const players = cloneJson(snapshot.players);
    const engine = new GameEngine(config, players, events);
    engine.state.players = players;
    engine.state.activePlayerIndex = Math.max(0, Math.min(players.length - 1, snapshot.activePlayerIndex));
    engine.state.currentTurn = Math.max(1, snapshot.currentTurn);
    engine.state.phase =
      snapshot.phase === TurnPhase.ROLLING
        ? TurnPhase.WAITING_FOR_ROLL
        : snapshot.phase === TurnPhase.ANIMATING_MOVE
          ? TurnPhase.TURN_END
          : snapshot.phase;
    engine.state.lastDiceValue =
      engine.state.phase === TurnPhase.WAITING_FOR_ROLL ? null : snapshot.lastDiceValue;
    engine.state.consecutiveSixes = snapshot.consecutiveSixes || 0;
    engine.state.validPieceIds =
      engine.state.phase === TurnPhase.SELECTING_PIECE ? [...(snapshot.validPieceIds || [])] : [];
    engine.state.finishRankings = [...(snapshot.finishRankings || [])];
    engine.state.turnTimeRemaining =
      typeof snapshot.turnTimeRemaining === 'number' && snapshot.turnTimeRemaining > 0
        ? snapshot.turnTimeRemaining
        : config.turnTimeLimitSeconds;
    engine.state.elapsedMs = Math.max(0, snapshot.elapsedMs || 0);
    engine.state.diceRolls = Array.isArray(snapshot.diceRolls) && snapshot.diceRolls.length === 6
      ? ([...snapshot.diceRolls] as DiceRollHistogram)
      : [0, 0, 0, 0, 0, 0];
    engine.setSpeedMultiplier(snapshot.speedMultiplier || 1);
    engine.terrainRound = Math.max(1, snapshot.terrainRound || 1);
    engine.activeTerrainMarkers = cloneJson(snapshot.activeTerrainMarkers || []);
    engine.pendingTerrainRespawns = cloneJson(snapshot.pendingTerrainRespawns || []);
    return engine;
  }

  public startResumed(): void {
    this.activePlayStartedAt = Date.now();
    this.events.emit(GameEventType.GAME_STARTED, {
      players: this.state.players,
      config: this.config,
      resumed: true,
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
      resumed: true,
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
      const resumeGuardianWindowMs =
        activePlayer.type === 'HUMAN' &&
        activePlayer.guardianDiceCharges > 0 &&
        validPieces.length === 1 &&
        (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))
          ? getGuardianDiceWindowMs(this.getEffectiveSpeedMultiplier())
          : 0;
      const resumeRescueWindowMs =
        activePlayer.type === 'HUMAN' &&
        validPieces.length === 0 &&
        activePlayer.guardianDiceCharges > 0 &&
        !(value === 6 && this.config.extraTurnOnSix)
          ? getGuardianDiceRescueWindowMs(this.getEffectiveSpeedMultiplier())
          : 0;
      if (
        validPieces.length > 0 ||
        resumeRescueWindowMs > 0 ||
        (activePlayer.type === 'HUMAN' && this.hasRescuePower(activePlayer, value))
      ) {
        this.state.phase = TurnPhase.SELECTING_PIECE;
      }
      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: effective,
        baseDiceValue: value,
        validPieces,
        validPieceIds: this.state.validPieceIds,
        guardianDiceWindowMs: resumeGuardianWindowMs || resumeRescueWindowMs || undefined,
      });

      if (validPieces.length === 0) {
        if (activePlayer.type === 'HUMAN' && this.hasRescuePower(activePlayer, value)) {
          return;
        }
        if (resumeRescueWindowMs > 0) {
          this.events.emit(GameEventType.NO_VALID_MOVES, {
            player: activePlayer,
            diceValue: effective,
            canRescueWithGuardianDice: true,
            guardianDiceWindowMs: resumeRescueWindowMs,
          });
          this.botTimeout = this.scheduleGameTimeout(() => {
            if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
              this.endTurn(false);
            }
          }, resumeRescueWindowMs);
          return;
        }
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
            this.endTurn(false);
          }
        }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
        return;
      }

      if (activePlayer.type !== 'HUMAN') {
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
      } else if (
        validPieces.length === 1 &&
        (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))
      ) {
        const sole = validPieces[0];
        const delayMs =
          resumeGuardianWindowMs > 0
            ? resumeGuardianWindowMs
            : getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier());
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase === TurnPhase.SELECTING_PIECE) {
            this.movePiece(sole.id);
          }
        }, delayMs);
      }
      return;
    }

    // WAITING_FOR_ROLL
    this.state.phase = TurnPhase.WAITING_FOR_ROLL;
    if (activePlayer.type !== 'HUMAN') {
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (
          myToken !== this.turnToken ||
          this.state.phase !== TurnPhase.WAITING_FOR_ROLL ||
          this.isInputBlocked()
        ) {
          return;
        }
        this.rollDice();
      }, getBotPreRollDelayMs(this.getEffectiveSpeedMultiplier()));
    }
  }

  private scheduleGameTimeout(callback: () => void, delayMs: number): ScheduledGameTimeout {
    const task: ScheduledGameTimeout = {
      callback,
      handle: null,
      remainingMs: Math.max(0, delayMs),
      deadline: 0,
      cancelled: false,
    };
    this.scheduledGameTimeouts.add(task);
    if (!this.paused) this.armGameTimeout(task);
    return task;
  }

  private armGameTimeout(task: ScheduledGameTimeout): void {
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

  private cancelGameTimeout(task: ScheduledGameTimeout | null | undefined): void {
    if (!task || task.cancelled) return;
    task.cancelled = true;
    if (task.handle !== null) globalThis.clearTimeout(task.handle);
    task.handle = null;
    this.scheduledGameTimeouts.delete(task);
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
    this.state.elapsedMs = 0;
    this.state.diceRolls = [0, 0, 0, 0, 0, 0];
    this.waitingForWinnerChoice = false;
    this.activePlayStartedAt = Date.now();
    this.resetGuardianTerrain();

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

    // Reset per-turn power modifiers and expire own Muralha barrier at the start of owner's turn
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
      activePlayerIndex: this.state.activePlayerIndex,
    });

    // Start timer if blitz or timed tournament final
    if (this.config.timerEnabled) {
      this.startTurnTimer();
    }

    // If active player is a bot, optionally trigger pre-roll tactical power then roll
    if (activePlayer.type !== 'HUMAN') {
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (
          myToken !== this.turnToken ||
          this.state.phase !== TurnPhase.WAITING_FOR_ROLL ||
          this.isInputBlocked()
        ) {
          return;
        }
        if (this.config.powersEnabled && !activePlayer.usedPowerThisTurn) {
          const prePower = this.botBrain.selectBestPower(
            activePlayer,
            'BEFORE_ROLL',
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

  public setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.5, Math.min(3, multiplier));
  }

  public getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  /**
   * Escalates match pacing smoothly as turns accumulate or players approach victory,
   * keeping late matches energetic instead of sluggish.
   */
  public getDynamicTempoFactor(): number {
    const mode = this.config.mode;
    const modeBase = mode === 'Power' || mode === 'Quick' ? 0.08 : mode === 'Blitz' ? 0.06 : 0;
    const turns = Math.max(0, this.state.currentTurn || 0);
    const turnRamp = turns <= 4 ? 0 : Math.min(1, (turns - 4) / 48) * 0.34;
    const maxFinished = this.state.players.reduce(
      (max, p) => Math.max(max, p.stats.piecesFinished || 0),
      0
    );
    const endgameBonus = maxFinished >= 3 ? 0.14 : maxFinished >= 2 ? 0.08 : 0;
    return Math.min(1.45, 1 + modeBase + turnRamp + endgameBonus);
  }

  public getEffectiveSpeedMultiplier(): number {
    return Math.max(0.5, Math.min(3, this.speedMultiplier * this.getDynamicTempoFactor()));
  }

  public hasPendingMovementTerrainAt(cellIndex: number): boolean {
    if (!this.isGuardianTerrainEnabled() || cellIndex < 0) return false;
    const marker = this.activeTerrainMarkers.find((candidate) => candidate.cellIndex === cellIndex);
    if (!marker) return false;
    const effect = getGuardianTerrainProfile(marker.ownerStyle, marker.runeIndex).effect;
    return effect === 'BOOST' || effect === 'TRAP' || effect === 'PORTAL' || effect === 'FATALITY';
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
            silentAudio: true,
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
    const rollSettleMs = getDiceRollDurationMs(this.getEffectiveSpeedMultiplier());

    // 3 consecutive sixes penalty rule: resolve cleanly right after dice lands
    if (this.config.extraTurnOnSix && this.state.consecutiveSixes >= this.config.maxConsecutiveSixes) {
      this.state.consecutiveSixes = 0;
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: value,
          reason: t('reasonThreeSixesLost'),
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.endTurn(false, t('reasonThreeSixesPenalty'));
        }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
      }, rollSettleMs);
      return value;
    }

    // Calculate valid moves upfront, then emit & activate selection right as the dice lands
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

      // Bots may trigger a post-roll tactical power (e.g., IMPULSE, YARD_MAGNET, GUARDIAN_FURY)
      if (
        activePlayer.type !== 'HUMAN' &&
        this.config.powersEnabled &&
        !activePlayer.usedPowerThisTurn &&
        !this.isInputBlocked()
      ) {
        const postPower = this.botBrain.selectBestPower(
          activePlayer,
          'SELECTING_PIECE',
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
      const hasActivePawnOnTrack = activePlayer.pieces.some(
        (piece) => piece.state === PieceState.BOARD || piece.state === PieceState.HOME_PATH
      );
      const mandatoryBaseExit =
        activePlayer.type === 'HUMAN' &&
        value === 6 &&
        !hasActivePawnOnTrack &&
        validPieces.find((piece) => piece.state === PieceState.BASE);
      const canOfferGuardianRescue =
        activePlayer.type === 'HUMAN' &&
        validPieces.length === 0 &&
        activePlayer.guardianDiceCharges > 0 &&
        !(value === 6 && this.config.extraTurnOnSix) &&
        (activePlayer.pendingExtraRolls || 0) === 0;
      const guardianRescueWindowMs = canOfferGuardianRescue
        ? getGuardianDiceRescueWindowMs(this.getEffectiveSpeedMultiplier())
        : 0;
      const canOfferSingleMoveWindow =
        activePlayer.type === 'HUMAN' &&
        !mandatoryBaseExit &&
        validPieces.length === 1 &&
        activePlayer.guardianDiceCharges > 0 &&
        (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer));
      const guardianSingleWindowMs = canOfferSingleMoveWindow
        ? getGuardianDiceWindowMs(this.getEffectiveSpeedMultiplier())
        : 0;

      // Unlock SELECTING_PIECE before emitting VALID_MOVES_UPDATED whenever the turn
      // can move a piece or offer a Guardian Dice / Power rescue window.
      if (
        validPieces.length > 0 ||
        canOfferGuardianRescue ||
        (activePlayer.type === 'HUMAN' && this.hasRescuePower(activePlayer, value))
      ) {
        this.state.phase = TurnPhase.SELECTING_PIECE;
      }

      this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
        player: activePlayer,
        diceValue: effectiveDice,
        baseDiceValue: value,
        validPieces,
        validPieceIds: this.state.validPieceIds,
        guardianDiceWindowMs: guardianSingleWindowMs || guardianRescueWindowMs || undefined,
      });

      if (validPieces.length === 0) {
        // Give human a rescue window if they hold an unused power (e.g. IMPULSE or YARD_MAGNET)
        if (activePlayer.type === 'HUMAN' && this.hasRescuePower(activePlayer, value)) {
          this.state.phase = TurnPhase.SELECTING_PIECE;
          this.events.emit(GameEventType.NO_VALID_MOVES, {
            player: activePlayer,
            diceValue: effectiveDice,
            canRescueWithPower: true,
          });
          return;
        }

        if (canOfferGuardianRescue) {
          this.state.phase = TurnPhase.SELECTING_PIECE;
          this.events.emit(GameEventType.NO_VALID_MOVES, {
            player: activePlayer,
            diceValue: effectiveDice,
            canRescueWithGuardianDice: true,
            guardianDiceWindowMs: guardianRescueWindowMs,
          });
          this.botTimeout = this.scheduleGameTimeout(() => {
            if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
            this.endTurn(false);
          }, guardianRescueWindowMs);
          return;
        }

        this.events.emit(GameEventType.NO_VALID_MOVES, {
          player: activePlayer,
          diceValue: effectiveDice,
        });

        // Keep the six bonus even when an exact-finish rule or blockade leaves
        // no legal pawn move. Three consecutive sixes are handled above.
        if (value === 6 && this.config.extraTurnOnSix) {
          this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
            player: activePlayer,
            reason: t('reasonRolledSix'),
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
            reason: t('reasonKillStreakExtraRoll', { kills: activePlayer.stats.piecesCaptured }),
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

      // A six must bring a pawn out when the player has no active pawn on
      // either the main track or the home lane. With all reserve pawns
      // equivalent, deploy the first valid one automatically.
      if (mandatoryBaseExit) {
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (
            myToken === this.turnToken &&
            this.state.phase === TurnPhase.SELECTING_PIECE &&
            this.getActivePlayer().id === activePlayer.id
          ) {
            this.movePiece(mandatoryBaseExit.id);
          }
        }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
        return;
      }

      // Auto-move whenever a human player has only 1 valid movable piece
      // and isn't holding an unused tactical power during this turn.
      // When holding Guardian Dice charges, grant a reaction window first.
      if (
        activePlayer.type === 'HUMAN' &&
        validPieces.length === 1 &&
        (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))
      ) {
        const solePiece = validPieces[0];
        const autoMoveDelay = canOfferSingleMoveWindow
          ? guardianSingleWindowMs
          : getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier());
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (
            myToken === this.turnToken &&
            this.state.phase === TurnPhase.SELECTING_PIECE &&
            this.getActivePlayer().id === activePlayer.id
          ) {
            this.movePiece(solePiece.id);
          }
        }, autoMoveDelay);
      }

      // If bot, choose and execute move after dice result has settled
      if (activePlayer.type !== 'HUMAN') {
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
  public movePiece(pieceId: string): boolean {
    if (this.isInputBlocked() || this.state.phase !== TurnPhase.SELECTING_PIECE) {
      return false;
    }

    const activePlayer = this.getActivePlayer();
    const piece = activePlayer.pieces.find((p) => p.id === pieceId);
    if (!piece) return false;

    const baseDiceValue = this.state.lastDiceValue;
    if (baseDiceValue === null) return false;

    const effectiveDice = baseDiceValue + activePlayer.activeImpulseBonus;

    const evaluation: MoveEvaluation = this.moveValidator.evaluateMove(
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

    // Calculate path steps for visual board animation
    const steps: BoardPixelCoord[] = this.boardModel.getStepsForPieceMove(piece, effectiveDice);

    // Update piece state (moving off a cell clears temporary Muralha barrier on that piece)
    const previousState = piece.state;
    piece.state = evaluation.targetState;
    piece.boardPosition = evaluation.targetBoardPosition;
    piece.homeProgress = evaluation.targetHomeProgress;
    piece.progress = evaluation.targetProgress;
    piece.isWall = false;

    this.updatePlayerOverdrive(activePlayer, 'MOVE_STEP', Math.max(1, steps.length));

    this.events.emit(GameEventType.PIECE_MOVED, {
      player: activePlayer,
      piece,
      previousState,
      diceValue: effectiveDice,
      baseDiceValue,
      steps,
      targetState: evaluation.targetState,
      targetPosition: evaluation.targetBoardPosition,
      targetHomeProgress: evaluation.targetHomeProgress,
    });

    // Handle captures, Mist Shield blocks, and bonus turn
    let bonusTurn = baseDiceValue === 6 && this.config.extraTurnOnSix;
    let hasCaptureImpact = false;
    const isBaseExit = previousState === 'BASE';
    const hopLandMs = isBaseExit
      ? getStepHopDurationMs(true, this.getEffectiveSpeedMultiplier())
      : Math.max(1, steps.length) * getStepHopDurationMs(false, this.getEffectiveSpeedMultiplier());

    const myToken = this.turnToken;
    const finishMoveTurn = () => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      if (bonusTurn) {
        this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
          player: activePlayer,
          reason: baseDiceValue === 6 ? t('reasonRolledSix') : t('reasonCaptureOrFinish'),
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) this.startTurn();
        }, getExtraTurnDelayMs(this.getEffectiveSpeedMultiplier()));
      } else if ((activePlayer.pendingExtraRolls || 0) > 0) {
        activePlayer.pendingExtraRolls--;
        this.events.emit(GameEventType.EXTRA_TURN_AWARDED, {
          player: activePlayer,
          reason: t('reasonKillStreakExtraRoll', { kills: activePlayer.stats.piecesCaptured }),
        });
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) this.startTurn();
        }, getExtraTurnDelayMs(this.getEffectiveSpeedMultiplier()));
      } else {
        this.endTurn(false);
      }
    };

    const resolveTerrainChain = (chainDepth = 0): void => {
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
      // Effects resolve on the piece's current cell. A rune movement can land
      // on another active rune, which is resolved after its movement animation.
      const prevTerrainKills = activePlayer.stats.piecesCaptured;
      const terrainMeta: { effect?: GuardianTerrainEffect; stepDelta?: number; blockedByShield?: boolean } = {};
      const terrainFatality = this.resolveGuardianTerrain(
        activePlayer,
        piece,
        piece.state,
        positionBeforeTerrain,
        true,
        terrainMeta,
        chainDepth
      );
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
          revengeTargetPlayerId: terrainCombat.revengeVictim?.id,
          forced: true,
          onDone: () => resolveTerrainChain(chainDepth + 1),
        });
        return;
      }
      if (piece.state !== PieceState.BOARD) {
        finishMoveTurn();
        return;
      }
      const movedByTerrain = piece.boardPosition !== positionBeforeTerrain;
      const nextDelay = getTerrainEffectDelayMs(
        terrainMeta.effect ?? terrainEffect,
        terrainMeta.stepDelta ?? 0,
        this.getEffectiveSpeedMultiplier(),
        movedByTerrain,
        Boolean(terrainMeta.blockedByShield),
        chainDepth
      );
      this.botTimeout = this.scheduleGameTimeout(() => resolveTerrainChain(chainDepth + 1), nextDelay);
    };
    const finalizeMoveTurn = () => resolveTerrainChain();

    if (
      this.config.captureEnabled &&
      evaluation.targetState === PieceState.BOARD &&
      evaluation.targetBoardPosition >= 0 &&
      !this.moveValidator.isCellSafe(evaluation.targetBoardPosition)
    ) {
      const targetSnapshot = this.snapshotTargetVictims(evaluation.targetBoardPosition, activePlayer);
      const prevKills = activePlayer.stats.piecesCaptured;
      const captureResult = this.captureManager.executeCapture(
        evaluation.targetBoardPosition,
        activePlayer,
        this.state.players
      );

      if (captureResult.shieldBlocks.length > 0 && !captureResult.hasCaptured) {
        const bounceCell = this.findSafeBounceCell(
          activePlayer.id,
          evaluation.targetBoardPosition,
          -1
        );
        const startIdx = COLOR_PATHS[piece.color].startIndex;
        const bouncedProgress = (bounceCell - startIdx + 52) % 52;
        this.captureTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          piece.boardPosition = bounceCell;
          piece.progress = bouncedProgress;
          captureResult.shieldBlocks.forEach((blk) => {
            this.events.emit(GameEventType.SHIELD_CONSUMED, {
              actingPlayer: activePlayer,
              victimPlayer: blk.player,
              piece: blk.piece,
              boardPosition: evaluation.targetBoardPosition,
              impactCoord: steps[steps.length - 1],
              bouncedTo: bounceCell,
            });
          });
          this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
        }, hopLandMs);
      } else if (captureResult.shieldBlocks.length > 0) {
        this.captureTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          captureResult.shieldBlocks.forEach((blk) => {
            this.events.emit(GameEventType.SHIELD_CONSUMED, {
              actingPlayer: activePlayer,
              victimPlayer: blk.player,
              piece: blk.piece,
              boardPosition: evaluation.targetBoardPosition,
              impactCoord: steps[steps.length - 1],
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
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;

          this.triggerCaptureSequence({
            actingPlayer: activePlayer,
            attackerPieceId: piece.id,
            attackerStyle: activePlayer.pieceStyle,
            capturedPieces: captureResult.capturedPieces,
            impactCoord,
            victimProgress: snap?.progress ?? 0,
            isLeader: snap?.isLeader ?? false,
            isRevenge: combat.isRevenge,
            revengeTargetPlayerId: combat.revengeVictim?.id,
            forced: forcedByFury,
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
        const animFinishDelay = hopLandMs + Math.round(180 / this.getEffectiveSpeedMultiplier());
        this.clearTurnTimer();
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
          this.handlePlayerCompletedMatch(activePlayer);
        }, animFinishDelay);
        return true;
      }
    }

    // If no capture occurred, resolve turn normally right after piece landing
    if (!hasCaptureImpact) {
      const animDuration = hopLandMs + getPostMoveSettleMs(this.getEffectiveSpeedMultiplier());
      this.botTimeout = this.scheduleGameTimeout(finalizeMoveTurn, animDuration);
    }

    return true;
  }

  /**
   * Finds the nearest empty main-track cell around preferredCell so an attacker
   * bounced by a Mist Shield never overlaps a rival on an unsafe cell.
   */
  private findSafeBounceCell(
    actingPlayerId: string,
    preferredCell: number,
    preferredDir: -1 | 1 = -1
  ): number {
    const isOccupiedByRival = (cell: number): boolean =>
      this.state.players.some(
        (candidate) =>
          candidate.id !== actingPlayerId &&
          !candidate.isWinner &&
          candidate.pieces.some(
            (rival) => rival.state === PieceState.BOARD && rival.boardPosition === cell
          )
      );

    for (let step = 1; step <= 26; step++) {
      for (const dir of [preferredDir, (preferredDir * -1) as -1 | 1]) {
        const candidate = (preferredCell + dir * step + 52) % 52;
        if (!isOccupiedByRival(candidate)) {
          return candidate;
        }
      }
    }
    return preferredCell;
  }

  private resolveGuardianTerrain(
    player: Player,
    piece: PieceModel,
    targetState: PieceState,
    targetPosition: number,
    allowFatality: boolean,
    outMeta?: { effect?: GuardianTerrainEffect; stepDelta?: number; blockedByShield?: boolean },
    chainDepth = 0
  ): { piece: PieceModel; player: Player; victimProgress: number; isLeader: boolean; impactCoord: BoardPixelCoord } | null {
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
    let fatalityTarget: { piece: PieceModel; player: Player; victimProgress: number; isLeader: boolean; impactCoord: BoardPixelCoord } | null = null;
    let blockedByShield = false;
    let shieldBlockedPiece: PieceModel | null = null;

    if (piece.shielded && (effect === 'TRAP' || effect === 'POISON' || effect === 'KILL_TRAP')) {
      piece.shielded = false;
      blockedByShield = true;
      shieldBlockedPiece = piece;
    }

    const resolveTerrainLandingOccupancy = (originPos: number, destPos: number): boolean => {
      if (this.moveValidator.isCellSafe(destPos)) return false;
      const getRivalsAt = (cell: number) =>
        this.state.players
          .filter((candidate) => candidate.id !== player.id && !candidate.isWinner)
          .flatMap((candidate) =>
            candidate.pieces
              .filter((rival) => rival.state === PieceState.BOARD && rival.boardPosition === cell)
              .map((rival) => ({ player: candidate, piece: rival }))
          );

      const hasBlockingRivalStackOrWall = (cell: number): boolean => {
        if (this.moveValidator.isCellSafe(cell)) return false;
        const rivals = getRivalsAt(cell);
        if (rivals.length === 0) return false;
        if (rivals.length > 1) return true;
        return Boolean(rivals[0].piece.isWall);
      };

      const findSafeFallbackCell = (preferred: number, fallbackOrigin: number): number => {
        const direction = effect === 'TRAP' ? 1 : -1;
        for (let step = 1; step <= 6; step++) {
          const candidate = (preferred + direction * step + 52) % 52;
          if (!hasBlockingRivalStackOrWall(candidate) && getRivalsAt(candidate).length === 0) {
            return candidate;
          }
        }
        return fallbackOrigin;
      };

      let finalCell = destPos;
      const rivals = getRivalsAt(finalCell);
      if (rivals.length === 0) return false;

      if (hasBlockingRivalStackOrWall(finalCell)) {
        finalCell = findSafeFallbackCell(finalCell, originPos);
      } else if (this.config.captureEnabled) {
        const snap = this.snapshotTargetVictims(finalCell, player);
        const capResult = this.captureManager.executeCapture(finalCell, player, this.state.players);
        if (capResult.shieldBlocks.length > 0) {
          capResult.shieldBlocks.forEach((blk) => {
            this.events.emit(GameEventType.SHIELD_CONSUMED, {
              actingPlayer: player,
              victimPlayer: blk.player,
              piece: blk.piece,
              boardPosition: finalCell,
            });
          });
          // Keep attacker from overlapping a shielded rival on an unsafe cell.
          finalCell = findSafeFallbackCell(finalCell, originPos);
          this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
        } else if (capResult.hasCaptured) {
          const captured = capResult.capturedPieces[0];
          const victimCoord = MAIN_PATH_GRID_COORDS[finalCell];
          const victimSnap = snap.get(captured.piece.id);
          fatalityTarget = {
            piece: captured.piece,
            player: captured.player,
            victimProgress: victimSnap?.progress ?? 0,
            isLeader: victimSnap?.isLeader ?? false,
            impactCoord: victimCoord
              ? {
                  x: (victimCoord.gridX + 0.5) * (this.boardModel.size / 15),
                  y: (victimCoord.gridY + 0.5) * (this.boardModel.size / 15),
                }
              : { x: 0, y: 0 },
          };
          piece.boardPosition = finalCell;
          piece.progress = (finalCell - COLOR_PATHS[piece.color].startIndex + 52) % 52;
          return true;
        }
      } else {
        finalCell = findSafeFallbackCell(finalCell, originPos);
      }

      piece.boardPosition = finalCell;
      piece.progress = (finalCell - COLOR_PATHS[piece.color].startIndex + 52) % 52;
      return false;
    };

    if (blockedByShield) {
      // A shield absorbs one hostile terrain hit and the rune is still consumed.
    } else if (effect === 'TRAP') {
      const nextProgress = Math.max(0, piece.progress - profile.trapSteps);
      const nextCell = (COLOR_PATHS[piece.color].startIndex + nextProgress) % 52;
      piece.progress = nextProgress;
      piece.boardPosition = nextCell;
      resolveTerrainLandingOccupancy(fromPosition, nextCell);
      stepDelta = piece.progress - ((fromPosition - COLOR_PATHS[piece.color].startIndex + 52) % 52);
    } else if (effect === 'KILL_TRAP') {
      const victimPlayer = this.state.players.find((candidate) => candidate.id === piece.playerId) ?? player;
      const coord = MAIN_PATH_GRID_COORDS[targetPosition];
      const impactCoord = coord
        ? { x: (coord.gridX + 0.5) * (this.boardModel.size / 15), y: (coord.gridY + 0.5) * (this.boardModel.size / 15) }
        : { x: 0, y: 0 };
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
        reason: 'KILL_TRAP',
      });
      this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
    } else if (effect === 'BOOST') {
      const prevProgress = piece.progress;
      const nextProgress = piece.progress + getTerrainBoostSteps(piece.progress);
      const nextCell = (COLOR_PATHS[piece.color].startIndex + nextProgress) % 52;
      piece.progress = nextProgress;
      piece.boardPosition = nextCell;
      resolveTerrainLandingOccupancy(fromPosition, nextCell);
      stepDelta = piece.progress - prevProgress;
    } else if (effect === 'SHIELD') {
      piece.shielded = true;
    } else if (effect === 'WALL') {
      piece.isWall = true;
    } else if (effect === 'POISON') {
      piece.frozen = true;
      piece.frozenUntilTurn = this.state.currentTurn + this.state.players.length;
    } else if (effect === 'PORTAL') {
      const startIndex = COLOR_PATHS[piece.color].startIndex;
      const currentProgress = (targetPosition - startIndex + 52) % 52;
      const portalCells = [targetPosition, ...this.activeTerrainMarkers
        .filter((candidate) => getGuardianTerrainProfile(candidate.ownerStyle, candidate.runeIndex).effect === 'PORTAL')
        .map((candidate) => candidate.cellIndex)];
      const forwardPortals = [...new Set(portalCells)]
        .filter((cell) => cell !== targetPosition)
        .map((cell) => ({ cell, progress: (cell - startIndex + 52) % 52 }))
        .filter((entry) => entry.progress > currentProgress && entry.progress <= 50)
        .sort((a, b) => a.progress - b.progress);
      const cycleCandidate = getPortalDestinationCell(targetPosition, portalCells);
      const cycleProgress = cycleCandidate !== null ? (cycleCandidate - startIndex + 52) % 52 : -1;
      let destination: number;
      if (cycleCandidate !== null && cycleProgress > currentProgress && cycleProgress <= 50) {
        destination = cycleCandidate;
      } else if (forwardPortals.length > 0) {
        destination = forwardPortals[0].cell;
      } else {
        const nextProgress = Math.min(50, currentProgress + 8);
        destination = (startIndex + (nextProgress > currentProgress ? nextProgress : currentProgress)) % 52;
      }
      piece.boardPosition = destination;
      piece.progress = (destination - startIndex + 52) % 52;
      resolveTerrainLandingOccupancy(fromPosition, destination);
    } else if (effect === 'FATALITY') {
      const distanceToRune = (rivalPiece: PieceModel) => Math.min(
        (rivalPiece.boardPosition - targetPosition + 52) % 52,
        (targetPosition - rivalPiece.boardPosition + 52) % 52
      );
      const nearbyTargets = allowFatality
        ? this.state.players
            .filter((candidate) => candidate.id !== player.id && !candidate.isWinner)
            .flatMap((candidate) => candidate.pieces
              .filter((rivalPiece) => {
                if (rivalPiece.state !== PieceState.BOARD) return false;
                if (SAFE_CELL_INDICES.includes(rivalPiece.boardPosition)) return false;
                if (distanceToRune(rivalPiece) > 5) return false;
                // Exclude any stack or cell shared with a third player so executing never leaves mixed enemies stacked.
                const rivalOccupants = this.state.players
                  .filter((p) => p.id !== player.id)
                  .reduce(
                    (sum, p) =>
                      sum +
                      p.pieces.filter(
                        (other) => other.state === PieceState.BOARD && other.boardPosition === rivalPiece.boardPosition
                      ).length,
                    0
                  );
                return rivalOccupants === 1;
              })
              .map((rivalPiece) => ({ player: candidate, piece: rivalPiece })))
            .sort((a, b) => distanceToRune(a.piece) - distanceToRune(b.piece))
        : [];
      const target = nearbyTargets.find(({ piece: rivalPiece }) => !rivalPiece.shielded && !rivalPiece.isWall);
      const shieldedTarget = nearbyTargets.find(({ piece: rivalPiece }) => rivalPiece.shielded && !rivalPiece.isWall);
      if (target) {
        const targetPosition = target.piece.boardPosition;
        const victimProgress = target.piece.progress;
        const ownerProgress = target.player.pieces.reduce((sum, rivalPiece) => sum + rivalPiece.progress, 0);
        const leadingRivalProgress = Math.max(0, ...this.state.players
          .filter((candidate) => candidate.id !== player.id)
          .map((candidate) => candidate.pieces.reduce((sum, rivalPiece) => sum + rivalPiece.progress, 0)));
        const victimCoord = MAIN_PATH_GRID_COORDS[target.piece.boardPosition];
        target.piece.state = PieceState.BASE;
        target.piece.boardPosition = -1;
        target.piece.homeProgress = -1;
        target.piece.progress = 0;
        target.piece.shielded = false;
        target.piece.isWall = false;
        target.player.stats.piecesLost++;
        player.stats.piecesCaptured++;
        // The executing piece occupies the victim's square after the hit.
        piece.boardPosition = targetPosition;
        piece.progress = (targetPosition - COLOR_PATHS[piece.color].startIndex + 52) % 52;
        fatalityTarget = {
          piece: target.piece,
          player: target.player,
          victimProgress,
          isLeader: ownerProgress >= leadingRivalProgress,
          impactCoord: {
            x: (victimCoord.gridX + 0.5) * (this.boardModel.size / 15),
            y: (victimCoord.gridY + 0.5) * (this.boardModel.size / 15),
          },
        };
      } else if (shieldedTarget) {
        shieldedTarget.piece.shielded = false;
        shieldBlockedPiece = shieldedTarget.piece;
        blockedByShield = true;
      } else {
        const prevProgress = piece.progress;
        const nextProgress = piece.progress + getTerrainBoostSteps(piece.progress);
        if (nextProgress > prevProgress) {
          effect = 'BOOST';
          const nextCell = (COLOR_PATHS[piece.color].startIndex + nextProgress) % 52;
          piece.progress = nextProgress;
          piece.boardPosition = nextCell;
          resolveTerrainLandingOccupancy(fromPosition, nextCell);
          stepDelta = piece.progress - prevProgress;
        } else {
          effect = 'SHIELD';
          piece.shielded = true;
        }
      }
    }

    this.activeTerrainMarkers = this.activeTerrainMarkers.filter((candidate) => candidate.id !== marker.id);
    this.pendingTerrainRespawns.push({ marker, respawnRound: this.terrainRound + 3 });
    this.events.emit(GameEventType.POWER_TERRAIN_CHANGED, {
      reason: 'CONSUMED',
      markerId: marker.id,
      cellIndex: targetPosition,
      activeMarkers: this.getActiveGuardianTerrainMarkers(),
      respawnRound: this.terrainRound + 3,
    });

    if (blockedByShield && shieldBlockedPiece) {
      const shieldedPlayer = this.state.players.find((candidate) => candidate.id === shieldBlockedPiece?.playerId) ?? owner;
      this.events.emit(GameEventType.SHIELD_CONSUMED, {
        actingPlayer: player,
        victimPlayer: shieldedPlayer,
        piece: shieldBlockedPiece,
        boardPosition: shieldBlockedPiece.boardPosition,
        reason: 'TERRAIN',
        blockedEffect: effect,
      });
      this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
    }

    if (outMeta) {
      outMeta.effect = effect;
      outMeta.stepDelta = stepDelta;
      outMeta.blockedByShield = blockedByShield;
    }

    this.updatePlayerOverdrive(player, 'RUNE_TRIGGERED');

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
      shieldBlockedPieceId: shieldBlockedPiece?.id ?? null,
      shieldBlockedPiece,
      chainDepth,
    });
    return fatalityTarget;
  }

  private handlePlayerCompletedMatch(winner: Player): void {
    if (this.state.phase === TurnPhase.GAME_OVER) return;

    this.clearTurnTimer();
    const rank = this.winManager.registerWinner(winner, this.state.finishRankings);
    const unfinishedCount = this.state.players.filter((p) => !p.isWinner).length;
    const canContinue = this.winManager.canContinueMatch(this.state.players, this.state.finishRankings);

    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });

    // Set the winner-choice state BEFORE notifying listeners so any listener may call
    // continueAfterWinner() synchronously and have it succeed.
    this.waitingForWinnerChoice = canContinue;
    this.state.phase = TurnPhase.TURN_END;

    this.events.emit(GameEventType.PLAYER_FINISHED, {
      player: winner,
      rank,
      unfinishedCount,
      canContinue,
      totalTurns: this.state.currentTurn,
    });

    if (!canContinue) {
      const champion =
        this.state.players.find((p) => p.id === this.state.finishRankings[0]) || winner;
      this.concludeTimeout = this.scheduleGameTimeout(() => {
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
    this.clearTurnTimer();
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

  private resolveCaptureCombatProgression(
    actingPlayer: Player,
    capturedPieces: Array<{ piece: PieceModel; player: Player }>,
    prevKills: number
  ): { isRevenge: boolean; revengeVictim: Player | null } {
    const actingTargets = actingPlayer.revengeTargetIds || (actingPlayer.revengeTargetIds = []);
    let revengeVictim: Player | null = null;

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
      // Cap active revenge mark to the latest attacker so Revenge stays focused and rare.
      if (victimTargets.length > 1) victimTargets.splice(1);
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
        diceChargesAdded: rewardSummary.diceChargesAdded,
      });
    }

    return { isRevenge, revengeVictim };
  }

  private triggerCaptureSequence(params: {
    actingPlayer: Player;
    attackerPieceId: string;
    attackerStyle: PieceStyleId;
    capturedPieces: Array<{ piece: PieceModel; player: Player }>;
    impactCoord?: BoardPixelCoord;
    victimProgress: number;
    isLeader: boolean;
    isRevenge?: boolean;
    revengeTargetPlayerId?: string;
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
      isRevenge = false,
      revengeTargetPlayerId,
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
          isRevenge,
          revengeTargetPlayerId,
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
          isRevenge,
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
            isRevenge,
            revengeTargetPlayerId,
            fatalityHandled: true,
            reason,
          });
        });
        this.events.emit(GameEventType.FATALITY_ENDED, {
          sequence,
          reason,
          guardian: sequence.guardian,
          allyJubileePieceIds: sequence.allyJubileePieceIds,
          isRevenge,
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
      isRevenge,
      forced,
      impactCoord,
      mode,
      speedMultiplier: this.getEffectiveSpeedMultiplier(),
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
          isRevenge,
          revengeTargetPlayerId,
          fatalityHandled: false,
        });
      });

      const next = this.pendingPostFatalityAction;
      this.pendingPostFatalityAction = null;
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (next && this.state.phase !== TurnPhase.GAME_OVER) {
          next();
        }
      }, Math.round(320 / this.getEffectiveSpeedMultiplier()));
    }
  }

  /**
   * End current turn and switch to next eligible player with natural inter-turn pause
   */
  private endTurn(wasTimeout: boolean = false, reason?: string): void {
    if (this.state.phase === TurnPhase.GAME_OVER) return;

    const endingPlayer = this.getActivePlayer();
    endingPlayer.pieces.forEach((piece) => {
      if (
        piece.frozen &&
        (piece.frozenUntilTurn === undefined || this.state.currentTurn >= piece.frozenUntilTurn)
      ) {
        piece.frozen = false;
        piece.frozenUntilTurn = undefined;
      }
    });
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

    const completedTableRound = nextIndex < this.state.activePlayerIndex;
    this.state.activePlayerIndex = nextIndex;
    this.state.currentTurn++;
    if (completedTableRound) this.advanceGuardianTerrainRound();

    // Tracked inter-turn pause so fast actions or debug triggers never leave orphan turn timers
    this.endTurnTimeout = this.scheduleGameTimeout(() => {
      this.endTurnTimeout = null;
      if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
        this.startTurn();
      }
    }, getInterTurnDelayMs(this.getEffectiveSpeedMultiplier()));
  }

  private advanceGuardianTerrainRound(): void {
    if (!this.isGuardianTerrainEnabled() || this.pendingTerrainRespawns.length === 0) return;
    this.terrainRound++;
    const dueMarkers = this.pendingTerrainRespawns.filter((entry) => entry.respawnRound <= this.terrainRound);
    this.pendingTerrainRespawns = this.pendingTerrainRespawns.filter((entry) => entry.respawnRound > this.terrainRound);
    if (dueMarkers.length === 0) return;

    const occupiedCells = new Set(this.state.players.flatMap((player) =>
      player.pieces.filter((piece) => piece.state === PieceState.BOARD).map((piece) => piece.boardPosition)
    ));
    const respawned: GuardianTerrainMarker[] = [];
    dueMarkers.forEach((entry) => {
      // Lethal rune cap: hold a FATALITY respawn until fewer than two are active.
      if (isLethalTerrainMarker(entry.marker)) {
        const activeLethal = this.activeTerrainMarkers.filter((m) => isLethalTerrainMarker(m)).length;
        if (activeLethal >= MAX_LETHAL_TERRAIN_MARKERS) {
          this.pendingTerrainRespawns.push({ ...entry, respawnRound: this.terrainRound + 1 });
          return;
        }
      }
      const occupiedPowerCells = new Set(this.activeTerrainMarkers.map((marker) => marker.cellIndex));
      const availableCells = Array.from({ length: 52 }, (_, cellIndex) => cellIndex).filter((cellIndex) =>
        !SAFE_CELL_INDICES.includes(cellIndex) &&
        !occupiedCells.has(cellIndex) &&
        !occupiedPowerCells.has(cellIndex)
      );
      if (availableCells.length === 0) {
        this.pendingTerrainRespawns.push({ ...entry, respawnRound: this.terrainRound + 1 });
        return;
      }
      // Deterministic respawn: rotate inside the Guardian's own sector first, then a
      // clockwise scan from the consumed cell. No random cell lottery.
      const sectorCandidates = getGuardianTerrainCells(entry.marker.ownerColor).filter(
        (cellIndex) => availableCells.includes(cellIndex) && cellIndex !== entry.marker.cellIndex
      );
      let respawnCell = sectorCandidates[0];
      if (respawnCell === undefined) {
        for (let step = 1; step <= 52; step++) {
          const candidate = (entry.marker.cellIndex + step) % 52;
          if (candidate !== entry.marker.cellIndex && availableCells.includes(candidate)) {
            respawnCell = candidate;
            break;
          }
        }
      }
      if (respawnCell === undefined) respawnCell = availableCells[0];
      const marker = { ...entry.marker, cellIndex: respawnCell };
      this.activeTerrainMarkers.push(marker);
      respawned.push(marker);
    });

    if (respawned.length > 0) {
      this.events.emit(GameEventType.POWER_TERRAIN_CHANGED, {
        reason: 'RESPAWNED',
        markers: respawned.map((marker) => ({ ...marker })),
        activeMarkers: this.getActiveGuardianTerrainMarkers(),
        round: this.terrainRound,
      });
    }
  }

  /** Development-only shortcut for checking the three-round terrain respawn loop. */
  public debugAdvanceGuardianTerrainRounds(rounds = 3): number {
    if (!this.isGuardianTerrainEnabled()) return 0;
    const safeRounds = Math.max(0, Math.min(12, Math.floor(rounds)));
    const before = this.activeTerrainMarkers.length;
    for (let i = 0; i < safeRounds; i++) this.advanceGuardianTerrainRound();
    return this.activeTerrainMarkers.length - before;
  }

  public getMoveTargetPixel(pieceId: string): BoardPixelCoord | null {
    const diceValue = this.getEffectiveDiceValue();
    if (diceValue === null) return null;
    const activePlayer = this.getActivePlayer();
    const piece = activePlayer.pieces.find((p) => p.id === pieceId);
    if (!piece) return null;
    const steps = this.boardModel.getStepsForPieceMove(piece, diceValue);
    return steps.length > 0 ? steps[steps.length - 1] : null;
  }

  private concludeGame(winner?: Player): void {
    this.flushElapsedMs();
    this.activePlayStartedAt = null;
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
      elapsedMs: this.state.elapsedMs,
      diceRolls: [...this.state.diceRolls] as DiceRollHistogram,
    });
  }

  private startTurnTimer(): void {
    this.clearTurnTimer();
    this.timerInterval = setInterval(() => {
      if (this.paused) return;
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

  /** Development-only fixture: stage a human pawn one step before a friendly or rival Power rune. */
  public debugPrepareGuardianTerrainLanding(targetRival: boolean, runeIndex = 0): number | null {
    if (!this.isGuardianTerrainEnabled() || this.state.phase === TurnPhase.GAME_OVER) return null;
    const actor = this.state.players.find((player) => player.type === 'HUMAN' && !player.isWinner);
    if (!actor) return null;
    const owner = targetRival
      ? this.state.players.find((player) => player.id !== actor.id && !player.isWinner)
      : actor;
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

  public debugForceKill(
    overrideStyle?: PieceStyleId,
    forceRevenge: boolean = false
  ): {
    attackerName: string;
    victimName: string;
    style: PieceStyleId;
    isRevenge: boolean;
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
        targetHomeProgress: -1,
      });

      this.captureTimeout = this.scheduleGameTimeout(() => {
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
            revengeTargetPlayerId: combat.revengeVictim?.id,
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
      isRevenge: forceRevenge || (attackerPlayer.revengeTargetIds || []).includes(victimPlayer.id),
    };
  }

  private updatePlayerOverdrive(player: Player, action: OverdriveAction, amount: number = 1): void {
    player.overdrive = applyOverdriveGain(player.overdrive, action, amount);
    this.events.emit(GameEventType.OVERDRIVE_UPDATED, {
      player,
      overdrive: player.overdrive,
      action,
    });
    const hasSpentCharge =
      (player.powers || []).some((slot) => slot.charges < slot.maxCharges) ||
      player.guardianDiceCharges < 3;
    if (
      this.config.mode === 'Power' &&
      action !== 'FATALITY_UNLEASHED' &&
      player.overdrive >= 100 &&
      hasSpentCharge
    ) {
      this.triggerPowerSurge(player);
    }
  }

  /**
   * Power mode loop: a full Overdrive meter recharges every spent Guardian power and the
   * Guardian Dice, then resets so the next surge has to be earned again.
   */
  private triggerPowerSurge(player: Player): void {
    let recharged = 0;
    for (const slot of player.powers || []) {
      if (slot.charges < slot.maxCharges) {
        slot.charges = slot.maxCharges;
        recharged += 1;
      }
    }
    if (player.guardianDiceCharges < 3) {
      player.guardianDiceCharges = 3;
      recharged += 1;
    }
    if (recharged === 0) return;
    player.overdrive = 0;
    this.events.emit(GameEventType.POWER_SURGE, { player, recharged });
    this.events.emit(GameEventType.OVERDRIVE_UPDATED, { player, overdrive: 0, action: 'POWER_SURGE' });
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });
  }

  public isPowersEnabled(): boolean {
    return Boolean(this.config.powersEnabled);
  }

  public getEffectiveDiceValue(): number | null {
    if (this.state.lastDiceValue === null) return null;
    const activePlayer = this.getActivePlayer();
    return this.state.lastDiceValue + (activePlayer?.activeImpulseBonus || 0);
  }

  public hasUnusedPower(player: Player = this.getActivePlayer()): boolean {
    return (player.powers || []).some((slot) => slot.charges > 0);
  }

  public hasRescuePower(player: Player, baseDiceValue: number): boolean {
    if (!this.config.powersEnabled || player.usedPowerThisTurn) return false;
    const available = new Set((player.powers || []).filter((s) => s.charges > 0).map((s) => s.id));
    if (available.has('YARD_MAGNET')) {
      const hasBase = player.pieces.some((p) => p.state === PieceState.BASE);
      const startIndex = COLOR_PATHS[player.color].startIndex;
      const onStart = player.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === startIndex
      ).length;
      if (hasBase && onStart < 4) return true;
    }
    if (available.has('IMPULSE') && player.activeImpulseBonus === 0) {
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

  public passTurnAfterNoMoves(): boolean {
    const activePlayer = this.getActivePlayer();
    if (
      this.isInputBlocked() ||
      activePlayer.type !== 'HUMAN' ||
      this.state.phase !== TurnPhase.SELECTING_PIECE ||
      this.state.validPieceIds.length > 0
    ) {
      return false;
    }
    this.endTurn(false);
    return true;
  }

  public getEligibleWallTargets(player: Player = this.getActivePlayer()): PieceModel[] {
    return player.pieces.filter(
      (p) =>
        p.state === PieceState.BOARD &&
        !p.isWall &&
        !this.moveValidator.isCellSafe(p.boardPosition)
    );
  }

  public getEligibleShieldTargets(player: Player = this.getActivePlayer()): PieceModel[] {
    return player.pieces.filter((p) => p.state === PieceState.BOARD && !p.shielded);
  }

  public getEligibleSwapTargets(
    player: Player = this.getActivePlayer()
  ): Array<{ piece: PieceModel; owner: Player }> {
    const ownBoard = player.pieces.filter((p) => p.state === PieceState.BOARD);
    if (ownBoard.length === 0) return [];

    const ownPreferred = this.pickOwnSwapPiece(player);
    if (!ownPreferred) return [];

    const ownSkipCell = (COLOR_PATHS[player.color].startIndex + 51) % 52;
    const countOccupants = (cell: number) =>
      this.state.players.reduce(
        (sum, p) => sum + p.pieces.filter((x) => x.state === PieceState.BOARD && x.boardPosition === cell).length,
        0
      );
    // Avoid creating mixed-enemy stacks if own piece shares a square on an unsafe cell.
    if (!this.moveValidator.isCellSafe(ownPreferred.boardPosition) && countOccupants(ownPreferred.boardPosition) > 1) {
      return [];
    }

    const targets: Array<{ piece: PieceModel; owner: Player }> = [];

    for (const opponent of this.state.players) {
      if (opponent.id === player.id) continue;
      const oppSkipCell = (COLOR_PATHS[opponent.color].startIndex + 51) % 52;
      if (ownPreferred.boardPosition === oppSkipCell) continue;

      for (const pc of opponent.pieces) {
        if (
          pc.state === PieceState.BOARD &&
          !pc.isWall &&
          pc.boardPosition !== ownSkipCell &&
          !this.moveValidator.isCellSafe(pc.boardPosition) &&
          countOccupants(pc.boardPosition) === 1
        ) {
          targets.push({ piece: pc, owner: opponent });
        }
      }
    }
    return targets.sort((a, b) => b.piece.progress - a.piece.progress);
  }

  private pickOwnSwapPiece(player: Player): PieceModel | null {
    const nonSafe = player.pieces
      .filter((p) => p.state === PieceState.BOARD && !this.moveValidator.isCellSafe(p.boardPosition))
      .sort((a, b) => a.progress - b.progress);
    if (nonSafe.length > 0) return nonSafe[0];
    const anyBoard = player.pieces
      .filter((p) => p.state === PieceState.BOARD)
      .sort((a, b) => a.progress - b.progress);
    return anyBoard[0] || null;
  }

  public canUsePower(powerId: PowerId, targetPieceId?: string): boolean {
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
      case 'IMPULSE':
        return activePlayer.activeImpulseBonus === 0;
      case 'WALL': {
        const targets = this.getEligibleWallTargets(activePlayer);
        if (targets.length === 0) return false;
        return targetPieceId ? targets.some((t) => t.id === targetPieceId) : true;
      }
      case 'MIST_SHIELD': {
        const targets = this.getEligibleShieldTargets(activePlayer);
        if (targets.length === 0) return false;
        return targetPieceId ? targets.some((t) => t.id === targetPieceId) : true;
      }
      case 'SWAP': {
        const targets = this.getEligibleSwapTargets(activePlayer);
        if (targets.length === 0) return false;
        return targetPieceId ? targets.some((t) => t.piece.id === targetPieceId) : true;
      }
      case 'YARD_MAGNET': {
        const hasBase = activePlayer.pieces.some((p) => p.state === PieceState.BASE);
        if (!hasBase) return false;
        const startIndex = COLOR_PATHS[activePlayer.color].startIndex;
        const onStart = activePlayer.pieces.filter(
          (p) => p.state === PieceState.BOARD && p.boardPosition === startIndex
        ).length;
        return onStart < 4;
      }
      case 'GUARDIAN_FURY':
        return !activePlayer.furyArmed;
    }
  }

  public usePower(powerId: PowerId, targetPieceId?: string): boolean {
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

    let affectedPiece: PieceModel | undefined;
    let secondaryPiece: PieceModel | undefined;

    switch (powerId) {
      case 'IMPULSE': {
        activePlayer.activeImpulseBonus = 2;
        break;
      }
      case 'WALL': {
        const targets = this.getEligibleWallTargets(activePlayer).sort((a, b) => b.progress - a.progress);
        const chosen = targetPieceId ? targets.find((t) => t.id === targetPieceId) : targets[0];
        if (!chosen) return false;
        chosen.isWall = true;
        affectedPiece = chosen;
        break;
      }
      case 'MIST_SHIELD': {
        const targets = this.getEligibleShieldTargets(activePlayer).sort((a, b) => b.progress - a.progress);
        const chosen = targetPieceId ? targets.find((t) => t.id === targetPieceId) : targets[0];
        if (!chosen) return false;
        chosen.shielded = true;
        affectedPiece = chosen;
        break;
      }
      case 'SWAP': {
        const ownPiece = this.pickOwnSwapPiece(activePlayer);
        const enemyTargets = this.getEligibleSwapTargets(activePlayer);
        const chosenTarget = targetPieceId
          ? enemyTargets.find((t) => t.piece.id === targetPieceId)
          : enemyTargets[0];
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
      case 'YARD_MAGNET': {
        const basePiece = targetPieceId
          ? activePlayer.pieces.find((p) => p.id === targetPieceId && p.state === PieceState.BASE)
          : activePlayer.pieces.find((p) => p.state === PieceState.BASE);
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
          targetHomeProgress: -1,
        });
        break;
      }
      case 'GUARDIAN_FURY': {
        activePlayer.furyArmed = true;
        break;
      }
    }

    this.events.emit(GameEventType.POWER_USED, {
      player: activePlayer,
      powerId,
      piece: affectedPiece,
      secondaryPiece,
      phase: this.state.phase,
    });
    this.events.emit(GameEventType.BOARD_SYNC, { players: this.state.players });

    // If used during SELECTING_PIECE, recompute valid moves cleanly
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
        validPieceIds: this.state.validPieceIds,
      });

      if (activePlayer.type === 'HUMAN' && validPieces.length === 1) {
        const myToken = this.turnToken;
        const solePiece = validPieces[0];
        this.botTimeout = this.scheduleGameTimeout(() => {
          if (
            myToken === this.turnToken &&
            this.state.phase === TurnPhase.SELECTING_PIECE &&
            this.getActivePlayer().id === activePlayer.id
          ) {
            this.movePiece(solePiece.id);
          }
        }, Math.round(320 / this.getEffectiveSpeedMultiplier()));
      }
    }

    return true;
  }

  public debugGrantPowers(): boolean {
    const human =
      this.state.players.find((p) => p.type === 'HUMAN' && !p.isWinner) ||
      this.getActivePlayer();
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

  private settleGuardianDiceOutcome(
    activePlayer: Player,
    newValue: number,
    myToken: number
  ): void {
    const effective = newValue + activePlayer.activeImpulseBonus;
    const validPieces = this.moveValidator.getValidMoves(
      activePlayer,
      effective,
      this.state.players,
      newValue
    );
    this.state.validPieceIds = validPieces.map((p) => p.id);

    const hasActivePawnOnTrack = activePlayer.pieces.some(
      (piece) => piece.state === PieceState.BOARD || piece.state === PieceState.HOME_PATH
    );
    const mandatoryBaseExit =
      newValue === 6 && !hasActivePawnOnTrack
        ? validPieces.find((piece) => piece.state === PieceState.BASE)
        : undefined;

    this.state.phase = TurnPhase.SELECTING_PIECE;
    this.events.emit(GameEventType.VALID_MOVES_UPDATED, {
      player: activePlayer,
      diceValue: effective,
      baseDiceValue: newValue,
      validPieces,
      validPieceIds: this.state.validPieceIds,
    });

    if (validPieces.length === 0) {
      this.events.emit(GameEventType.NO_VALID_MOVES, {
        player: activePlayer,
        diceValue: effective,
      });
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (myToken === this.turnToken && this.state.phase !== TurnPhase.GAME_OVER) {
          this.endTurn(false);
        }
      }, getNoMovesDelayMs(this.getEffectiveSpeedMultiplier()));
      return;
    }

    if (mandatoryBaseExit) {
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (
          myToken === this.turnToken &&
          this.state.phase === TurnPhase.SELECTING_PIECE &&
          this.getActivePlayer().id === activePlayer.id
        ) {
          this.movePiece(mandatoryBaseExit.id);
        }
      }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
      return;
    }

    if (
      validPieces.length === 1 &&
      (!this.config.powersEnabled || activePlayer.usedPowerThisTurn || !this.hasUnusedPower(activePlayer))
    ) {
      const solePiece = validPieces[0];
      this.botTimeout = this.scheduleGameTimeout(() => {
        if (
          myToken === this.turnToken &&
          this.state.phase === TurnPhase.SELECTING_PIECE &&
          this.getActivePlayer().id === activePlayer.id
        ) {
          this.movePiece(solePiece.id);
        }
      }, getHumanAutoMoveDelayMs(this.getEffectiveSpeedMultiplier()));
    }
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
      consecutiveSixes: this.state.consecutiveSixes,
    });

    const rollSettleMs = getDiceRollDurationMs(this.getEffectiveSpeedMultiplier());
    this.botTimeout = this.scheduleGameTimeout(() => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      this.settleGuardianDiceOutcome(activePlayer, newValue, myToken);
    }, rollSettleMs);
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
      consecutiveSixes: this.state.consecutiveSixes,
    });

    const rollSettleMs = getDiceRollDurationMs(this.getEffectiveSpeedMultiplier());
    this.botTimeout = this.scheduleGameTimeout(() => {
      if (myToken !== this.turnToken || this.state.phase === TurnPhase.GAME_OVER) return;
      this.settleGuardianDiceOutcome(activePlayer, newVal, myToken);
    }, rollSettleMs);
    return true;
  }

  public destroy(): void {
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
