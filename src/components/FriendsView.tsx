import React, { useMemo, useState } from 'react';
import { getAvatarSprite, getCategorySprite, getWeatherSprite } from '../sprites/manifest';
import type { FriendWithCount, JournalEntry } from '../types';
import {
  formatEntriesCountLabel,
  formatEntryDate,
  formatEntryTime,
  isSafePhotoUrl,
  sortEntriesChronologically,
} from '../utils/format';
import { ProgressivePhoto } from './ProgressivePhoto';
import { SpriteIcon } from './SpriteIcon';
import { UiSprite } from './UiSprite';

interface FriendsViewProps {
  friends: FriendWithCount[];
  entries: JournalEntry[];
  currentUserId: string | null;
  selectedFriendId: string | null;
  onSelectFriend: (friendId: string | null) => void;
  onViewFriendOnMap: (friendId: string) => void;
  onOpenEntryOnMap: (entry: JournalEntry) => void;
  onEditMyProfile: () => void;
  onOpenCredits: () => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  friends,
  entries,
  currentUserId,
  selectedFriendId,
  onSelectFriend,
  onViewFriendOnMap,
  onOpenEntryOnMap,
  onEditMyProfile,
  onOpenCredits,
}) => {
  const [searchText, setSearchText] = useState('');

  const selectedFriend = useMemo(
    () => friends.find((f) => f.id === selectedFriendId) ?? null,
    [friends, selectedFriendId]
  );

  const friendEntries = useMemo(() => {
    if (!selectedFriend) return [];
    return sortEntriesChronologically(
      entries.filter((e) => e.user_id === selectedFriend.id)
    );
  }, [entries, selectedFriend]);

  const filteredFriends = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.display_name.toLowerCase().includes(q) ||
        (f.bio ?? '').toLowerCase().includes(q)
    );
  }, [friends, searchText]);

  if (selectedFriend) {
    const isMe = selectedFriend.id === currentUserId;
    return (
      <div className="h-full overflow-y-auto px-3 pt-[72px] pb-24 sm:px-4">
        <div className="mx-auto max-w-4xl space-y-5">
          {/* Back button */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectFriend(null)}
              className="pixel-btn inline-flex items-center gap-1.5 bg-[#FFF7EF] px-3 py-2 font-pixel text-[10px] text-[#2B2118] min-h-[40px] cursor-pointer"
            >
              <SpriteIcon name="ui/chevron-left" size={14} decorative />
              <span>All Friends</span>
            </button>

            <button
              type="button"
              onClick={() => onViewFriendOnMap(selectedFriend.id)}
              className="pixel-btn inline-flex items-center gap-1.5 bg-[#6F8F6B] hover:bg-[#52704E] px-3.5 py-2 font-pixel text-[10px] text-[#FFF7EF] min-h-[40px] cursor-pointer"
            >
              <UiSprite name="map" size={16} invert />
              <span>View on Map</span>
            </button>
          </div>

          {/* Friend header card */}
          <section className="pixel-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="h-16 w-16 shrink-0 bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px] flex items-center justify-center">
                <SpriteIcon
                  name={getAvatarSprite(selectedFriend.avatar_sprite)}
                  size={44}
                  decorative
                />
              </div>
              <div className="min-w-0">
                <h1 className="font-sans text-lg font-bold tracking-tight text-[#2B2118] truncate">
                  {selectedFriend.display_name}
                </h1>
                {selectedFriend.bio && (
                  <p className="mt-1 font-sans text-[13.5px] leading-[1.6] text-[#5C4B3B]">
                    {selectedFriend.bio}
                  </p>
                )}
                <p className="mt-1.5 font-sans text-xs font-semibold tracking-tight text-[#C96A4B] tabular-nums">
                  {formatEntriesCountLabel(selectedFriend.entries_count)}
                </p>
              </div>
            </div>

            {isMe && (
              <button
                type="button"
                onClick={onEditMyProfile}
                className="pixel-btn bg-[#D9A441] px-3.5 py-2 font-pixel text-[10px] text-[#2B2118] inline-flex items-center gap-1.5 min-h-[40px] self-start sm:self-center whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UiSprite name="edit" size={14} />
                <span>Edit Profile</span>
              </button>
            )}
          </section>

          {/* Personal chronological Entry Feed */}
          {friendEntries.length === 0 ? (
            <div className="pixel-card p-8 text-center">
              <p className="font-sans text-sm font-bold tracking-tight text-[#2B2118]">No entries yet</p>
              <p className="mt-1.5 font-sans text-xs text-[#5C4B3B]">
                {selectedFriend.display_name} hasn&apos;t pinned any weekend memories yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {friendEntries.map((entry) => {
                const thumb = entry.photo_urls.find(isSafePhotoUrl);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpenEntryOnMap(entry)}
                    className="pixel-card text-left overflow-hidden flex flex-col hover:translate-y-[-2px] transition-transform cursor-pointer"
                  >
                    {thumb && (
                      <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#D8CFC2] bg-[#E8DFD3]">
                        <ProgressivePhoto src={thumb} alt={entry.place_name} />
                      </div>
                    )}
                    <div className="p-4 space-y-2 flex-1 flex flex-col">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px] px-1.5 py-0.5 font-pixel text-[9px] text-[#2B2118]">
                          <SpriteIcon
                            name={getCategorySprite(entry.category)}
                            size={12}
                            decorative
                          />
                          <span>{entry.category}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px] px-1.5 py-0.5 font-pixel text-[9px] text-[#5C4B3B]">
                          <SpriteIcon
                            name={getWeatherSprite(entry.weather)}
                            size={12}
                            decorative
                          />
                          <span>{entry.weather}</span>
                        </span>
                      </div>
                      <h3 className="font-sans text-[16.5px] font-semibold leading-[1.3] tracking-[-0.018em] text-[#2B2118]">
                        {entry.title || entry.place_name}
                      </h3>
                      {entry.title && (
                        <p className="font-sans text-xs font-semibold tracking-tight text-[#786756]">
                          {entry.place_name}
                        </p>
                      )}
                      <p className="font-sans text-[13.5px] leading-[1.58] text-[#4A3B2D] line-clamp-3 flex-1">
                        {entry.story}
                      </p>
                      <div className="pt-2 border-t border-[#D8CFC2] flex items-center justify-between font-sans text-[11px] tracking-tight text-[#786756] tabular-nums">
                        <span>
                          {formatEntryDate(entry.entry_date)} ·{' '}
                          {formatEntryTime(entry.entry_time)}
                        </span>
                        <span className="font-pixel text-[9px] text-[#C96A4B]">
                          Open Pin →
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-3 pt-[72px] pb-24 sm:px-4">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-sans text-xl font-bold tracking-tight text-[#2B2118]">
              The Squad
            </h1>
            <p className="mt-0.5 font-sans text-xs tracking-tight text-[#786756] tabular-nums">
              {friends.length} {friends.length === 1 ? 'friend' : 'friends'} ·{' '}
              {formatEntriesCountLabel(entries.length)} shared
            </p>
          </div>

          <div className="flex items-center gap-2">
            {friends.length > 4 && (
              <input
                type="search"
                aria-label="Filter friends"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Find friend..."
                className="pixel-input px-3 py-2 text-sm min-h-[40px] w-44"
              />
            )}
            {currentUserId && (
              <button
                type="button"
                onClick={onEditMyProfile}
                className="pixel-btn bg-[#D9A441] px-3.5 py-2 font-pixel text-[10px] text-[#2B2118] inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UiSprite name="edit" size={14} />
                <span>Edit My Profile</span>
              </button>
            )}
          </div>
        </div>

        {filteredFriends.length === 0 ? (
          <div className="pixel-card p-8 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px]">
              <UiSprite name="friends" size={24} />
            </div>
            <h2 className="font-sans text-sm font-bold tracking-tight text-[#2B2118]">No squad cards yet</h2>
            <p className="font-sans text-xs text-[#5C4B3B] max-w-sm mx-auto">
              {friends.length === 0
                ? 'Invited friends will appear here as soon as they sign in with Google and save their profile.'
                : 'No friends matched that search.'}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFriends.map((friend) => {
            const isMe = friend.id === currentUserId;
            return (
              <div
                key={friend.id}
                className="pixel-card p-4 flex flex-col justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onSelectFriend(friend.id)}
                  className="text-left flex items-start gap-3.5 group cursor-pointer"
                >
                  <span className="h-14 w-14 shrink-0 bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px] flex items-center justify-center group-hover:bg-[#EFE2D2] transition-colors">
                    <SpriteIcon
                      name={getAvatarSprite(friend.avatar_sprite)}
                      size={38}
                      decorative
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-sans text-[15px] font-bold tracking-tight text-[#2B2118] truncate group-hover:text-[#C96A4B] transition-colors">
                        {friend.display_name}
                      </h2>
                      {isMe && (
                        <span className="font-sans text-[11px] font-semibold tracking-tight text-[#52704E]">
                          (You)
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-sans text-xs font-semibold tracking-tight text-[#C96A4B] tabular-nums">
                      {formatEntriesCountLabel(friend.entries_count)}
                    </p>
                    {friend.bio && (
                      <p className="mt-1.5 font-sans text-[13px] leading-relaxed text-[#5C4B3B] line-clamp-2">
                        {friend.bio}
                      </p>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-2 pt-3 border-t border-[#D8CFC2]">
                  <button
                    type="button"
                    onClick={() => onSelectFriend(friend.id)}
                    className="pixel-btn flex-1 bg-[#F6ECDF] hover:bg-[#E8D9C5] py-2 font-pixel text-[10px] text-[#2B2118] min-h-[38px] cursor-pointer"
                  >
                    Read Feed
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewFriendOnMap(friend.id)}
                    className="pixel-btn flex-1 bg-[#6F8F6B] hover:bg-[#52704E] py-2 font-pixel text-[10px] text-[#FFF7EF] min-h-[38px] cursor-pointer"
                  >
                    View on Map
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}

        <div className="pt-4 pb-2 text-center">
          <a
            href="/credits"
            onClick={(e) => {
              e.preventDefault();
              onOpenCredits();
            }}
            className="text-xs text-[#786756] hover:text-[#2B2118] underline underline-offset-2 transition-colors cursor-pointer"
          >
            Credits &amp; Info
          </a>
        </div>
      </div>
    </div>
  );
};
