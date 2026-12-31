export const DEFAULT_STORAGE_BUCKET = 'entry-photos';

/**
 * Extracts the object path inside the given Supabase Storage bucket from a
 * public, signed, or authenticated Supabase Storage URL.
 * Returns null for non-HTTP URLs, external URLs, other buckets, or unsafe paths.
 */
export function extractStoragePathFromUrl(
  rawUrl: string,
  bucket: string = DEFAULT_STORAGE_BUCKET
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const encodedBucket = encodeURIComponent(bucket);
  const markers = [
    `/storage/v1/object/public/${encodedBucket}/`,
    `/storage/v1/object/sign/${encodedBucket}/`,
    `/storage/v1/object/authenticated/${encodedBucket}/`,
  ];

  const pathname = parsed.pathname;
  let relativeEncoded: string | null = null;
  for (const marker of markers) {
    const idx = pathname.indexOf(marker);
    if (idx !== -1) {
      relativeEncoded = pathname.slice(idx + marker.length);
      break;
    }
  }

  if (!relativeEncoded) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(relativeEncoded);
  } catch {
    return null;
  }

  const cleaned = decoded.replace(/^\/+/, '').trim();
  if (!cleaned) return null;

  // Guard against traversal segments
  const segments = cleaned.split('/');
  if (segments.some((seg) => !seg || seg === '.' || seg === '..')) {
    return null;
  }

  return cleaned;
}

/**
 * Returns unique storage object paths extracted from a list of photo URLs.
 */
export function extractStoragePathsFromUrls(
  urls: readonly string[],
  bucket: string = DEFAULT_STORAGE_BUCKET
): string[] {
  const seen = new Set<string>();
  const paths: string[] = [];

  for (const url of urls) {
    const path = extractStoragePathFromUrl(url, bucket);
    if (path && !seen.has(path)) {
      seen.add(path);
      paths.push(path);
    }
  }

  return paths;
}

/**
 * Diffs an entry's previous photo URL list against its updated photo URL list
 * and returns unique storage object paths that were removed.
 */
export function getRemovedPhotoPaths(
  previousUrls: readonly string[],
  nextUrls: readonly string[],
  bucket: string = DEFAULT_STORAGE_BUCKET
): string[] {
  const keptPaths = new Set(extractStoragePathsFromUrls(nextUrls, bucket));
  const previousPaths = extractStoragePathsFromUrls(previousUrls, bucket);
  return previousPaths.filter((path) => !keptPaths.has(path));
}
