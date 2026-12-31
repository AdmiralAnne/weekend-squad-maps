import type { JournalEntry } from '../types';

export interface TimelineMonthGroup {
  key: string; // YYYY-MM or 'unknown'
  label: string; // e.g. 'December 2026'
  entries: JournalEntry[];
}

const VALID_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function extractEntryDateParts(entry: JournalEntry): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} | null {
  const dateMatch = VALID_DATE_RE.exec(entry.entry_date?.trim() ?? '');
  if (dateMatch) {
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    const [rawH, rawM] = (entry.entry_time ?? '00:00').split(':');
    const hour = Number.isFinite(Number(rawH)) ? Number(rawH) : 0;
    const minute = Number.isFinite(Number(rawM)) ? Number(rawM) : 0;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day, hour, minute };
    }
  }

  const parsedCreated = new Date(entry.created_at);
  if (!Number.isNaN(parsedCreated.getTime())) {
    return {
      year: parsedCreated.getUTCFullYear(),
      month: parsedCreated.getUTCMonth() + 1,
      day: parsedCreated.getUTCDate(),
      hour: parsedCreated.getUTCHours(),
      minute: parsedCreated.getUTCMinutes(),
    };
  }

  return null;
}

/**
 * Computes a sortable numeric timestamp (visit date + time if valid, else created_at).
 */
export function getEntrySortTimestamp(entry: JournalEntry): number {
  const parts = extractEntryDateParts(entry);
  if (!parts) return 0;
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}

/**
 * Returns entries sorted newest-first using visit date if present, otherwise created_at.
 */
export function sortEntriesForTimeline(entries: JournalEntry[]): JournalEntry[] {
  return [...entries].sort((a, b) => {
    const diff = getEntrySortTimestamp(b) - getEntrySortTimestamp(a);
    if (diff !== 0) return diff;
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
}

export function getEntryMonthKey(entry: JournalEntry): string {
  const parts = extractEntryDateParts(entry);
  if (!parts) return 'unknown';
  return `${parts.year}-${String(parts.month).padStart(2, '0')}`;
}

export function formatMonthYearHeader(monthKey: string): string {
  const parts = monthKey.split('-').map(Number);
  if (parts.length !== 2 || parts.some(Number.isNaN)) return 'Undated';
  const [year, month] = parts;
  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortMonthDay(entry: JournalEntry): string {
  const parts = extractEntryDateParts(entry);
  if (!parts) return entry.entry_date || '';
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function buildStorySnippet(story: string): string {
  return story.replace(/\s+/g, ' ').trim();
}

export function groupEntriesByMonth(entries: JournalEntry[]): TimelineMonthGroup[] {
  const sorted = sortEntriesForTimeline(entries);
  const groups = new Map<string, JournalEntry[]>();

  for (const entry of sorted) {
    const key = getEntryMonthKey(entry);
    const list = groups.get(key);
    if (list) {
      list.push(entry);
    } else {
      groups.set(key, [entry]);
    }
  }

  return Array.from(groups.entries()).map(([key, list]) => ({
    key,
    label: formatMonthYearHeader(key),
    entries: list,
  }));
}
