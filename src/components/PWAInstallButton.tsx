import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { UiSprite } from './UiSprite';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Only hide once the app is actually running in installed/standalone mode
  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Install app"
        title="Install app"
        data-testid="pwa-install-btn"
        className={`pixel-btn bg-[#6F8F6B] text-[#FFF7EF] hover:bg-[#5E7C5A] inline-flex items-center justify-center gap-1.5 font-pixel whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'h-[36px] w-[36px] sm:w-auto sm:px-2.5 sm:py-1.5 text-[10px]'
            : 'px-3 py-2 text-[11px] min-h-[40px]'
        }`}
      >
        <UiSprite name="install" size={14} invert />
        <span className={compact ? 'hidden sm:inline' : ''}>Install</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#2B2118]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="pixel-card-lg w-full max-w-sm p-5 animate-sheet-rise"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D8CFC2]">
              <h2
                id="install-guide-title"
                className="font-sans text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[#2B2118]"
              >
                Add to Home Screen
              </h2>
              <button
                type="button"
                aria-label="Close install guide"
                onClick={() => setShowGuide(false)}
                className="pixel-btn inline-flex items-center justify-center h-8 w-8 bg-[#FFF7EF] cursor-pointer"
              >
                <UiSprite name="close" size={13} />
              </button>
            </div>
            {isIOS ? (
              <p className="mt-3 font-sans text-sm leading-relaxed text-[#5C4B3B]">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Launch Weekend Squad Maps straight from your home screen.
              </p>
            ) : (
              <p className="mt-3 font-sans text-sm leading-relaxed text-[#5C4B3B]">
                1. Open your browser menu (<strong>⋮</strong> or address bar install icon).
                <br />
                2. Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                <br />
                3. Launch Weekend Squad Maps anytime as its own app.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="pixel-btn mt-4 w-full bg-[#C96A4B] hover:bg-[#A64F34] py-2.5 font-pixel text-xs text-[#FFF7EF] cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
