import assert from 'node:assert/strict';
import test from 'node:test';
import { hasSupabaseAuthCallbackParams } from './authUrl';

test('detects implicit and PKCE Supabase OAuth callback parameters', () => {
  assert.equal(
    hasSupabaseAuthCallbackParams('', '#access_token=abc&refresh_token=xyz&type=bearer'),
    true
  );
  assert.equal(hasSupabaseAuthCallbackParams('?code=pkce-123', ''), true);
  assert.equal(
    hasSupabaseAuthCallbackParams('?demo=true&entry=123', ''),
    false
  );
  assert.equal(hasSupabaseAuthCallbackParams('', '#section'), false);
  assert.equal(hasSupabaseAuthCallbackParams('', ''), false);
});
