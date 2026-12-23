/**
 * Single source of truth for 3D dice animation and GameEngine settle timing.
 * Keeps the visual tumble, impact SFX, and move unlock synchronized across
 * every speed multiplier (0.5x – 3x) with zero dead pauses or premature moves.
 */

export const BASE_DICE_ROLL_MS = 510;
export const DICE_IMPACT_RATIO = 0.72;

export function clampDiceSpeed(speedMultiplier: number): number {
  if (!Number.isFinite(speedMultiplier)) return 1;
  return Math.max(0.5, Math.min(3, speedMultiplier));
}

export function getDiceRollDurationMs(speedMultiplier: number = 1): number {
  const safe = clampDiceSpeed(speedMultiplier);
  return Math.max(220, Math.round(BASE_DICE_ROLL_MS / safe));
}

export function getInterTurnDelayMs(speedMultiplier: number = 1): number {
  return Math.max(85, Math.round(165 / clampDiceSpeed(speedMultiplier)));
}

export function getBotPreRollDelayMs(speedMultiplier: number = 1): number {
  return Math.max(95, Math.round(220 / clampDiceSpeed(speedMultiplier)));
}

export function getBotMoveDelayMs(speedMultiplier: number = 1): number {
  return Math.max(65, Math.round(125 / clampDiceSpeed(speedMultiplier)));
}

export function getHumanAutoMoveDelayMs(speedMultiplier: number = 1): number {
  return Math.max(110, Math.round(150 / clampDiceSpeed(speedMultiplier)));
}

export function getNoMovesDelayMs(speedMultiplier: number = 1): number {
  return Math.max(120, Math.round(225 / clampDiceSpeed(speedMultiplier)));
}

export function getExtraTurnDelayMs(speedMultiplier: number = 1): number {
  return Math.max(90, Math.round(145 / clampDiceSpeed(speedMultiplier)));
}

export function getPostMoveSettleMs(speedMultiplier: number = 1): number {
  return Math.max(55, Math.round(90 / clampDiceSpeed(speedMultiplier)));
}

/**
 * Reaction window when a human player rolls a single-option move while holding
 * Guardian Dice charges, so they can tap +1 / -1 / Reroll before auto-move.
 */
export function getGuardianDiceWindowMs(speedMultiplier: number = 1): number {
  return Math.max(950, Math.round(2800 / clampDiceSpeed(speedMultiplier)));
}

/**
 * Rescue window when a human player rolls no legal moves (e.g. 1–5 in base)
 * while holding Guardian Dice charges, allowing them to save the turn or pass.
 */
export function getGuardianDiceRescueWindowMs(speedMultiplier: number = 1): number {
  return Math.max(1200, Math.round(4200 / clampDiceSpeed(speedMultiplier)));
}
