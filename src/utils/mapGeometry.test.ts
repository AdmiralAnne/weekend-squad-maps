import assert from 'node:assert/strict';
import test from 'node:test';
import {
  approxDistanceMeters,
  computeSmartPanOffsetPx,
  spreadOverlappingEntries,
} from './mapGeometry';

test('leaves isolated entries untouched', () => {
  const entries = [
    { id: 'a', lat: 17.4239, lng: 78.4738 },
    { id: 'b', lat: 17.4500, lng: 78.4100 },
  ];
  const spread = spreadOverlappingEntries(entries);
  assert.equal(spread[0].isOffset, false);
  assert.equal(spread[0].displayLat, 17.4239);
  assert.equal(spread[0].displayLng, 78.4738);
  assert.equal(spread[1].isOffset, false);
});

test('deterministically separates overlapping pins by ~12–18m regardless of order', () => {
  const a = { id: 'entry-1', lat: 17.4239, lng: 78.4738 };
  const b = { id: 'entry-2', lat: 17.4239, lng: 78.4738 };
  const c = { id: 'entry-3', lat: 17.42391, lng: 78.47381 };

  const forward = spreadOverlappingEntries([a, b, c]);
  const reversed = spreadOverlappingEntries([c, b, a]);

  // Every pin is offset and far enough apart to click separately
  for (const item of forward) {
    assert.equal(item.isOffset, true);
    assert.equal(item.clusterSize, 3);
    const distFromCenter = approxDistanceMeters(
      17.4239,
      78.4738,
      item.displayLat,
      item.displayLng
    );
    assert.ok(distFromCenter >= 12 && distFromCenter <= 19, `unexpected radius ${distFromCenter}`);
  }

  // Deterministic across input ordering
  const fwd1 = forward.find((x) => x.entry.id === 'entry-1')!;
  const rev1 = reversed.find((x) => x.entry.id === 'entry-1')!;
  assert.equal(fwd1.displayLat, rev1.displayLat);
  assert.equal(fwd1.displayLng, rev1.displayLng);

  // Pairwise separation is meaningful (> 20m for 3 pins on 15m ring)
  const d12 = approxDistanceMeters(
    forward[0].displayLat,
    forward[0].displayLng,
    forward[1].displayLat,
    forward[1].displayLng
  );
  assert.ok(d12 > 20, `expected >20m pairwise separation, got ${d12}`);
});

test('uses a wider second ring for large clusters (>6 pins)', () => {
  const entries = Array.from({ length: 8 }, (_, idx) => ({
    id: `p-${idx}`,
    lat: 17.42,
    lng: 78.47,
  }));
  const spread = spreadOverlappingEntries(entries);
  const radii = spread.map((s) =>
    approxDistanceMeters(17.42, 78.47, s.displayLat, s.displayLng)
  );
  assert.ok(radii.filter((r) => r < 20).length === 6);
  assert.ok(radii.filter((r) => r >= 25).length === 2);
});

test('computes smart pan offset for desktop and mobile viewports', () => {
  const desktop = computeSmartPanOffsetPx(1440, 900);
  assert.ok(desktop.x > 180 && desktop.x < 240);
  assert.equal(desktop.y, 0);

  const mobile = computeSmartPanOffsetPx(390, 844);
  assert.equal(mobile.x, 0);
  assert.ok(mobile.y > 100 && mobile.y < 220);
});
