export interface PlaceSearchResult {
  id: string;
  display_name: string;
  short_name: string;
  area_label?: string;
  lat: number;
  lng: number;
}

export const DEFAULT_SEARCH_BIAS = {
  lat: 17.4239,
  lng: 78.4738,
} as const;

export const EMPTY_SEARCH_HELPER_TEXT =
  "Can't find this spot? Close search and drag the pin manually onto the map.";

export interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number] | number[];
  };
  properties?: {
    osm_id?: number | string;
    osm_type?: string;
    name?: string;
    street?: string;
    locality?: string;
    suburb?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

export interface PhotonResponse {
  features?: PhotonFeature[];
}

export function buildPhotonSearchUrl(
  query: string,
  biasLat?: number,
  biasLng?: number,
  limit = 6
): string {
  const lat = Number.isFinite(biasLat) ? (biasLat as number) : DEFAULT_SEARCH_BIAS.lat;
  const lng = Number.isFinite(biasLng) ? (biasLng as number) : DEFAULT_SEARCH_BIAS.lng;
  const safeLimit = Math.max(1, Math.min(10, Math.floor(limit)));
  return `https://photon.komoot.io/api/?q=${encodeURIComponent(
    query.trim()
  )}&lat=${lat}&lon=${lng}&limit=${safeLimit}`;
}

function uniqueNonEmpty(values: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function formatPlaceResultLabel(shortName: string, areaLabel?: string): string {
  const name = shortName.trim();
  const area = areaLabel?.trim();
  if (name && area && name.toLowerCase() !== area.toLowerCase()) {
    return `${name} — ${area}`;
  }
  return name || area || '';
}

/**
 * Parses a Photon GeoJSON FeatureCollection into typed PlaceSearchResult rows,
 * swapping GeoJSON [lon, lat] coordinates and building clean "Name — Area, City" labels.
 */
export function parsePhotonFeatures(payload: PhotonResponse | null | undefined): PlaceSearchResult[] {
  const features = payload?.features;
  if (!Array.isArray(features)) return [];

  const results: PlaceSearchResult[] = [];
  for (let i = 0; i < features.length; i += 1) {
    const feature = features[i];
    const coords = feature?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;

    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const props = feature?.properties ?? {};
    const primaryName =
      props.name?.trim() ||
      props.street?.trim() ||
      props.district?.trim() ||
      props.locality?.trim() ||
      props.city?.trim();
    if (!primaryName) continue;

    const neighborhood =
      props.district?.trim() || props.suburb?.trim() || props.locality?.trim();
    const city = props.city?.trim() || props.county?.trim();
    const areaParts = uniqueNonEmpty([
      neighborhood,
      city,
      !city ? props.state : undefined,
    ]).filter((part) => part.toLowerCase() !== primaryName.toLowerCase());

    const areaLabel = areaParts.join(', ');
    const displayName = formatPlaceResultLabel(primaryName, areaLabel);
    const idPrefix = props.osm_type ? `${props.osm_type}-` : 'photon-';
    const id = `${idPrefix}${props.osm_id ?? `${lat.toFixed(5)}-${lng.toFixed(5)}-${i}`}`;

    results.push({
      id,
      display_name: displayName,
      short_name: primaryName,
      area_label: areaLabel || undefined,
      lat,
      lng,
    });
  }

  return results;
}
