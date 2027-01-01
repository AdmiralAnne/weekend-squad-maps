/**
 * Returns true while the URL still contains Supabase OAuth callback parameters
 * (either PKCE `?code=...` or implicit `#access_token=...` / `#refresh_token=...`).
 * Used to avoid overwriting the URL with history.replaceState before Supabase
 * finishes detecting and persisting the session in localStorage.
 */
export function hasSupabaseAuthCallbackParams(
  search: string,
  hash: string
): boolean {
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  if (cleanSearch) {
    const params = new URLSearchParams(cleanSearch);
    if (
      params.has('code') ||
      params.has('access_token') ||
      params.has('refresh_token') ||
      (params.has('error') && params.has('error_description'))
    ) {
      return true;
    }
  }

  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  if (cleanHash) {
    const hashParams = new URLSearchParams(cleanHash);
    if (
      hashParams.has('access_token') ||
      hashParams.has('refresh_token') ||
      hashParams.has('provider_token') ||
      hashParams.has('expires_at') ||
      hashParams.has('expires_in') ||
      hashParams.has('token_type') ||
      hashParams.has('type') ||
      hashParams.has('error') ||
      hashParams.has('error_code') ||
      hashParams.has('error_description')
    ) {
      return true;
    }
  }

  return false;
}

const SUPABASE_AUTH_KEY_PATTERN = /^sb-.+-auth-token$/;

export interface SupabaseStorageInspection {
  foundKeys: string[];
  hasExpectedKey: boolean;
  mismatchedKeys: string[];
}

/**
 * Inspects localStorage key names for Supabase auth tokens (`sb-*-auth-token`)
 * and flags mismatched keys that suggest `VITE_SUPABASE_URL` changed between builds.
 */
export function inspectSupabaseAuthStorage(
  storageKeys: string[],
  expectedKey: string | null
): SupabaseStorageInspection {
  const foundKeys = storageKeys.filter((k) => SUPABASE_AUTH_KEY_PATTERN.test(k));
  const hasExpectedKey = expectedKey ? foundKeys.includes(expectedKey) : false;
  const mismatchedKeys = expectedKey
    ? foundKeys.filter((k) => k !== expectedKey)
    : foundKeys;

  return { foundKeys, hasExpectedKey, mismatchedKeys };
}

/**
 * Strips only Supabase OAuth callback query params while keeping app params intact.
 */
export function stripSupabaseAuthQueryParams(search: string): string {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  ['code', 'access_token', 'refresh_token', 'error', 'error_code', 'error_description'].forEach(
    (key) => params.delete(key)
  );
  return params.toString();
}

/**
 * Returns true when the URL ends with a stray empty `#` fragment
 * (common after Supabase consumes `#access_token=...` on OAuth callback).
 */
export function hasEmptyTrailingHash(href: string): boolean {
  return href.endsWith('#');
}

