import type { Player } from '../players/Player';

export type KillMilestoneTier = 'HUNTER' | 'RAMPAGE' | 'APEX';

export interface KillMilestoneReward {
  threshold: number;
  tier: KillMilestoneTier;
  extraRollsAwarded: number;
  diceChargesAwarded: number;
  refillDiceCharges: boolean;
}

export const MAX_GUARDIAN_DICE_CHARGES = 3;
export const REVENGE_DICE_CHARGE_BONUS = 1;

function getTierForThreshold(threshold: number): KillMilestoneReward | null {
  if (threshold === 3) {
    return {
      threshold,
      tier: 'HUNTER',
      extraRollsAwarded: 0,
      diceChargesAwarded: 1,
      refillDiceCharges: false,
    };
  }
  if (threshold === 6) {
    return {
      threshold,
      tier: 'RAMPAGE',
      extraRollsAwarded: 1,
      diceChargesAwarded: 1,
      refillDiceCharges: false,
    };
  }
  if (threshold === 10) {
    return {
      threshold,
      tier: 'APEX',
      extraRollsAwarded: 2,
      diceChargesAwarded: MAX_GUARDIAN_DICE_CHARGES,
      refillDiceCharges: true,
    };
  }
  if (threshold > 10 && (threshold - 10) % 4 === 0) {
    return {
      threshold,
      tier: 'APEX',
      extraRollsAwarded: 2,
      diceChargesAwarded: 1,
      refillDiceCharges: false,
    };
  }
  return null;
}

/**
 * Evaluates all kill milestones crossed when advancing from prevKills to nextKills.
 * Milestones trigger at 3, 6, 10, and every +4 kills beyond 10 (14, 18, ...).
 */
export function evaluateKillMilestones(
  prevKills: number,
  nextKills: number
): KillMilestoneReward[] {
  const safePrev = Math.max(0, Math.floor(prevKills));
  const safeNext = Math.max(safePrev, Math.floor(nextKills));
  const unlocked: KillMilestoneReward[] = [];

  for (let k = safePrev + 1; k <= safeNext; k++) {
    const reward = getTierForThreshold(k);
    if (reward) unlocked.push(reward);
  }
  return unlocked;
}

export interface CombatRewardSummary {
  unlockedMilestones: KillMilestoneReward[];
  highestMilestone: KillMilestoneReward | null;
  extraRollsAdded: number;
  diceChargesAdded: number;
}

export function applyKillAndRevengeRewards(
  player: Player,
  prevKills: number,
  nextKills: number,
  isRevengeKill: boolean
): CombatRewardSummary {
  const unlockedMilestones = evaluateKillMilestones(prevKills, nextKills);
  let extraRollsAdded = 0;
  let diceChargesAdded = 0;
  let shouldRefill = false;

  for (const milestone of unlockedMilestones) {
    extraRollsAdded += milestone.extraRollsAwarded;
    if (milestone.refillDiceCharges) {
      shouldRefill = true;
    } else {
      diceChargesAdded += milestone.diceChargesAwarded;
    }
  }

  if (isRevengeKill) {
    diceChargesAdded += REVENGE_DICE_CHARGE_BONUS;
  }

  if (extraRollsAdded > 0) {
    player.pendingExtraRolls = Math.max(0, player.pendingExtraRolls || 0) + extraRollsAdded;
  }

  const prevCharges = Math.max(0, player.guardianDiceCharges || 0);
  if (shouldRefill) {
    const nextCharges = Math.max(prevCharges, MAX_GUARDIAN_DICE_CHARGES);
    diceChargesAdded = Math.max(0, nextCharges - prevCharges);
    player.guardianDiceCharges = nextCharges;
  } else if (diceChargesAdded > 0) {
    const nextCharges = Math.min(Math.max(MAX_GUARDIAN_DICE_CHARGES, prevCharges), prevCharges + diceChargesAdded);
    diceChargesAdded = Math.max(0, nextCharges - prevCharges);
    player.guardianDiceCharges = nextCharges;
  }

  const highestMilestone =
    unlockedMilestones.length > 0 ? unlockedMilestones[unlockedMilestones.length - 1] : null;

  return {
    unlockedMilestones,
    highestMilestone,
    extraRollsAdded,
    diceChargesAdded,
  };
}
