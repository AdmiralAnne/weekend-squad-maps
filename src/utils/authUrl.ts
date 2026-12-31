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
      hashParams.has('type')
    ) {
      return true;
    }
  }

  return false;
}
