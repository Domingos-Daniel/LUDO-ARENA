import {
  FatalityFrameSpec,
  GUARDIANS_MANIFEST,
  GuardianConfig,
  GuardianId,
  getGuardianConfig,
} from '../board/guardians.config';
import { PlayerColor } from '../board/PieceState';

export type FatalityMode = 'ALWAYS' | 'CRITICAL_ONLY' | 'REDUCED' | 'OFF';

export type FatalityStage =
  | 'IDLE'
  | 'HITSTOP'
  | 'CHOREOGRAPHY'
  | 'CLIMAX'
  | 'COMPLETED'
  | 'SKIPPED'
  | 'CANCELLED';

export interface FatalityTriggerContext {
  guardianOrStyle: string;
  capturedPieceId: string;
  attackerPieceId?: string;
  alliedPieceIds?: string[];
  attackerColor?: PlayerColor;
  attackerName?: string;
  victimName?: string;
  victimProgress?: number;
  victimNearHome?: boolean;
  isLeader?: boolean;
  isCritical?: boolean;
  isRevenge?: boolean;
  forced?: boolean;
  impactCoord?: { x: number; y: number };
  mode?: FatalityMode;
  speedMultiplier?: number;
}

export interface ActiveFatalitySequence {
  sequenceId: number;
  guardian: GuardianConfig;
  guardianId: GuardianId;
  mode: FatalityMode;
  stage: FatalityStage;
  reduced: boolean;
  context: FatalityTriggerContext;
  attackerAnimationKey: string;
  allyJubileeAnimationKey: string;
  allyJubileePieceIds: string[];
  hitstopMs: number;
  choreographyMs: number;
  climaxMs: number;
  totalDurationMs: number;
  climaxExecuted: boolean;
  startedAtMs: number;
}

export interface FatalityDirectorCallbacks {
  onStart?: (sequence: ActiveFatalitySequence) => void;
  onStageChange?: (sequence: ActiveFatalitySequence) => void;
  onClimax?: (sequence: ActiveFatalitySequence) => void;
  onComplete?: (sequence: ActiveFatalitySequence, reason: 'COMPLETED' | 'SKIPPED' | 'CANCELLED') => void;
  onMissingAsset?: (assetKey: string, guardianId: GuardianId) => void;
}

export interface ResolvedFrameResult {
  frame: FatalityFrameSpec | null;
  frameIndex: number;
  isFallback: boolean;
  missingAssetKey?: string;
}

interface FatalityTimerTask {
  callback: () => void;
  handle: ReturnType<typeof setTimeout> | null;
  remainingMs: number;
  deadline: number;
  cancelled: boolean;
}

/**
 * Minimal sprite-frame timeline runner with graceful fallback when a frame texture is missing.
 */
export class SpriteSequenceRunner {
  private loggedMissingKeys: Set<string> = new Set();

  public resolveFrameAt(
    config: GuardianConfig,
    elapsedMs: number,
    hasAsset?: (key: string) => boolean,
    onMissingAsset?: (assetKey: string, guardianId: GuardianId) => void
  ): ResolvedFrameResult {
    const frames = config.fatalityFrames;
    if (!frames || frames.length === 0) {
      const missingKey = `${config.id}:no-frames`;
      if (!this.loggedMissingKeys.has(missingKey)) {
        this.loggedMissingKeys.add(missingKey);
        console.warn(`[Fatality] Nenhum frame configurado para ${config.id}, usando fallback procedural.`);
        onMissingAsset?.(missingKey, config.id);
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
        onMissingAsset?.(candidate.key, config.id);
      }
      return {
        frame: null,
        frameIndex: chosenIdx,
        isFallback: true,
        missingAssetKey: candidate.key,
      };
    }

    return {
      frame: candidate,
      frameIndex: chosenIdx,
      isFallback: false,
    };
  }

  public clearMissingLog(): void {
    this.loggedMissingKeys.clear();
  }
}

export class FatalityDirector {
  private callbacks: FatalityDirectorCallbacks;
  private activeSequence: ActiveFatalitySequence | null = null;
  private timers: FatalityTimerTask[] = [];
  private paused = false;
  private pausedAtMs: number | null = null;
  private nextSequenceId = 1;
  private runner = new SpriteSequenceRunner();

  constructor(callbacks: FatalityDirectorCallbacks = {}) {
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: FatalityDirectorCallbacks): void {
    this.callbacks = callbacks;
  }

  public getRunner(): SpriteSequenceRunner {
    return this.runner;
  }

  public isSequenceActive(): boolean {
    return this.activeSequence !== null;
  }

  public isInputLocked(): boolean {
    return this.activeSequence !== null;
  }

  public getActiveSequence(): ActiveFatalitySequence | null {
    return this.activeSequence;
  }

