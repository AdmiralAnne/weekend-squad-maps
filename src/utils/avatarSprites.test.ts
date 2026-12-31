import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AVATAR_KEYS,
  AVATAR_SPRITES,
  getAvatarSprite,
  resolveAvatarKey,
} from '../config/avatarSprites';

test('defines all 12 animated avatar sprite sheet keys pointing to /sprites/avatars/avatar_N.png', () => {
  assert.equal(AVATAR_KEYS.length, 12);
  for (let i = 1; i <= 12; i += 1) {
    const key = `avatar_${i}` as keyof typeof AVATAR_SPRITES;
    assert.equal(AVATAR_SPRITES[key].path, `/sprites/avatars/avatar_${i}.png`);
  }
});

test('resolves new keys directly, legacy keys cleanly, and defaults empty values to avatar_1', () => {
  assert.equal(resolveAvatarKey('avatar_12'), 'avatar_12');
  assert.equal(resolveAvatarKey('avatars/avatar_5.png'), 'avatar_5');
  assert.equal(resolveAvatarKey('cat'), 'avatar_1');
  assert.equal(resolveAvatarKey('fox'), 'avatar_2');
  assert.equal(resolveAvatarKey('owl'), 'avatar_8');
  assert.equal(resolveAvatarKey('avatars/frog.png'), 'avatar_3');
  assert.equal(resolveAvatarKey(null), 'avatar_1');
  assert.equal(resolveAvatarKey(''), 'avatar_1');

  const unknownA = resolveAvatarKey('mystery_legacy_key');
  const unknownB = resolveAvatarKey('mystery_legacy_key');
  assert.equal(unknownA, unknownB);
  assert.ok(AVATAR_KEYS.includes(unknownA));
  assert.equal(getAvatarSprite('fox').path, '/sprites/avatars/avatar_2.png');
});
