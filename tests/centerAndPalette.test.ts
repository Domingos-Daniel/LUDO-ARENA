import test from 'node:test';
import assert from 'node:assert/strict';
import { BoardModel } from '../src/game/board/BoardModel';
import { PlayerColor } from '../src/game/board/PieceState';
import { GUARDIAN_IDS } from '../src/game/board/guardians.config';
import { getGuardianHomePalette } from '../src/game/board/guardianHomePalette';
import { GameEngine } from '../src/game/core/GameEngine';

test('getGuardianHomePalette derives valid high-contrast home variants for all 6 guardians', () => {
  const primaries = new Set<string>();
  for (const gid of GUARDIAN_IDS) {
    const pal = getGuardianHomePalette(gid);
    assert.equal(pal.guardianId, gid);
    assert.match(pal.primary, /^#[0-9a-f]{6}$/i);
    assert.match(pal.accent, /^#[0-9a-f]{6}$/i);
    assert.match(pal.deep, /^#[0-9a-f]{6}$/i);
    assert.match(pal.light, /^#[0-9a-f]{6}$/i);
    assert.ok(pal.primaryHex >= 0 && pal.primaryHex <= 0xffffff);
    assert.ok(pal.accentHex >= 0 && pal.accentHex <= 0xffffff);
    primaries.add(pal.primary);
  }
  assert.equal(primaries.size, 6, 'each guardian should have a distinct primary home variant');
});

test('GameEngine defaults the HUMAN player to Bottom-Left (BLUE) with 4 distinct guardians', () => {
  const engine = new GameEngine();
  const players = engine.getState().players;
  assert.equal(players.length, 4);
  const human = players.find((p) => p.type === 'HUMAN');
  assert.ok(human, 'must include a human player');
  assert.equal(human.color, PlayerColor.BLUE, 'default human seat must be Bottom-Left (BLUE)');
  const styles = new Set(players.map((p) => p.pieceStyle));
  assert.equal(styles.size, 4, 'default 4 players should have 4 unique guardians');
});

test('BoardModel.calculateCenterOffset keeps 1-4 finished pieces inside each alcove and clear of the central crown dais', () => {
  const model = new BoardModel(720);
  const colors = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
  const crownClearRadius = 31; // crown dais radius 29px + margin
  const maxAlcoveHalf = 66; // inside 72px half-sanctuary

  for (const color of colors) {
    for (let total = 1; total <= 4; total++) {
      const slots = Array.from({ length: total }, (_, idx) => model.calculateCenterOffset(color, idx, total));
      for (const s of slots) {
        const dist = Math.hypot(s.x, s.y);
        assert.ok(dist >= crownClearRadius, `${color} total=${total} too close to crown dais (${dist.toFixed(1)})`);
        assert.ok(Math.abs(s.x) <= maxAlcoveHalf && Math.abs(s.y) <= maxAlcoveHalf, `${color} total=${total} outside 3x3 sanctuary`);
        assert.ok(s.scale >= 0.48 && s.scale <= 0.78, `${color} total=${total} unexpected scale ${s.scale}`);
        // Inside own triangular quadrant (|across| < depth)
        const depth = color === PlayerColor.RED ? -s.x : color === PlayerColor.YELLOW ? s.x : color === PlayerColor.GREEN ? -s.y : s.y;
        const across = color === PlayerColor.RED || color === PlayerColor.YELLOW ? s.y : s.x;
        assert.ok(depth > 0 && Math.abs(across) <= depth - 8, `${color} total=${total} spilled across diagonal seam`);
      }
      // Pairwise minimum separation so sprites do not stack blindly
      for (let i = 0; i < slots.length; i++) {
        for (let j = i + 1; j < slots.length; j++) {
          const gap = Math.hypot(slots[i].x - slots[j].x, slots[i].y - slots[j].y);
          assert.ok(gap >= 24, `${color} total=${total} slots ${i}&${j} too close (${gap.toFixed(1)}px)`);
        }
      }
    }
  }
});
