export interface FatalityFramingInput {
  impactX: number;
  impactY: number;
  attackerX?: number;
  boardSize: number;
  viewportWidth: number;
  viewportHeight: number;
  baseCameraZoom: number;
  requestedZoomMultiplier: number;
  isCompactViewport: boolean;
  reduced: boolean;
}

export interface FatalityFramingResult {
  offsetDir: 1 | -1;
  stageSpread: number;
  stageCenterX: number;
  stageAttackerX: number;
  stageVictimX: number;
  stageY: number;
  zoom: number;
  panX: number;
  panY: number;
  torsoLiftY: number;
  verticalLiftScale: number;
}

function clampAxis(value: number, min: number, max: number): number {
  if (min >= max) return (min + max) * 0.5;
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes safe, centered, non-overlapping staging and camera framing for a
 * Fatality showdown on any board coordinate — including the 4 outer edges and
 * corners where raw coordinates would otherwise clip fighters or collapse them
 * onto each other.
 */
export function computeFatalityStageFraming(input: FatalityFramingInput): FatalityFramingResult {
  const boardSize = Math.max(240, input.boardSize);
  const { impactX, impactY, attackerX, isCompactViewport, reduced } = input;
  const baseZoom = Math.max(0.25, input.baseCameraZoom || 1);

  const offsetDir: 1 | -1 = attackerX !== undefined && attackerX <= impactX ? -1 : 1;
  const stageSpread = reduced ? 34 : isCompactViewport ? 40 : 42;

  // Keep enough horizontal clearance for both scaled fighters + lateral wings/weapons.
  const sideMargin = reduced ? Math.min(116, boardSize * 0.22) : Math.min(152, boardSize * 0.24);
  // Asymmetric vertical margins because sprite origin sits near the feet (0.5, 0.93):
  // fighters rise ~120-140px above stageY and extend ~30px below it (shadow/aura).
  const topMargin = reduced ? Math.min(140, boardSize * 0.24) : Math.min(196, boardSize * 0.3);
  const bottomMargin = reduced ? Math.min(72, boardSize * 0.14) : Math.min(110, boardSize * 0.18);

  // Clamp the pair midpoint so attacker and victim NEVER collapse toward each other at walls.
  const stageCenterX = clampAxis(impactX, sideMargin, boardSize - sideMargin);
  const stageAttackerX = stageCenterX + offsetDir * stageSpread;
  const stageVictimX = stageCenterX - offsetDir * stageSpread;
  const stageY = clampAxis(impactY, topMargin, boardSize - bottomMargin);

  // Slight edge-aware zoom cap so both fighters, elemental VFX, and victim launch stay in frame.
  const normDistX = Math.abs(impactX - boardSize * 0.5) / (boardSize * 0.5);
  const normDistY = Math.abs(impactY - boardSize * 0.5) / (boardSize * 0.5);
  const edgeFactor = Math.max(0, Math.min(1, Math.max(normDistX, normDistY)));

  const baseMaxZoomMult = isCompactViewport ? 1.98 : 2.15;
  const edgePullback = isCompactViewport ? 0.12 : 0.14;
  const zoomMult = reduced
    ? 1
    : Math.max(1.25, Math.min(input.requestedZoomMultiplier || baseMaxZoomMult, baseMaxZoomMult - edgeFactor * edgePullback));
  const zoom = baseZoom * zoomMult;

  const halfViewW = Math.min(boardSize * 0.5, input.viewportWidth / (2 * Math.max(0.25, zoom)));
  const halfViewH = Math.min(boardSize * 0.5, input.viewportHeight / (2 * Math.max(0.25, zoom)));

  // Aim the camera at the visual torso center above the feet rather than the floor tile.
  const torsoLiftY = reduced ? 40 : 60;
  const panX = clampAxis(stageCenterX, halfViewW, boardSize - halfViewW);
  const panY = clampAxis(stageY - torsoLiftY, halfViewH, boardSize - halfViewH);

  // Trim extreme airborne jump/hover arcs slightly when staged near the top border so heads never crop.
  const verticalLiftScale = reduced ? 0.7 : Math.min(1, Math.max(0.48, (stageY - 110) / 145));

  return {
    offsetDir,
    stageSpread,
    stageCenterX,
    stageAttackerX,
    stageVictimX,
    stageY,
    zoom,
    panX,
    panY,
    torsoLiftY,
    verticalLiftScale,
  };
}
