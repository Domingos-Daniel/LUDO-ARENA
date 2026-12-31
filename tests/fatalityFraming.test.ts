import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFatalityStageFraming } from '../src/game/fatality/FatalityFraming';

const BOARD_SIZE = 720;

const EDGE_AND_CORNER_CASES = [
  { name: 'top edge', x: 312, y: 24, attackerX: 312 },
  { name: 'left edge', x: 24, y: 408, attackerX: 24 },
  { name: 'right edge', x: 696, y: 312, attackerX: 648 },
  { name: 'bottom edge', x: 408, y: 696, attackerX: 408 },
  { name: 'top-left corner', x: 24, y: 24, attackerX: 24 },
  { name: 'top-right corner', x: 696, y: 24, attackerX: 648 },
  { name: 'bottom-left corner', x: 24, y: 696, attackerX: 72 },
  { name: 'bottom-right corner', x: 696, y: 696, attackerX: 648 },
];

for (const tc of EDGE_AND_CORNER_CASES) {
  test(`Fatality framing keeps fighters separated and inside board at ${tc.name} (mobile)`, () => {
    const f = computeFatalityStageFraming({
      impactX: tc.x,
      impactY: tc.y,
      attackerX: tc.attackerX,
      boardSize: BOARD_SIZE,
      viewportWidth: 344,
      viewportHeight: 344,
      baseCameraZoom: 344 / BOARD_SIZE,
      requestedZoomMultiplier: 2.5,
      isCompactViewport: true,
      reduced: false,
    });

    // Attacker and victim never collapse onto each other
    assert.equal(Math.abs(f.stageAttackerX - f.stageVictimX), f.stageSpread * 2);

    // Safe horizontal clearance for scaled fighter bodies + wings
    assert.ok(f.stageAttackerX >= 100 && f.stageAttackerX <= BOARD_SIZE - 100, `attackerX=${f.stageAttackerX}`);
    assert.ok(f.stageVictimX >= 100 && f.stageVictimX <= BOARD_SIZE - 100, `victimX=${f.stageVictimX}`);

    // Safe asymmetric vertical clearance (extra headroom for raised sprites/wings above feet)
    assert.ok(f.stageY >= 190 && f.stageY <= BOARD_SIZE - 100, `stageY=${f.stageY}`);

    // Camera viewport covers both fighters completely with headroom above feet
    const halfViewW = 344 / (2 * f.zoom);
    const halfViewH = 344 / (2 * f.zoom);
    const viewLeft = f.panX - halfViewW;
    const viewRight = f.panX + halfViewW;
    const viewTop = f.panY - halfViewH;
    const viewBottom = f.panY + halfViewH;

    assert.ok(viewLeft >= -0.01 && viewRight <= BOARD_SIZE + 0.01, `viewX=[${viewLeft}, ${viewRight}]`);
    assert.ok(viewTop >= -0.01 && viewBottom <= BOARD_SIZE + 0.01, `viewY=[${viewTop}, ${viewBottom}]`);

    const minFighterX = Math.min(f.stageAttackerX, f.stageVictimX) - 56;
    const maxFighterX = Math.max(f.stageAttackerX, f.stageVictimX) + 56;
    const headY = f.stageY - 135;
    const auraBottomY = f.stageY + 28;

    assert.ok(minFighterX >= viewLeft, `left clipped: ${minFighterX} < ${viewLeft}`);
    assert.ok(maxFighterX <= viewRight, `right clipped: ${maxFighterX} > ${viewRight}`);
    assert.ok(headY >= viewTop, `head clipped: ${headY} < ${viewTop}`);
    assert.ok(auraBottomY <= viewBottom, `bottom clipped: ${auraBottomY} > ${viewBottom}`);
  });
}

test('Center-board Fatality stays centered on impact point without needless horizontal shift', () => {
  const f = computeFatalityStageFraming({
    impactX: 360,
    impactY: 360,
    attackerX: 312,
    boardSize: BOARD_SIZE,
    viewportWidth: 344,
    viewportHeight: 344,
    baseCameraZoom: 344 / BOARD_SIZE,
    requestedZoomMultiplier: 2.45,
    isCompactViewport: true,
    reduced: false,
  });

  assert.equal(f.stageCenterX, 360);
  assert.equal(f.stageY, 360);
  assert.equal(f.panX, 360);
  assert.equal(f.panY, 360 - f.torsoLiftY);
  assert.equal(f.verticalLiftScale, 1);
  assert.equal(Math.abs(f.stageAttackerX - f.stageVictimX), f.stageSpread * 2);
});

test('Reduced-motion edge Fatality keeps zoom unscaled while still separating fighters safely', () => {
  const baseZoom = 344 / BOARD_SIZE;
  const f = computeFatalityStageFraming({
    impactX: 696,
    impactY: 24,
    attackerX: 696,
    boardSize: BOARD_SIZE,
    viewportWidth: 344,
    viewportHeight: 344,
    baseCameraZoom: baseZoom,
    requestedZoomMultiplier: 2.5,
    isCompactViewport: true,
    reduced: true,
  });

  assert.equal(f.zoom, baseZoom);
  assert.equal(Math.abs(f.stageAttackerX - f.stageVictimX), f.stageSpread * 2);
  assert.ok(f.stageY >= 135);
  assert.ok(f.stageVictimX <= BOARD_SIZE - 75);
});
