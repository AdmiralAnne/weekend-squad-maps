import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_LABELS_PANE_NAME, resolveMapTileConfig } from './mapTiles';

test('resolveMapTileConfig uses layered CARTO voyager_nolabels + light_only_labels when API key is set', () => {
  const config = resolveMapTileConfig(' test+key ');
  assert.equal(config.usingCarto, true);
  assert.equal(
    config.url,
    'https://basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}.png?key=test%2Bkey'
  );
  assert.equal(
    config.labelsUrl,
    'https://basemaps.cartocdn.com/rastertiles/light_only_labels/{z}/{x}/{y}.png?key=test%2Bkey'
  );
  assert.equal(MAP_LABELS_PANE_NAME, 'mapLabels');
});

test('resolveMapTileConfig falls back to OpenStreetMap without label overlay when key is missing', () => {
  const empty = resolveMapTileConfig('');
  assert.equal(empty.usingCarto, false);
  assert.equal(empty.url, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
  assert.equal(empty.labelsUrl, null);

  const missing = resolveMapTileConfig('   ');
  assert.equal(missing.usingCarto, false);
  assert.equal(missing.labelsUrl, null);
});
