import assert from 'node:assert/strict';
import test from 'node:test';
import { buildShareUrl, CANONICAL_APP_URL } from './shareUrl';

test('buildShareUrl always uses https://maps.weekendsquad.homes', () => {
  assert.equal(buildShareUrl('/', ''), CANONICAL_APP_URL);
  assert.equal(buildShareUrl('', ''), CANONICAL_APP_URL);
  assert.equal(buildShareUrl('/credits', ''), `${CANONICAL_APP_URL}/credits`);
  assert.equal(buildShareUrl('/privacy/', ''), `${CANONICAL_APP_URL}/privacy`);
});

test('buildShareUrl preserves app query params and strips OAuth params', () => {
  assert.equal(
    buildShareUrl('/', '?entry=abc123&friend=u1'),
    `${CANONICAL_APP_URL}/?entry=abc123&friend=u1`
  );
  assert.equal(
    buildShareUrl('/credits', '?demo=true'),
    `${CANONICAL_APP_URL}/credits?demo=true`
  );
  assert.equal(
    buildShareUrl('/', '?code=secret&access_token=tok&entry=42'),
    `${CANONICAL_APP_URL}/?entry=42`
  );
  assert.equal(
    buildShareUrl('/', '?code=secret&error=denied'),
    CANONICAL_APP_URL
  );
});
