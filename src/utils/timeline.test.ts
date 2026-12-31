import assert from 'node:assert/strict';
import test from 'node:test';
import type { JournalEntry } from '../types';
import {
  buildStorySnippet,
  formatMonthYearHeader,
  formatShortMonthDay,
  groupEntriesByMonth,
  sortEntriesForTimeline,
} from './timeline';

function makeEntry(overrides: Partial<JournalEntry>): JournalEntry {
  return {
    id: 'e1',
    user_id: 'u1',
    place_name: 'Cafe',
    title: null,
    story: 'Quiet morning.\n\nSecond line.',
    lat: 17.42,
    lng: 78.47,
    entry_date: '2026-12-10',
    entry_time: '09:30',
    weather: 'Sunny',
    category: 'Cafe',
    photo_urls: [],
    created_at: '2026-12-10T04:00:00Z',
    ...overrides,
  };
}

test('sortEntriesForTimeline sorts newest-first by visit date with created_at fallback', () => {
  const older = makeEntry({ id: 'older', entry_date: '2026-10-05', created_at: '2026-12-20T00:00:00Z' });
  const fallback = makeEntry({ id: 'fallback', entry_date: '', entry_time: '', created_at: '2026-11-15T12:00:00Z' });
  const newest = makeEntry({ id: 'newest', entry_date: '2026-12-22', entry_time: '18:00', created_at: '2026-12-22T12:00:00Z' });

  const sorted = sortEntriesForTimeline([older, fallback, newest]);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['newest', 'fallback', 'older']
  );
});

test('groupEntriesByMonth groups sorted entries under UTC-safe Month Year headers', () => {
  const a = makeEntry({ id: 'a', entry_date: '2026-12-18' });
  const b = makeEntry({ id: 'b', entry_date: '2026-12-03' });
  const c = makeEntry({ id: 'c', entry_date: '2026-10-14' });

  const groups = groupEntriesByMonth([c, b, a]);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].key, '2026-12');
  assert.equal(groups[0].label, 'December 2026');
  assert.deepEqual(
    groups[0].entries.map((e) => e.id),
    ['a', 'b']
  );
  assert.equal(groups[1].key, '2026-10');
  assert.equal(groups[1].label, 'October 2026');
});

test('formats short dates, month headers, and single-line story snippets', () => {
  assert.equal(formatMonthYearHeader('2026-01'), 'January 2026');
  assert.equal(formatShortMonthDay(makeEntry({ entry_date: '2026-03-07' })), 'Mar 7');
  assert.equal(buildStorySnippet('  Line one\n\nLine two   three '), 'Line one Line two three');
});
