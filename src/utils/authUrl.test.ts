import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hasEmptyTrailingHash,
  hasSupabaseAuthCallbackParams,
  inspectSupabaseAuthStorage,
  stripSupabaseAuthQueryParams,
} from './authUrl';

test('detects implicit and PKCE Supabase OAuth callback parameters', () => {
  assert.equal(
    hasSupabaseAuthCallbackParams('', '#access_token=abc&refresh_token=xyz&type=bearer'),
    true
  );
  assert.equal(hasSupabaseAuthCallbackParams('', '#error=access_denied&error_code=otp_expired'), true);
  assert.equal(hasSupabaseAuthCallbackParams('', '#expires_in=3600&token_type=bearer'), true);
  assert.equal(hasSupabaseAuthCallbackParams('?code=pkce-123', ''), true);
  assert.equal(
    hasSupabaseAuthCallbackParams('?demo=true&entry=123', ''),
    false
  );
  assert.equal(hasSupabaseAuthCallbackParams('', '#section'), false);
  assert.equal(hasSupabaseAuthCallbackParams('', ''), false);
});

test('inspects localStorage keys for expected and mismatched Supabase auth tokens', () => {
  const result = inspectSupabaseAuthStorage(
    ['unrelated-key', 'sb-oldproj-auth-token', 'sb-liveproj-auth-token'],
    'sb-liveproj-auth-token'
  );
  assert.deepEqual(result, {
    foundKeys: ['sb-oldproj-auth-token', 'sb-liveproj-auth-token'],
    hasExpectedKey: true,
    mismatchedKeys: ['sb-oldproj-auth-token'],
  });

  assert.deepEqual(inspectSupabaseAuthStorage(['theme'], 'sb-liveproj-auth-token'), {
    foundKeys: [],
    hasExpectedKey: false,
    mismatchedKeys: [],
  });
});

test('strips only Supabase OAuth query params while preserving app params', () => {
  assert.equal(stripSupabaseAuthQueryParams('?code=abc&entry=42&friend=u1'), 'entry=42&friend=u1');
  assert.equal(stripSupabaseAuthQueryParams('?code=abc&error=foo'), '');
});

test('detects stray empty trailing # left after OAuth callback cleanup', () => {
  assert.equal(hasEmptyTrailingHash('https://maps.weekendsquad.homes/#'), true);
  assert.equal(hasEmptyTrailingHash('https://maps.weekendsquad.homes/?demo=true#'), true);
  assert.equal(hasEmptyTrailingHash('https://maps.weekendsquad.homes/#section'), false);
  assert.equal(hasEmptyTrailingHash('https://maps.weekendsquad.homes/'), false);
});
