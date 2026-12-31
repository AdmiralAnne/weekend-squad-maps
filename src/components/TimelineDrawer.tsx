import React, { useEffect, useMemo } from 'react';
import { getCategorySprite } from '../sprites/manifest';
import type { JournalEntry, PublicProfile } from '../types';
import { isSafePhotoUrl } from '../utils/format';
import {
  buildStorySnippet,
  formatShortMonthDay,
  groupEntriesByMonth,
} from '../utils/timeline';
import { ProgressivePhoto } from './ProgressivePhoto';
import { SpriteIcon } from './SpriteIcon';
import { UiSprite } from './UiSprite';

interface TimelineDrawerProps {
  open: boolean;
  entries: JournalEntry[];
  activeFriend: PublicProfile | null;
  onClose: () => void;
  onSelectEntry: (entry: JournalEntry) => void;
  onCreateFirstEntry: () => void;
  onClearFriendFilter: () => void;
}

export const TimelineDrawer: React.FC<TimelineDrawerProps> = ({
  open,
  entries,
  activeFriend,
  onClose,
  onSelectEntry,
  onCreateFirstEntry,
  onClearFriendFilter,
}) => {
  const monthGroups = useMemo(() => groupEntriesByMonth(entries), [entries]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[980] flex items-end lg:items-stretch lg:justify-end bg-[#2B2118]/32 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="timeline-drawer-title"
      onClick={onClose}
    >
      <aside
        data-testid="timeline-drawer"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[84dvh] lg:max-h-none lg:h-[100dvh] lg:w-[420px] flex flex-col bg-[#FFF7EF] border-t lg:border-t-0 lg:border-l border-[#D8CFC2] rounded-t-xl lg:rounded-none shadow-[0_-8px_28px_rgba(43,33,24,0.16)] lg:shadow-[-8px_0_28px_rgba(43,33,24,0.12)] animate-sheet-rise overflow-hidden"
      >
        {/* Mobile grab handle */}
        <div aria-hidden="true" className="flex justify-center pt-2.5 pb-1 lg:hidden shrink-0">
          <span className="h-1 w-9 rounded-full bg-[#D8CFC2]" />
        </div>

        {/* Drawer header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#D8CFC2] shrink-0">
          <div className="min-w-0">
            <h2
              id="timeline-drawer-title"
              className="font-sans text-[17px] font-semibold leading-tight tracking-[-0.02em] text-[#2B2118]"
            >
              Timeline
            </h2>
            <p className="mt-0.5 font-sans text-[12px] leading-tight text-[#786756] tabular-nums truncate">
              {entries.length} {entries.length === 1 ? 'memory' : 'memories'}
              {activeFriend ? ` · ${activeFriend.display_name}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Timeline"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#D8CFC2] bg-[#F5ECE0]/70 hover:bg-[#F5ECE0] text-[#2B2118] transition-colors cursor-pointer"
          >
            <UiSprite name="close" size={14} />
          </button>
        </div>

        {/* Scrollable zine-style chronological list */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {entries.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[4px] bg-[#F5ECE0] border border-[#D8CFC2]">
                <SpriteIcon name="pins/home" size={26} decorative />
              </div>
              <p className="font-sans text-[14px] leading-relaxed text-[#5C4B3B] max-w-[26ch]">
                {activeFriend
                  ? `No memories yet for ${activeFriend.display_name}.`
                  : 'No memories pinned yet — tap + NEW to start the journal.'}
              </p>
              {activeFriend ? (
                <button
                  type="button"
                  onClick={onClearFriendFilter}
                  className="pixel-btn mt-4 bg-[#C96A4B] hover:bg-[#A64F34] px-3.5 py-2 font-pixel text-[10px] text-[#FFF7EF] cursor-pointer"
                >
                  Show all pins
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCreateFirstEntry();
                  }}
                  className="pixel-btn mt-4 bg-[#C96A4B] hover:bg-[#A64F34] px-3.5 py-2 font-pixel text-[10px] text-[#FFF7EF] cursor-pointer"
                >
                  + NEW
                </button>
              )}
            </div>
          ) : (
            <div className="pb-4">
              {monthGroups.map((group) => (
                <section key={group.key} aria-label={group.label}>
                  {/* Sticky Month/Year header */}
                  <header className="sticky top-0 z-10 flex items-center justify-between bg-[#FFF7EF]/96 backdrop-blur-[2px] border-b border-[#D8CFC2] px-4 sm:px-5 py-2">
                    <h3 className="font-pixel text-[10px] uppercase tracking-[0.06em] text-[#5C4B3B]">
                      {group.label}
                    </h3>
                    <span className="font-sans text-[11px] text-[#786756] tabular-nums">
                      {group.entries.length}
                    </span>
                  </header>

                  {/* Timeline rows with subtle 1px vertical rail and #2B2118 dots */}
                  <div className="relative pl-7 pr-4 sm:pl-8 sm:pr-5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[16px] sm:left-[18px] top-0 bottom-0 w-px bg-[#D8CFC2]"
                    />
                    {group.entries.map((entry, idx) => {
                      const thumb = entry.photo_urls.find(isSafePhotoUrl);
                      const authorName = entry.author?.display_name ?? 'Friend';
                      const shortDate = formatShortMonthDay(entry);
                      const snippet = buildStorySnippet(entry.story);
                      const isLast = idx === group.entries.length - 1;

                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => onSelectEntry(entry)}
                          className={`group relative flex w-full items-center gap-3.5 py-3.5 text-left transition-colors hover:bg-[#F5ECE0]/55 focus-visible:bg-[#F5ECE0]/55 cursor-pointer ${
                            isLast ? '' : 'border-b border-[#D8CFC2]'
                          }`}
                        >
                          {/* Timeline dot centered on the 1px vertical rail */}
                          <span
                            aria-hidden="true"
                            className="absolute -left-[15px] sm:-left-[17px] top-1/2 -translate-y-1/2 h-[7px] w-[7px] rounded-full bg-[#2B2118] ring-[3px] ring-[#FFF7EF] transition-transform group-hover:scale-125 group-hover:bg-[#C96A4B]"
                          />

                          {/* 64x64 rounded thumbnail or category pixel sprite */}
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[6px] bg-[#F5ECE0] flex items-center justify-center">
                            {thumb ? (
                              <ProgressivePhoto
                                src={thumb}
                                alt={entry.title || entry.place_name}
                                className="h-full w-full object-cover"
                                wrapperClassName="relative h-full w-full"
                                eager={false}
                              />
                            ) : (
                              <SpriteIcon
                                name={getCategorySprite(entry.category)}
                                size={30}
                                decorative
                              />
                            )}
                          </div>

                          {/* Right content: DM Sans title, 1-line snippet, metadata */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <h4 className="font-sans text-[14.5px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#2B2118] truncate group-hover:text-[#A64F34] transition-colors">
                              {entry.title || entry.place_name}
                            </h4>
                            <p className="font-sans text-[13px] leading-[1.45] text-[#5C4B3B] truncate">
                              {snippet}
                            </p>
                            <p className="font-sans text-[11.5px] leading-tight tracking-[-0.005em] text-[#786756] truncate tabular-nums">
                              {authorName} · {shortDate} · {entry.place_name}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
