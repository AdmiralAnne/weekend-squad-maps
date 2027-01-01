import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAllowlistCheck, normalizeEmail } from './allowlist';

test('normalizeEmail trims whitespace and lowercases email addresses', () => {
  assert.equal(normalizeEmail('  MarjibaJamir9@Gmail.COM  '), 'marjibajamir9@gmail.com');
  assert.equal(normalizeEmail(null), '');
  assert.equal(normalizeEmail(undefined), '');
});

test('evaluateAllowlistCheck matches case-insensitively with whitespace trimmed', () => {
  assert.deepEqual(
    evaluateAllowlistCheck({
      userEmail: '  MarjibaJamir9@Gmail.com ',
      rows: [{ email: '  marjibajamir9@gmail.com  ' }],
      error: null,
    }),
    { status: 'allowed', normalizedEmail: 'marjibajamir9@gmail.com' }
  );
});

test('evaluateAllowlistCheck returns not-invited only when query succeeds with no match', () => {
  assert.deepEqual(
    evaluateAllowlistCheck({
      userEmail: 'stranger@gmail.com',
      rows: [{ email: 'friend@gmail.com' }],
      error: null,
    }),
    { status: 'not-invited', normalizedEmail: 'stranger@gmail.com' }
  );

  assert.deepEqual(
    evaluateAllowlistCheck({
      userEmail: 'stranger@gmail.com',
      rows: [],
      error: null,
    }),
    { status: 'not-invited', normalizedEmail: 'stranger@gmail.com' }
  );
});

test('evaluateAllowlistCheck returns error (never not-invited) when query errors or email is missing', () => {
  const dbError = { code: '42501', message: 'permission denied for table allowed_emails' };
  assert.deepEqual(
    evaluateAllowlistCheck({
      userEmail: 'marjibajamir9@gmail.com',
      rows: null,
      error: dbError,
    }),
    {
      status: 'error',
      normalizedEmail: 'marjibajamir9@gmail.com',
      error: dbError,
    }
  );

  const missingEmail = evaluateAllowlistCheck({
    userEmail: '   ',
    rows: [],
    error: null,
  });
  assert.equal(missingEmail.status, 'error');
});
