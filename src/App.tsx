import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AvatarSprite } from './components/AvatarSprite';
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
import { TimelineDrawer } from './components/TimelineDrawer';
import { UiSprite } from './components/UiSprite';
import { useBackButton } from './hooks/useBackButton';
import {
  expectedSupabaseStorageKey,
  isSupabaseConfigured,
  supabase,
  supabaseUrlOrigin,
} from './lib/supabase';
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
import {
  type AppView,
  type AvatarSpriteKey,
  type EntryDraftInput,
  type JournalEntry,
  type PublicProfile,
} from './types';
import {
  hasEmptyTrailingHash,
  hasSupabaseAuthCallbackParams,
  inspectSupabaseAuthStorage,
  stripSupabaseAuthQueryParams,
} from './utils/authUrl';
import {
  buildAppRelativeUrl,
  buildDesiredOverlayStack,
  type OverlayLayerId,
} from './utils/backHistory';
import { getAppMode } from './utils/demoMode';
import { clearComposerDraft } from './utils/draftStorage';
import { buildFriendsWithCounts, filterEntries } from './utils/format';
import { buildShareUrl } from './utils/shareUrl';

function getInitialViewFromPath(): AppView {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/privacy') return 'privacy';
  if (path === '/credits') return 'credits';
  return 'map';
}

