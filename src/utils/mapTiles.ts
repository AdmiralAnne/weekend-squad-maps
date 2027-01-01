export interface TileLayerConfig {
  url: string;
  labelsUrl: string | null;
  attribution: string;
  usingCarto: boolean;
}

export const MAP_LABELS_PANE_NAME = 'mapLabels';

const OSM_FALLBACK_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const CARTO_ATTRIBUTION = '&copy; OpenStreetMap contributors, &copy; CARTO';

/**
 * Resolves the layered minimal basemap URLs from VITE_CARTO_API_KEY.
 * Uses CARTO voyager_nolabels + whisper-quiet light_only_labels when keyed,
 * and gracefully falls back to free OpenStreetMap tiles when the env var is missing.
 */
export function resolveMapTileConfig(
  cartoApiKey: string | undefined = import.meta.env.VITE_CARTO_API_KEY as string | undefined
): TileLayerConfig {
  const key = cartoApiKey?.trim() ?? '';
  if (key) {
    const encodedKey = encodeURIComponent(key);
    return {
      url: `https://basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}.png?key=${encodedKey}`,
      labelsUrl: `https://basemaps.cartocdn.com/rastertiles/light_only_labels/{z}/{x}/{y}.png?key=${encodedKey}`,
      attribution: CARTO_ATTRIBUTION,
      usingCarto: true,
    };
  }
  return {
    url: OSM_FALLBACK_URL,
    labelsUrl: null,
    attribution: CARTO_ATTRIBUTION,
    usingCarto: false,
  };
}
