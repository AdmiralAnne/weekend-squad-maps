import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { CreditsInfoView } from './components/CreditsInfoView';
import { EntryComposer } from './components/EntryComposer';
import { FriendsView } from './components/FriendsView';
import { MapView } from './components/MapView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PinDetailSheet } from './components/PinDetailSheet';
import { PrivacyView } from './components/PrivacyView';
import { ProfileModal } from './components/ProfileModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SignInModal } from './components/SignInModal';
import { SpriteIcon } from './components/SpriteIcon';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  createEntry,
  deleteEntry,
  ensureProfileForSignedInUser,
  fetchAllPublicData,
  getDemoCurrentUserId,
  INVITE_ONLY_MESSAGE,
  InviteOnlyError,
  signInWithGoogle,
  signOutUser,
  updateEntry,
  updateMyProfile,
} from './services/entriesService';
import { getAvatarSprite } from './sprites/manifest';
import {
  ENTRY_CATEGORIES,
  type AppView,
  type AvatarSpriteKey,
  type EntryCategory,
  type EntryDraftInput,
  type JournalEntry,
  type PublicProfile,
} from './types';
import { buildFriendsWithCounts, filterEntries } from './utils/format';

function getInitialViewFromPath(): AppView {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/privacy') return 'privacy';
  if (path === '/credits') return 'credits';
  return 'map';
}

