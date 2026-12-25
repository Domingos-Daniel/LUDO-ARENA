/**
 * A/B Testing Framework — Measure retention impact
 * Tracks: Daily Missions engagement, XP/Level adoption, Collection unlocks
 */

export type ExperimentVariant = 'control' | 'treatment_xp' | 'treatment_missions' | 'treatment_full';

export interface ExperimentSession {
  variantId: string;
  variant: ExperimentVariant;
  startedAt: number;
  events: ExperimentEvent[];
  metadata: Record<string, any>;
}

export interface ExperimentEvent {
  type: 'level_up' | 'mission_completed' | 'collection_unlock' | 'daily_check_in' | 'retention_1d' | 'retention_7d';
  timestamp: number;
  value?: number;
  metadata?: Record<string, any>;
}

export const EXPERIMENT_VARIANTS: ExperimentVariant[] = [
  'control',           // Sem XP/Missions
  'treatment_xp',      // XP + Levels only
  'treatment_missions', // Daily Missions only
  'treatment_full',    // XP + Missions + Collection
];

export function createExperimentSession(variant: ExperimentVariant = 'control'): ExperimentSession {
  return {
    variantId: `${variant}_${Date.now()}`,
    variant,
    startedAt: Date.now(),
    events: [],
    metadata: {
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  };
}

export function recordExperimentEvent(
  session: ExperimentSession,
  event: Omit<ExperimentEvent, 'timestamp'>
): ExperimentSession {
  return {
    ...session,
    events: [
      ...session.events,
      {
        ...event,
        timestamp: Date.now(),
      },
    ],
  };
}

export function getExperimentMetrics(session: ExperimentSession) {
  const levelUps = session.events.filter((e) => e.type === 'level_up').length;
  const missionsCompleted = session.events.filter((e) => e.type === 'mission_completed').length;
  const unlocks = session.events.filter((e) => e.type === 'collection_unlock').length;
  const checkIns = session.events.filter((e) => e.type === 'daily_check_in').length;
  const totalXp = session.events
    .filter((e) => e.type === 'level_up')
    .reduce((sum, e) => sum + (e.value || 0), 0);

  return {
    variant: session.variant,
    sessionDurationMs: Date.now() - session.startedAt,
    levelUps,
    missionsCompleted,
    unlocks,
    dailyCheckIns: checkIns,
    totalXpAwarded: totalXp,
    engagement: (levelUps * 10 + missionsCompleted * 5 + unlocks * 3) / (Date.now() - session.startedAt),
  };
}
