import assert from 'node:assert/strict';
import test from 'node:test';
import { getPinSprite, PIN_SPRITES, resolvePinSpriteKey } from '../config/pinSprites';

test('maps every app category label to its PIN_SPRITES entry', () => {
  assert.equal(resolvePinSpriteKey('Hangout'), 'hangout');
  assert.equal(resolvePinSpriteKey('Cafe'), 'cafe');
  assert.equal(resolvePinSpriteKey('Food'), 'food');
  assert.equal(resolvePinSpriteKey('Viewpoint'), 'viewpoint');
  assert.equal(resolvePinSpriteKey('At Home'), 'at_home');
  assert.equal(resolvePinSpriteKey('at-home'), 'at_home');
  assert.equal(resolvePinSpriteKey('home'), 'at_home');
  assert.equal(resolvePinSpriteKey('Trip'), 'trip');
  assert.equal(resolvePinSpriteKey('unknown'), 'hangout');
});

test('every PIN_SPRITES entry uses 36px map size and valid /sprites/pins/ path', () => {
  for (const entry of Object.values(PIN_SPRITES)) {
    assert.equal(entry.size, 36);
    assert.equal(entry.selectedSize, 44);
    assert.match(entry.path, /^\/sprites\/pins\/[a-z-]+\.png$/);
    assert.ok(entry.alt.length > 0);
  }
  assert.equal(getPinSprite('At Home').path, '/sprites/pins/home.png');
});