export default function App() {
  const isDemoMode = !isSupabaseConfigured;

  const [view, setView] = useState<AppView>(() => getInitialViewFromPath());
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Auth & current user profile
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    isDemoMode ? getDemoCurrentUserId() : null
  );
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [inviteOnlyMessage, setInviteOnlyMessage] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [demoPillDismissed, setDemoPillDismissed] = useState(false);

  // Map filters & selection
  const [categoryFilter, setCategoryFilter] = useState<'All' | EntryCategory>('All');
  const [friendFilterId, setFriendFilterId] = useState<string | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [focusCoords, setFocusCoords] = useState<{
    lat: number;
    lng: number;
    key: number;
  } | null>(null);

  // Friends sub-view
  const [selectedFriendProfileId, setSelectedFriendProfileId] = useState<string | null>(
    null
  );

  // Composer editing state
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);

  // Delete confirmation modal
  const [entryToDelete, setEntryToDelete] = useState<JournalEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((message: string, durationMs = 3000) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load initial public data (no sign-in required)
  const reloadData = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await fetchAllPublicData();
      setProfiles(data.profiles);
      setEntries(data.entries);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Could not load journal data.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void reloadData();
  }, [reloadData]);

  // Read initial URL filters for shareable links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    if (cat && ENTRY_CATEGORIES.includes(cat as EntryCategory)) {
      setCategoryFilter(cat as EntryCategory);
    }
    const friend = params.get('friend');
    if (friend) {
      setFriendFilterId(friend);
    }
    const entryParam = params.get('entry');
    if (entryParam) {
      setSelectedEntryId(entryParam);
    }
  }, []);

  // Handle browser Back/Forward for /credits and /privacy
  useEffect(() => {
    const onPopState = () => {
      setView(getInitialViewFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync URL path & query string lightly when route, filters, or selected pin change
  useEffect(() => {
    if (view === 'privacy') {
      if (window.location.pathname !== '/privacy') {
        window.history.pushState(null, '', '/privacy');
      }
      return;
    }
    if (view === 'credits') {
      if (window.location.pathname !== '/credits') {
        window.history.pushState(null, '', '/credits');
      }
      return;
    }
    const params = new URLSearchParams();
    if (categoryFilter !== 'All') params.set('category', categoryFilter);
    if (friendFilterId) params.set('friend', friendFilterId);
    if (selectedEntryId && view === 'map') params.set('entry', selectedEntryId);
    const query = params.toString();
    const nextUrl = `/${query ? `?${query}` : ''}`;
    window.history.replaceState(null, '', nextUrl);
  }, [categoryFilter, friendFilterId, selectedEntryId, view]);

  // Listen to live Supabase Auth session changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const handleSessionUser = async (user: NonNullable<Parameters<typeof ensureProfileForSignedInUser>[0]> | null) => {
      if (!user) {
        setCurrentUserId(null);
        return;
      }
      try {
        const profile = await ensureProfileForSignedInUser(user);
        setCurrentUserId(profile.id);
        setInviteOnlyMessage(null);
        setProfiles((prev) => {
          if (prev.some((p) => p.id === profile.id)) return prev;
          return [...prev, profile];
        });
      } catch (err) {
        if (err instanceof InviteOnlyError) {
          setInviteOnlyMessage(err.message || INVITE_ONLY_MESSAGE);
          setSignInModalOpen(true);
          await signOutUser().catch(() => {});
          setCurrentUserId(null);
        } else {
          showToast(
            err instanceof Error ? err.message : 'Could not complete profile setup.'
          );
        }
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        void handleSessionUser(data.session.user);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void handleSessionUser(session?.user ?? null);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [showToast]);

  const currentProfile = useMemo(
    () => profiles.find((p) => p.id === currentUserId) ?? null,
    [profiles, currentUserId]
  );

  const friendsWithCounts = useMemo(
    () => buildFriendsWithCounts(profiles, entries),
    [profiles, entries]
  );

  const filteredEntries = useMemo(
    () =>
      filterEntries(entries, {
        category: categoryFilter,
        friendId: friendFilterId,
      }),
    [entries, categoryFilter, friendFilterId]
  );

  const activeFriendFilter = useMemo(
    () => profiles.find((p) => p.id === friendFilterId) ?? null,
    [profiles, friendFilterId]
  );

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedEntryId) ?? null,
    [entries, selectedEntryId]
  );

  // Handlers
  const handleSelectEntry = useCallback((entry: JournalEntry) => {
    setSelectedEntryId(entry.id);
    setFocusCoords({ lat: entry.lat, lng: entry.lng, key: Date.now() });
  }, []);

  const handleOpenNewEntry = () => {
    setEditingEntry(null);
    setSelectedEntryId(null);
    setView('compose');
  };

  const handleEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setSelectedEntryId(null);
    setView('compose');
  };

  const handleStartGoogleSignIn = async () => {
    if (isDemoMode) {
      setSignInModalOpen(false);
      showToast('You are exploring in Demo Mode.');
      return;
    }
    try {
      setInviteOnlyMessage(null);
      await signInWithGoogle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleSignOut = async () => {
    if (isDemoMode) return;
    try {
      await signOutUser();
      setCurrentUserId(null);
      showToast('Signed out.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not sign out.');
    }
  };

  const handleSaveEntry = async (draft: EntryDraftInput, editingId: string | null) => {
    if (!currentUserId) {
      setInviteOnlyMessage(null);
      setSignInModalOpen(true);
      return;
    }

    try {
      let saved: JournalEntry;
      if (editingId) {
        saved = await updateEntry(currentUserId, editingId, draft);
        showToast('Entry updated.');
      } else {
        saved = await createEntry(currentUserId, draft);
        showToast('New entry pinned to the map!');
      }

      await reloadData();
      setEditingEntry(null);
      setCategoryFilter('All');
      setFriendFilterId(null);
      setView('map');
      setSelectedEntryId(saved.id);
      setFocusCoords({ lat: saved.lat, lng: saved.lng, key: Date.now() });
    } catch (err) {
      if (err instanceof InviteOnlyError) {
        setInviteOnlyMessage(err.message || INVITE_ONLY_MESSAGE);
        setSignInModalOpen(true);
        return;
      }
      throw err;
    }
  };

  const handleConfirmDelete = async () => {
    if (!entryToDelete || !currentUserId) return;
    setDeleting(true);
    try {
      await deleteEntry(currentUserId, entryToDelete.id);
      setEntries((prev) => prev.filter((item) => item.id !== entryToDelete.id));
      if (selectedEntryId === entryToDelete.id) setSelectedEntryId(null);
      setEntryToDelete(null);
      showToast('Entry removed.');
    } catch (err) {
      if (err instanceof InviteOnlyError) {
        setInviteOnlyMessage(err.message || INVITE_ONLY_MESSAGE);
        setSignInModalOpen(true);
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete entry.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveProfile = async (updates: {
    display_name: string;
    bio: string;
    avatar_sprite: AvatarSpriteKey;
  }) => {
    if (!currentUserId) return;
    try {
      const updated = await updateMyProfile(currentUserId, updates);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEntries((prev) =>
        prev.map((e) => (e.user_id === updated.id ? { ...e, author: updated } : e))
      );
      showToast('Profile saved.');
    } catch (err) {
      if (err instanceof InviteOnlyError) {
        setInviteOnlyMessage(err.message || INVITE_ONLY_MESSAGE);
        setSignInModalOpen(true);
        return;
      }
      throw err;
    }
  };

  const handleShareLink = async () => {
    const shareUrl = window.location.href;
    let copied = false;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    // Fallback for restricted iframe/browser clipboard contexts
    if (!copied) {
      try {
        const helper = document.createElement('textarea');
        helper.value = shareUrl;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.left = '-9999px';
        helper.style.top = '0';
        document.body.appendChild(helper);
        helper.focus();
        helper.select();
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      showToast('LINK COPIED!', 2500);
    } else {
      showToast('Copy the URL from your address bar to share.', 2500);
    }
  };

  const handleOpenFriendOnMap = (friendId: string) => {
    setFriendFilterId(friendId);
    setCategoryFilter('All');
    setSelectedEntryId(null);
    setView('map');
  };

  const handleOpenEntryFromFeed = (entry: JournalEntry) => {
    setCategoryFilter('All');
    setFriendFilterId(null);
    setView('map');
    setSelectedEntryId(entry.id);
    setFocusCoords({ lat: entry.lat, lng: entry.lng, key: Date.now() });
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#F3E9DC] text-[#2B2118]">
      {/* Compact fixed Top Bar (54px) */}
      <header className="fixed inset-x-0 top-0 z-[950] h-[54px] bg-[#FFF7EF] border-b-2 border-[#2B2118] px-3 sm:px-4">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setView('map');
              setSelectedEntryId(null);
            }}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SpriteIcon name="pins/home" size={22} decorative />
            <span className="font-pixel text-[12px] sm:text-sm tracking-tight text-[#2B2118]">
              <span className="sm:hidden">Squad Maps</span>
              <span className="hidden sm:inline">Weekend Squad Maps</span>
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {isDemoMode && !demoPillDismissed && (
              <button
                type="button"
                onClick={() => setDemoPillDismissed(true)}
                aria-label="Dismiss Demo Mode notice"
                className="inline-flex items-center gap-1.5 bg-[#F7E1AE] border-2 border-[#2B2118] px-2 py-1 text-[10px] font-bold text-[#2B2118] shadow-[1px_1px_0_#2B2118] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#F2CE74]"
              >
                <span>Demo Mode</span>
                <SpriteIcon name="ui/close" size={10} decorative />
              </button>
            )}

            <PWAInstallButton compact />

            {currentProfile ? (
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                aria-label={`Open profile for ${currentProfile.display_name}`}
                className="pixel-btn inline-flex items-center gap-1.5 bg-[#F6ECDF] px-2 py-1 min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SpriteIcon
                  name={getAvatarSprite(currentProfile.avatar_sprite)}
                  size={20}
                  decorative
                />
                <span className="hidden sm:inline text-xs font-bold text-[#2B2118] max-w-[100px] truncate">
                  {currentProfile.display_name}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setInviteOnlyMessage(null);
                  setSignInModalOpen(true);
                }}
                className="pixel-btn inline-flex items-center gap-1.5 bg-[#C96A4B] px-2.5 py-1.5 font-pixel text-[10px] text-[#FFF7EF] min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SpriteIcon name="ui/user" size={14} decorative />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="h-full w-full">
        {loadingData ? (
          <div className="flex h-full items-center justify-center p-4">
            <div className="pixel-card px-6 py-5 text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#F6ECDF] border-2 border-[#2B2118]">
                <SpriteIcon name="ui/map" size={28} decorative />
              </div>
              <p className="font-pixel text-xs text-[#2B2118]">Opening the journal...</p>
            </div>
          </div>
        ) : loadError ? (
          <div className="flex h-full items-center justify-center p-4">
            <div className="pixel-card max-w-sm p-6 text-center space-y-3">
              <h1 className="font-pixel text-sm text-[#A64F34]">Could not load map</h1>
              <p className="text-sm text-[#5C4B3B]">{loadError}</p>
              <button
                type="button"
                onClick={() => void reloadData()}
                className="pixel-btn bg-[#C96A4B] px-4 py-2 font-pixel text-[11px] text-[#FFF7EF] cursor-pointer"
              >
                Try Again
              </button>
            </div>
          </div>
        ) : view === 'map' ? (
          <>
            <MapView
              entries={filteredEntries}
              allEntriesCount={entries.length}
              selectedEntryId={selectedEntryId}
              categoryFilter={categoryFilter}
              activeFriend={activeFriendFilter}
              focusCoords={focusCoords}
              onSelectEntry={handleSelectEntry}
              onChangeCategory={setCategoryFilter}
              onClearFriendFilter={() => setFriendFilterId(null)}
              onResetFilters={() => {
                setCategoryFilter('All');
                setFriendFilterId(null);
              }}
              onShareLink={() => void handleShareLink()}
              onCreateFirstEntry={handleOpenNewEntry}
              onNotify={showToast}
            />

            {selectedEntry && (
              <PinDetailSheet
                entry={selectedEntry}
                canEdit={Boolean(currentUserId && selectedEntry.user_id === currentUserId)}
                onClose={() => setSelectedEntryId(null)}
                onEdit={handleEditEntry}
                onRequestDelete={(entry) => setEntryToDelete(entry)}
                onOpenAuthor={(userId) => {
                  setSelectedEntryId(null);
                  setSelectedFriendProfileId(userId);
                  setView('friends');
                }}
              />
            )}
          </>
        ) : view === 'compose' ? (
          <EntryComposer
            editingEntry={editingEntry}
            requiresAuth={!isDemoMode && !currentUserId}
            onRequestSignIn={() => {
              setInviteOnlyMessage(null);
              setSignInModalOpen(true);
            }}
            onCancel={() => {
              setEditingEntry(null);
              setView('map');
            }}
            onSubmit={handleSaveEntry}
            onNotify={showToast}
          />
        ) : view === 'credits' ? (
          <CreditsInfoView
            onBackToMap={() => setView('map')}
            onOpenPrivacy={() => setView('privacy')}
          />
        ) : view === 'privacy' ? (
          <PrivacyView
            onBackToCredits={() => setView('credits')}
            onBackToMap={() => setView('map')}
          />
        ) : (
          <FriendsView
            friends={friendsWithCounts}
            entries={entries}
            currentUserId={currentUserId}
            selectedFriendId={selectedFriendProfileId}
            onSelectFriend={setSelectedFriendProfileId}
            onViewFriendOnMap={handleOpenFriendOnMap}
            onOpenEntryOnMap={handleOpenEntryFromFeed}
            onEditMyProfile={() => setProfileModalOpen(true)}
            onOpenCredits={() => setView('credits')}
          />
        )}
      </main>

      {/* Thumb-friendly Bottom Navigation Bar (62px) */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-[950] h-[62px] bg-[#FFF7EF] border-t-2 border-[#2B2118] px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid h-full max-w-xl grid-cols-3 items-center gap-2 py-1.5">
          <button
            type="button"
            onClick={() => {
              setEditingEntry(null);
              setView('map');
            }}
            aria-current={view === 'map' ? 'page' : undefined}
            className={`pixel-btn h-full min-h-[44px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-2 cursor-pointer ${
              view === 'map'
                ? 'bg-[#F7E1AE] text-[#2B2118]'
                : 'bg-[#FFFDF9] text-[#5C4B3B]'
            }`}
          >
            <SpriteIcon name="ui/map" size={18} decorative />
            <span className="font-pixel text-[10px] whitespace-nowrap">Map</span>
          </button>

          <button
            type="button"
            onClick={handleOpenNewEntry}
            aria-current={view === 'compose' ? 'page' : undefined}
            className={`pixel-btn h-full min-h-[44px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-2 cursor-pointer ${
              view === 'compose'
                ? 'bg-[#A64F34] text-[#FFF7EF]'
                : 'bg-[#C96A4B] text-[#FFF7EF]'
            }`}
          >
            <SpriteIcon name="ui/plus" size={16} decorative />
            <span className="font-pixel text-[10px] whitespace-nowrap">
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">New Entry</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingEntry(null);
              setSelectedEntryId(null);
              setView('friends');
            }}
            aria-current={view === 'friends' ? 'page' : undefined}
            className={`pixel-btn h-full min-h-[44px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-2 cursor-pointer ${
              view === 'friends'
                ? 'bg-[#F7E1AE] text-[#2B2118]'
                : 'bg-[#FFFDF9] text-[#5C4B3B]'
            }`}
          >
            <SpriteIcon name="ui/friends" size={18} decorative />
            <span className="font-pixel text-[10px] whitespace-nowrap">Friends</span>
          </button>
        </div>
      </nav>

      {/* Modals & Status */}
      <SignInModal
        open={signInModalOpen}
        inviteOnlyMessage={inviteOnlyMessage}
        onSignIn={() => void handleStartGoogleSignIn()}
        onClose={() => {
          setSignInModalOpen(false);
          setInviteOnlyMessage(null);
        }}
        onOpenPrivacy={() => {
          setSignInModalOpen(false);
          setInviteOnlyMessage(null);
          setView('privacy');
        }}
      />

      <ProfileModal
        open={profileModalOpen}
        profile={currentProfile}
        isDemoMode={isDemoMode}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
        onSignOut={handleSignOut}
      />

      <ConfirmModal
        open={Boolean(entryToDelete)}
        title="Delete Entry?"
        message={
          entryToDelete
            ? `Remove "${entryToDelete.title || entryToDelete.place_name}" from the shared map? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Entry"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setEntryToDelete(null)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-[2000] max-w-[calc(100vw-2rem)]"
        >
          <div className="bg-[#FFF7EF] text-[#2B2118] border-2 border-[#2B2118] rounded-[2px] shadow-[3px_3px_0_#2B2118] px-4 py-2.5 font-pixel text-[11px] tracking-wide text-center leading-snug break-words animate-sheet-rise">
            {toast}
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
