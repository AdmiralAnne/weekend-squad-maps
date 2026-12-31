import {
  ENTRY_CATEGORIES,
  ENTRY_WEATHERS,
  type EntryCategory,
  type EntryWeather,
  type JournalEntry,
} from '../types';
import { isSafePhotoUrl } from './format';

export const COMPOSER_DRAFT_KEY = 'weekend_squad_maps_new_entry_draft_v1';

export interface ComposerDraftData {
  placeName: string;
  title: string;
  story: string;
  entryDate: string;
  entryTime: string;
  weather: EntryWeather;
  category: EntryCategory;
  lat: number;
  lng: number;
  hasChosenLocation: boolean;
  updatedAt: number;
}

export function hasMeaningfulDraftContent(input: {
  placeName: string;
  title: string;
  story: string;
  newPhotoCount?: number;
}): boolean {
  return Boolean(
    input.placeName.trim() ||
      input.title.trim() ||
      input.story.trim() ||
      (input.newPhotoCount ?? 0) > 0
  );
}

export function isEditEntryDirty(
  original: JournalEntry,
  current: {
    placeName: string;
    title: string;
    story: string;
    entryDate: string;
    entryTime: string;
    weather: EntryWeather;
    category: EntryCategory;
    lat: number;
    lng: number;
    existingPhotos: string[];
    newPhotoCount: number;
  }
): boolean {
  if (current.newPhotoCount > 0) return true;
  if (current.placeName.trim() !== original.place_name.trim()) return true;
  if (current.title.trim() !== (original.title ?? '').trim()) return true;
  if (current.story.trim() !== original.story.trim()) return true;
  if (current.entryDate !== original.entry_date) return true;
  if (current.entryTime.slice(0, 5) !== original.entry_time.slice(0, 5)) return true;
  if (current.weather !== original.weather) return true;
  if (current.category !== original.category) return true;
  if (Math.abs(current.lat - original.lat) > 1e-6) return true;
  if (Math.abs(current.lng - original.lng) > 1e-6) return true;

  const originalSafe = original.photo_urls.filter(isSafePhotoUrl);
  if (originalSafe.length !== current.existingPhotos.length) return true;
  for (let i = 0; i < originalSafe.length; i += 1) {
    if (originalSafe[i] !== current.existingPhotos[i]) return true;
  }

  return false;
}

export function parseComposerDraft(raw: string | null): ComposerDraftData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ComposerDraftData>;
    if (!parsed || typeof parsed !== 'object') return null;

    const placeName = typeof parsed.placeName === 'string' ? parsed.placeName : '';
    const title = typeof parsed.title === 'string' ? parsed.title : '';
    const story = typeof parsed.story === 'string' ? parsed.story : '';
    const entryDate = typeof parsed.entryDate === 'string' ? parsed.entryDate : '';
    const entryTime = typeof parsed.entryTime === 'string' ? parsed.entryTime : '';
    const weather = ENTRY_WEATHERS.includes(parsed.weather as EntryWeather)
      ? (parsed.weather as EntryWeather)
      : 'Sunny';
    const category = ENTRY_CATEGORIES.includes(parsed.category as EntryCategory)
      ? (parsed.category as EntryCategory)
      : 'Hangout';
    const lat = typeof parsed.lat === 'number' && Number.isFinite(parsed.lat) ? parsed.lat : 17.4239;
    const lng = typeof parsed.lng === 'number' && Number.isFinite(parsed.lng) ? parsed.lng : 78.4738;
    const hasChosenLocation = Boolean(parsed.hasChosenLocation);
    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : Date.now();

    if (!hasMeaningfulDraftContent({ placeName, title, story })) {
      return null;
    }

    return {
      placeName,
      title,
      story,
      entryDate,
      entryTime,
      weather,
      category,
      lat,
      lng,
      hasChosenLocation,
      updatedAt,
    };
  } catch {
    return null;
  }
}

export function loadComposerDraft(): ComposerDraftData | null {
  try {
    return parseComposerDraft(localStorage.getItem(COMPOSER_DRAFT_KEY));
  } catch {
    return null;
  }
}

export function saveComposerDraft(draft: ComposerDraftData): void {
  try {
    localStorage.setItem(COMPOSER_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}

export function clearComposerDraft(): void {
  try {
    localStorage.removeItem(COMPOSER_DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}
