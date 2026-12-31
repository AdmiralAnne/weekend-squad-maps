export type EntryCategory =
  | 'Hangout'
  | 'Cafe'
  | 'Food'
  | 'Viewpoint'
  | 'At Home'
  | 'Trip';

export type EntryWeather =
  | 'Sunny'
  | 'Cloudy'
  | 'Rainy'
  | 'Breezy'
  | 'Golden Hour'
  | 'Night'
  | 'Cozy Indoor';

export type AvatarSpriteKey =
  | 'cat'
  | 'fox'
  | 'frog'
  | 'bear'
  | 'bunny'
  | 'shiba'
  | 'duck'
  | 'owl';

export type AppView = 'map' | 'compose' | 'friends' | 'credits' | 'privacy';

/**
 * Public friend profile representation.
 * PRIVACY RULE: Never select or expose `email` on public reads.
 */
export interface PublicProfile {
  id: string;
  display_name: string;
  avatar_sprite: AvatarSpriteKey | string;
  bio: string | null;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  place_name: string;
  title: string | null;
  story: string;
  lat: number;
  lng: number;
  entry_date: string; // YYYY-MM-DD
  entry_time: string; // HH:MM or HH:MM:SS
  weather: EntryWeather | string;
  category: EntryCategory | string;
  photo_urls: string[];
  created_at: string;
  author?: PublicProfile;
}

export interface FriendWithCount extends PublicProfile {
  entries_count: number;
}

export interface EntryDraftInput {
  place_name: string;
  title?: string | null;
  story: string;
  lat: number;
  lng: number;
  entry_date: string;
  entry_time: string;
  weather: EntryWeather;
  category: EntryCategory;
  existing_photo_urls?: string[];
  new_photos?: CompressedPhoto[];
}

export interface CompressedPhoto {
  id: string;
  blob: Blob;
  previewUrl: string;
  originalBytes: number;
  compressedBytes: number;
  mimeType: string;
  width: number;
  height: number;
}

export const ENTRY_CATEGORIES: EntryCategory[] = [
  'Hangout',
  'Cafe',
  'Food',
  'Viewpoint',
  'At Home',
  'Trip',
];

export const ENTRY_WEATHERS: EntryWeather[] = [
  'Sunny',
  'Cloudy',
  'Rainy',
  'Breezy',
  'Golden Hour',
  'Night',
  'Cozy Indoor',
];

export const AVATAR_SPRITE_KEYS: AvatarSpriteKey[] = [
  'cat',
  'fox',
  'frog',
  'bear',
  'bunny',
  'shiba',
  'duck',
  'owl',
];
