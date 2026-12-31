import React, { useEffect, useState } from 'react';
import { AVATAR_KEYS, AVATAR_SPRITES, resolveAvatarKey } from '../config/avatarSprites';
import type { AvatarSpriteKey, PublicProfile } from '../types';
import { AvatarSprite } from './AvatarSprite';
import { UiSprite } from './UiSprite';

interface ProfileModalProps {
  open: boolean;
  profile: PublicProfile | null;
  isDemoMode: boolean;
  onClose: () => void;
  onSave: (updates: {
    display_name: string;
    bio: string;
    avatar_sprite: AvatarSpriteKey;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  profile,
  isDemoMode,
  onClose,
  onSave,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatar, setAvatar] = useState<AvatarSpriteKey>(() =>
    resolveAvatarKey(profile?.avatar_sprite)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !profile) return;
    setDisplayName(profile.display_name);
    setBio(profile.bio ?? '');
    setAvatar(resolveAvatarKey(profile.avatar_sprite));
    setError(null);
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !profile) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ display_name: displayName, bio, avatar_sprite: avatar });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-[#2B2118]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="pixel-card-lg w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 animate-sheet-rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D8CFC2]">
          <h2
            id="profile-modal-title"
            className="font-sans text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[#2B2118]"
          >
            Your Profile
          </h2>
          <button
            type="button"
            aria-label="Close profile editor"
            onClick={onClose}
            className="pixel-btn bg-[#FFF7EF] p-1.5 cursor-pointer"
          >
            <UiSprite name="close" size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="bg-[#F7DDD3] border border-[#D49B87] rounded-[2px] px-3 py-2 font-sans text-xs font-medium text-[#7A301B]">
              {error}
            </div>
          )}

          <div>
            <span className="block text-xs font-bold text-[#2B2118] mb-2">
              Pick your pixel avatar
            </span>
            <div className="grid grid-cols-4 gap-2">
              {AVATAR_KEYS.map((key, idx) => {
                const sprite = AVATAR_SPRITES[key];
                const active = avatar === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAvatar(key)}
                    aria-label={sprite.label}
                    aria-pressed={active}
                    className={`p-2 flex flex-col items-center justify-center gap-1 min-h-[60px] cursor-pointer ${
                      active ? 'pixel-btn bg-[#F7E1AE]' : 'chip-inactive'
                    }`}
                  >
                    <AvatarSprite avatar={key} size={34} animate delayIndex={idx} />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="profile-name" className="block text-xs font-bold text-[#2B2118] mb-1.5">
              Display name
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={60}
              required
              className="pixel-input w-full px-3 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-bold text-[#2B2118] mb-1.5">
              Short bio <span className="font-normal text-[#786756]">(optional)</span>
            </label>
            <textarea
              id="profile-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
              rows={3}
              placeholder="A line about your favorite weekend spots..."
              className="pixel-input w-full px-3 py-2 font-sans text-[14px] leading-[1.6] resize-none"
            />
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="pixel-btn w-full bg-[#C96A4B] hover:bg-[#A64F34] py-3 font-pixel text-xs text-[#FFF7EF] min-h-[46px] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>

            {!isDemoMode && (
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="pixel-btn w-full bg-[#F5ECE0] hover:bg-[#EFE2D2] py-2.5 font-pixel text-[11px] text-[#5C4B3B] min-h-[42px] cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
