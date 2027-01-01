import type { AvatarSpriteKey } from '../types';

export interface DefaultProfilePayload {
  id: string;
  display_name: string;
  email: string;
  avatar_sprite: AvatarSpriteKey;
}

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

/**
 * Builds the default `profiles` row payload for a first-time Google OAuth user.
 * Uses Google display name (`full_name` / `name`), falling back to the email prefix
 * or `'Friend'`, and defaults `avatar_sprite` to `'avatar_1'`.
 */
export function buildDefaultProfilePayload(input: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): DefaultProfilePayload {
  const normalizedEmail = normalizeEmail(input.email);
  const meta = input.user_metadata ?? undefined;
  const emailPrefix = normalizedEmail ? normalizedEmail.split('@')[0] : '';

  const rawName =
    (typeof meta?.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta?.name === 'string' && meta.name.trim()) ||
    emailPrefix ||
    'Friend';

  return {
    id: input.id,
    display_name: rawName.trim().slice(0, 60) || 'Friend',
    email: normalizedEmail,
    avatar_sprite: 'avatar_1',
  };
}
