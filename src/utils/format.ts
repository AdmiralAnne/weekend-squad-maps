import type { EntryCategory, FriendWithCount, JournalEntry, PublicProfile } from '../types';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

export function formatCompressionBadge(originalBytes: number, compressedBytes: number): string {
  return `Compressed: ${formatBytes(originalBytes)} → ${formatBytes(compressedBytes)}`;
}

export function formatEntryDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatEntryTime(timeStr: string): string {
  const [rawH, rawM] = timeStr.split(':');
  const h = Number(rawH);
  const m = Number(rawM);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNowTimeInput(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function splitStoryParagraphs(story: string): string[] {
  return story
    .split(/\r?\n\s*\r?\n|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Validates photo URLs before rendering inside <img> tags.
 * Allows https/http URLs, local root-relative asset paths (/src/assets/...),
 * blob preview URLs, and safe raster data URLs (for Demo Mode persistence).
 */
export function isSafePhotoUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('blob:')) return true;
  if (/^data:image\/(webp|jpeg|jpg|png);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface EntryFilterOptions {
  category: 'All' | EntryCategory;
  friendId: string | null;
}

export function filterEntries(
  entries: JournalEntry[],
  filters: EntryFilterOptions
): JournalEntry[] {
  return entries.filter((entry) => {
    if (filters.category !== 'All' && entry.category !== filters.category) {
      return false;
    }
    if (filters.friendId && entry.user_id !== filters.friendId) {
      return false;
    }
    return true;
  });
}

export function sortEntriesChronologically(entries: JournalEntry[]): JournalEntry[] {
  return [...entries].sort((a, b) => {
    const keyA = `${a.entry_date}T${a.entry_time.slice(0, 5)}`;
    const keyB = `${b.entry_date}T${b.entry_time.slice(0, 5)}`;
    if (keyA !== keyB) return keyB.localeCompare(keyA);
    return b.created_at.localeCompare(a.created_at);
  });
}

export function buildFriendsWithCounts(
  profiles: PublicProfile[],
  entries: JournalEntry[]
): FriendWithCount[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.user_id, (counts.get(entry.user_id) ?? 0) + 1);
  }
  return profiles
    .map((profile) => ({
      ...profile,
      entries_count: counts.get(profile.id) ?? 0,
    }))
    .sort((a, b) => {
      if (b.entries_count !== a.entries_count) return b.entries_count - a.entries_count;
      return a.display_name.localeCompare(b.display_name);
    });
}

export function formatEntriesCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'Entry' : 'Entries'}`;
}

export interface EntryValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEntryDraft(input: {
  place_name: string;
  story: string;
  entry_date: string;
  entry_time: string;
  lat: number | null;
  lng: number | null;
}): EntryValidationResult {
  if (input.lat === null || input.lng === null || !Number.isFinite(input.lat) || !Number.isFinite(input.lng)) {
    return { valid: false, error: 'Pick a spot on the map first.' };
  }
  if (input.lat < -90 || input.lat > 90 || input.lng < -180 || input.lng > 180) {
    return { valid: false, error: 'Coordinates look out of range. Try picking the pin again.' };
  }
  if (!input.place_name.trim()) {
    return { valid: false, error: 'Add a short place name (like "Rooftop balcony" or "Corner cafe").' };
  }
  if (!input.entry_date.trim()) {
    return { valid: false, error: 'Choose the date for this memory.' };
  }
  if (!input.entry_time.trim()) {
    return { valid: false, error: 'Choose the time for this memory.' };
  }
  if (!input.story.trim()) {
    return { valid: false, error: 'Write a few words about what happened here.' };
  }
  return { valid: true };
}
