export type PowerId =
  | 'IMPULSE'
  | 'WALL'
  | 'MIST_SHIELD'
  | 'SWAP'
  | 'YARD_MAGNET'
  | 'GUARDIAN_FURY';

export interface PowerSlot {
  id: PowerId;
  charges: number;
  maxCharges: number;
}

export interface PowerDefinition {
  id: PowerId;
  accentColor: string;
  accentHex: number;
  defaultSelected: boolean;
  /** Phase where the player may activate the power */
  usableBeforeRoll: boolean;
  usableDuringSelect: boolean;
  iconSvg: string;
}

export const DEFAULT_POWER_HAND: PowerId[] = ['IMPULSE', 'MIST_SHIELD', 'YARD_MAGNET'];

export const POWER_CATALOG: Record<PowerId, PowerDefinition> = {
  IMPULSE: {
    id: 'IMPULSE',
    accentColor: '#f59e0b',
    accentHex: 0xf59e0b,
    defaultSelected: true,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
    `,
  },
  WALL: {
    id: 'WALL',
    accentColor: '#d97706',
    accentHex: 0xd97706,
    defaultSelected: false,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2"/>
        <path d="M3 10h18M3 15h18M9 4v6M15 10v5M9 15v5"/>
      </svg>
    `,
  },
  MIST_SHIELD: {
    id: 'MIST_SHIELD',
    accentColor: '#38bdf8',
    accentHex: 0x38bdf8,
    defaultSelected: true,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    `,
  },
  SWAP: {
    id: 'SWAP',
    accentColor: '#a855f7',
    accentHex: 0xa855f7,
    defaultSelected: true,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="17 1 21 5 17 9"/>
        <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
        <polyline points="7 23 3 19 7 15"/>
        <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
      </svg>
    `,
  },
  YARD_MAGNET: {
    id: 'YARD_MAGNET',
    accentColor: '#22c55e',
    accentHex: 0x22c55e,
    defaultSelected: false,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/>
        <path d="m5 8 4 4"/>
        <path d="m12 15 4 4"/>
      </svg>
    `,
  },
  GUARDIAN_FURY: {
    id: 'GUARDIAN_FURY',
    accentColor: '#ef4444',
    accentHex: 0xef4444,
    defaultSelected: false,
    usableBeforeRoll: true,
    usableDuringSelect: true,
    iconSvg: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
      </svg>
    `,
  },
};

export const ALL_POWER_IDS: PowerId[] = [
  'IMPULSE',
  'WALL',
  'MIST_SHIELD',
  'SWAP',
  'YARD_MAGNET',
  'GUARDIAN_FURY',
];

export function normalizePowerHand(hand?: PowerId[] | null): PowerId[] {
  const unique: PowerId[] = [];
  if (Array.isArray(hand)) {
    for (const id of hand) {
      if (POWER_CATALOG[id] && !unique.includes(id)) {
        unique.push(id);
      }
      if (unique.length >= 3) break;
    }
  }
  for (const fallback of DEFAULT_POWER_HAND) {
    if (unique.length >= 3) break;
    if (!unique.includes(fallback)) {
      unique.push(fallback);
    }
  }
  return unique.slice(0, 3);
}

export function createInitialPowerSlots(hand?: PowerId[] | null): PowerSlot[] {
  return normalizePowerHand(hand).map((id) => ({
    id,
    charges: 1,
    maxCharges: 1,
  }));
}

export function createBotPowerHand(seedIndex: number): PowerId[] {
  const presets: PowerId[][] = [
    ['IMPULSE', 'MIST_SHIELD', 'YARD_MAGNET'],
    ['WALL', 'SWAP', 'IMPULSE'],
    ['MIST_SHIELD', 'SWAP', 'GUARDIAN_FURY'],
    ['IMPULSE', 'WALL', 'YARD_MAGNET'],
  ];
  return presets[Math.abs(seedIndex) % presets.length];
}
