import React from 'react';
import { INVITE_ONLY_MESSAGE } from '../services/entriesService';
import { AvatarSprite } from './AvatarSprite';
import { SpriteIcon } from './SpriteIcon';

interface SignInModalProps {
  open: boolean;
  inviteOnlyMessage?: string | null;
  onSignIn: () => void;
  onClose: () => void;
  onOpenPrivacy?: () => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  inviteOnlyMessage,
  onSignIn,
  onClose,
  onOpenPrivacy,
}) => {
  if (!open) return null;

  const isInviteError = Boolean(inviteOnlyMessage);

  return (
    <div
      className="fixed inset-0 z-[1350] flex items-center justify-center bg-[#2B2118]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
      onClick={onClose}
    >
      <div
        className="pixel-card-lg w-full max-w-sm p-6 text-center space-y-4 animate-sheet-rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px]">
          {isInviteError ? (
            <AvatarSprite avatar="avatar_1" size={40} decorative />
          ) : (
            <SpriteIcon name="ui/lock" size={36} decorative />
          )}
        </div>

        {isInviteError ? (
          <>
            <h2
              id="signin-modal-title"
              className="font-sans text-[19px] font-semibold leading-snug tracking-[-0.02em] text-[#2B2118]"
            >
              Invite-Only Diary
            </h2>
            <p className="font-sans text-sm leading-relaxed text-[#5C4B3B]">
              {inviteOnlyMessage || INVITE_ONLY_MESSAGE}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn w-full bg-[#C96A4B] hover:bg-[#A64F34] py-3 font-pixel text-xs text-[#FFF7EF] cursor-pointer"
            >
              Got it
            </button>
          </>
        ) : (
          <>
            <h2
              id="signin-modal-title"
              className="font-sans text-[19px] font-semibold leading-snug tracking-[-0.02em] text-[#2B2118]"
            >
              Join the Journal
            </h2>
            <p className="font-sans text-sm leading-relaxed text-[#5C4B3B]">
              Sign in with Google to pin new memories, upload photos, and edit your squad
              profile.
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onSignIn}
                className="pixel-btn w-full bg-[#C96A4B] hover:bg-[#A64F34] py-3 font-pixel text-xs text-[#FFF7EF] cursor-pointer"
              >
                Sign in with Google
              </button>
              <button
                type="button"
                onClick={onClose}
                className="pixel-btn w-full bg-[#F5ECE0] hover:bg-[#EFE2D2] py-2.5 font-pixel text-[11px] text-[#2B2118] cursor-pointer"
              >
                Keep Browsing
              </button>
            </div>
            {onOpenPrivacy && (
              <div className="pt-1">
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPrivacy();
                  }}
                  className="font-sans text-[11px] tracking-tight text-[#786756] hover:text-[#2B2118] underline underline-offset-2 cursor-pointer"
                >
                  Privacy
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
