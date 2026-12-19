import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameConfig, getDefaultGameConfig } from '../src/game/core/GameConfig';
import { GameEventType } from '../src/game/core/GameEvents';
import { TurnPhase } from '../src/game/core/GameState';
import { PlayerColor } from '../src/game/board/PieceState';
import { createPlayer } from '../src/game/players/Player';

type FakeTask = { id: number; due: number; callback: (...args: any[]) => void; args: any[]; interval?: number; cancelled: boolean };

function runToCompletion(config: GameConfig, pieceCount = config.piecesPerPlayer): { turns: number; ranking: string[] } {
  const original = {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  };
  let now = 0;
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
  globalThis.setTimeout = ((callback: (...args: any[]) => void, delay?: number, ...args: any[]) => schedule(callback, delay ?? 0, args)) as typeof setTimeout;
  globalThis.clearTimeout = cancel as typeof clearTimeout;
  globalThis.setInterval = ((callback: (...args: any[]) => void, delay?: number, ...args: any[]) => schedule(callback, delay ?? 0, args, Math.max(1, Number(delay) || 1))) as typeof setInterval;
  globalThis.clearInterval = cancel as typeof clearInterval;

  const colors = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
  const players = colors.slice(0, config.playerCount).map((color, i) =>
    createPlayer(`bot-${i + 1}`, `Bot ${i + 1}`, color, 'BOT_HARD', pieceCount)
  );
  const engine = new GameEngine(config, players);
  engine.setSpeedMultiplier(3);
  engine.setFatalityMode('OFF');
  let turns = 0;
  const maxTasks = 1_000_000;
  try {
    engine.getEvents().on(GameEventType.PLAYER_FINISHED, () => {
      if (engine.getState().phase !== TurnPhase.GAME_OVER) engine.continueAfterWinner();
    });
    engine.start();
    for (let count = 0; count < maxTasks && engine.getState().phase !== TurnPhase.GAME_OVER; count++) {
      tasks.sort((a, b) => a.due - b.due || a.id - b.id);
      const taskIndex = tasks.findIndex((task) => !task.cancelled);
      if (taskIndex < 0) throw new Error(`Modo ${config.mode}: nenhum evento ativo e a partida não terminou`);
      const [task] = tasks.splice(taskIndex, 1);
      now = task.due;
      if (task.interval && !task.cancelled) {
        task.due = now + task.interval;
        tasks.push(task);
      }
      task.callback(...task.args);
      turns = Math.max(turns, engine.getState().currentTurn);
    }
    const state = engine.getState();
    assert.equal(state.phase, TurnPhase.GAME_OVER, `${config.mode} deve chegar ao fim da partida`);
    assert.ok(state.finishRankings.length >= config.playerCount - 1, `${config.mode} deve classificar o vencedor e todos menos o último`);
    assert.equal(state.players.filter((player) => player.isWinner).length, state.finishRankings.length, `${config.mode} ranking deve corresponder aos jogadores que zeraram as peças`);
    return { turns, ranking: state.finishRankings };
  } finally {
    engine.destroy();
    globalThis.setTimeout = original.setTimeout;
    globalThis.clearTimeout = original.clearTimeout;
    globalThis.setInterval = original.setInterval;
    globalThis.clearInterval = original.clearInterval;
  }
}

test('all playable modes complete full games through the real game engine', () => {
  for (const mode of ['Classic', 'Quick', 'Blitz', 'Power', 'Tournament'] as const) {
    const config = getDefaultGameConfig(mode, 2);
    const completed = runToCompletion(config);
    assert.ok(completed.ranking.length >= 1, `${mode} has a champion`);
    assert.ok(completed.turns > 0, `${mode} played turns`);
    console.log(`${mode}: full game completed in ${completed.turns} turns`);
  }
});
