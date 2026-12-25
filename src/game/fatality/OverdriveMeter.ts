export type OverdriveAction =
  | 'ROLL'
  | 'ROLL_SIX'
  | 'MOVE_STEP'
  | 'FINISH_PIECE'
  | 'CAPTURE'
  | 'FATALITY_UNLEASHED'
  | 'RUNE_TRIGGERED';

export const OVERDRIVE_DELTAS: Record<OverdriveAction, number> = {
  ROLL: 9,
  ROLL_SIX: 16,
  MOVE_STEP: 2,
  FINISH_PIECE: 22,
  CAPTURE: 34,
  FATALITY_UNLEASHED: -100,
  RUNE_TRIGGERED: 12,
};

/**
 * Computes clamped [0..100] Overdrive / Fatality meter value for a player action.
 */
export function applyOverdriveGain(
  currentValue: number,
  action: OverdriveAction,
  amount: number = 1
): number {
  const safeCurrent = Number.isFinite(currentValue) ? Math.max(0, Math.min(100, currentValue)) : 0;
  if (action === 'FATALITY_UNLEASHED') {
    return 0;
  }
  const delta = OVERDRIVE_DELTAS[action] * Math.max(1, amount);
  return Math.round(Math.max(0, Math.min(100, safeCurrent + delta)));
}

/**
 * Helper to determine if a player's Fatality / Overdrive meter is charged enough for visual peak state.
 */
export function isOverdriveCharged(value: number): boolean {
  return value >= 80;
}
