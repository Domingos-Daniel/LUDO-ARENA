/**
 * Single source of truth for 3D dice animation and GameEngine settle timing.
 * Keeps the visual tumble, impact SFX, and move unlock synchronized across
 * every speed multiplier (0.5x – 3x) with zero dead pauses or premature moves.
 */

export const BASE_DICE_ROLL_MS = 580;
export const DICE_IMPACT_RATIO = 0.74;

export function clampDiceSpeed(speedMultiplier: number): number {
  if (!Number.isFinite(speedMultiplier)) return 1;
  return Math.max(0.5, Math.min(3, speedMultiplier));
}

export function getDiceRollDurationMs(speedMultiplier: number = 1): number {
  const safe = clampDiceSpeed(speedMultiplier);
  return Math.max(220, Math.round(BASE_DICE_ROLL_MS / safe));
}

export function getInterTurnDelayMs(speedMultiplier: number = 1): number {
  return Math.max(120, Math.round(300 / clampDiceSpeed(speedMultiplier)));
}

export function getBotPreRollDelayMs(speedMultiplier: number = 1): number {
  return Math.max(150, Math.round(420 / clampDiceSpeed(speedMultiplier)));
}

export function getBotMoveDelayMs(speedMultiplier: number = 1): number {
  return Math.max(90, Math.round(210 / clampDiceSpeed(speedMultiplier)));
}

export function getHumanAutoMoveDelayMs(speedMultiplier: number = 1): number {
  return Math.max(80, Math.round(160 / clampDiceSpeed(speedMultiplier)));
}

export function getNoMovesDelayMs(speedMultiplier: number = 1): number {
  return Math.max(180, Math.round(440 / clampDiceSpeed(speedMultiplier)));
}

export function getExtraTurnDelayMs(speedMultiplier: number = 1): number {
  return Math.max(120, Math.round(240 / clampDiceSpeed(speedMultiplier)));
}

export function getPostMoveSettleMs(speedMultiplier: number = 1): number {
  return Math.max(80, Math.round(150 / clampDiceSpeed(speedMultiplier)));
}
