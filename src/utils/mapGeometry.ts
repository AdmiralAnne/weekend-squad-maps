export interface CoordEntry {
  id: string;
  lat: number;
  lng: number;
}

export interface SpreadEntry<T extends CoordEntry> {
  entry: T;
  displayLat: number;
  displayLng: number;
  isOffset: boolean;
  clusterSize: number;
}

const METERS_PER_DEG_LAT = 111_320;

/**
 * Fast equirectangular distance in meters (very accurate for short radii < 1 km).
 */
export function approxDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const avgLatRad = (((lat1 + lat2) / 2) * Math.PI) / 180;
  const dy = (lat2 - lat1) * METERS_PER_DEG_LAT;
  const dx = (lng2 - lng1) * METERS_PER_DEG_LAT * Math.max(0.1, Math.cos(avgLatRad));
  return Math.hypot(dx, dy);
}

function offsetMetersToLatLng(
  lat: number,
  lng: number,
  eastMeters: number,
  northMeters: number
): { lat: number; lng: number } {
  const cosLat = Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  return {
    lat: lat + northMeters / METERS_PER_DEG_LAT,
    lng: lng + eastMeters / (METERS_PER_DEG_LAT * cosLat),
  };
}

/**
 * Deterministically spreads overlapping markers that share identical or nearly
 * identical coordinates (~<= thresholdMeters) using a neat radial ring (or
 * expanding ring for large clusters) so every pin stays visible and clickable.
 */
export function spreadOverlappingEntries<T extends CoordEntry>(
  entries: readonly T[],
  thresholdMeters = 8,
  baseRadiusMeters = 15
): Array<SpreadEntry<T>> {
  if (entries.length === 0) return [];

  // Sort deterministically by id so cluster positions never jump on reorder
  const sorted = [...entries].sort((a, b) => a.id.localeCompare(b.id));
  const visited = new Set<string>();
  const resultById = new Map<string, SpreadEntry<T>>();

  for (let i = 0; i < sorted.length; i += 1) {
    const seed = sorted[i];
    if (visited.has(seed.id)) continue;

    // BFS cluster discovery so chains of nearly-identical coords stay together
    const cluster: T[] = [seed];
    visited.add(seed.id);
    for (let cursor = 0; cursor < cluster.length; cursor += 1) {
      const current = cluster[cursor];
      for (const candidate of sorted) {
        if (visited.has(candidate.id)) continue;
        if (
          approxDistanceMeters(
            current.lat,
            current.lng,
            candidate.lat,
            candidate.lng
          ) <= thresholdMeters
        ) {
          visited.add(candidate.id);
          cluster.push(candidate);
        }
      }
    }

    if (cluster.length === 1) {
      resultById.set(seed.id, {
        entry: seed,
        displayLat: seed.lat,
        displayLng: seed.lng,
        isOffset: false,
        clusterSize: 1,
      });
      continue;
    }

    // Center of cluster
    const centerLat =
      cluster.reduce((sum, item) => sum + item.lat, 0) / cluster.length;
    const centerLng =
      cluster.reduce((sum, item) => sum + item.lng, 0) / cluster.length;

    const ringCapacity = 6;
    cluster.forEach((item, idx) => {
      const ringIndex = Math.floor(idx / ringCapacity);
      const indexInRing = idx % ringCapacity;
      const countInThisRing = Math.min(
        ringCapacity,
        cluster.length - ringIndex * ringCapacity
      );
      const radius = baseRadiusMeters + ringIndex * 14;
      // Rotate successive rings slightly so pins never line up radially
      const angleOffset = ringIndex % 2 === 1 ? Math.PI / countInThisRing : 0;
      const angle =
        -Math.PI / 2 + angleOffset + (indexInRing * 2 * Math.PI) / countInThisRing;

      const eastMeters = Math.cos(angle) * radius;
      const northMeters = Math.sin(angle) * radius;
      const shifted = offsetMetersToLatLng(centerLat, centerLng, eastMeters, northMeters);

      resultById.set(item.id, {
        entry: item,
        displayLat: shifted.lat,
        displayLng: shifted.lng,
        isOffset: true,
        clusterSize: cluster.length,
      });
    });
  }

  // Preserve original input order for rendering consistency
  return entries.map((entry) => resultById.get(entry.id)!);
}

/**
 * Returns the pixel shift to add to a pin's projected map point so the map
 * centers the pin cleanly inside the unobstructed area when the detail card opens.
 * - Desktop (>= 1024px): right-side 410px card (+16px margin) -> shift map center
 *   east (+x) so the pin sits cleanly to the left of the open panel.
 * - Mobile (< 1024px): top header (54px) + bottom nav (62px) + ~35dvh Peek sheet
 *   -> shift map center south (+y) so the pin sits cleanly above the Peek sheet.
 */
export function computeSmartPanOffsetPx(
  viewportWidth: number,
  viewportHeight: number
): { x: number; y: number } {
  if (viewportWidth >= 1024) {
    const rightCardReservedPx = 410 + 16; // lg:w-[410px] + lg:right-4
    const maxShift = Math.max(0, Math.round(viewportWidth * 0.25));
    return {
      x: Math.min(maxShift, Math.round(rightCardReservedPx / 2)),
      y: 0,
    };
  }

  const headerPx = 54;
  const bottomNavPx = 62;
  const peekHeightPx = Math.min(312, Math.max(218, Math.round(viewportHeight * 0.35)));
  // Visible vertical window is [headerPx, viewportHeight - bottomNavPx - peekHeightPx]
  // Shift map center south by half the difference between viewport center and visible center.
  const visibleCenterY = (headerPx + (viewportHeight - bottomNavPx - peekHeightPx)) / 2;
  const viewportCenterY = viewportHeight / 2;
  const shiftY = Math.round(viewportCenterY - visibleCenterY);
  return {
    x: 0,
    y: Math.max(40, Math.min(Math.round(viewportHeight * 0.32), shiftY)),
  };
}
