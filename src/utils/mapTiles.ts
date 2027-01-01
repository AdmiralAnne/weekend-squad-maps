export interface TileLayerConfig {
  url: string;
  attribution: string;
  usingCarto: boolean;
}

const CARTO_LIGHT_ALL_URL =
  'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png';
const CARTO_ATTRIBUTION = '&copy; OpenStreetMap contributors, &copy; CARTO';

/**
 * Resolves the basemap tile layer URL, always using CARTO `light_all` with `{r}`
 * for crisp Retina/2x rendering (with `?key=...` when VITE_CARTO_API_KEY is set).
 */
export function resolveMapTileConfig(
  cartoApiKey: string | undefined = import.meta.env.VITE_CARTO_API_KEY as string | undefined
): TileLayerConfig {
  const key = cartoApiKey?.trim() ?? '';
  if (key) {
    return {
      url: `${CARTO_LIGHT_ALL_URL}?key=${encodeURIComponent(key)}`,
      attribution: CARTO_ATTRIBUTION,
      usingCarto: true,
    };
  }
  return {
    url: CARTO_LIGHT_ALL_URL,
    attribution: CARTO_ATTRIBUTION,
    usingCarto: true,
  };
}
