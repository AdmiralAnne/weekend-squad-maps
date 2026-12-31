import React, { useCallback, useEffect, useRef } from 'react';
import { isSafePhotoUrl } from '../utils/format';
import { ProgressivePhoto } from './ProgressivePhoto';
import { UiSprite } from './UiSprite';

interface PhotoLightboxProps {
  photos: string[];
  index: number;
  caption: string;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
}

export const PhotoLightbox: React.FC<PhotoLightboxProps> = ({
  photos,
  index,
  caption,
  onChangeIndex,
  onClose,
}) => {
  const safePhotos = photos.filter(isSafePhotoUrl);
  const clampedIndex = Math.max(0, Math.min(safePhotos.length - 1, index));
  const current = safePhotos[clampedIndex];
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const didInitScrollRef = useRef(false);

  // Position scroll-snap carousel on the initially opened photo without animation flash
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || didInitScrollRef.current) return;
    didInitScrollRef.current = true;
    el.scrollLeft = clampedIndex * el.clientWidth;
  }, [clampedIndex]);

  const scrollToSlide = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(safePhotos.length - 1, targetIdx));
      const el = scrollerRef.current;
      if (el) {
        el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
      }
      onChangeIndex(clamped);
    },
    [safePhotos.length, onChangeIndex]
  );

  const handleScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(safePhotos.length - 1, nextIdx));
    if (clamped !== clampedIndex) {
      onChangeIndex(clamped);
    }
  }, [safePhotos.length, clampedIndex, onChangeIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && safePhotos.length > 1) {
        scrollToSlide((clampedIndex - 1 + safePhotos.length) % safePhotos.length);
      }
      if (e.key === 'ArrowRight' && safePhotos.length > 1) {
        scrollToSlide((clampedIndex + 1) % safePhotos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [clampedIndex, safePhotos.length, scrollToSlide, onClose]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[1400] flex flex-col items-center justify-center bg-[#2B2118]/92 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo preview for ${caption}`}
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-4xl flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2">
            <span className="font-sans text-[15px] sm:text-[16px] font-semibold tracking-[-0.015em] text-[#FFF7EF] truncate">
              {caption}
            </span>
            {safePhotos.length > 1 && (
              <span className="shrink-0 font-sans text-xs tracking-tight text-[#FFF7EF]/75 tabular-nums">
                {clampedIndex + 1}/{safePhotos.length}
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close photo zoom"
            onClick={onClose}
            className="pixel-btn bg-[#FFF7EF] p-2 shrink-0 cursor-pointer"
          >
            <UiSprite name="close" size={16} />
          </button>
        </div>

        {/* Clean touch-swipe scroll-snap gallery with ProgressivePhoto skeleton */}
        <div className="w-full overflow-hidden rounded-[2px]">
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            data-testid="lightbox-carousel"
            className="flex w-full overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
          >
            {safePhotos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="w-full shrink-0 snap-center h-[58dvh] max-h-[640px] sm:h-[74dvh] overflow-hidden"
              >
                <ProgressivePhoto
                  src={url}
                  alt={`${caption} photo ${idx + 1}`}
                  eager={idx === clampedIndex}
                  className="h-full w-full object-contain"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Subtle centered pagination dots matching the bottom sheet carousel */}
        {safePhotos.length > 1 && (
          <div
            role="tablist"
            aria-label="Fullscreen photo slides"
            className="flex items-center justify-center gap-1.5 pt-0.5"
          >
            {safePhotos.map((_, idx) => {
              const active = idx === clampedIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`View fullscreen photo ${idx + 1} of ${safePhotos.length}`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    active
                      ? 'w-4 bg-[#C96A4B]'
                      : 'w-1.5 bg-[#FFF7EF]/45 hover:bg-[#FFF7EF]/75'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
