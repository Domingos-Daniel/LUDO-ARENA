import { GuardianId, getGuardianConfig, normalizeGuardianId } from './guardians.config';

export interface GuardianHomePalette {
  guardianId: GuardianId;
  /** Primary rich tone as CSS hex (e.g. home tiles, HUD badge bg) */
  primary: string;
  /** Luminous accent as CSS hex (e.g. active borders, glow, tray tint) */
  accent: string;
  /** Deep shadow base as CSS hex */
  deep: string;
  /** Soft inner highlight as CSS hex */
  light: string;
  /** Numeric colors for Phaser Graphics */
  primaryHex: number;
  innerHex: number;
  accentHex: number;
  lightHex: number;
  darkHex: number;
  triangleHex: number;
  triangleLightHex: number;
  borderHex: number;
}

export function hexToNumber(hex: string): number {
  const clean = hex.replace('#', '').trim();
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 0x1d4ed8;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string): [number, number, number] {
  const n = hexToNumber(hex);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixHex(a: string, b: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const t = Math.max(0, Math.min(1, ratio));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/**
 * Curated dark-obsidian + royal-enamel variants anchored to each Guardian's authentic palette.
 * Keeps home paths, courtyards, center alcoves, HUD cards, and dice tray tightly harmonious
 * while preserving strong contrast on both mobile and desktop screens.
 */
const GUARDIAN_HOME_VARIANTS: Record<GuardianId, { primary: string; secondary: string; glow: string }> = {
  'chrono-scarab': {
    primary: '#b8831f',
    secondary: '#2563eb',
    glow: '#fde047',
  },
  'void-leviathan': {
    primary: '#0d9488',
    secondary: '#0284c7',
    glow: '#7dd3fc',
  },
  'solar-phoenix': {
    primary: '#c2410c',
    secondary: '#d97706',
    glow: '#fb923c',
  },
  'shadow-oni': {
    primary: '#7c3aed',
    secondary: '#16a34a',
    glow: '#e9d5ff',
  },
  'astral-golem': {
    primary: '#9333ea',
    secondary: '#64748b',
    glow: '#f3e8ff',
  },
  'venomous-wyrm': {
    primary: '#4d7c0f',
    secondary: '#15803d',
    glow: '#a3e635',
  },
};

export function getGuardianHomePalette(styleOrGuardian?: string | null): GuardianHomePalette {
  const gid = normalizeGuardianId(styleOrGuardian);
  const variant = GUARDIAN_HOME_VARIANTS[gid];
  const cfg = getGuardianConfig(gid);

  const primary = variant?.primary || cfg.corPrimaria;
  const accent = variant?.glow || cfg.corVfx || cfg.corPrimaria;
  const deep = mixHex(primary, '#070b14', 0.62);
  const inner = mixHex(primary, accent, 0.24);
  const light = mixHex(accent, '#fff7e6', 0.45);
  const triangle = mixHex(primary, '#090d18', 0.36);
  const triangleLight = mixHex(primary, accent, 0.16);
  const border = mixHex(primary, accent, 0.48);

  return {
    guardianId: gid,
    primary,
    accent,
    deep,
    light,
    primaryHex: hexToNumber(primary),
    innerHex: hexToNumber(inner),
    accentHex: hexToNumber(accent),
    lightHex: hexToNumber(light),
    darkHex: hexToNumber(deep),
    triangleHex: hexToNumber(triangle),
    triangleLightHex: hexToNumber(triangleLight),
    borderHex: hexToNumber(border),
  };
}
