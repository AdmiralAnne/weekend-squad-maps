import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? '';

/**
 * True when live Supabase environment variables are present.
 * When false, the app falls back to a cozy local Demo Mode.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

function deriveSupabaseMeta(url: string): {
  origin: string | null;
  projectRef: string | null;
  storageKey: string | null;
} {
  if (!url) return { origin: null, projectRef: null, storageKey: null };
  try {
    const parsed = new URL(url);
    const projectRef = parsed.hostname.split('.')[0] || null;
    return {
      origin: parsed.origin,
      projectRef,
      storageKey: projectRef ? `sb-${projectRef}-auth-token` : null,
    };
  } catch {
    return { origin: null, projectRef: null, storageKey: null };
  }
}

const supabaseMeta = deriveSupabaseMeta(supabaseUrl);
export const supabaseUrlOrigin = supabaseMeta.origin;
export const supabaseProjectRef = supabaseMeta.projectRef;
export const expectedSupabaseStorageKey = supabaseMeta.storageKey;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      },
    })
  : null;

export const STORAGE_BUCKET = 'entry-photos';
