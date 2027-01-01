import L from 'leaflet';
import {
  MAP_LABELS_PANE_NAME,
  resolveMapTileConfig,
} from '../utils/mapTiles';

/**
 * Adds the muted parchment base tile layer plus an optional faint,
 * click-through label overlay pane sitting above base tiles (z-index 250)
 * and safely below floating map markers (z-index 600).
 */
export function addVintageBasemapLayers(map: L.Map): void {
  const tileConfig = resolveMapTileConfig();

  L.tileLayer(tileConfig.url, {
    attribution: tileConfig.attribution,
    maxZoom: 19,
  }).addTo(map);

  if (tileConfig.labelsUrl) {
    const labelsPane = map.createPane(MAP_LABELS_PANE_NAME);
    labelsPane.style.zIndex = '250';
    labelsPane.style.pointerEvents = 'none';
    labelsPane.style.opacity = '0.58';

    L.tileLayer(tileConfig.labelsUrl, {
      pane: MAP_LABELS_PANE_NAME,
      maxZoom: 19,
    }).addTo(map);
  }
}
