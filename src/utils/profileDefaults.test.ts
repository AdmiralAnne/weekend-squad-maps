import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDefaultProfilePayload, normalizeEmail } from './profileDefaults';

test('normalizeEmail trims whitespace and lowercases safely', () => {
  assert.equal(normalizeEmail('  Alice.Smith@Gmail.COM  '), 'alice.smith@gmail.com');
  assert.equal(normalizeEmail(null), '');
  assert.equal(normalizeEmail(undefined), '');
});

test('buildDefaultProfilePayload prefers Google full_name and defaults avatar_1', () => {
  assert.deepEqual(
    buildDefaultProfilePayload({
      id: 'user-1',
      email: '  Alice@Gmail.COM ',
      user_metadata: { full_name: '  Alice Rivera  ', name: 'Alice' },
    }),
    {
      id: 'user-1',
      display_name: 'Alice Rivera',
      email: 'alice@gmail.com',
      avatar_sprite: 'avatar_1',
    }
  );
});

test('buildDefaultProfilePayload falls back to name, email prefix, then Friend and caps length at 60', () => {
  assert.equal(
    buildDefaultProfilePayload({
      id: 'user-2',
      email: 'bob@example.com',
      user_metadata: { full_name: '   ', name: 'Bob Builder' },
    }).display_name,
    'Bob Builder'
  );

  assert.equal(
    buildDefaultProfilePayload({
      id: 'user-3',
      email: 'charlie.day@example.com',
      user_metadata: {},
    }).display_name,
    'charlie.day'
  );

  assert.equal(
    buildDefaultProfilePayload({
      id: 'user-4',
      email: '',
      user_metadata: null,
    }).display_name,
    'Friend'
  );

  const longName = 'A'.repeat(80);
  assert.equal(
    buildDefaultProfilePayload({
      id: 'user-5',
      email: 'long@example.com',
      user_metadata: { full_name: longName },
    }).display_name.length,
    60
  );
});
