import assert from 'node:assert/strict';
import test from 'node:test';
import type { JournalEntry } from '../types';
import {
  hasMeaningfulDraftContent,
  isEditEntryDirty,
  parseComposerDraft,
} from './draftStorage';

test('hasMeaningfulDraftContent ignores empty/whitespace fields', () => {
  assert.equal(
    hasMeaningfulDraftContent({ placeName: '  ', title: '', story: '\n', newPhotoCount: 0 }),
    false
  );
  assert.equal(
    hasMeaningfulDraftContent({ placeName: 'Roastery', title: '', story: '', newPhotoCount: 0 }),
    true
  );
  assert.equal(
    hasMeaningfulDraftContent({ placeName: '', title: '', story: '', newPhotoCount: 1 }),
    true
  );
});

test('parseComposerDraft restores valid drafts and sanitizes invalid enums', () => {
  const valid = parseComposerDraft(
    JSON.stringify({
      placeName: 'Banjara Hills Cafe',
      title: 'Evening pour-over',
      story: 'Rain tapped on the glass.',
      entryDate: '2026-12-30',
      entryTime: '18:30',
      weather: 'NotARealWeather',
      category: 'Cafe',
      lat: 17.415,
      lng: 78.448,
      hasChosenLocation: true,
      updatedAt: 12345,
    })
  );
  assert.ok(valid);
  assert.equal(valid.placeName, 'Banjara Hills Cafe');
  assert.equal(valid.category, 'Cafe');
  assert.equal(valid.weather, 'Sunny');
  assert.equal(valid.hasChosenLocation, true);

  assert.equal(parseComposerDraft('not json'), null);
  assert.equal(parseComposerDraft(JSON.stringify({ placeName: '', title: '', story: '' })), null);
});

test('isEditEntryDirty detects changes accurately', () => {
  const original: JournalEntry = {
    id: 'e1',
    user_id: 'u1',
    place_name: 'Chai Point',
    title: 'Warm cups',
    story: 'Good catch-up.',
    lat: 17.4239,
    lng: 78.4738,
    entry_date: '2026-12-30',
    entry_time: '17:00',
    weather: 'Sunny',
    category: 'Cafe',
    photo_urls: ['https://example.com/a.jpg'],
    created_at: '2026-12-30T11:30:00Z',
  };

  assert.equal(
    isEditEntryDirty(original, {
      placeName: 'Chai Point',
      title: 'Warm cups',
      story: 'Good catch-up.',
      entryDate: '2026-12-30',
      entryTime: '17:00',
      weather: 'Sunny',
      category: 'Cafe',
      lat: 17.4239,
      lng: 78.4738,
      existingPhotos: ['https://example.com/a.jpg'],
      newPhotoCount: 0,
    }),
    false
  );

  assert.equal(
    isEditEntryDirty(original, {
      placeName: 'Chai Point',
      title: 'Warm cups',
      story: 'Good catch-up!',
      entryDate: '2026-12-30',
      entryTime: '17:00',
      weather: 'Sunny',
      category: 'Cafe',
      lat: 17.4239,
      lng: 78.4738,
      existingPhotos: ['https://example.com/a.jpg'],
      newPhotoCount: 0,
    }),
    true
  );

  assert.equal(
    isEditEntryDirty(original, {
      placeName: 'Chai Point',
      title: 'Warm cups',
      story: 'Good catch-up.',
      entryDate: '2026-12-30',
      entryTime: '17:00',
      weather: 'Sunny',
      category: 'Cafe',
      lat: 17.4239,
      lng: 78.4738,
      existingPhotos: [],
      newPhotoCount: 0,
    }),
    true
  );
});
