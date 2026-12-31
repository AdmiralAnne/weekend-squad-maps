/**
 * Editable creator details displayed on the Credits & Info page (/credits).
 * Fill in any URLs below to show clickable links automatically.
 */
export const CREATOR_INFO = {
  name: 'Marjiba Jamir',
  role: 'Creator & Keeper of the Map',
  note: 'Built as a cozy shared diary for weekends, cafe stops, late noodles, and quiet balcony hangs with close friends.',
  portfolioUrl: 'https://marjidesigns.super.site', // e.g. 'https://your-portfolio.com'
  githubUrl: '', // e.g. 'https://github.com/your-handle'
  socialLabel: '', // e.g. 'Instagram' or 'X'
  socialUrl: '', // e.g. 'https://instagram.com/your-handle'
  contactEmail: '', // optional contact email for data removal requests
};

export function isSafeExternalUrl(url: string | undefined): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
