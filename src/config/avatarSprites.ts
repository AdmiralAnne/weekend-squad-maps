export type AvatarKey =
  | 'avatar_1'
  | 'avatar_2'
  | 'avatar_3'
  | 'avatar_4'
  | 'avatar_5'
  | 'avatar_6'
  | 'avatar_7'
  | 'avatar_8'
  | 'avatar_9'
  | 'avatar_10'
  | 'avatar_11'
  | 'avatar_12';

export interface AvatarSpriteEntry {
  key: AvatarKey;
  path: string;
  label: string;
}

/**
 * Centralized manifest for 2-frame animated horizontal avatar sprite sheets (`32×16px`,
 * two `16×16` frames side-by-side) served from `/public/sprites/avatars/`.
 */
export const AVATAR_SPRITES: Record<AvatarKey, AvatarSpriteEntry> = {
  avatar_1: { key: 'avatar_1', path: '/sprites/avatars/avatar_1.png', label: 'Avatar 1' },
  avatar_2: { key: 'avatar_2', path: '/sprites/avatars/avatar_2.png', label: 'Avatar 2' },
  avatar_3: { key: 'avatar_3', path: '/sprites/avatars/avatar_3.png', label: 'Avatar 3' },
  avatar_4: { key: 'avatar_4', path: '/sprites/avatars/avatar_4.png', label: 'Avatar 4' },
  avatar_5: { key: 'avatar_5', path: '/sprites/avatars/avatar_5.png', label: 'Avatar 5' },
  avatar_6: { key: 'avatar_6', path: '/sprites/avatars/avatar_6.png', label: 'Avatar 6' },
  avatar_7: { key: 'avatar_7', path: '/sprites/avatars/avatar_7.png', label: 'Avatar 7' },
  avatar_8: { key: 'avatar_8', path: '/sprites/avatars/avatar_8.png', label: 'Avatar 8' },
  avatar_9: { key: 'avatar_9', path: '/sprites/avatars/avatar_9.png', label: 'Avatar 9' },
  avatar_10: { key: 'avatar_10', path: '/sprites/avatars/avatar_10.png', label: 'Avatar 10' },
  avatar_11: { key: 'avatar_11', path: '/sprites/avatars/avatar_11.png', label: 'Avatar 11' },
  avatar_12: { key: 'avatar_12', path: '/sprites/avatars/avatar_12.png', label: 'Avatar 12' },
};

export const AVATAR_KEYS = Object.keys(AVATAR_SPRITES) as AvatarKey[];

const LEGACY_AVATAR_FALLBACKS: Record<string, AvatarKey> = {
  cat: 'avatar_1',
  fox: 'avatar_2',
  frog: 'avatar_3',
  bear: 'avatar_4',
  bunny: 'avatar_5',
  shiba: 'avatar_6',
  duck: 'avatar_7',
  owl: 'avatar_8',
};

/**
 * Deterministic hash fallback for any unexpected legacy key string stored in Supabase,
 * so existing profiles always resolve cleanly to one of `avatar_1`–`avatar_12`.
 */
function deterministicAvatarForString(value: string): AvatarKey {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return AVATAR_KEYS[hash % AVATAR_KEYS.length];
}

export function resolveAvatarKey(key?: string | null): AvatarKey {
  if (!key) return 'avatar_1';
  const cleaned = key
    .trim()
    .toLowerCase()
    .replace(/^avatars\//, '')
    .replace(/\.png$/i, '');

  if (!cleaned) return 'avatar_1';
  if (cleaned in AVATAR_SPRITES) {
    return cleaned as AvatarKey;
  }
  if (cleaned in LEGACY_AVATAR_FALLBACKS) {
    return LEGACY_AVATAR_FALLBACKS[cleaned];
  }
  return deterministicAvatarForString(cleaned);
}

/**
 * Safe lookup returning the animated sprite sheet definition for any valid `avatar_1`–`avatar_12`
 * key or legacy Supabase avatar key. Defaults to `avatar_1`.
 */
export function getAvatarSprite(key?: string | null): AvatarSpriteEntry {
  return AVATAR_SPRITES[resolveAvatarKey(key)];
}
