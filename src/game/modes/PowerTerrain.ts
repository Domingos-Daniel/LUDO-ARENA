import { PlayerColor } from '../board/PieceState';
import { COLOR_PATHS, SAFE_CELL_INDICES } from '../board/BoardPath';
import { PieceStyleId } from '../board/PieceCatalog';
import { normalizeGuardianId } from '../board/guardians.config';
import type { Player } from '../players/Player';

export type GuardianTerrainEffect = 'BOOST' | 'SHIELD' | 'WALL' | 'TRAP' | 'POISON' | 'PORTAL' | 'FATALITY' | 'KILL_TRAP';

export interface GuardianTerrainProfile {
  icon: string;
  accent: number;
  effect: GuardianTerrainEffect;
  trapSteps: number;
}

export interface GuardianTerrainMarker {
  id: string;
  cellIndex: number;
  ownerId: string;
  ownerColor: PlayerColor;
  ownerStyle: PieceStyleId;
  runeIndex: number;
}

const TERRAIN_PROFILES: Record<string, Omit<GuardianTerrainProfile, 'effect'> & { effects: GuardianTerrainEffect[] }> = {
  'chrono-scarab': { icon: '⏩', accent: 0xd6a84b, effects: ['BOOST', 'KILL_TRAP', 'SHIELD'], trapSteps: 2 },
  'void-leviathan': { icon: '🛡', accent: 0x38bdf8, effects: ['SHIELD', 'PORTAL', 'FATALITY'], trapSteps: 2 },
  'solar-phoenix': { icon: '🚀', accent: 0xfb923c, effects: ['BOOST', 'FATALITY', 'PORTAL'], trapSteps: 2 },
  'shadow-oni': { icon: '🧱', accent: 0xa78bfa, effects: ['WALL', 'TRAP', 'FATALITY'], trapSteps: 2 },
  'astral-golem': { icon: '🛡', accent: 0xc4b5fd, effects: ['SHIELD', 'KILL_TRAP', 'TRAP'], trapSteps: 2 },
  'venomous-wyrm': { icon: '☠', accent: 0x4ade80, effects: ['POISON', 'KILL_TRAP', 'FATALITY'], trapSteps: 2 },
};

/** Three Power runes per territory, away from start and star safe cells. */
const GUARDIAN_TERRAIN_OFFSETS = [4, 6, 10] as const;

export function getGuardianTerrainCells(color: PlayerColor): number[] {
  const startIndex = COLOR_PATHS[color].startIndex;
  return GUARDIAN_TERRAIN_OFFSETS.map((offset) => (startIndex + offset) % 52);
}

/** At most this many lethal (FATALITY) runes may be active on the arena at once. */
export const MAX_LETHAL_TERRAIN_MARKERS = 2;

export function isLethalTerrainMarker(marker: Pick<GuardianTerrainMarker, 'ownerStyle' | 'runeIndex'>): boolean {
  return getGuardianTerrainProfile(marker.ownerStyle, marker.runeIndex).effect === 'FATALITY';
}

export function createGuardianTerrainMarkers(players: Pick<Player, 'id' | 'color' | 'pieceStyle'>[]): GuardianTerrainMarker[] {
  const markers = players.flatMap((player) => getGuardianTerrainCells(player.color).map((cellIndex, runeIndex) => ({
    id: `${player.id}:rune:${runeIndex}`,
    cellIndex,
    ownerId: player.id,
    ownerColor: player.color,
    ownerStyle: player.pieceStyle,
    runeIndex,
  })));
  // Deterministic cap (seat order): never more than MAX_LETHAL_TERRAIN_MARKERS lethal runes.
  let lethal = 0;
  return markers.filter((marker) => {
    if (!isLethalTerrainMarker(marker)) return true;
    lethal += 1;
    return lethal <= MAX_LETHAL_TERRAIN_MARKERS;
  });
}

/** The first rune remains the primary one used by compact debug fixtures. */
export function getGuardianTerrainCell(color: PlayerColor): number {
  return getGuardianTerrainCells(color)[0];
}

export function getGuardianTerrainProfile(style: PieceStyleId | string, runeIndex = 0): GuardianTerrainProfile {
  const profile = TERRAIN_PROFILES[normalizeGuardianId(style)] || TERRAIN_PROFILES['solar-phoenix'];
  const index = ((Math.floor(runeIndex) % profile.effects.length) + profile.effects.length) % profile.effects.length;
  return {
    icon: profile.icon,
    accent: profile.accent,
    trapSteps: profile.trapSteps,
    effect: profile.effects[index],
  };
}

/** Portal destinations follow stable board order, so every match has consistent travel. */
export function getPortalDestinationCell(sourceCell: number, portalCells: number[]): number | null {
  const ordered = [...new Set(portalCells)].sort((a, b) => a - b);
  if (ordered.length < 2) return null;
  const sourceIndex = ordered.indexOf(sourceCell);
  return sourceIndex < 0 ? null : ordered[(sourceIndex + 1) % ordered.length];
}

/** A terrain boost grants up to two track cells without exceeding the final cell. */
export function getTerrainBoostSteps(progress: number): number {
  const current = Math.max(0, Math.min(50, Math.floor(progress)));
  return Math.max(0, Math.min(50, current + 2) - current);
}

export function isValidGuardianTerrainLayout(): boolean {
  const cells = Object.values(PlayerColor).flatMap(getGuardianTerrainCells);
  return cells.length === 12
    && new Set(cells).size === 12
    && cells.every((cell) => !SAFE_CELL_INDICES.includes(cell));
}
