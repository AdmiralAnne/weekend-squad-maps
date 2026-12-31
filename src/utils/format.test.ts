import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFriendsWithCounts,
  filterEntries,
  formatBytes,
  formatCompressionBadge,
  formatEntriesCountLabel,
  formatEntryDate,
  formatEntryTime,
  isSafePhotoUrl,
  splitStoryParagraphs,
  validateEntryDraft,
} from './format';
import type { JournalEntry, PublicProfile } from '../types';

const sampleProfiles: PublicProfile[] = [
  { id: 'u1', display_name: 'Marji', avatar_sprite: 'cat', bio: 'Balcony chai' },
  { id: 'u2', display_name: 'Priya', avatar_sprite: 'fox', bio: null },
  { id: 'u3', display_name: 'Noah', avatar_sprite: 'frog', bio: 'Games' },
];

const sampleEntries: JournalEntry[] = [
  {
    id: 'e1',
    user_id: 'u1',
    place_name: 'Balcony',
    title: 'Sunset reading',
    story: 'First paragraph.\n\nSecond paragraph.',
    lat: 45.5,
    lng: -122.6,
    entry_date: '2026-12-27',
    entry_time: '17:40',
    weather: 'Golden Hour',
    category: 'At Home',
    photo_urls: [],
    created_at: '2026-12-27T17:45:00Z',
  },
  {
    id: 'e2',
    user_id: 'u1',
    place_name: 'Corner cafe',
    title: null,
    story: 'Great coffee.',
    lat: 45.52,
    lng: -122.67,
    entry_date: '2026-12-26',
    entry_time: '09:15',
    weather: 'Sunny',
    category: 'Cafe',
    photo_urls: [],
    created_at: '2026-12-26T09:20:00Z',
  },
  {
    id: 'e3',
    user_id: 'u2',
    place_name: 'Night stall',
    title: 'Dumplings',
    story: 'Rainy evening.',
    lat: 45.51,
    lng: -122.68,
    entry_date: '2026-12-25',
    entry_time: '19:30',
    weather: 'Rainy',
    category: 'Food',
    photo_urls: [],
    created_at: '2026-12-25T19:45:00Z',
  },
];

test('formats bytes and compression badge cleanly', () => {
  assert.equal(formatBytes(3.2 * 1024 * 1024), '3.2MB');
  assert.equal(formatBytes(380 * 1024), '380KB');
  assert.equal(
    formatCompressionBadge(3.2 * 1024 * 1024, 380 * 1024),
    'Compressed: 3.2MB → 380KB'
  );
});

test('formats entry dates and 12-hour times accurately', () => {
  assert.equal(formatEntryDate('2026-12-27'), 'Dec 27, 2026');
  assert.equal(formatEntryTime('17:40'), '5:40 PM');
  assert.equal(formatEntryTime('09:05:00'), '9:05 AM');
  assert.equal(formatEntryTime('00:10'), '12:10 AM');
});

test('splits multi-paragraph journal stories', () => {
  assert.deepEqual(splitStoryParagraphs('First paragraph.\n\nSecond paragraph.'), [
    'First paragraph.',
    'Second paragraph.',
  ]);
});

test('validates safe photo URLs and blocks unsafe schemes', () => {
  assert.equal(isSafePhotoUrl('https://example.com/photo.webp'), true);
  assert.equal(isSafePhotoUrl('/src/assets/images/demo.jpg'), true);
  assert.equal(isSafePhotoUrl('data:image/webp;base64,UklGR'), true);
  assert.equal(isSafePhotoUrl('javascript:alert(1)'), false);
  assert.equal(isSafePhotoUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('filters entries by category and friendId', () => {
  assert.equal(filterEntries(sampleEntries, { category: 'All', friendId: null }).length, 3);
  assert.equal(filterEntries(sampleEntries, { category: 'Cafe', friendId: null }).length, 1);
  assert.equal(filterEntries(sampleEntries, { category: 'All', friendId: 'u1' }).length, 2);
  assert.equal(filterEntries(sampleEntries, { category: 'Food', friendId: 'u1' }).length, 0);
});

test('counts entries per friend and uses Entries wording', () => {
  const result = buildFriendsWithCounts(sampleProfiles, sampleEntries);
  assert.equal(result[0].display_name, 'Marji');
  assert.equal(result[0].entries_count, 2);
  assert.equal(result[1].display_name, 'Priya');
  assert.equal(result[1].entries_count, 1);
  assert.equal(result[2].display_name, 'Noah');
  assert.equal(result[2].entries_count, 0);
  assert.equal(formatEntriesCountLabel(0), '0 Entries');
  assert.equal(formatEntriesCountLabel(1), '1 Entry');
  assert.equal(formatEntriesCountLabel(5), '5 Entries');
});

test('validates entry drafts strictly', () => {
  assert.equal(
    validateEntryDraft({
      place_name: 'Balcony',
      story: 'Cozy reading hour.',
      entry_date: '2026-12-27',
      entry_time: '17:00',
      lat: 45.5,
      lng: -122.6,
    }).valid,
    true
  );
  assert.equal(
    validateEntryDraft({
      place_name: '',
      story: 'Cozy reading hour.',
      entry_date: '2026-12-27',
      entry_time: '17:00',
      lat: 45.5,
      lng: -122.6,
    }).valid,
    false
  );
  assert.equal(
    validateEntryDraft({
      place_name: 'Balcony',
      story: 'Cozy reading hour.',
      entry_date: '2026-12-27',
      entry_time: '17:00',
      lat: null,
      lng: null,
    }).valid,
    false
  );
});
