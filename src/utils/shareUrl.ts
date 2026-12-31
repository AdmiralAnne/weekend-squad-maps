import { stripSupabaseAuthQueryParams } from './authUrl';

export const CANONICAL_APP_URL = 'https://maps.weekendsquad.homes';

/**
 * Builds the public share URL anchored to the canonical app domain
 * (`https://maps.weekendsquad.homes`), preserving route paths and app query
 * params (`entry`, `friend`, `demo`) while stripping any OAuth callback params.
 */
export function buildShareUrl(pathname: string, search: string): string {
  const normalizedPath = pathname && pathname !== '/' ? pathname.replace(/\/+$/, '') : '';
  const cleanQuery = stripSupabaseAuthQueryParams(search);
  if (!cleanQuery) {
    return `${CANONICAL_APP_URL}${normalizedPath}`;
  }
  return `${CANONICAL_APP_URL}${normalizedPath || '/'}?${cleanQuery}`;
}
