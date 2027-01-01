import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveMapTileConfig } from './mapTiles';

test('resolveMapTileConfig uses single Retina CARTO light_all URL when API key is set', () => {
  const config = resolveMapTileConfig(' test+key ');
  assert.equal(config.usingCarto, true);
  assert.equal(
    config.url,
    'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png?key=test%2Bkey'
  );
});

test('resolveMapTileConfig falls back to OpenStreetMap when API key is missing', () => {
  const empty = resolveMapTileConfig('');
  assert.equal(empty.usingCarto, false);
  assert.equal(empty.url, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');

  const missing = resolveMapTileConfig('   ');
  assert.equal(missing.usingCarto, false);
  assert.equal(missing.url, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
});
