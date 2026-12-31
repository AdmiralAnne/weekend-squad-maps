import React, { useEffect } from 'react';
import { isSafePhotoUrl } from '../utils/format';
import { SpriteIcon } from './SpriteIcon';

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
  const current = safePhotos[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && safePhotos.length > 1) {
        onChangeIndex((index - 1 + safePhotos.length) % safePhotos.length);
      }
      if (e.key === 'ArrowRight' && safePhotos.length > 1) {
        onChangeIndex((index + 1) % safePhotos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, safePhotos.length, onChangeIndex, onClose]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[1400] flex flex-col items-center justify-center bg-[#2B2118]/92 p-4"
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
          <span className="font-pixel text-[11px] text-[#FFF7EF] truncate">
            {caption}
            {safePhotos.length > 1 ? ` · ${index + 1}/${safePhotos.length}` : ''}
          </span>
          <button
            type="button"
            aria-label="Close photo zoom"
            onClick={onClose}
            className="pixel-btn bg-[#FFF7EF] p-2 cursor-pointer"
          >
            <SpriteIcon name="ui/close" size={16} decorative />
          </button>
        </div>

        <div className="relative flex w-full items-center justify-center bg-[#FFF7EF] border-2 border-[#2B2118] p-2 shadow-[4px_4px_0_#000000]">
          <img
            src={current}
            alt={caption}
            referrerPolicy="no-referrer"
            className="max-h-[75vh] w-auto max-w-full object-contain"
          />

          {safePhotos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  onChangeIndex((index - 1 + safePhotos.length) % safePhotos.length)
                }
                className="pixel-btn absolute left-3 top-1/2 -translate-y-1/2 bg-[#FFF7EF]/95 p-2.5 cursor-pointer"
              >
                <SpriteIcon name="ui/chevron-left" size={18} decorative />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => onChangeIndex((index + 1) % safePhotos.length)}
                className="pixel-btn absolute right-3 top-1/2 -translate-y-1/2 bg-[#FFF7EF]/95 p-2.5 cursor-pointer"
              >
                <SpriteIcon name="ui/chevron-right" size={18} decorative />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
