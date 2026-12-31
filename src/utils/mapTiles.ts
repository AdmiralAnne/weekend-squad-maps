export interface TileLayerConfig {
  url: string;
  attribution: string;
  usingCarto: boolean;
}

const OSM_FALLBACK_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const CARTO_ATTRIBUTION = '&copy; OpenStreetMap contributors, &copy; CARTO';

/**
 * Resolves the basemap tile layer URL from VITE_CARTO_API_KEY.
 * Gracefully falls back to free OpenStreetMap tiles when the env var is missing.
 */
export function resolveMapTileConfig(
  cartoApiKey: string | undefined = import.meta.env.VITE_CARTO_API_KEY as string | undefined
): TileLayerConfig {
  const key = cartoApiKey?.trim() ?? '';
  if (key) {
    return {
      url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${encodeURIComponent(
        key
      )}`,
      attribution: CARTO_ATTRIBUTION,
      usingCarto: true,
    };
  }
  return {
    url: OSM_FALLBACK_URL,
    attribution: CARTO_ATTRIBUTION,
    usingCarto: false,
  };
}
