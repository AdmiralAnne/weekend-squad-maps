import type { User } from '@supabase/supabase-js';
import { DEMO_CURRENT_USER_ID, DEMO_ENTRIES, DEMO_PROFILES } from '../data/demoSeed';
import { isSupabaseConfigured, STORAGE_BUCKET, supabase } from '../lib/supabase';
import type {
  AvatarSpriteKey,
  CompressedPhoto,
  EntryDraftInput,
  JournalEntry,
  PublicProfile,
} from '../types';
import { evaluateAllowlistCheck, normalizeEmail } from '../utils/allowlist';
import { isDemoQueryActive } from '../utils/demoMode';
import { sortEntriesChronologically } from '../utils/format';
import { blobToDataUrl } from '../utils/imageCompress';
import {
  buildPhotonSearchUrl,
  parsePhotonFeatures,
  type PhotonResponse,
  type PlaceSearchResult,
} from '../utils/placeSearch';
import {
  extractStoragePathsFromUrls,
  getRemovedPhotoPaths,
} from '../utils/storageCleanup';

const DEMO_ENTRIES_STORAGE_KEY = 'weekend_squad_maps_demo_entries_v1';
const DEMO_PROFILES_STORAGE_KEY = 'weekend_squad_maps_demo_profiles_v1';

// PRIVACY RULE: Never select or expose `email` in public profile queries.
const PUBLIC_PROFILE_COLUMNS = 'id, display_name, avatar_sprite, bio';

export const INVITE_ONLY_MESSAGE =
  'This diary is invite-only — ask Marji to add your Gmail to the list!';

export const DEMO_READONLY_MESSAGE =
  'Demo Mode is read-only — live saves are disabled for visitors.';

function isReadOnlyDemo(): boolean {
  if (typeof window === 'undefined') return false;
  return isDemoQueryActive(window.location.search);
}

export class InviteOnlyError extends Error {
  readonly isInviteOnly = true;
  constructor(message = INVITE_ONLY_MESSAGE) {
    super(message);
    this.name = 'InviteOnlyError';
  }
}

function isRlsRejection(error: { code?: string; message?: string; status?: number } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    error.code === '42501' ||
    error.status === 403 ||
    msg.includes('row-level security') ||
    msg.includes('permission denied') ||
    msg.includes('violates row-level') ||
    msg.includes('allowed_emails')
  );
}

// --- Local Demo Mode Helpers ---
function readDemoProfiles(): PublicProfile[] {
  try {
    const raw = localStorage.getItem(DEMO_PROFILES_STORAGE_KEY);
    if (!raw) return [...DEMO_PROFILES];
    const parsed = JSON.parse(raw) as PublicProfile[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEMO_PROFILES];
    return parsed;
  } catch {
    return [...DEMO_PROFILES];
  }
}

