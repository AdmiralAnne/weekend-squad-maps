import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveMapTileConfig } from './mapTiles';

test('resolveMapTileConfig uses keyed CARTO light_all Retina URL when API key is set', () => {
  const config = resolveMapTileConfig(' test+key ');
  assert.equal(config.usingCarto, true);
  assert.equal(
    config.url,
    'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png?key=test%2Bkey'
  );
});

test('resolveMapTileConfig falls back to keyless CARTO light_all Retina URL when API key is missing', () => {
  const empty = resolveMapTileConfig('');
  assert.equal(empty.usingCarto, true);
  assert.equal(
    empty.url,
    'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png'
  );

  const missing = resolveMapTileConfig('   ');
  assert.equal(missing.usingCarto, true);
  assert.equal(
    missing.url,
    'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png'
  );
});
