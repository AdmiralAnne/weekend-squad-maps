import L from 'leaflet';
import { resolveMapTileConfig } from '../utils/mapTiles';

const PAPER_TINT_PANE_NAME = 'paperTint';

/**
 * Adds a single clean CARTO light_all (Retina `{r}`) or OSM fallback tile layer
 * beneath a non-interactive warm parchment multiply tint overlay pane.
 *
 * The tint pane sits at z-index 250 — above base tiles (200) and safely below
 * overlays (400), floating pixel pins (600), tooltips (650), and popups (700) —
 * so pins, cards, and UI controls remain crisp and unaffected.
 */
export function addVintageBasemapLayers(map: L.Map): void {
  const tileConfig = resolveMapTileConfig();

  L.tileLayer(tileConfig.url, {
    attribution: tileConfig.attribution,
    maxZoom: 19,
  }).addTo(map);

  const tintPane = map.createPane(PAPER_TINT_PANE_NAME);
  tintPane.style.zIndex = '250';
  tintPane.style.pointerEvents = 'none';
  tintPane.style.mixBlendMode = 'multiply';

  const tintEl = L.DomUtil.create('div', 'warm-paper-tint', tintPane);

  const syncTintOverlay = () => {
    const size = map.getSize();
    const topLeft = map.containerPointToLayerPoint([0, 0]);
    L.DomUtil.setPosition(tintEl, topLeft);
    tintEl.style.width = `${size.x}px`;
    tintEl.style.height = `${size.y}px`;
  };

  syncTintOverlay();
  map.on('move zoomend viewreset resize', syncTintOverlay);
  map.once('unload', () => {
    map.off('move zoomend viewreset resize', syncTintOverlay);
  });
}
