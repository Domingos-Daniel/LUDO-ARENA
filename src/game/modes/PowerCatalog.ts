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
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M13.5 2L4.5 13.5h6.2L9.4 22l10.1-12h-6.3L13.5 2Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M12.2 6.4 8.2 12h4.2l-.7 5.2 4.3-5.6h-3.9l.1-5.2Z" fill="#fffbeb" fill-opacity="0.9"/>
        <path d="M3.5 7.5h3.2M2.5 10.5h2.2" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/>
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
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 6.5V4h3.5v2.5h3V4h3v2.5h3V4H20v15.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5V6.5Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/>
        <path d="M4 11.5h16M4 16h16M9.5 11.5V16M14.5 11.5V16M12 6.5v5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M10.2 21v-3a1.8 1.8 0 0 1 3.6 0v3" fill="#fef3c7" fill-opacity="0.85"/>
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
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2.5 19.5 5.6v6.1c0 5-3.3 8.4-7.5 10.3-4.2-1.9-7.5-5.3-7.5-10.3V5.6L12 2.5Z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M12 5.4 16.8 7.4v4.1c0 3.4-2.1 5.9-4.8 7.3-2.7-1.4-4.8-3.9-4.8-7.3V7.4L12 5.4Z" fill="currentColor" fill-opacity="0.22" stroke="#e0f2fe" stroke-width="1.25" stroke-linejoin="round"/>
        <path d="M9.4 12.1 11.2 14l3.6-4" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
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
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/>
        <path d="M6.2 9.2h11.3m0 0-3-3m3 3-3 3" stroke="#f3e8ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M17.8 14.8H6.5m0 0 3-3m-3 3 3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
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
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 14.5v-4.2a6 6 0 1 1 12 0v4.2" fill="currentColor" fill-opacity="0.18"/>
        <path d="M6 15.5V10a6 6 0 0 1 12 0v5.5h-3.4V10a2.6 2.6 0 0 0-5.2 0v5.5H6Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/>
        <path d="M6 15.5h3.4v2.8H6v-2.8Zm8.6 0H18v2.8h-3.4v-2.8Z" fill="#dcfce7" stroke="#dcfce7" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M12 19.2v2.4m-2.8-1 1-1.3m4.6 1.3-1-1.3" stroke="#bbf7d0" stroke-width="1.6" stroke-linecap="round"/>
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
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12.2 2.4c1.3 2.8 3.6 4.4 5 6.8 1.2 2.1 1.4 4.7.3 7.1A6.8 6.8 0 0 1 5.2 15c0-2.5 1.3-4.6 2.7-6.1.2 1.4.9 2.3 1.9 2.6-.3-2.5.4-5.7 2.4-9.1Z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/>
        <path d="M12 11.4c1.4 1.5 2.4 3 2.4 4.6a2.6 2.6 0 1 1-5.2 0c0-1.2.6-2.3 1.5-3.2.2.8.6 1.2 1.1 1.3.1-.9.1-1.8.2-2.7Z" fill="#fef08a" fill-opacity="0.95"/>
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
    ['IMPULSE', 'MIST_SHIELD', 'SWAP'],
    ['WALL', 'MIST_SHIELD', 'SWAP'],
    ['GUARDIAN_FURY', 'MIST_SHIELD', 'SWAP'],
    ['YARD_MAGNET', 'MIST_SHIELD', 'SWAP'],
  ];
  return presets[Math.abs(seedIndex) % presets.length];
}
