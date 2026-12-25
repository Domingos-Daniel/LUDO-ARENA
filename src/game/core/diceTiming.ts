/**
 * Single source of truth for 3D dice animation and GameEngine settle timing.
 * Keeps the visual tumble, impact SFX, and move unlock synchronized across
 * every speed multiplier (0.5x – 3x) with zero dead pauses or premature moves.
 */

import { getStepHopDurationMs } from '../board/guardians.config';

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

export function getPieceSettleTweenMs(speedMultiplier: number = 1): number {
  return Math.max(95, Math.round(170 / clampDiceSpeed(speedMultiplier)));
}

export function getPortalTweenHalfDurationMs(speedMultiplier: number = 1): number {
  return Math.max(120, Math.round(240 / clampDiceSpeed(speedMultiplier)));
}

export function getPoisonWobbleStepMs(speedMultiplier: number = 1): number {
  return Math.max(58, Math.round(105 / clampDiceSpeed(speedMultiplier)));
}

/**
 * Extra dramatic beat between chained terrain rune triggers so combos read clearly
 * instead of blurring together in a single blink.
 */
export function getTerrainChainPauseMs(chainDepth: number, speedMultiplier: number = 1): number {
  if (chainDepth <= 0) return 0;
  const safe = clampDiceSpeed(speedMultiplier);
  return Math.max(95, Math.round((150 + Math.min(2, chainDepth) * 55) / safe));
}

/**
 * Speed-synchronized wait duration after resolving a terrain rune so step-by-step
 * BOOST/TRAP walks, PORTAL warps, POISON wobbles, and shield/kill FX always finish
 * with readable dramatic breathing room before chained terrain effects or turn handoff.
 */
export function getTerrainEffectDelayMs(
  effect: string,
  stepDelta: number,
  speedMultiplier: number = 1,
  movedByTerrain: boolean = false,
  blockedByShield: boolean = false,
  chainDepth: number = 0
): number {
  const safe = clampDiceSpeed(speedMultiplier);
  const chainBeat = getTerrainChainPauseMs(chainDepth, safe);
  if (!blockedByShield && effect === 'PORTAL' && movedByTerrain) {
    return 2 * getPortalTweenHalfDurationMs(safe) + Math.max(110, Math.round(240 / safe)) + chainBeat;
  }
  const absSteps = Math.abs(Math.round(stepDelta));
  if (absSteps > 0) {
    return (
      Math.max(140, Math.round(260 / safe)) +
      absSteps * getStepHopDurationMs(false, safe) +
      getPostMoveSettleMs(safe) +
      chainBeat
    );
  }
  if (!blockedByShield && effect === 'POISON') {
    return 4 * getPoisonWobbleStepMs(safe) + Math.max(110, Math.round(220 / safe)) + chainBeat;
  }
  if (
    blockedByShield ||
    effect === 'SHIELD' ||
    effect === 'WALL' ||
    effect === 'KILL_TRAP' ||
    effect === 'FATALITY'
  ) {
    return Math.max(180, Math.round(360 / safe)) + chainBeat;
  }
  return Math.max(120, Math.round(240 / safe)) + chainBeat;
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
