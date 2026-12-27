/**
 * QA soak harness — 2000 full bot matches through the real GameEngine.
 *
 * Uses a virtual clock (fake setTimeout/setInterval + Date.now) so 2000 matches run in seconds.
 * Reports completion, turn/time distribution, stuck detection and any thrown exception.
 *
 * Usage: npx tsx tools/qa/soak2000.ts [gamesPerMode=400]
 */
import { GameEngine } from '../../src/game/core/GameEngine';
import { GameConfig, getDefaultGameConfig, GameModeType } from '../../src/game/core/GameConfig';
import { GameEventType } from '../../src/game/core/GameEvents';
import { TurnPhase } from '../../src/game/core/GameState';
import { PlayerColor } from '../../src/game/board/PieceState';
import { createPlayer } from '../../src/game/players/Player';

type FakeTask = {
  id: number;
  due: number;
  callback: (...args: any[]) => void;
  args: any[];
  interval?: number;
  cancelled: boolean;
};

interface SimResult {
  ok: boolean;
  elapsedMs: number;
  turns: number;
  winnerIndex: number;
  rankings: number;
  playerCount: number;
  steps: number;
  error?: string;
}

function simulate(config: GameConfig): SimResult {
  const original = {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    now: Date.now,
  };
  let now = 1_700_000_000_000;
  let nextId = 1;
  const tasks: FakeTask[] = [];
  const schedule = (callback: (...args: any[]) => void, delay: number, args: any[], interval?: number) => {
    const task: FakeTask = { id: nextId++, due: now + Math.max(0, Number(delay) || 0), callback, args, interval, cancelled: false };
    tasks.push(task);
    return task as unknown as ReturnType<typeof setTimeout>;
  };
  const cancel = (handle: ReturnType<typeof setTimeout>) => {
    if (handle && typeof handle === 'object' && 'cancelled' in handle) (handle as unknown as FakeTask).cancelled = true;
  };
  Date.now = () => now;
  globalThis.setTimeout = ((cb: (...args: any[]) => void, delay?: number, ...args: any[]) => schedule(cb, delay ?? 0, args)) as typeof setTimeout;
  globalThis.clearTimeout = cancel as typeof clearTimeout;
  globalThis.setInterval = ((cb: (...args: any[]) => void, delay?: number, ...args: any[]) => schedule(cb, delay ?? 0, args, Math.max(1, Number(delay) || 1))) as typeof setInterval;
  globalThis.clearInterval = cancel as typeof clearInterval;

  const colors = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
  const players = colors.slice(0, config.playerCount).map((color, i) =>
    createPlayer(`p-${i + 1}`, `P${i + 1}`, color, 'BOT_HARD', config.piecesPerPlayer)
  );
  const engine = new GameEngine(config, players);
  engine.setSpeedMultiplier(3);
  engine.setFatalityMode('OFF');

  let steps = 0;
  let crashed: string | undefined;
  try {
    engine.getEvents().on(GameEventType.PLAYER_FINISHED, () => {
      if (engine.getState().phase !== TurnPhase.GAME_OVER) engine.continueAfterWinner();
    });
    engine.start();
    const maxSteps = 3_000_000;
    while (steps < maxSteps && engine.getState().phase !== TurnPhase.GAME_OVER) {
      steps++;
      let taskIndex = -1;
      let bestDue = Infinity;
      for (let i = 0; i < tasks.length; i++) {
        const t = tasks[i];
        if (!t.cancelled && t.due < bestDue) { bestDue = t.due; taskIndex = i; }
      }
      if (taskIndex < 0) break;
      const [task] = tasks.splice(taskIndex, 1);
      now = task.due;
      if (task.interval && !task.cancelled) {
        task.due = now + task.interval;
        tasks.push(task);
      }
      task.callback(...task.args);
    }
  } catch (err: any) {
    crashed = String(err?.stack || err).slice(0, 500);
  }

  const state = engine.getState();
  const result: SimResult = {
    ok: state.phase === TurnPhase.GAME_OVER && !crashed,
    elapsedMs: state.elapsedMs,
    turns: state.currentTurn,
    winnerIndex: state.players.findIndex((p) => p.id === state.winnerPlayerId),
    rankings: state.finishRankings.length,
    playerCount: config.playerCount,
    steps,
    error: crashed ?? (state.phase !== TurnPhase.GAME_OVER ? `STUCK phase=${state.phase} turn=${state.currentTurn}` : undefined),
  };
  engine.destroy();
  globalThis.setTimeout = original.setTimeout;
  globalThis.clearTimeout = original.clearTimeout;
  globalThis.setInterval = original.setInterval;
  globalThis.clearInterval = original.clearInterval;
  Date.now = original.now;
  return result;
}

const perMode = Number(process.argv[2] || 400);
const MODES: GameModeType[] = ['Classic', 'Quick', 'Blitz', 'Power', 'Tournament'];
let total = 0;
let failed = 0;
const all: Record<string, any> = {};

for (const mode of MODES) {
  const durations: number[] = [];
  const turns: number[] = [];
  let errors = 0;
  const errorSamples: string[] = [];
  for (let i = 0; i < perMode; i++) {
    const playerCount = (2 + (i % 3)) as 2 | 3 | 4;
    const config = getDefaultGameConfig(mode, playerCount);
    const r = simulate(config);
    total++;
    if (!r.ok) {
      failed++;
      errors++;
      if (errorSamples.length < 3) errorSamples.push(r.error ?? 'unknown');
      continue;
    }
    durations.push(r.elapsedMs);
    turns.push(r.turns);
  }
  durations.sort((a, b) => a - b);
  turns.sort((a, b) => a - b);
  const avg = (arr: number[]) => arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;
  const pct = (arr: number[], p: number) => arr.length ? arr[Math.floor(arr.length * p)] : 0;
  all[mode] = {
    games: perMode,
    ok: perMode - errors,
    failed: errors,
    avgMin: +(avg(durations) / 60000).toFixed(1),
    p95Min: +(pct(durations, 0.95) / 60000).toFixed(1),
    maxMin: +((durations[durations.length - 1] ?? 0) / 60000).toFixed(1),
    avgTurns: Math.round(avg(turns)),
    maxTurns: turns[turns.length - 1] ?? 0,
    errors: errorSamples,
  };
  console.log(`[${mode}] ${all[mode].ok}/${perMode} ok · avg ${all[mode].avgMin}min · p95 ${all[mode].p95Min}min · max ${all[mode].maxMin}min · avgTurns ${all[mode].avgTurns} · maxTurns ${all[mode].maxTurns} · errors ${errors}`);
  if (errorSamples.length) console.log('   errors:', errorSamples);
}

console.log(`\nTOTAL ${total} games · ${failed} failed`);
const out = { generatedAt: new Date().toISOString(), total, failed, perMode: all };
const fs = await import('node:fs');
fs.mkdirSync('qa-reports', { recursive: true });
fs.writeFileSync('qa-reports/soak-2000.json', JSON.stringify(out, null, 2));
console.log('report → qa-reports/soak-2000.json');
process.exit(failed > 0 ? 1 : 0);
