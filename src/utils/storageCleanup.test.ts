import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractStoragePathFromUrl,
  extractStoragePathsFromUrls,
  getRemovedPhotoPaths,
} from './storageCleanup';

test('extracts paths from Supabase public, signed, and authenticated URLs', () => {
  const pub =
    'https://abcxyz.supabase.co/storage/v1/object/public/entry-photos/user-1/photo-a.webp';
  const signed =
    'https://abcxyz.supabase.co/storage/v1/object/sign/entry-photos/user-1/sub%20dir/photo-b.jpg?token=secret123';
  const auth =
    'https://abcxyz.supabase.co/storage/v1/object/authenticated/entry-photos/user-2/c.jpg';

  assert.equal(extractStoragePathFromUrl(pub), 'user-1/photo-a.webp');
  assert.equal(extractStoragePathFromUrl(signed), 'user-1/sub dir/photo-b.jpg');
  assert.equal(extractStoragePathFromUrl(auth), 'user-2/c.jpg');
});

test('ignores external URLs, data URLs, wrong buckets, and traversal paths', () => {
  assert.equal(
    extractStoragePathFromUrl('https://images.unsplash.com/photo-123.jpg'),
    null
  );
  assert.equal(extractStoragePathFromUrl('data:image/webp;base64,AAAA'), null);
  assert.equal(
    extractStoragePathFromUrl(
      'https://abcxyz.supabase.co/storage/v1/object/public/avatars/user-1/a.png'
    ),
    null
  );
  assert.equal(
    extractStoragePathFromUrl(
      'https://abcxyz.supabase.co/storage/v1/object/public/entry-photos/../secret.txt'
    ),
    null
  );
  assert.equal(
    extractStoragePathFromUrl(
      'https://abcxyz.supabase.co/storage/v1/object/public/entry-photos/%2e%2e/secret.txt'
    ),
    null
  );
  assert.equal(extractStoragePathFromUrl('not-a-url'), null);
});

test('extractStoragePathsFromUrls deduplicates paths', () => {
  const url =
    'https://abcxyz.supabase.co/storage/v1/object/public/entry-photos/u1/pic.jpg';
  assert.deepEqual(extractStoragePathsFromUrls([url, url, 'data:image/png;base64,x']), [
    'u1/pic.jpg',
  ]);
});

test('getRemovedPhotoPaths returns only paths missing from the updated URL list', () => {
  const a =
    'https://abcxyz.supabase.co/storage/v1/object/public/entry-photos/u1/a.jpg';
  const b =
    'https://abcxyz.supabase.co/storage/v1/object/public/entry-photos/u1/b.webp';
  const c =
    'https://abcxyz.supabase.co/storage/v1/object/public/entry-photos/u1/c.jpg';

  assert.deepEqual(getRemovedPhotoPaths([a, b], [a, c]), ['u1/b.webp']);
  assert.deepEqual(getRemovedPhotoPaths([a, b], [a, b]), []);
  assert.deepEqual(getRemovedPhotoPaths([a, b], []), ['u1/a.jpg', 'u1/b.webp']);
});
