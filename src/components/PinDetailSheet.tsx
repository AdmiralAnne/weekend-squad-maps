import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getWeatherSprite } from '../sprites/manifest';
import type { JournalEntry } from '../types';
import {
  formatEntryDate,
  formatEntryTime,
  isSafePhotoUrl,
  splitStoryParagraphs,
} from '../utils/format';
import { AvatarSprite } from './AvatarSprite';
import { PhotoLightbox } from './PhotoLightbox';
import { PinSprite } from './PinSprite';
import { ProgressivePhoto } from './ProgressivePhoto';
import { SpriteIcon } from './SpriteIcon';
import { UiSprite } from './UiSprite';

interface PinDetailSheetProps {
  entry: JournalEntry;
  canEdit: boolean;
  lightboxOpen?: boolean;
  onLightboxOpenChange?: (open: boolean) => void;
  onClose: () => void;
  onEdit: (entry: JournalEntry) => void;
  onRequestDelete: (entry: JournalEntry) => void;
  onOpenAuthor: (userId: string) => void;
}

type SheetSnap = 'peek' | 'expanded';

export const PinDetailSheet: React.FC<PinDetailSheetProps> = ({
  entry,
  canEdit,
  lightboxOpen: controlledLightboxOpen,
  onLightboxOpenChange,
  onClose,
  onEdit,
  onRequestDelete,
  onOpenAuthor,
}) => {
  const [snap, setSnap] = useState<SheetSnap>('peek');
  const [photoIndex, setPhotoIndex] = useState(0);
  const [internalLightboxOpen, setInternalLightboxOpen] = useState(false);
  const lightboxOpen = controlledLightboxOpen ?? internalLightboxOpen;
  const setLightboxOpen = useCallback(
    (next: boolean) => {
      if (onLightboxOpenChange) {
        onLightboxOpenChange(next);
      } else {
        setInternalLightboxOpen(next);
      }
    },
    [onLightboxOpenChange]
  );

  // Drag-handle gesture state (mobile only)
  const dragStartYRef = useRef<number | null>(null);
  const dragDeltaYRef = useRef(0);
  const dragStartHeightRef = useRef<number | null>(null);
  const didDragMoveRef = useRef(false);
  const suppressClickRef = useRef(false);
  const [dragHeightPx, setDragHeightPx] = useState<number | null>(null);

  const sheetRef = useRef<HTMLElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const photos = entry.photo_urls.filter(isSafePhotoUrl);
  const paragraphs = splitStoryParagraphs(entry.story);

  // Reset to Peek state and first photo whenever a different entry is opened
  useEffect(() => {
    setSnap('peek');
    setPhotoIndex(0);
    setLightboxOpen(false);
    setDragHeightPx(null);
    if (carouselRef.current) {
      carouselRef.current.scrollLeft = 0;
    }
  }, [entry.id, setLightboxOpen]);

  // Escape closes sheet (when lightbox isn't open)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !lightboxOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, onClose]);

  const handleCarouselScroll = useCallback(() => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(photos.length - 1, nextIdx));
    setPhotoIndex(clamped);
  }, [photos.length]);

  const scrollToPhoto = (idx: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const target = Math.max(0, Math.min(photos.length - 1, idx));
    el.scrollTo({ left: target * el.clientWidth, behavior: 'smooth' });
    setPhotoIndex(target);
  };

  // Keep carousel scroll offset aligned when lightbox changes index externally
  const handleLightboxIndexChange = (nextIdx: number) => {
    setPhotoIndex(nextIdx);
    const el = carouselRef.current;
    if (el) {
      el.scrollLeft = nextIdx * el.clientWidth;
    }
  };

  // Pointer drag handlers for mobile Peek <-> Expanded handle
  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 1024) return;
    dragStartYRef.current = e.clientY;
    dragDeltaYRef.current = 0;
    didDragMoveRef.current = false;
    dragStartHeightRef.current = sheetRef.current?.getBoundingClientRect().height ?? null;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || dragStartHeightRef.current === null) return;
    const deltaY = e.clientY - dragStartYRef.current;
    dragDeltaYRef.current = deltaY;
    if (Math.abs(deltaY) > 6) {
      didDragMoveRef.current = true;
    }
    const minH = 170;
    const maxH = Math.max(320, window.innerHeight - 114);
    const nextH = Math.max(minH, Math.min(maxH, dragStartHeightRef.current - deltaY));
    setDragHeightPx(nextH);
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const deltaY = dragDeltaYRef.current;
    const wasDrag = didDragMoveRef.current;

    dragStartYRef.current = null;
    dragStartHeightRef.current = null;
    dragDeltaYRef.current = 0;
    didDragMoveRef.current = false;
    setDragHeightPx(null);

    if (!wasDrag) {
      // Let the native click event toggle Peek <-> Expanded cleanly
      return;
    }

    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 80);

    if (deltaY < -36) {
      setSnap('expanded');
    } else if (deltaY > 36) {
      setSnap('peek');
    }
  };

  const handleDragHandleClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setSnap((prev) => (prev === 'peek' ? 'expanded' : 'peek'));
  };

  const authorName = entry.author?.display_name ?? 'Squad Friend';
  const weatherSprite = getWeatherSprite(entry.weather);
  const isExpanded = snap === 'expanded';

  const mobileHeightClass = isExpanded
    ? 'h-[85dvh] max-h-[calc(100dvh-118px)]'
    : 'h-[35dvh] min-h-[218px] max-h-[312px]';

  return (
    <>
      <aside
        ref={sheetRef}
        data-sheet-state={snap}
        aria-label={`Memory at ${entry.place_name}`}
        style={dragHeightPx !== null ? { height: `${dragHeightPx}px` } : undefined}
        className={`fixed inset-x-0 bottom-[62px] z-[850] flex flex-col bg-[#FFF7EF] border-t border-[#D8CFC2] rounded-t-[6px] shadow-[0_-6px_18px_rgba(43,33,24,0.10)] overflow-hidden ${
          dragHeightPx !== null ? 'transition-none' : 'transition-[height] duration-200 ease-out'
        } animate-sheet-rise ${mobileHeightClass} lg:inset-x-auto lg:left-auto lg:right-4 lg:top-[66px] lg:bottom-20 lg:w-[410px] lg:h-auto lg:min-h-0 lg:max-h-none lg:border lg:border-[#D8CFC2] lg:shadow-[4px_4px_0_rgba(43,33,24,0.12)] lg:rounded-[2px] lg:transition-none`}
      >
        {/* Soft tinted header + mobile drag handle pill */}
        <div className="shrink-0 bg-[#F5ECE0] border-b border-[#D8CFC2]">
          {/* Mobile drag handle (tap or swipe up/down to toggle Peek / Expanded) */}
          <div
            role="button"
            tabIndex={0}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Collapse memory sheet to peek view' : 'Expand memory sheet'}
            onClick={handleDragHandleClick}
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSnap((prev) => (prev === 'peek' ? 'expanded' : 'peek'));
              }
            }}
            className="flex flex-col items-center justify-center pt-2.5 pb-1.5 touch-none select-none cursor-grab active:cursor-grabbing lg:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-[#2B2118]/28" />
          </div>

          <div className="px-4 pt-1.5 lg:pt-3 pb-3 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 bg-[#FFF7EF] border border-[#D8CFC2] rounded-[2px] px-1.5 py-0.5 font-pixel text-[9px] text-[#2B2118] uppercase tracking-wide">
                  <PinSprite category={entry.category} size={16} decorative />
                  <span>{entry.category}</span>
                </span>
                <span className="inline-flex items-center gap-1 bg-[#FFF7EF] border border-[#D8CFC2] rounded-[2px] px-1.5 py-0.5 font-pixel text-[9px] text-[#5C4B3B]">
                  <SpriteIcon name={weatherSprite} size={12} decorative />
                  <span className="truncate">{entry.weather}</span>
                </span>
              </div>
              <h2 className="mt-2 font-sans text-[19px] font-semibold leading-[1.28] tracking-[-0.02em] text-[#2B2118] truncate">
                {entry.place_name}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close entry card"
              onClick={onClose}
              className="pixel-btn bg-[#FFF7EF] p-2 shrink-0 min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
            >
              <UiSprite name="close" size={15} />
            </button>
          </div>
        </div>

        {/* Mobile PEEK summary view (hidden when Expanded or on desktop) */}
        {!isExpanded && (
          <div className="flex-1 min-h-0 px-4 py-3 flex items-center justify-between gap-3 overflow-hidden lg:hidden">
            <button
              type="button"
              onClick={() => setSnap('expanded')}
              aria-label="Tap to read full memory"
              className="flex-1 min-w-0 text-left flex flex-col justify-center gap-1.5 cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-8 w-8 items-center justify-center bg-[#F5ECE0] rounded-[2px] shrink-0">
                  <AvatarSprite avatar={entry.author?.avatar_sprite} size={24} decorative />
                </span>
                <div className="min-w-0">
                  <div className="font-sans text-[13px] font-bold tracking-tight text-[#2B2118] truncate">
                    {authorName}
                  </div>
                  <div className="font-sans text-[11px] tracking-tight text-[#786756] tabular-nums truncate">
                    {formatEntryDate(entry.entry_date)} · {formatEntryTime(entry.entry_time)}
                  </div>
                </div>
              </div>
              <p className="font-sans text-[13.5px] leading-[1.45] tracking-[-0.005em] text-[#4A3B2D] line-clamp-2">
                {entry.title || paragraphs[0] || ''}
              </p>
              <span className="font-sans text-[11px] font-semibold tracking-tight text-[#C96A4B]">
                Swipe up or tap to read more
              </span>
            </button>

            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => setSnap('expanded')}
                aria-label={`Preview photo of ${entry.place_name}`}
                className="relative h-[86px] w-[86px] shrink-0 rounded-[2px] overflow-hidden bg-[#F5ECE0] cursor-pointer"
              >
                <ProgressivePhoto
                  src={photos[0]}
                  alt={`${entry.place_name} thumbnail`}
                  eager
                />
                {photos.length > 1 && (
                  <span className="absolute bottom-1 right-1 bg-[#2B2118]/70 text-[#FFF7EF] font-sans text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-[2px]">
                    1/{photos.length}
                  </span>
                )}
              </button>
            )}
          </div>
        )}

        {/* Full journal content (Expanded on mobile, always shown on desktop) */}
        <div
          className={`flex-1 overflow-y-auto px-4 py-4 space-y-4 ${
            isExpanded ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Borderless author row with soft tinted avatar slot */}
          <div className="pb-3 border-b border-[#D8CFC2]">
            <button
              type="button"
              onClick={() => onOpenAuthor(entry.user_id)}
              className="flex items-center gap-2.5 text-left group cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center bg-[#F5ECE0] rounded-[2px] shrink-0">
                <AvatarSprite avatar={entry.author?.avatar_sprite} size={28} decorative />
              </span>
              <div className="min-w-0">
                <div className="font-sans text-[13px] font-bold tracking-tight text-[#2B2118] group-hover:text-[#C96A4B] transition-colors truncate">
                  {authorName}
                </div>
                <div className="font-sans text-[11px] tracking-tight text-[#786756] tabular-nums">
                  {formatEntryDate(entry.entry_date)} · {formatEntryTime(entry.entry_time)}
                </div>
              </div>
            </button>
          </div>

          {/* Clean scroll-snap photo carousel (no box border, no arrow overlays, no zoom label) */}
          {photos.length > 0 && (
            <div>
              <div className="relative rounded-[2px] overflow-hidden bg-[#F5ECE0]">
                <div
                  ref={carouselRef}
                  onScroll={handleCarouselScroll}
                  data-testid="photo-carousel"
                  className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
                >
                  {photos.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => {
                        setPhotoIndex(idx);
                        setLightboxOpen(true);
                      }}
                      aria-label={`Open photo ${idx + 1} of ${entry.place_name} fullscreen`}
                      className="block w-full shrink-0 snap-center aspect-[4/3] bg-[#E8D9C5] cursor-zoom-in"
                    >
                      <ProgressivePhoto
                        src={url}
                        alt={`${entry.place_name} photo ${idx + 1}`}
                        eager={idx === 0}
                      />
                    </button>
                  ))}
                </div>

                {/* Unobtrusive expand button in top-right corner */}
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Expand photo ${photoIndex + 1} fullscreen`}
                  title="Open fullscreen"
                  className="absolute top-2 right-2 h-8 w-8 flex items-center justify-center rounded-[2px] bg-[#2B2118]/55 hover:bg-[#2B2118]/80 text-[#FFF7EF] transition-colors cursor-pointer"
                >
                  <UiSprite name="expand" size={16} invert />
                </button>
              </div>

              {/* Subtle centered pagination dots below photo */}
              {photos.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Photo slides"
                  className="mt-2.5 flex items-center justify-center gap-1.5"
                >
                  {photos.map((_, idx) => {
                    const active = idx === photoIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`View photo ${idx + 1} of ${photos.length}`}
                        onClick={() => scrollToPhoto(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          active
                            ? 'w-4 bg-[#C96A4B]'
                            : 'w-1.5 bg-[#D8CFC2] hover:bg-[#BFB3A3]'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Optional title + calm DM Sans multi-paragraph story */}
          <article className="space-y-3">
            {entry.title && (
              <h3 className="font-sans text-[19px] font-semibold leading-[1.3] tracking-[-0.02em] text-[#2B2118]">
                {entry.title}
              </h3>
            )}
            <div className="space-y-3 font-sans text-[15px] leading-[1.68] tracking-[-0.005em] text-[#3A2D21]">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </article>

          {/* Coordinates caption (subtle journal stamp) */}
          <div className="pt-2.5 border-t border-[#D8CFC2] flex items-center justify-between font-sans text-[11px] tracking-tight text-[#786756] tabular-nums">
            <span>
              {entry.lat.toFixed(4)}, {entry.lng.toFixed(4)}
            </span>
            <span>Tap author for feed</span>
          </div>
        </div>

        {/* Owner actions (shown in Expanded on mobile, always on desktop) */}
        {canEdit && (
          <div
            className={`shrink-0 border-t border-[#D8CFC2] bg-[#F5ECE0] px-4 py-3 items-center gap-2.5 ${
              isExpanded ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="pixel-btn flex-1 bg-[#D9A441] px-3 py-2.5 font-pixel text-[11px] text-[#2B2118] inline-flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
            >
              <UiSprite name="edit" size={16} />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(entry)}
              className="pixel-btn flex-1 bg-[#FFF7EF] hover:bg-[#F7DDD3] px-3 py-2.5 font-pixel text-[11px] text-[#A64F34] inline-flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
            >
              <UiSprite name="trash" size={16} />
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
          onChangeIndex={handleLightboxIndexChange}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
};
