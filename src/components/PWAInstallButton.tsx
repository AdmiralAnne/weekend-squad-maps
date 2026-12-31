import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { SpriteIcon } from './SpriteIcon';

interface PWAInstallButtonProps {
  compact?: boolean;
  /** When signed in, demote install button to a subtle icon-only control with dismiss option */
  subtle?: boolean;
}

const DISMISS_KEY = 'weekend_squad_maps_install_dismissed';

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  subtle = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (isInstalled || dismissed) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <>
      {subtle ? (
        <div className="inline-flex items-center rounded-[2px] border border-[#D8CFC2] bg-[#F5ECE0] shrink-0">
          <button
            type="button"
            onClick={handleClick}
            aria-label="Install app"
            title="Install app"
            className="inline-flex items-center justify-center h-[34px] w-[34px] text-[#5C4B3B] hover:bg-[#EFE2D2] transition-colors cursor-pointer"
          >
            <SpriteIcon name="ui/install" size={14} decorative />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide install button"
            title="Dismiss"
            className="inline-flex items-center justify-center h-[34px] w-[22px] border-l border-[#D8CFC2] text-[#786756] hover:bg-[#EFE2D2] transition-colors cursor-pointer"
          >
            <SpriteIcon name="ui/close" size={9} decorative />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Install app"
          className={`pixel-btn bg-[#6F8F6B] text-[#FFF7EF] hover:bg-[#5E7C5A] inline-flex items-center gap-1.5 font-pixel whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-2.5 py-1.5 text-[10px] min-h-[36px]' : 'px-3 py-2 text-[11px] min-h-[40px]'
          }`}
        >
          <SpriteIcon name="ui/install" size={14} decorative />
          <span>Install</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#2B2118]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="pixel-card-lg w-full max-w-sm p-5 animate-sheet-rise"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="ios-install-title" className="font-sans text-base font-bold tracking-tight text-[#2B2118]">
                Add to Home Screen
              </h2>
              <button
                type="button"
                aria-label="Close install guide"
                onClick={() => setShowIOSGuide(false)}
                className="inline-flex items-center justify-center h-8 w-8 rounded-[2px] border border-[#D8CFC2] bg-[#F5ECE0] hover:bg-[#EFE2D2] cursor-pointer"
              >
                <SpriteIcon name="ui/close" size={13} decorative />
              </button>
            </div>
            <p className="mt-3 font-sans text-sm leading-relaxed text-[#5C4B3B]">
              1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
              <br />
              3. Launch Weekend Squad Maps straight from your home screen.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="pixel-btn mt-4 w-full bg-[#C96A4B] py-2.5 font-pixel text-xs text-[#FFF7EF] cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