function writeDemoProfiles(profiles: PublicProfile[]): void {
  try {
    localStorage.setItem(DEMO_PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota warnings in demo fallback
  }
}

function readDemoEntries(): JournalEntry[] {
  try {
    const raw = localStorage.getItem(DEMO_ENTRIES_STORAGE_KEY);
    if (!raw) return [...DEMO_ENTRIES];
    const parsed = JSON.parse(raw) as JournalEntry[];
    if (!Array.isArray(parsed)) return [...DEMO_ENTRIES];
    return parsed;
  } catch {
    return [...DEMO_ENTRIES];
  }
}

function writeDemoEntries(entries: JournalEntry[]): void {
  try {
    localStorage.setItem(DEMO_ENTRIES_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Fallback if localStorage is full (e.g. many large demo photos)
  }
}

function hydrateAuthors(entries: JournalEntry[], profiles: PublicProfile[]): JournalEntry[] {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  return sortEntriesChronologically(
    entries.map((entry) => ({
      ...entry,
      author: byId.get(entry.user_id),
    }))
  );
}

// --- Public Reads (No Sign-In Required) ---
export async function fetchAllPublicData(options?: {
  demoReadOnly?: boolean;
}): Promise<{
  profiles: PublicProfile[];
  entries: JournalEntry[];
}> {
  if (options?.demoReadOnly || isReadOnlyDemo()) {
    const profiles = [...DEMO_PROFILES];
    const entries = hydrateAuthors([...DEMO_ENTRIES], profiles);
    return { profiles, entries };
  }

  if (!isSupabaseConfigured || !supabase) {
    const profiles = readDemoProfiles();
    const entries = hydrateAuthors(readDemoEntries(), profiles);
    return { profiles, entries };
  }

  const [profilesRes, entriesRes] = await Promise.all([
    supabase
      .from('profiles')
      .select(PUBLIC_PROFILE_COLUMNS)
      .order('display_name', { ascending: true }),
    supabase
      .from('entries')
      .select(
        'id, user_id, place_name, title, story, lat, lng, entry_date, entry_time, weather, category, photo_urls, created_at'
      )
      .order('entry_date', { ascending: false })
      .order('entry_time', { ascending: false }),
  ]);

  if (profilesRes.error) {
    throw new Error(profilesRes.error.message || 'Could not load squad profiles.');
  }
  if (entriesRes.error) {
    throw new Error(entriesRes.error.message || 'Could not load journal entries.');
  }

  const profiles = (profilesRes.data ?? []) as PublicProfile[];
  const rawEntries = (entriesRes.data ?? []).map((row) => ({
    ...row,
    photo_urls: Array.isArray(row.photo_urls) ? row.photo_urls : [],
  })) as JournalEntry[];

  return {
    profiles,
    entries: hydrateAuthors(rawEntries, profiles),
  };
}

// --- Authentication & Whitelisted Profile Upsert ---
export async function signInWithGoogle(): Promise<void> {
  if (isReadOnlyDemo()) throw new Error(DEMO_READONLY_MESSAGE);
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) {
    throw new Error(error.message || 'Could not start Google sign-in.');
  }
}

export async function signOutUser(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Could not sign out.');
  }
}

/**
 * Ensures the signed-in Google user has a row in `profiles`.
 * Preserves existing display_name / bio / avatar_sprite if already present.
 * Normalizes email comparison against `allowed_emails` and throws InviteOnlyError
 * ONLY when the allowlist query succeeds and finds no matching email.
 */
export async function ensureProfileForSignedInUser(user: User): Promise<PublicProfile> {
  if (!supabase) {
    const profiles = readDemoProfiles();
    return profiles.find((p) => p.id === DEMO_CURRENT_USER_ID) ?? profiles[0];
  }

  // Check if profile already exists (public columns only)
  const existingRes = await supabase
    .from('profiles')
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();

  if (existingRes.error) {
    // Do not assume a transient network/refresh error means the user is new or uninvited.
    console.error('[Auth] profiles lookup failed:', existingRes.error);
    throw new Error(existingRes.error.message || 'Could not load your profile.');
  }

  if (existingRes.data) {
    return existingRes.data as PublicProfile;
  }

  const normalizedEmail = normalizeEmail(user.email);

  // Explicitly verify allowlist with normalized (.trim().toLowerCase()) comparison.
  const allowlistRes = await supabase
    .from('allowed_emails')
    .select('email');

  const allowlistCheck = evaluateAllowlistCheck({
    userEmail: normalizedEmail,
    rows: allowlistRes.data as Array<{ email?: string | null }> | null,
    error: allowlistRes.error,
  });

  if (allowlistCheck.status === 'error') {
    console.error('[Auth] allowed_emails check failed:', allowlistCheck.error);
    throw new Error(
      allowlistCheck.error.message || 'Could not verify your invite status right now.'
    );
  }

  if (allowlistCheck.status === 'not-invited') {
    throw new InviteOnlyError(INVITE_ONLY_MESSAGE);
  }

  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const rawName =
    (typeof meta?.full_name === 'string' && meta.full_name) ||
    (typeof meta?.name === 'string' && meta.name) ||
    (normalizedEmail ? normalizedEmail.split('@')[0] : 'Friend');

  const upsertRes = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        display_name: rawName.trim().slice(0, 60),
        email: normalizedEmail,
        avatar_sprite: 'avatar_1' as AvatarSpriteKey,
      },
      { onConflict: 'id' }
    )
    .select(PUBLIC_PROFILE_COLUMNS)
    .single();

  if (upsertRes.error) {
    // Allowlist query already succeeded and matched, so log the exact DB error
    // instead of falsely showing the Invite-Only Diary modal.
    console.error('[Auth] profiles upsert failed for invited user:', upsertRes.error);
    throw new Error(upsertRes.error.message || 'Could not set up your friend profile.');
  }

  return upsertRes.data as PublicProfile;
}

