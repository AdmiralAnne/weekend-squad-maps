import React from 'react';
import { CREATOR_INFO } from '../config/creator';
import { SpriteIcon } from './SpriteIcon';

interface PrivacyViewProps {
  onBackToCredits: () => void;
  onBackToMap: () => void;
}

export const PrivacyView: React.FC<PrivacyViewProps> = ({
  onBackToCredits,
  onBackToMap,
}) => {
  return (
    <div className="h-full overflow-y-auto px-3 pt-[72px] pb-24 sm:px-4">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCredits}
            className="pixel-btn inline-flex items-center gap-1.5 bg-[#FFF7EF] px-3 py-2 font-pixel text-[10px] text-[#2B2118] min-h-[40px] cursor-pointer"
          >
            <SpriteIcon name="ui/chevron-left" size={14} decorative />
            <span>Credits &amp; Info</span>
          </button>

          <button
            type="button"
            onClick={onBackToMap}
            className="pixel-btn bg-[#FFF7EF] px-3 py-2 font-pixel text-[10px] text-[#2B2118] min-h-[40px] cursor-pointer"
          >
            Map
          </button>
        </div>

        <article className="pixel-card p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h1 className="font-sans text-lg font-bold tracking-tight text-[#2B2118]">
              Privacy
            </h1>
            <p className="font-sans text-xs tracking-tight text-[#786756]">
              Weekend Squad Maps · Last updated December 2026
            </p>
          </div>

          <div className="border-t border-[#D8CFC2] pt-4 space-y-3.5 font-sans text-sm leading-[1.7] text-[#3A2D21]">
            <p>
              Weekend Squad Maps is a small, invite-only memory map shared by a close
              group of friends. We only store what is needed to run the journal:
            </p>

            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Google display name &amp; email</strong> — used solely to sign
                you in and confirm you are on the friend group&apos;s invite list. Your
                email is never displayed publicly on the map or friends list.
              </li>
              <li>
                <strong>User-submitted map entries</strong> — the place names, optional
                titles, journal notes, dates, coordinates, weather tags, avatar choice,
                short bio, and photos you choose to upload for the group.
              </li>
            </ul>

            <p>
              We do not sell data, run ads, or use third-party analytics tracking. You
              can edit or delete any of your own entries at any time inside the app.
            </p>

            <p className="text-sm text-[#5C4B3B]">
              To remove your account or stored data, reach out to{' '}
              {CREATOR_INFO.contactEmail.trim() ? (
                <a
                  href={`mailto:${CREATOR_INFO.contactEmail.trim()}`}
                  className="underline hover:text-[#2B2118]"
                >
                  {CREATOR_INFO.contactEmail.trim()}
                </a>
              ) : (
                CREATOR_INFO.name
              )}
              .
            </p>
          </div>
        </article>
      </div>
    </div>
  );
};
