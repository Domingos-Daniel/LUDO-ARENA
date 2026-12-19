import { PlayerColor } from '../board/PieceState';
import { COLOR_PATHS, SAFE_CELL_INDICES } from '../board/BoardPath';
import { PieceStyleId } from '../board/PieceCatalog';
import { normalizeGuardianId } from '../board/guardians.config';

export type GuardianTerrainBlessing = 'BOOST' | 'SHIELD' | 'WALL';

export interface GuardianTerrainProfile {
  icon: string;
  accent: number;
  blessing: GuardianTerrainBlessing;
  trapSteps: number;
}

const TERRAIN_PROFILES: Record<string, GuardianTerrainProfile> = {
  'chrono-scarab': { icon: '⏩', accent: 0xd6a84b, blessing: 'BOOST', trapSteps: 2 },
  'void-leviathan': { icon: '🛡', accent: 0x38bdf8, blessing: 'SHIELD', trapSteps: 3 },
  'solar-phoenix': { icon: '🚀', accent: 0xfb923c, blessing: 'BOOST', trapSteps: 2 },
  'shadow-oni': { icon: '🧱', accent: 0xa78bfa, blessing: 'WALL', trapSteps: 1 },
  'astral-golem': { icon: '🛡', accent: 0xc4b5fd, blessing: 'SHIELD', trapSteps: 2 },
  'venomous-wyrm': { icon: '☠', accent: 0x4ade80, blessing: 'WALL', trapSteps: 2 },
};

/** One Power landmark per territory, four steps after its safe start square. */
export function getGuardianTerrainCell(color: PlayerColor): number {
  return (COLOR_PATHS[color].startIndex + 4) % 52;
}

export function getGuardianTerrainProfile(style: PieceStyleId | string): GuardianTerrainProfile {
  return TERRAIN_PROFILES[normalizeGuardianId(style)]
    || TERRAIN_PROFILES['solar-phoenix'];
}

export function isValidGuardianTerrainLayout(): boolean {
  const cells = Object.values(PlayerColor).map(getGuardianTerrainCell);
  return new Set(cells).size === 4 && cells.every((cell) => !SAFE_CELL_INDICES.includes(cell));
}
