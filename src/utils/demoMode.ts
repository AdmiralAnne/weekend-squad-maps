export type AppMode = 'live' | 'demo-local' | 'demo-readonly';

/**
 * Returns true when the URL query string requests portfolio Demo Mode
 * (`?demo=true` or `?demo=1`, case-insensitive).
 */
export function isDemoQueryActive(search: string): boolean {
  if (!search) return false;
  try {
    const params = new URLSearchParams(search);
    const val = params.get('demo')?.trim().toLowerCase() ?? '';
    return val === 'true' || val === '1';
  } catch {
    return false;
  }
}

/**
 * Determines whether the app runs against live Supabase, local fallback demo,
 * or forced read-only portfolio Demo Mode (`?demo=true`).
 */
export function getAppMode(search: string, isSupabaseConfigured: boolean): AppMode {
  if (isDemoQueryActive(search)) {
    return 'demo-readonly';
  }
  return isSupabaseConfigured ? 'live' : 'demo-local';
}
