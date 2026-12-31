import React, { useEffect, useRef, useState } from 'react';
import { getAvatarSprite, getCategorySprite, getWeatherSprite } from '../sprites/manifest';
import type { JournalEntry } from '../types';
import {
  formatEntryDate,
  formatEntryTime,
  isSafePhotoUrl,
  splitStoryParagraphs,
} from '../utils/format';
import { PhotoLightbox } from './PhotoLightbox';
import { SpriteIcon } from './SpriteIcon';

interface PinDetailSheetProps {
  entry: JournalEntry;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (entry: JournalEntry) => void;
  onRequestDelete: (entry: JournalEntry) => void;
  onOpenAuthor: (userId: string) => void;
}

export const PinDetailSheet: React.FC<PinDetailSheetProps> = ({
  entry,
  canEdit,
  onClose,
  onEdit,
  onRequestDelete,
  onOpenAuthor,
}) => {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const photos = entry.photo_urls.filter(isSafePhotoUrl);
  const paragraphs = splitStoryParagraphs(entry.story);

  useEffect(() => {
    setPhotoIndex(0);
    setLightboxOpen(false);
  }, [entry.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !lightboxOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, onClose]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || photos.length <= 1) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (delta > 45) {
      setPhotoIndex((i) => (i - 1 + photos.length) % photos.length);
    } else if (delta < -45) {
      setPhotoIndex((i) => (i + 1) % photos.length);
    }
  };

  const authorName = entry.author?.display_name ?? 'Squad Friend';
  const avatarSprite = getAvatarSprite(entry.author?.avatar_sprite);
  const categorySprite = getCategorySprite(entry.category);
  const weatherSprite = getWeatherSprite(entry.weather);

  return (
    <>
      <aside
        aria-label={`Memory at ${entry.place_name}`}
        className="fixed inset-x-0 bottom-[62px] z-[850] max-h-[76dvh] flex flex-col bg-[#FFF7EF] border-t-2 border-x-2 border-[#2B2118] shadow-[0_-4px_0_rgba(43,33,24,0.12)] animate-sheet-rise lg:inset-x-auto lg:left-auto lg:right-4 lg:top-[76px] lg:bottom-20 lg:w-[410px] lg:max-h-none lg:border-2 lg:shadow-[4px_4px_0_#2B2118] lg:rounded-[2px]"
      >
        {/* Mobile grab affordance + sticky header */}
        <div className="shrink-0 border-b-2 border-[#2B2118] bg-[#F6ECDF] px-4 pt-2 pb-3">
          <div className="mx-auto mb-2 h-1 w-10 bg-[#2B2118]/30 lg:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-[#5C4B3B]">
                <SpriteIcon name={categorySprite} size={18} decorative />
                <span className="font-pixel text-[10px] text-[#2B2118] uppercase tracking-wide">
                  {entry.category}
                </span>
                <span aria-hidden="true">·</span>
                <SpriteIcon name={weatherSprite} size={16} decorative />
                <span className="truncate">{entry.weather}</span>
              </div>
              <h2 className="mt-1.5 font-pixel text-sm leading-snug text-[#2B2118]">
                {entry.place_name}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close entry card"
              onClick={onClose}
              className="pixel-btn bg-[#FFF7EF] p-2 shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
            >
              <SpriteIcon name="ui/close" size={16} decorative />
            </button>
          </div>
        </div>

        {/* Scrollable journal body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Author + timestamp row */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenAuthor(entry.user_id)}
              className="flex items-center gap-2.5 text-left group cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center bg-[#F6ECDF] border-2 border-[#2B2118] shadow-[2px_2px_0_#2B2118] shrink-0">
                <SpriteIcon name={avatarSprite} size={24} decorative />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#2B2118] group-hover:text-[#C96A4B] transition-colors truncate">
                  {authorName}
                </div>
                <div className="text-xs text-[#786756] tabular-nums">
                  {formatEntryDate(entry.entry_date)} · {formatEntryTime(entry.entry_time)}
                </div>
              </div>
            </button>
          </div>

          {/* Retro photo carousel */}
          {photos.length > 0 && (
            <div className="bg-[#FFFDF9] border-2 border-[#2B2118] p-2 shadow-[2px_2px_0_#2B2118]">
              <div
                className="relative overflow-hidden bg-[#E8D9C5] aspect-[4/3]"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Zoom photo ${photoIndex + 1} of ${entry.place_name}`}
                  className="block h-full w-full cursor-zoom-in"
                >
                  <img
                    src={photos[photoIndex]}
                    alt={`${entry.place_name} photo ${photoIndex + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() =>
                        setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)
                      }
                      className="pixel-btn absolute left-2 top-1/2 -translate-y-1/2 bg-[#FFF7EF]/95 p-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                    >
                      <SpriteIcon name="ui/chevron-left" size={14} decorative />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                      className="pixel-btn absolute right-2 top-1/2 -translate-y-1/2 bg-[#FFF7EF]/95 p-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                    >
                      <SpriteIcon name="ui/chevron-right" size={14} decorative />
                    </button>
                  </>
                )}
              </div>
              {photos.length > 1 && (
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#786756] tabular-nums">
                  <span>Tap photo to zoom</span>
                  <span>
                    {photoIndex + 1} / {photos.length}
                  </span>
                </div>
              )}
              {photos.length === 1 && (
                <div className="mt-1.5 text-right text-[11px] text-[#786756]">
                  Tap photo to zoom
                </div>
              )}
            </div>
          )}

          {/* Optional title + calm Lora multi-paragraph story */}
          <article className="space-y-3">
            {entry.title && (
              <h3 className="font-journal text-xl font-semibold leading-snug text-[#2B2118]">
                {entry.title}
              </h3>
            )}
            <div className="space-y-3 font-journal text-[15.5px] leading-[1.72] text-[#3A2D21]">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </article>

          {/* Coordinates caption (subtle journal stamp) */}
          <div className="pt-2 border-t border-[#2B2118]/15 flex items-center justify-between text-[11px] text-[#786756] tabular-nums">
            <span>
              {entry.lat.toFixed(4)}, {entry.lng.toFixed(4)}
            </span>
            <span>Tap author for feed</span>
          </div>
        </div>

        {/* Owner actions */}
        {canEdit && (
          <div className="shrink-0 border-t-2 border-[#2B2118] bg-[#F6ECDF] px-4 py-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="pixel-btn flex-1 bg-[#D9A441] px-3 py-2.5 font-pixel text-[11px] text-[#2B2118] inline-flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
            >
              <SpriteIcon name="ui/edit" size={14} decorative />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(entry)}
              className="pixel-btn flex-1 bg-[#FFF7EF] hover:bg-[#F7DDD3] px-3 py-2.5 font-pixel text-[11px] text-[#A64F34] inline-flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
            >
              <SpriteIcon name="ui/trash" size={14} decorative />
              <span>Delete</span>
            </button>
          </div>
        )}
      </aside>

      {lightboxOpen && photos.length > 0 && (
        <PhotoLightbox
          photos={photos}
          index={photoIndex}
          caption={entry.title || entry.place_name}
          onChangeIndex={setPhotoIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
};