export default function App() {
  const initialAppModeRef = useRef<ReturnType<typeof getAppMode> | null>(null);
  if (initialAppModeRef.current === null) {
    initialAppModeRef.current = getAppMode(window.location.search, isSupabaseConfigured);
  }
  const appMode = initialAppModeRef.current;
  const isReadOnlyDemo = appMode === 'demo-readonly';
  const isDemoMode = appMode !== 'live';

  const [initialBaseView, setInitialBaseView] = useState<AppView>(() =>
    getInitialViewFromPath()
  );
  const [view, setView] = useState<AppView>(() => getInitialViewFromPath());
  const [privacyFromCredits, setPrivacyFromCredits] = useState(false);
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Auth & current user profile
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    appMode === 'demo-local' ? getDemoCurrentUserId() : null
  );
  const [authLoading, setAuthLoading] = useState<boolean>(
    () => !isReadOnlyDemo && isSupabaseConfigured && Boolean(supabase)
  );
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [inviteOnlyMessage, setInviteOnlyMessage] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [demoPillDismissed, setDemoPillDismissed] = useState(false);

  // Map friend filter & selection
  const [friendFilterId, setFriendFilterId] = useState<string | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [focusCoords, setFocusCoords] = useState<{
    lat: number;
    lng: number;
    key: number;
  } | null>(null);

  // Friends sub-view
  const [selectedFriendProfileId, setSelectedFriendProfileId] = useState<string | null>(
    null
  );

  // Composer editing & unsaved changes guard
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [composerDirty, setComposerDirty] = useState(false);
  const [pendingLeaveAction, setPendingLeaveAction] = useState<(() => void) | null>(null);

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
      const data = await fetchAllPublicData({ demoReadOnly: isReadOnlyDemo });
      setProfiles(data.profiles);
      setEntries(data.entries);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Could not load journal data.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [isReadOnlyDemo]);

  useEffect(() => {
    void reloadData();
  }, [reloadData]);

  // Read initial URL filters for shareable links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const friend = params.get('friend');
    if (friend) {
      setFriendFilterId(friend);
    }
    const entryParam = params.get('entry');
    if (entryParam) {
      setSelectedEntryId(entryParam);
    }
  }, []);

  // Keep lightbox state clean whenever the active entry changes or closes
  useEffect(() => {
    setLightboxOpen(false);
  }, [selectedEntryId]);

  const currentUrlHash =
    typeof window !== 'undefined' ? window.location.hash || '' : '';
  const targetRelativeUrl = useMemo(
    () =>
      buildAppRelativeUrl({
        view,
        isReadOnlyDemo,
        friendFilterId,
        selectedEntryId,
        hash: currentUrlHash,
      }),
    [view, isReadOnlyDemo, friendFilterId, selectedEntryId, currentUrlHash]
  );

  // Guard concurrent getSession + onAuthStateChange calls for first-time sign-ins
  const authInFlightUserIdRef = useRef<string | null>(null);
  const authResolvedUserIdRef = useRef<string | null>(null);
  const sessionHydratedRef = useRef(false);

  // Listen to live Supabase Auth session changes (skipped in read-only portfolio demo)
  useEffect(() => {
    if (isReadOnlyDemo || !isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    let oauthFallbackTimer: number | null = null;
    const deferredTimers: number[] = [];
    let pendingFreshOAuth = hasSupabaseAuthCallbackParams(
      window.location.search,
      window.location.hash
    );
    sessionHydratedRef.current = false;

    const finishAuthLoading = () => {
      if (cancelled) return;
      if (oauthFallbackTimer !== null) {
        window.clearTimeout(oauthFallbackTimer);
        oauthFallbackTimer = null;
      }
      setAuthLoading(false);
    };

    const cleanupConsumedOAuthQueryParams = () => {
      if (!sessionHydratedRef.current) return;
      // Never strip while Supabase is still reading active OAuth hash/query tokens
      if (hasSupabaseAuthCallbackParams('', window.location.hash)) return;

      const hasQueryTokens = hasSupabaseAuthCallbackParams(window.location.search, '');
      const hasTrailingHash = hasEmptyTrailingHash(window.location.href);
      if (!hasQueryTokens && !hasTrailingHash) return;

      if (hasQueryTokens) {
        const query = stripSupabaseAuthQueryParams(window.location.search);
        const cleanSearch = query ? `?${query}` : '';
        window.history.replaceState(null, '', `${window.location.pathname}${cleanSearch}`);
        return;
      }

      // Strip the empty trailing `#` left behind after Supabase clears `#access_token=...`
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    };

    const summarizeSession = (session: { user?: { id?: string }; expires_at?: number } | null) =>
      session
        ? {
            present: true,
            userId: session.user?.id ?? null,
            expiresAt: session.expires_at
              ? new Date(session.expires_at * 1000).toISOString()
              : null,
          }
        : { present: false };

    const handleSessionUser = async (
      user: NonNullable<Parameters<typeof ensureProfileForSignedInUser>[0]> | null
    ) => {
      if (!user) {
        authInFlightUserIdRef.current = null;
        authResolvedUserIdRef.current = null;
        if (!cancelled) {
          setCurrentUserId(null);
        }
        return;
      }
      if (
        authResolvedUserIdRef.current === user.id ||
        authInFlightUserIdRef.current === user.id
      ) {
        return;
      }
      authInFlightUserIdRef.current = user.id;
      try {
        const profile = await ensureProfileForSignedInUser(user);
        if (cancelled) return;
        authResolvedUserIdRef.current = profile.id;
        setCurrentUserId(profile.id);
        setInviteOnlyMessage(null);
        setProfiles((prev) => {
          if (prev.some((p) => p.id === profile.id)) return prev;
          return [...prev, profile];
        });
      } catch (err) {
        authResolvedUserIdRef.current = null;
        if (cancelled) return;
        if (err instanceof InviteOnlyError) {
          // Never auto-call signOut(); RLS enforces invite-only writes server-side.
          setInviteOnlyMessage(err.message || INVITE_ONLY_MESSAGE);
          setSignInModalOpen(true);
        } else {
          showToast(
            err instanceof Error ? err.message : 'Could not complete profile setup.'
          );
        }
      } finally {
        if (authInFlightUserIdRef.current === user.id) {
          authInFlightUserIdRef.current = null;
        }
      }
    };

    // 1. Inspect localStorage for Supabase auth keys BEFORE calling getSession()
    try {
      const storageKeys = Object.keys(window.localStorage);
      const inspection = inspectSupabaseAuthStorage(
        storageKeys,
        expectedSupabaseStorageKey
      );
      console.info('[Auth] localStorage before getSession():', {
        supabaseUrlOrigin,
        expectedStorageKey: expectedSupabaseStorageKey,
        hasExpectedKey: inspection.hasExpectedKey,
        foundAuthKeys: inspection.foundKeys,
        mismatchedAuthKeys: inspection.mismatchedKeys,
        hasCallbackParamsInUrl: pendingFreshOAuth,
      });
      if (inspection.mismatchedKeys.length > 0) {
        console.warn(
          '[Auth] Found mismatched sb-*-auth-token key(s). VITE_SUPABASE_URL may have changed between builds:',
          inspection.mismatchedKeys
        );
      }
    } catch (storageErr) {
      console.warn('[Auth] Could not inspect localStorage:', storageErr);
    }

    // 2. Subscribe to onAuthStateChange FIRST so no auth event is missed while getSession() initializes
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      console.info(`[Auth] onAuthStateChange: ${event}`, summarizeSession(session));

      if (event === 'SIGNED_OUT') {
        pendingFreshOAuth = false;
        void handleSessionUser(null);
        finishAuthLoading();
        return;
      }

      if (session?.user) {
        const user = session.user;
        const isOAuthSignIn =
          event === 'SIGNED_IN' &&
          (pendingFreshOAuth ||
            hasSupabaseAuthCallbackParams(window.location.search, window.location.hash));
        if (isOAuthSignIn) {
          pendingFreshOAuth = false;
        }
        // Defer DB profile fetch outside the auth callback to avoid Supabase JS v2 auth lock deadlocks
        const timerId = window.setTimeout(() => {
          if (cancelled) return;
          void handleSessionUser(user).finally(() => {
            if (isOAuthSignIn) {
              cleanupConsumedOAuthQueryParams();
            }
            if (authInFlightUserIdRef.current !== user.id) {
              finishAuthLoading();
            }
          });
        }, 0);
        deferredTimers.push(timerId);
        return;
      }

      if (event === 'INITIAL_SESSION') {
        const waitingForOAuth =
          pendingFreshOAuth ||
          hasSupabaseAuthCallbackParams(window.location.search, window.location.hash);
        if (sessionHydratedRef.current && !waitingForOAuth) {
          void handleSessionUser(null);
          finishAuthLoading();
        }
      }
    });

    // 3. Call getSession() after subscribing and log exact result
    void supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        sessionHydratedRef.current = true;
        if (error) {
          console.error('[Auth] getSession() returned error:', error.message);
          finishAuthLoading();
          return;
        }
        console.info('[Auth] getSession() resolved:', summarizeSession(data.session));
        if (data.session?.user) {
          await handleSessionUser(data.session.user);
          cleanupConsumedOAuthQueryParams();
          finishAuthLoading();
          return;
        }
        const waitingForOAuth =
          pendingFreshOAuth ||
          hasSupabaseAuthCallbackParams(window.location.search, window.location.hash);
        if (waitingForOAuth) {
          // Allow onAuthStateChange time to finish exchanging/persisting OAuth callback tokens
          oauthFallbackTimer = window.setTimeout(() => {
            pendingFreshOAuth = false;
            finishAuthLoading();
          }, 4000);
          return;
        }
        finishAuthLoading();
      })
      .catch((err) => {
        sessionHydratedRef.current = true;
        console.error('[Auth] getSession() threw:', err);
        finishAuthLoading();
      });

    return () => {
      cancelled = true;
      deferredTimers.forEach((id) => window.clearTimeout(id));
      if (oauthFallbackTimer !== null) {
        window.clearTimeout(oauthFallbackTimer);
      }
      listener.subscription.unsubscribe();
    };
  }, [showToast, isReadOnlyDemo]);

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
        category: 'All',
        friendId: friendFilterId,
      }),
    [entries, friendFilterId]
  );

  const activeFriendFilter = useMemo(
    () => profiles.find((p) => p.id === friendFilterId) ?? null,
    [profiles, friendFilterId]
  );

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedEntryId) ?? null,
    [entries, selectedEntryId]
  );

  // Centralized History API back-button stack across all modals, sheets, drawers, and secondary views
  const isSignInVisible = signInModalOpen && !authLoading;
  const desiredOverlayLayers = useMemo(
    () =>
      buildDesiredOverlayStack({
        view,
        initialBaseView,
        privacyFromCredits,
        entryDetailOpen: Boolean(selectedEntry),
        timelineOpen,
        profileModalOpen,
        signInModalOpen: isSignInVisible,
        confirmDeleteOpen: Boolean(entryToDelete),
        confirmDiscardOpen: Boolean(pendingLeaveAction),
        lightboxOpen,
      }),
    [
      view,
      initialBaseView,
      privacyFromCredits,
      selectedEntry,
      timelineOpen,
      profileModalOpen,
      isSignInVisible,
      entryToDelete,
      pendingLeaveAction,
      lightboxOpen,
    ]
  );

  const handleCloseTopLayer = useCallback(
    (layer: OverlayLayerId) => {
      switch (layer) {
        case 'lightbox':
          setLightboxOpen(false);
          break;
        case 'confirm-discard':
          setPendingLeaveAction(null);
          break;
        case 'confirm-delete':
          setEntryToDelete(null);
          break;
        case 'signin':
          setSignInModalOpen(false);
          setInviteOnlyMessage(null);
          break;
        case 'profile':
          setProfileModalOpen(false);
          break;
        case 'timeline':
          setTimelineOpen(false);
          break;
        case 'entry-detail':
          setLightboxOpen(false);
          setSelectedEntryId(null);
          break;
        case 'compose':
          setEditingEntry(null);
          setComposerDirty(false);
          setView('map');
          break;
        case 'privacy':
          if (privacyFromCredits) {
            setPrivacyFromCredits(false);
            setView('credits');
          } else {
            setView('map');
          }
          break;
        case 'credits':
          setPrivacyFromCredits(false);
          setView('map');
          break;
        case 'friends':
          setSelectedFriendProfileId(null);
          setView('map');
          break;
      }
    },
    [privacyFromCredits]
  );

  const handleGuardDirtyComposer = useCallback(() => {
    setPendingLeaveAction(() => () => {
      setEditingEntry(null);
      setView('map');
    });
  }, []);

  const handleExternalRouteSync = useCallback(() => {
    const nextView = getInitialViewFromPath();
    if (nextView === 'map') {
      setPrivacyFromCredits(false);
    }
    setView(nextView);
  }, []);

  const historySyncEnabled =
    !authLoading &&
    !hasSupabaseAuthCallbackParams(window.location.search, window.location.hash);

  useBackButton({
    enabled: historySyncEnabled,
    desiredLayers: desiredOverlayLayers,
    targetUrl: targetRelativeUrl,
    composerDirty: view === 'compose' && composerDirty,
    onCloseTopLayer: handleCloseTopLayer,
    onGuardDirtyComposer: handleGuardDirtyComposer,
    onExternalRouteSync: handleExternalRouteSync,
  });

  // Handlers
  const handleSelectEntry = useCallback((entry: JournalEntry) => {
    setSelectedEntryId(entry.id);
    setFocusCoords({ lat: entry.lat, lng: entry.lng, key: Date.now() });
  }, []);

  const requestLeaveComposer = useCallback(
    (action: () => void) => {
      if (view === 'compose' && composerDirty) {
        setPendingLeaveAction(() => action);
        return;
      }
      action();
    },
    [view, composerDirty]
  );

  const handleConfirmDiscard = () => {
    if (!editingEntry) {
      clearComposerDraft();
    }
    setComposerDirty(false);
    const nextAction = pendingLeaveAction;
    setPendingLeaveAction(null);
    nextAction?.();
  };

  const handleOpenNewEntry = () => {
    if (isReadOnlyDemo) {
      showToast('DEMO MODE is read-only — explore pins & filters freely!');
      return;
    }
    setEditingEntry(null);
    setSelectedEntryId(null);
    setView('compose');
  };

  const handleEditEntry = (entry: JournalEntry) => {
    if (isReadOnlyDemo) {
      showToast('DEMO MODE is read-only — editing is disabled.');
      return;
    }
    setEditingEntry(entry);
    setSelectedEntryId(null);
    setView('compose');
  };

  const handleStartGoogleSignIn = async () => {
    if (isDemoMode) {
      setSignInModalOpen(false);
      showToast(
        isReadOnlyDemo
          ? 'DEMO MODE is read-only — sign in is disabled for visitors.'
          : 'You are exploring in Demo Mode.'
      );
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
    if (authLoading) return;
    if (!currentUserId) {
      setInviteOnlyMessage(null);
      setSignInModalOpen(true);
      return;
    }

    try {
      let saved: JournalEntry;
      if (editingId) {
        const previousPhotoUrls =
          editingEntry?.id === editingId
            ? editingEntry.photo_urls
            : entries.find((item) => item.id === editingId)?.photo_urls;
        saved = await updateEntry(currentUserId, editingId, draft, previousPhotoUrls);
        showToast('Entry updated.');
      } else {
        saved = await createEntry(currentUserId, draft);
        showToast('New entry pinned to the map!');
      }

      await reloadData();
      setEditingEntry(null);
      setComposerDirty(false);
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
      await deleteEntry(currentUserId, entryToDelete.id, entryToDelete.photo_urls);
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
    const shareUrl = buildShareUrl(window.location.pathname, window.location.search);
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
    setSelectedEntryId(null);
    setView('map');
  };

  const handleOpenEntryFromFeed = (entry: JournalEntry) => {
    setFriendFilterId(null);
    setView('map');
    setSelectedEntryId(entry.id);
    setFocusCoords({ lat: entry.lat, lng: entry.lng, key: Date.now() });
  };

  return (
    <div
      className={`relative flex flex-col h-[100dvh] w-full bg-[#F3E9DC] text-[#2B2118] ${
        view === 'map' ? 'overflow-hidden' : 'overflow-x-hidden'
      }`}
    >
      {/* Compact fixed Top Bar (54px) */}
      <header className="fixed inset-x-0 top-0 z-[950] h-[54px] bg-[#FFF7EF] border-b border-[#D8CFC2] px-3 sm:px-4">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              requestLeaveComposer(() => {
                setEditingEntry(null);
                setView('map');
                setSelectedEntryId(null);
              })
            }
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UiSprite name="map" size={22} />
            <span className="font-pixel text-[12px] sm:text-sm tracking-tight text-[#2B2118]">
              <span className="sm:hidden">Squad Maps</span>
              <span className="hidden sm:inline">Weekend Squad Maps</span>
            </span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isDemoMode && !demoPillDismissed && (
              <button
                type="button"
                onClick={() => setDemoPillDismissed(true)}
                aria-label="Dismiss Demo Mode notice"
                className="inline-flex items-center gap-1 bg-[#F7E1AE] border border-[#D8CFC2] rounded-[2px] px-2 py-1 font-pixel text-[9px] uppercase tracking-wide text-[#2B2118] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#F2CE74]"
              >
                <span>DEMO MODE</span>
                <UiSprite name="close" size={9} />
              </button>
            )}

            <PWAInstallButton compact />

            <button
              type="button"
              onClick={() => void handleShareLink()}
              aria-label="Share map link"
              title="Share link"
              className="pixel-btn inline-flex items-center justify-center bg-[#FFF7EF] hover:bg-[#F5ECE0] h-[36px] w-[36px] shrink-0 cursor-pointer"
            >
              <UiSprite name="share" size={16} />
            </button>

            {currentProfile ? (
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                aria-label={`Open profile for ${currentProfile.display_name}`}
                title={currentProfile.display_name}
                className="pixel-btn inline-flex items-center justify-center bg-[#F5ECE0] hover:bg-[#EFE2D2] h-[36px] w-[36px] shrink-0 cursor-pointer"
              >
                <AvatarSprite
                  avatar={currentProfile.avatar_sprite}
                  size={24}
                  decorative
                />
              </button>
            ) : !authLoading && !isReadOnlyDemo ? (
              <button
                type="button"
                onClick={() => {
                  setInviteOnlyMessage(null);
                  setSignInModalOpen(true);
                }}
                className="pixel-btn inline-flex items-center gap-1.5 bg-[#C96A4B] hover:bg-[#A64F34] px-2.5 py-1.5 font-pixel text-[10px] text-[#FFF7EF] min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SpriteIcon name="ui/user" size={14} decorative />
                <span>Sign In</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 flex flex-col w-full">
        {loadingData ? (
          <div className="flex h-full items-center justify-center p-4">
            <div className="pixel-card px-6 py-5 text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px]">
                <UiSprite name="map" size={24} />
              </div>
              <p className="font-sans text-xs font-semibold tracking-tight text-[#5C4B3B]">
                Opening the journal...
              </p>
            </div>
          </div>
        ) : loadError ? (
          <div className="flex h-full items-center justify-center p-4">
            <div className="pixel-card max-w-sm p-6 text-center space-y-3">
              <h1 className="font-sans text-base font-bold tracking-tight text-[#A64F34]">
                Could not load map
              </h1>
              <p className="font-sans text-sm text-[#5C4B3B]">{loadError}</p>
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
              activeFriend={activeFriendFilter}
              focusCoords={focusCoords}
              onSelectEntry={handleSelectEntry}
              onClearFriendFilter={() => setFriendFilterId(null)}
              onCreateFirstEntry={handleOpenNewEntry}
              onOpenTimeline={() => {
                setSelectedEntryId(null);
                setTimelineOpen(true);
              }}
              onNotify={showToast}
            />

            {selectedEntry && (
              <PinDetailSheet
                entry={selectedEntry}
                canEdit={Boolean(currentUserId && selectedEntry.user_id === currentUserId)}
                lightboxOpen={lightboxOpen}
                onLightboxOpenChange={setLightboxOpen}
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

            <TimelineDrawer
              open={timelineOpen}
              entries={filteredEntries}
              activeFriend={activeFriendFilter}
              onClose={() => setTimelineOpen(false)}
              onSelectEntry={(entry) => {
                setTimelineOpen(false);
                handleSelectEntry(entry);
              }}
              onCreateFirstEntry={handleOpenNewEntry}
              onClearFriendFilter={() => setFriendFilterId(null)}
            />
          </>
        ) : view === 'compose' ? (
          authLoading && !isDemoMode ? (
            <div className="flex h-full items-center justify-center p-4">
              <div className="pixel-card px-6 py-5 text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px]">
                  <UiSprite name="map" size={24} />
                </div>
                <p className="font-sans text-xs font-semibold tracking-tight text-[#5C4B3B]">
                  Checking your session...
                </p>
              </div>
            </div>
          ) : (
            <EntryComposer
              editingEntry={editingEntry}
              requiresAuth={!isDemoMode && !currentUserId}
              onRequestSignIn={() => {
                if (authLoading) return;
                setInviteOnlyMessage(null);
                setSignInModalOpen(true);
              }}
              onCancel={() =>
                requestLeaveComposer(() => {
                  setEditingEntry(null);
                  setView('map');
                })
              }
              onSubmit={handleSaveEntry}
              onNotify={showToast}
              onDirtyChange={setComposerDirty}
            />
          )
        ) : view === 'credits' ? (
          <CreditsInfoView
            onBackToMap={() => {
              setPrivacyFromCredits(false);
              setInitialBaseView('map');
              setView('map');
            }}
            onOpenPrivacy={() => {
              setPrivacyFromCredits(true);
              setView('privacy');
            }}
          />
        ) : view === 'privacy' ? (
          <PrivacyView
            onBackToCredits={() => {
              setPrivacyFromCredits(false);
              setView('credits');
            }}
            onBackToMap={() => {
              setPrivacyFromCredits(false);
              setInitialBaseView('map');
              setView('map');
            }}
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
            onOpenCredits={() => {
              setPrivacyFromCredits(false);
              setView('credits');
            }}
          />
        )}
      </main>

      {/* Unified warm-cream Bottom Navigation Bar (62px) */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-[950] h-[62px] bg-[#FFF7EF] border-t border-[#D8CFC2] px-3 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid h-full max-w-md grid-cols-3 items-center gap-2">
          <button
            type="button"
            onClick={() =>
              requestLeaveComposer(() => {
                setEditingEntry(null);
                setView('map');
              })
            }
            aria-current={view === 'map' ? 'page' : undefined}
            className={`relative h-[48px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 rounded-[2px] transition-colors cursor-pointer ${
              view === 'map'
                ? 'text-[#2B2118] bg-[#F5ECE0]/70'
                : 'text-[#786756] hover:text-[#2B2118] hover:bg-[#F5ECE0]/45'
            }`}
          >
            <UiSprite name="map" size={18} />
            <span className="font-pixel text-[10px] whitespace-nowrap">Map</span>
            {view === 'map' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-8 bg-[#C96A4B]"
              />
            )}
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={handleOpenNewEntry}
              aria-current={view === 'compose' ? 'page' : undefined}
              className={`pixel-btn -translate-y-1.5 inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 h-[44px] min-w-[96px] sm:min-w-[118px] cursor-pointer ${
                view === 'compose'
                  ? 'bg-[#A64F34] text-[#FFF7EF]'
                  : 'bg-[#C96A4B] hover:bg-[#A64F34] text-[#FFF7EF]'
              }`}
            >
              <UiSprite name="new" size={16} invert />
              <span className="font-pixel text-[10px] whitespace-nowrap">New</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              requestLeaveComposer(() => {
                setEditingEntry(null);
                setSelectedEntryId(null);
                setView('friends');
              })
            }
            aria-current={view === 'friends' ? 'page' : undefined}
            className={`relative h-[48px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 rounded-[2px] transition-colors cursor-pointer ${
              view === 'friends'
                ? 'text-[#2B2118] bg-[#F5ECE0]/70'
                : 'text-[#786756] hover:text-[#2B2118] hover:bg-[#F5ECE0]/45'
            }`}
          >
            <UiSprite name="friends" size={18} />
            <span className="font-pixel text-[10px] whitespace-nowrap">Friends</span>
            {view === 'friends' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-8 bg-[#C96A4B]"
              />
            )}
          </button>
        </div>
      </nav>

      {/* Modals & Status */}
      <SignInModal
        open={signInModalOpen && !authLoading}
        inviteOnlyMessage={inviteOnlyMessage}
        onSignIn={() => void handleStartGoogleSignIn()}
        onClose={() => {
          setSignInModalOpen(false);
          setInviteOnlyMessage(null);
        }}
        onOpenPrivacy={() => {
          setSignInModalOpen(false);
          setInviteOnlyMessage(null);
          setPrivacyFromCredits(false);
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

      <ConfirmModal
        open={Boolean(pendingLeaveAction)}
        title="Discard unsaved changes?"
        message={
          editingEntry
            ? 'Your edits have not been saved yet. Leave and discard them?'
            : 'Your draft entry has not been pinned yet. Discard it and leave?'
        }
        confirmLabel="Discard"
        cancelLabel="Keep Writing"
        destructive
        onConfirm={handleConfirmDiscard}
        onCancel={() => setPendingLeaveAction(null)}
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
