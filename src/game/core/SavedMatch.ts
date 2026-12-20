import type { GameConfig } from './GameConfig';
import type { DiceRollHistogram } from './GameState';
import { TurnPhase } from './GameState';
import type { Player } from '../players/Player';
import type { GuardianTerrainMarker } from '../modes/PowerTerrain';

export const SAVED_MATCH_SCHEMA_VERSION = 1;

export interface SavedMatchSnapshot {
  schemaVersion: number;
  savedAt: number;
  config: GameConfig;
  players: Player[];
  activePlayerIndex: number;
  currentTurn: number;
  phase: TurnPhase;
  lastDiceValue: number | null;
  consecutiveSixes: number;
  validPieceIds: string[];
  finishRankings: string[];
  turnTimeRemaining: number;
  elapsedMs: number;
  diceRolls: DiceRollHistogram;
  speedMultiplier: number;
  terrainRound: number;
  activeTerrainMarkers: GuardianTerrainMarker[];
  pendingTerrainRespawns: Array<{ marker: GuardianTerrainMarker; respawnRound: number }>;
}

export function isValidSavedMatchSnapshot(value: unknown): value is SavedMatchSnapshot {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<SavedMatchSnapshot>;
  if (s.schemaVersion !== SAVED_MATCH_SCHEMA_VERSION) return false;
  if (!s.config || typeof s.config !== 'object') return false;
  if (!Array.isArray(s.players) || s.players.length < 2) return false;
  if (typeof s.activePlayerIndex !== 'number' || s.activePlayerIndex < 0 || s.activePlayerIndex >= s.players.length) {
    return false;
  }
  if (typeof s.currentTurn !== 'number' || s.currentTurn < 1) return false;
  if (s.phase === TurnPhase.GAME_OVER) return false;
  if (!Array.isArray(s.diceRolls) || s.diceRolls.length !== 6) return false;
  return s.players.every(
    (p) =>
      p &&
      typeof p === 'object' &&
      typeof p.id === 'string' &&
      typeof p.color === 'string' &&
      Array.isArray(p.pieces) &&
      p.pieces.length > 0 &&
      p.stats &&
      typeof p.stats === 'object'
  );
}

export function formatMatchDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

export function computeDiceRollStats(diceRolls: DiceRollHistogram): {
  total: number;
  sixes: number;
  average: number;
  counts: DiceRollHistogram;
  maxCount: number;
} {
  const counts: DiceRollHistogram = [
    Math.max(0, Math.floor(diceRolls[0] || 0)),
    Math.max(0, Math.floor(diceRolls[1] || 0)),
    Math.max(0, Math.floor(diceRolls[2] || 0)),
    Math.max(0, Math.floor(diceRolls[3] || 0)),
    Math.max(0, Math.floor(diceRolls[4] || 0)),
    Math.max(0, Math.floor(diceRolls[5] || 0)),
  ];
  let total = 0;
  let weightedSum = 0;
  let maxCount = 0;
  for (let i = 0; i < 6; i++) {
    const c = counts[i];
    total += c;
    weightedSum += c * (i + 1);
    if (c > maxCount) maxCount = c;
  }
  return {
    total,
    sixes: counts[5],
    average: total > 0 ? Math.round((weightedSum / total) * 10) / 10 : 0,
    counts,
    maxCount: Math.max(1, maxCount),
  };
}
