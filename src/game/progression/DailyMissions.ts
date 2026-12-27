export type DailyMissionId = 'CAPTURE_2' | 'WIN_1' | 'FATALITY_1';
export type RewardType = 'XP' | 'GUARDIAN_CHARGES';

export interface DailyMission {
  id: DailyMissionId;
  titleKey: string;
  current: number;
  target: number;
  rewardType: RewardType;
  rewardAmount: number;
  claimed: boolean;
  expiresAt: number;
}

export interface DailyMissionsState {
  version: number;
  missions: DailyMission[];
  lastResetAt: number;
  totalClaimedToday: number;
}

export const DAILY_MISSIONS_SCHEMA_VERSION = 1;

export function createDefaultDailyMissionsState(): DailyMissionsState {
  const now = Date.now();
  const tomorrowMidnight = new Date();
  tomorrowMidnight.setHours(24, 0, 0, 0);
  const expiresAt = tomorrowMidnight.getTime();

  return {
    version: DAILY_MISSIONS_SCHEMA_VERSION,
    missions: [
      {
        id: 'CAPTURE_2',
        titleKey: 'missionCapture2',
        current: 0,
        target: 2,
        rewardType: 'XP',
        rewardAmount: 50,
        claimed: false,
        expiresAt,
      },
      {
        id: 'WIN_1',
        titleKey: 'missionWin1',
        current: 0,
        target: 1,
        rewardType: 'XP',
        rewardAmount: 100,
        claimed: false,
        expiresAt,
      },
      {
        id: 'FATALITY_1',
        titleKey: 'missionFatality1',
        current: 0,
        target: 1,
        rewardType: 'XP',
        rewardAmount: 75,
        claimed: false,
        expiresAt,
      },
    ],
    lastResetAt: now,
    totalClaimedToday: 0,
  };
}

export function normalizeDailyMissionsState(raw: unknown): DailyMissionsState {
  const base = createDefaultDailyMissionsState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<DailyMissionsState>;

  const now = Date.now();
  const lastResetTime = typeof obj.lastResetAt === 'number' ? obj.lastResetAt : now;
  const rawMissions = Array.isArray(obj.missions) ? obj.missions : [];
  const minExpiresAt = rawMissions.reduce<number | null>((min, m: any) => {
    const exp = typeof m?.expiresAt === 'number' && Number.isFinite(m.expiresAt) ? m.expiresAt : null;
    if (exp === null) return min;
    return min === null ? exp : Math.min(min, exp);
  }, null);
  const shouldReset =
    now - lastResetTime > 86400000 || (minExpiresAt !== null && now >= minExpiresAt);

  if (shouldReset) {
    return createDefaultDailyMissionsState();
  }

  const missions = rawMissions.length > 0
    ? rawMissions.map((m: any) => ({
        ...m,
        // Older saves used guardian charges; every daily reward is now XP.
        rewardType: 'XP',
        rewardAmount: m.id === 'FATALITY_1' && m.rewardType !== 'XP' ? 75 : Number(m.rewardAmount) || 50,
        current: Math.max(0, Math.min((m.target || 1) as number, Number(m.current) || 0)),
        claimed: Boolean(m.claimed),
      }))
    : base.missions;

  return {
    version: DAILY_MISSIONS_SCHEMA_VERSION,
    missions,
    lastResetAt: lastResetTime,
    totalClaimedToday: Math.max(0, Number(obj.totalClaimedToday) || 0),
  };
}

export function evaluateDailyMissions(state: DailyMissionsState): DailyMission[] {
  return state.missions.map((m) => ({
    ...m,
    claimed: m.claimed || m.current >= m.target,
  }));
}

export function incrementMissionProgress(
  state: DailyMissionsState,
  missionId: DailyMissionId,
  amount: number = 1
): DailyMissionsState {
  const missions = state.missions.map((m) =>
    m.id === missionId && !m.claimed ? { ...m, current: Math.min(m.target, m.current + amount) } : m
  );
  return { ...state, missions };
}

export function claimMissionReward(
  state: DailyMissionsState,
  missionId: DailyMissionId
): { nextState: DailyMissionsState; reward: { type: RewardType; amount: number } | null } {
  const mission = state.missions.find((m) => m.id === missionId);
  if (!mission || mission.claimed || mission.current < mission.target) {
    return { nextState: state, reward: null };
  }

  const missions = state.missions.map((m) => (m.id === missionId ? { ...m, claimed: true } : m));
  return {
    nextState: {
      ...state,
      missions,
      totalClaimedToday: state.totalClaimedToday + mission.rewardAmount,
    },
    reward: { type: mission.rewardType, amount: mission.rewardAmount },
  };
}