export async function updateMyProfile(
  userId: string,
  updates: { display_name: string; bio: string; avatar_sprite: AvatarSpriteKey }
): Promise<PublicProfile> {
  const cleanName = updates.display_name.trim().slice(0, 60);
  const cleanBio = updates.bio.trim().slice(0, 200);
  if (!cleanName) {
    throw new Error('Display name cannot be empty.');
  }

  if (isReadOnlyDemo()) {
    throw new Error(DEMO_READONLY_MESSAGE);
  }

  if (!isSupabaseConfigured || !supabase) {
    const profiles = readDemoProfiles();
    const updated = profiles.map((p) =>
      p.id === userId
        ? { ...p, display_name: cleanName, bio: cleanBio || null, avatar_sprite: updates.avatar_sprite }
        : p
    );
    writeDemoProfiles(updated);
    const mine = updated.find((p) => p.id === userId);
    if (!mine) throw new Error('Profile not found.');
    return mine;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: cleanName,
      bio: cleanBio || null,
      avatar_sprite: updates.avatar_sprite,
    })
    .eq('id', userId)
    .select(PUBLIC_PROFILE_COLUMNS)
    .single();

  if (error) {
    if (isRlsRejection(error)) {
      throw new InviteOnlyError(INVITE_ONLY_MESSAGE);
    }
    throw new Error(error.message || 'Could not update profile.');
  }

  return data as PublicProfile;
}

