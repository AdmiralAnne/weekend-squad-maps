import React from 'react';
import { CREATOR_INFO, isSafeExternalUrl } from '../config/creator';
import { UI_SPRITES } from '../config/uiSprites';
import { SpriteIcon } from './SpriteIcon';

interface CreditsInfoViewProps {
  onBackToMap: () => void;
  onOpenPrivacy: () => void;
}

export const CreditsInfoView: React.FC<CreditsInfoViewProps> = ({
  onBackToMap,
  onOpenPrivacy,
}) => {
  const links: Array<{ label: string; href: string; external?: boolean }> = [];
  if (isSafeExternalUrl(CREATOR_INFO.portfolioUrl)) {
    links.push({
      label: 'Portfolio',
      href: CREATOR_INFO.portfolioUrl.trim(),
      external: true,
    });
  }
  if (isSafeExternalUrl(CREATOR_INFO.githubUrl)) {
    links.push({
      label: 'GitHub',
      href: CREATOR_INFO.githubUrl.trim(),
      external: true,
    });
  }
  if (CREATOR_INFO.socialLabel.trim() && isSafeExternalUrl(CREATOR_INFO.socialUrl)) {
    links.push({
      label: CREATOR_INFO.socialLabel.trim(),
      href: CREATOR_INFO.socialUrl.trim(),
      external: true,
    });
  }
  if (CREATOR_INFO.contactEmail.trim()) {
    links.push({
      label: CREATOR_INFO.contactEmail.trim(),
      href: `mailto:${CREATOR_INFO.contactEmail.trim()}`,
      external: false,
    });
  }

  return (
    <div className="h-full overflow-y-auto px-3 pt-[72px] pb-24 sm:px-4">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToMap}
            className="pixel-btn inline-flex items-center gap-1.5 bg-[#FFF7EF] px-3 py-2 font-pixel text-[10px] text-[#2B2118] min-h-[40px] cursor-pointer"
          >
            <SpriteIcon name="ui/chevron-left" size={14} decorative />
            <span>Back to Map</span>
          </button>
        </div>

        <article className="pixel-card p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex items-center gap-4">
            <span className="h-14 w-14 shrink-0 bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px] flex items-center justify-center overflow-hidden">
              <span
                role="img"
                aria-label={UI_SPRITES.marji.alt}
                className="sprite-4frame-animated inline-block shrink-0 select-none pixelated"
                style={{
                  width: 44,
                  height: 44,
                  imageRendering: 'pixelated',
                  backgroundImage: `url(${UI_SPRITES.marji.path})`,
                  backgroundSize: '400% 100%',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: '0% 0%',
                }}
              />
            </span>
            <div className="min-w-0">
              <h1 className="font-sans text-lg font-bold tracking-tight text-[#2B2118]">
                Credits &amp; Info
              </h1>
              <p className="mt-0.5 font-sans text-xs font-medium tracking-tight text-[#786756]">
                Weekend Squad Maps
              </p>
            </div>
          </div>

          {/* Creator card section */}
          <div className="border-t border-[#D8CFC2] pt-4 space-y-2">
            <p className="font-sans text-[11px] font-semibold tracking-tight text-[#786756] uppercase">Made by</p>
            <p className="font-sans text-base font-bold tracking-tight text-[#2B2118]">{CREATOR_INFO.name}</p>
            <p className="font-sans text-xs tracking-tight text-[#786756]">{CREATOR_INFO.role}</p>
            <p className="pt-1 font-sans text-sm leading-relaxed text-[#4A3B2D]">
              {CREATOR_INFO.note}
            </p>

            {links.length > 0 && (
              <div className="pt-3 flex flex-wrap gap-2">
                {links.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target={link.external ? '_blank' : undefined}
                    rel={link.external ? 'noopener noreferrer' : undefined}
                    className="pixel-btn inline-flex items-center bg-[#F6ECDF] hover:bg-[#F7E1AE] px-3 py-1.5 font-pixel text-[10px] text-[#2B2118] whitespace-nowrap"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Map & typography credits */}
          <div className="border-t border-[#D8CFC2] pt-4 space-y-1.5 font-sans text-xs text-[#5C4B3B] leading-relaxed">
            <p className="font-bold text-[#786756]">Acknowledgements</p>
            <p>
              Map data by{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#2B2118]"
              >
                OpenStreetMap contributors
              </a>{' '}
              · Map engine by{' '}
              <a
                href="https://leafletjs.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#2B2118]"
              >
                Leaflet
              </a>
              .
            </p>
            <p>Typeset in Silkscreen and DM Sans.</p>
          </div>

          {/* Discrete privacy link at the bottom */}
          <div className="border-t border-[#D8CFC2] pt-4 flex items-center justify-between font-sans text-xs text-[#786756]">
            <span>Invite-only friend journal</span>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onOpenPrivacy();
              }}
              className="underline underline-offset-2 hover:text-[#2B2118] transition-colors cursor-pointer"
            >
              Privacy
            </a>
          </div>
        </article>
      </div>
    </div>
  );
};