  /**
   * Determines whether a capture should play a full/reduced Fatality sequence under the current UX setting.
   */
  public shouldTriggerFatality(mode: FatalityMode, context: FatalityTriggerContext): boolean {
    if (mode === 'OFF') return false;
    if (mode === 'ALWAYS' || mode === 'REDUCED') return true;

    // CRITICAL_ONLY: trigger on forced/critical/revenge captures, leader takedowns, or deep-progress victims (>= 20 tiles)
    return Boolean(
      context.forced ||
        context.isCritical ||
        context.isRevenge ||
        context.victimNearHome ||
        context.isLeader ||
        (typeof context.victimProgress === 'number' && context.victimProgress >= 20)
    );
  }

  public start(context: FatalityTriggerContext): ActiveFatalitySequence | null {
    const mode: FatalityMode = context.mode || 'ALWAYS';
    if (!this.shouldTriggerFatality(mode, context)) {
      return null;
    }

    // If another sequence was still running, cancel and resolve it cleanly first
    if (this.activeSequence) {
      this.cancel();
    }

    const guardian = getGuardianConfig(context.guardianOrStyle);
    const manifest = GUARDIANS_MANIFEST[guardian.id];
    const speed = Math.max(0.5, Math.min(3, context.speedMultiplier || 1));
    const reduced = mode === 'REDUCED';

    const stripDurationMs = manifest.animations.fatality.durationMs || guardian.duracaoMs;
    const effectiveActionMs = Math.max(guardian.duracaoMs, stripDurationMs);
    const hitstopMs = reduced ? Math.round(110 / speed) : Math.round(guardian.hitstopMs / speed);
    const choreographyMs = reduced ? Math.round(520 / speed) : Math.round((effectiveActionMs * 0.62) / speed);
    const rawTotalMs = reduced
      ? Math.round(1240 / speed)
      : Math.round((effectiveActionMs + guardian.hitstopMs + 220) / speed);
    const totalDurationMs = speed >= 1 ? Math.min(3100, rawTotalMs) : rawTotalMs;
    const climaxMs = Math.max(hitstopMs + 140, Math.round(totalDurationMs * 0.56));
    const allyJubileePieceIds = Array.from(
      new Set((context.alliedPieceIds || []).filter((id) => id && id !== context.attackerPieceId))
    );

    const sequence: ActiveFatalitySequence = {
      sequenceId: this.nextSequenceId++,
      guardian,
      guardianId: guardian.id,
      mode,
      stage: 'HITSTOP',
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
      startedAtMs: Date.now(),
    };

    this.activeSequence = sequence;
    this.callbacks.onStart?.(sequence);
    this.callbacks.onStageChange?.(sequence);

    this.scheduleTimer(() => {
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      sequence.stage = 'CHOREOGRAPHY';
      this.callbacks.onStageChange?.(sequence);
    }, hitstopMs);

    this.scheduleTimer(() => {
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      sequence.stage = 'CLIMAX';
      this.ensureClimaxExecuted(sequence);
      this.callbacks.onStageChange?.(sequence);
    }, climaxMs);

    this.scheduleTimer(() => {
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      this.finishSequence('COMPLETED');
    }, totalDurationMs);

    return sequence;
  }

  public pause(): void {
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

  public resume(): void {
    if (!this.paused) return;
    if (this.activeSequence && this.pausedAtMs !== null) {
      this.activeSequence.startedAtMs += Date.now() - this.pausedAtMs;
    }
    this.pausedAtMs = null;
    this.paused = false;
    this.timers.forEach((task) => this.armTimer(task));
  }

  private scheduleTimer(callback: () => void, delayMs: number): void {
    const task: FatalityTimerTask = {
      callback,
      handle: null,
      remainingMs: Math.max(0, delayMs),
      deadline: 0,
      cancelled: false,
    };
    this.timers.push(task);
    if (!this.paused) this.armTimer(task);
  }

  private armTimer(task: FatalityTimerTask): void {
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

  public skip(): boolean {
    if (!this.activeSequence) return false;
    this.finishSequence('SKIPPED');
    return true;
  }

  public cancel(): boolean {
    if (!this.activeSequence) return false;
    this.finishSequence('CANCELLED');
    return true;
  }

  private ensureClimaxExecuted(sequence: ActiveFatalitySequence): void {
    if (sequence.climaxExecuted) return;
    sequence.climaxExecuted = true;
    this.callbacks.onClimax?.(sequence);
  }

  private finishSequence(reason: 'COMPLETED' | 'SKIPPED' | 'CANCELLED'): void {
    const seq = this.activeSequence;
    if (!seq) return;

    this.clearTimers();
    this.ensureClimaxExecuted(seq);

    seq.stage = reason;
    this.activeSequence = null;
    this.callbacks.onStageChange?.(seq);
    this.callbacks.onComplete?.(seq, reason);
  }

  private clearTimers(): void {
    this.timers.forEach((task) => {
      task.cancelled = true;
      if (task.handle !== null) globalThis.clearTimeout(task.handle);
    });
    this.timers = [];
  }

  public destroy(): void {
    this.clearTimers();
    this.activeSequence = null;
  }
}