// --- Photo Uploads to Supabase Storage (`entry-photos`) ---
async function uploadPhotos(userId: string, photos: CompressedPhoto[]): Promise<string[]> {
  if (photos.length === 0) return [];

  if (!isSupabaseConfigured || !supabase) {
    // Store compressed data URLs in local Demo Mode so photos survive reload
    return Promise.all(photos.map((photo) => blobToDataUrl(photo.blob)));
  }

  const uploadedUrls: string[] = [];
  for (const photo of photos) {
    const ext = photo.mimeType === 'image/webp' ? 'webp' : 'jpg';
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(path, photo.blob, {
        contentType: photo.mimeType,
        cacheControl: '31536000',
        upsert: false,
      });

    if (uploadError) {
      if (isRlsRejection(uploadError)) {
        throw new InviteOnlyError(INVITE_ONLY_MESSAGE);
      }
      throw new Error(uploadError.message || 'Photo upload failed.');
    }

    const { data: publicUrlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(path);
    uploadedUrls.push(publicUrlData.publicUrl);
  }
  return uploadedUrls;
}

async function removeStoragePathsGracefully(paths: string[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase || paths.length === 0) return;
  try {
    const { error } = await supabase.storage.from(STORAGE_BUCKET).remove(paths);
    if (error) {
      console.warn('Could not remove orphaned entry photo(s):', error.message);
    }
  } catch (err) {
    console.warn('Orphaned photo cleanup skipped:', err);
  }
}

// --- Entry Mutations ---
export async function createEntry(
  userId: string,
  input: EntryDraftInput
): Promise<JournalEntry> {
  if (isReadOnlyDemo()) {
    throw new Error(DEMO_READONLY_MESSAGE);
  }
  const newPhotoUrls = await uploadPhotos(userId, input.new_photos ?? []);
  const combinedUrls = [...(input.existing_photo_urls ?? []), ...newPhotoUrls];

  if (!isSupabaseConfigured || !supabase) {
    const entries = readDemoEntries();
    const profiles = readDemoProfiles();
    const entry: JournalEntry = {
      id: `demo-entry-${crypto.randomUUID()}`,
      user_id: userId,
      place_name: input.place_name.trim(),
      title: input.title?.trim() ? input.title.trim() : null,
      story: input.story.trim(),
      lat: input.lat,
      lng: input.lng,
      entry_date: input.entry_date,
      entry_time: input.entry_time.slice(0, 5),
      weather: input.weather,
      category: input.category,
      photo_urls: combinedUrls,
      created_at: new Date().toISOString(),
    };
    const next = [entry, ...entries];
    writeDemoEntries(next);
    return { ...entry, author: profiles.find((p) => p.id === userId) };
  }

  const { data, error } = await supabase
    .from('entries')
    .insert({
      user_id: userId,
      place_name: input.place_name.trim(),
      title: input.title?.trim() ? input.title.trim() : null,
      story: input.story.trim(),
      lat: input.lat,
      lng: input.lng,
      entry_date: input.entry_date,
      entry_time: input.entry_time.slice(0, 5),
      weather: input.weather,
      category: input.category,
      photo_urls: combinedUrls,
    })
    .select(
      'id, user_id, place_name, title, story, lat, lng, entry_date, entry_time, weather, category, photo_urls, created_at'
    )
    .single();

  if (error) {
    if (isRlsRejection(error)) {
      throw new InviteOnlyError(INVITE_ONLY_MESSAGE);
    }
    throw new Error(error.message || 'Could not save entry.');
  }

  return data as JournalEntry;
}

export async function updateEntry(
  userId: string,
  entryId: string,
  input: EntryDraftInput,
  previousPhotoUrls?: string[]
): Promise<JournalEntry> {
  if (isReadOnlyDemo()) {
    throw new Error(DEMO_READONLY_MESSAGE);
  }

  // Resolve prior photo list so removed files can be cleaned up after save succeeds
  let oldPhotoUrls: string[] = previousPhotoUrls ?? [];
  if (isSupabaseConfigured && supabase && previousPhotoUrls === undefined) {
    try {
      const { data: existingRow } = await supabase
        .from('entries')
        .select('photo_urls')
        .eq('id', entryId)
        .eq('user_id', userId)
        .maybeSingle();
      if (Array.isArray(existingRow?.photo_urls)) {
        oldPhotoUrls = existingRow.photo_urls as string[];
      }
    } catch {
      // Ignore pre-read error; the update below remains authoritative
    }
  }

  const newPhotoUrls = await uploadPhotos(userId, input.new_photos ?? []);
  const combinedUrls = [...(input.existing_photo_urls ?? []), ...newPhotoUrls];

  if (!isSupabaseConfigured || !supabase) {
    const entries = readDemoEntries();
    const profiles = readDemoProfiles();
    let updatedItem: JournalEntry | null = null;
    const next = entries.map((item) => {
      if (item.id !== entryId || item.user_id !== userId) return item;
      updatedItem = {
        ...item,
        place_name: input.place_name.trim(),
        title: input.title?.trim() ? input.title.trim() : null,
        story: input.story.trim(),
        lat: input.lat,
        lng: input.lng,
        entry_date: input.entry_date,
        entry_time: input.entry_time.slice(0, 5),
        weather: input.weather,
        category: input.category,
        photo_urls: combinedUrls,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      throw new Error('Could not find that entry to update.');
    }
    writeDemoEntries(next);
    return { ...(updatedItem as JournalEntry), author: profiles.find((p) => p.id === userId) };
  }

  const { data, error } = await supabase
    .from('entries')
    .update({
      place_name: input.place_name.trim(),
      title: input.title?.trim() ? input.title.trim() : null,
      story: input.story.trim(),
      lat: input.lat,
      lng: input.lng,
      entry_date: input.entry_date,
      entry_time: input.entry_time.slice(0, 5),
      weather: input.weather,
      category: input.category,
      photo_urls: combinedUrls,
    })
    .eq('id', entryId)
    .eq('user_id', userId)
    .select(
      'id, user_id, place_name, title, story, lat, lng, entry_date, entry_time, weather, category, photo_urls, created_at'
    )
    .single();

  if (error) {
    if (isRlsRejection(error)) {
      throw new InviteOnlyError(INVITE_ONLY_MESSAGE);
    }
    throw new Error(error.message || 'Could not update entry.');
  }

  const removedPaths = getRemovedPhotoPaths(oldPhotoUrls, combinedUrls, STORAGE_BUCKET);
  if (removedPaths.length > 0) {
    await removeStoragePathsGracefully(removedPaths);
  }

  return data as JournalEntry;
}

export async function deleteEntry(
  userId: string,
  entryId: string,
  photoUrls?: string[]
): Promise<void> {
  if (isReadOnlyDemo()) {
    throw new Error(DEMO_READONLY_MESSAGE);
  }
  if (!isSupabaseConfigured || !supabase) {
    const entries = readDemoEntries();
    const next = entries.filter((item) => !(item.id === entryId && item.user_id === userId));
    writeDemoEntries(next);
    return;
  }

  let knownPhotoUrls: string[] = photoUrls ?? [];
  if (photoUrls === undefined) {
    try {
      const { data: existingRow } = await supabase
        .from('entries')
        .select('photo_urls')
        .eq('id', entryId)
        .eq('user_id', userId)
        .maybeSingle();
      if (Array.isArray(existingRow?.photo_urls)) {
        knownPhotoUrls = existingRow.photo_urls as string[];
      }
    } catch {
      // Ignore pre-read error; proceed with entry deletion
    }
  }

  const { error } = await supabase
    .from('entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId);

  if (error) {
    if (isRlsRejection(error)) {
      throw new InviteOnlyError(INVITE_ONLY_MESSAGE);
    }
    throw new Error(error.message || 'Could not delete entry.');
  }

  const pathsToRemove = extractStoragePathsFromUrls(knownPhotoUrls, STORAGE_BUCKET);
  if (pathsToRemove.length > 0) {
    await removeStoragePathsGracefully(pathsToRemove);
  }
}

export function getDemoCurrentUserId(): string {
  return DEMO_CURRENT_USER_ID;
}

// --- Free Place Search (Photon primary biased to map view, Nominatim fallback) ---
export type { PlaceSearchResult };

export async function searchPlaces(
  query: string,
  options?: {
    lat?: number;
    lng?: number;
    signal?: AbortSignal;
  }
): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const signal = options?.signal;
  const photonUrl = buildPhotonSearchUrl(trimmed, options?.lat, options?.lng, 6);

  try {
    const res = await fetch(photonUrl, {
      signal,
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`Photon search returned HTTP ${res.status}`);
    }
    const payload = (await res.json()) as PhotonResponse;
    return parsePhotonFeatures(payload);
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' || signal?.aborted) {
      throw err;
    }
    return searchPlacesNominatim(trimmed, signal);
  }
}

export async function searchPlacesNominatim(
  query: string,
  signal?: AbortSignal
): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&q=${encodeURIComponent(
    trimmed
  )}`;
  const res = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error('Place search is temporarily unavailable. Try tapping the map instead.');
  }
  const rows = (await res.json()) as Array<{
    place_id: number;
    display_name: string;
    name?: string;
    lat: string;
    lon: string;
  }>;
  return rows
    .map((row): PlaceSearchResult | null => {
      const lat = Number(row.lat);
      const lng = Number(row.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      const parts = row.display_name.split(',').map((s) => s.trim());
      const shortName = row.name?.trim() || parts[0] || row.display_name;
      const areaLabel = parts
        .filter((part) => part.toLowerCase() !== shortName.toLowerCase())
        .slice(0, 2)
        .join(', ');
      return {
        id: String(row.place_id),
        display_name: areaLabel ? `${shortName} — ${areaLabel}` : shortName,
        short_name: shortName,
        area_label: areaLabel || undefined,
        lat,
        lng,
      };
    })
    .filter((item): item is PlaceSearchResult => item !== null);
}
