import L from 'leaflet';
import React, { useEffect, useRef, useState } from 'react';
import { getPinSprite } from '../config/pinSprites';
import {
  searchPlaces,
  type PlaceSearchResult,
} from '../services/entriesService';
import { getWeatherSprite } from '../sprites/manifest';
import {
  ENTRY_CATEGORIES,
  ENTRY_WEATHERS,
  type CompressedPhoto,
  type EntryCategory,
  type EntryDraftInput,
  type EntryWeather,
  type JournalEntry,
} from '../types';
import {
  clearComposerDraft,
  hasMeaningfulDraftContent,
  isEditEntryDirty,
  loadComposerDraft,
  saveComposerDraft,
  type ComposerDraftData,
} from '../utils/draftStorage';
import {
  formatCompressionBadge,
  getNowTimeInput,
  getTodayDateInput,
  isSafePhotoUrl,
  validateEntryDraft,
} from '../utils/format';
import { requestCurrentLocation } from '../utils/geolocation';
import { compressPhotoFile } from '../utils/imageCompress';
import { addVintageBasemapLayers } from '../lib/leafletBasemap';
import { EMPTY_SEARCH_HELPER_TEXT } from '../utils/placeSearch';
import { PinSprite } from './PinSprite';
import { SpriteIcon } from './SpriteIcon';
import { UiSprite } from './UiSprite';

interface EntryComposerProps {
  editingEntry: JournalEntry | null;
  requiresAuth: boolean;
  onRequestSignIn: () => void;
  onCancel: () => void;
  onSubmit: (draft: EntryDraftInput, editingId: string | null) => Promise<void>;
  onNotify: (message: string, durationMs?: number) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

const DEFAULT_PIN: [number, number] = [17.4239, 78.4738];

export const EntryComposer: React.FC<EntryComposerProps> = ({
  editingEntry,
  requiresAuth,
  onRequestSignIn,
  onCancel,
  onSubmit,
  onNotify,
  onDirtyChange,
}) => {
  const initialDraftRef = useRef<ComposerDraftData | null | undefined>(undefined);
  if (initialDraftRef.current === undefined) {
    initialDraftRef.current = editingEntry ? null : loadComposerDraft();
  }
  const restoredDraft = initialDraftRef.current;

  const [step, setStep] = useState<1 | 2>(editingEntry ? 2 : 1);
  const [lat, setLat] = useState<number>(
    editingEntry?.lat ?? restoredDraft?.lat ?? DEFAULT_PIN[0]
  );
  const [lng, setLng] = useState<number>(
    editingEntry?.lng ?? restoredDraft?.lng ?? DEFAULT_PIN[1]
  );
  const [hasChosenLocation, setHasChosenLocation] = useState<boolean>(
    Boolean(editingEntry) || Boolean(restoredDraft?.hasChosenLocation)
  );

  const [placeName, setPlaceName] = useState<string>(
    editingEntry?.place_name ?? restoredDraft?.placeName ?? ''
  );
  const [title, setTitle] = useState<string>(
    editingEntry?.title ?? restoredDraft?.title ?? ''
  );
  const [story, setStory] = useState<string>(
    editingEntry?.story ?? restoredDraft?.story ?? ''
  );
  const [entryDate, setEntryDate] = useState<string>(
    editingEntry?.entry_date ??
      (restoredDraft?.entryDate || getTodayDateInput())
  );
  const [entryTime, setEntryTime] = useState<string>(
    editingEntry?.entry_time
      ? editingEntry.entry_time.slice(0, 5)
      : restoredDraft?.entryTime || getNowTimeInput()
  );
  const [weather, setWeather] = useState<EntryWeather>(
    (editingEntry?.weather as EntryWeather) ?? restoredDraft?.weather ?? 'Sunny'
  );
  const [category, setCategory] = useState<EntryCategory>(
    (editingEntry?.category as EntryCategory) ?? restoredDraft?.category ?? 'Hangout'
  );
  const [draftRestored, setDraftRestored] = useState<boolean>(Boolean(restoredDraft));
  const [draftSavedNotice, setDraftSavedNotice] = useState<boolean>(Boolean(restoredDraft));

  // Existing photo URLs (when editing) + newly compressed uploads
  const [existingPhotos, setExistingPhotos] = useState<string[]>(
    editingEntry?.photo_urls?.filter(isSafePhotoUrl) ?? []
  );
  const [newPhotos, setNewPhotos] = useState<CompressedPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);

  // Step 1 controls
  const [locatingGps, setLocatingGps] = useState(false);
  const [retryingGps, setRetryingGps] = useState(false);
  const [locationHint, setLocationHint] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Mini map & scroll refs
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const miniMapRef = useRef<L.Map | null>(null);
  const pinMarkerRef = useRef<L.Marker | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pickerOpenRef = useRef(false);

  // Force viewport recovery after Android keyboard dismissal / native file picker return
  const resetViewportScroll = (force = false) => {
    const active = document.activeElement;
    const isEditingText =
      active instanceof HTMLInputElement ||
      active instanceof HTMLTextAreaElement ||
      active instanceof HTMLSelectElement;
    if (!force && isEditingText) return;

    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;

    // Clear any stale inline heights and gently nudge layout recalculation
    const container = scrollContainerRef.current;
    if (container) {
      container.style.height = '';
      container.style.maxHeight = '';
      void container.offsetHeight;
    }
  };

  useEffect(() => {
    const timers: number[] = [];
    const scheduleViewportReset = (force = false) => {
      resetViewportScroll(force);
      timers.push(window.setTimeout(() => resetViewportScroll(force), 120));
      timers.push(window.setTimeout(() => resetViewportScroll(force), 320));
    };

    const handleWindowReturn = () => {
      if (pickerOpenRef.current) {
        pickerOpenRef.current = false;
        scheduleViewportReset(true);
      } else {
        resetViewportScroll(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleWindowReturn();
      }
    };

    const handleVisualViewportResize = () => {
      window.requestAnimationFrame(() => resetViewportScroll(false));
    };

    window.addEventListener('focus', handleWindowReturn);
    window.addEventListener('pageshow', handleWindowReturn);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', handleVisualViewportResize);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('focus', handleWindowReturn);
      window.removeEventListener('pageshow', handleWindowReturn);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      vv?.removeEventListener('resize', handleVisualViewportResize);
    };
  }, []);

  // Reset form only when switching between create and a different edit target
  const prevEditingIdRef = useRef<string | null>(editingEntry?.id ?? null);
  useEffect(() => {
    const nextId = editingEntry?.id ?? null;
    if (prevEditingIdRef.current === nextId) return;
    prevEditingIdRef.current = nextId;

    const draft = editingEntry ? null : loadComposerDraft();
    setStep(editingEntry ? 2 : 1);
    setLat(editingEntry?.lat ?? draft?.lat ?? DEFAULT_PIN[0]);
    setLng(editingEntry?.lng ?? draft?.lng ?? DEFAULT_PIN[1]);
    setHasChosenLocation(Boolean(editingEntry) || Boolean(draft?.hasChosenLocation));
    setPlaceName(editingEntry?.place_name ?? draft?.placeName ?? '');
    setTitle(editingEntry?.title ?? draft?.title ?? '');
    setStory(editingEntry?.story ?? draft?.story ?? '');
    setEntryDate(editingEntry?.entry_date ?? (draft?.entryDate || getTodayDateInput()));
    setEntryTime(
      editingEntry?.entry_time
        ? editingEntry.entry_time.slice(0, 5)
        : draft?.entryTime || getNowTimeInput()
    );
    setWeather((editingEntry?.weather as EntryWeather) ?? draft?.weather ?? 'Sunny');
    setCategory((editingEntry?.category as EntryCategory) ?? draft?.category ?? 'Hangout');
    setDraftRestored(Boolean(draft));
    setDraftSavedNotice(Boolean(draft));
    setExistingPhotos(editingEntry?.photo_urls?.filter(isSafePhotoUrl) ?? []);
    setNewPhotos([]);
    setFormError(null);
    setLocationHint(null);
  }, [editingEntry]);

  // Autosave in-progress new entry drafts to localStorage
  useEffect(() => {
    if (editingEntry || requiresAuth) return;
    const meaningful = hasMeaningfulDraftContent({ placeName, title, story });
    if (!meaningful) {
      clearComposerDraft();
      setDraftSavedNotice(false);
      return;
    }
    const timer = window.setTimeout(() => {
      saveComposerDraft({
        placeName,
        title,
        story,
        entryDate,
        entryTime,
        weather,
        category,
        lat,
        lng,
        hasChosenLocation,
        updatedAt: Date.now(),
      });
      setDraftSavedNotice(true);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [
    editingEntry,
    requiresAuth,
    placeName,
    title,
    story,
    entryDate,
    entryTime,
    weather,
    category,
    lat,
    lng,
    hasChosenLocation,
  ]);

  // Report unsaved/dirty status so App.tsx can guard tab navigation cleanly
  useEffect(() => {
    if (!onDirtyChange) return;
    if (requiresAuth) {
      onDirtyChange(false);
      return;
    }
    const dirty = editingEntry
      ? isEditEntryDirty(editingEntry, {
          placeName,
          title,
          story,
          entryDate,
          entryTime,
          weather,
          category,
          lat,
          lng,
          existingPhotos,
          newPhotoCount: newPhotos.length,
        })
      : hasMeaningfulDraftContent({
          placeName,
          title,
          story,
          newPhotoCount: newPhotos.length,
        });
    onDirtyChange(dirty);
  }, [
    onDirtyChange,
    requiresAuth,
    editingEntry,
    placeName,
    title,
    story,
    entryDate,
    entryTime,
    weather,
    category,
    lat,
    lng,
    existingPhotos,
    newPhotos.length,
  ]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const handleDiscardRestoredDraft = () => {
    clearComposerDraft();
    setDraftRestored(false);
    setDraftSavedNotice(false);
    setStep(1);
    setLat(DEFAULT_PIN[0]);
    setLng(DEFAULT_PIN[1]);
    setHasChosenLocation(false);
    setPlaceName('');
    setTitle('');
    setStory('');
    setEntryDate(getTodayDateInput());
    setEntryTime(getNowTimeInput());
    setWeather('Sunny');
    setCategory('Hangout');
    setNewPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      return [];
    });
    setFormError(null);
    setLocationHint(null);
    onNotify('Draft discarded.');
  };

  // Clean up blob preview URLs on unmount
  useEffect(() => {
    return () => {
      newPhotos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-grow journal textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(168, el.scrollHeight)}px`;
  }, [story, step]);

  // Mount mini Leaflet map during Step 1
  useEffect(() => {
    if (requiresAuth || step !== 1 || !mapDivRef.current) return;

    const map = L.map(mapDivRef.current, {
      center: [lat, lng],
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    addVintageBasemapLayers(map);
    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    const buildMiniPinIcon = (cat: string) => {
      const pinSprite = getPinSprite(cat);
      const wrap = document.createElement('div');
      wrap.className = 'squad-pin-wrap is-selected';
      const img = document.createElement('img');
      img.src = pinSprite.path;
      img.width = pinSprite.selectedSize;
      img.height = pinSprite.selectedSize;
      img.alt = '';
      img.draggable = false;
      img.className = 'squad-pin-sprite pixelated';
      img.style.imageRendering = 'pixelated';
      img.addEventListener('error', () => {
        const fallback = document.createElement('span');
        fallback.className = 'squad-pin-fallback';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.textContent = '●';
        img.replaceWith(fallback);
      });
      wrap.appendChild(img);
      return L.divIcon({
        className: 'squad-marker-icon',
        html: wrap,
        iconSize: [36, 36],
        iconAnchor: [18, 34],
      });
    };

    const marker = L.marker([lat, lng], {
      icon: buildMiniPinIcon(category),
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setLat(pos.lat);
      setLng(pos.lng);
      setHasChosenLocation(true);
      setLocationHint('Pin moved. Looks good!');
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      setLat(e.latlng.lat);
      setLng(e.latlng.lng);
      setHasChosenLocation(true);
      setLocationHint('Dropped pin right where you tapped.');
    });

    miniMapRef.current = map;
    pinMarkerRef.current = marker;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      miniMapRef.current = null;
      pinMarkerRef.current = null;
    };
    // Intentionally rebuild only when entering/leaving Step 1
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, requiresAuth]);

  // Keep marker synced with GPS / search selection
  useEffect(() => {
    const map = miniMapRef.current;
    const marker = pinMarkerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([lat, lng]);
    map.panTo([lat, lng], { animate: true });
  }, [lat, lng]);

  // Debounced Photon autocomplete (biased to current map view / Hyderabad), with Nominatim fallback
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (step !== 1 || trimmed.length < 2) {
      setSearching(false);
      setSearchResults([]);
      setSearchError(null);
      setHasSearched(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const center = miniMapRef.current?.getCenter();
        const results = await searchPlaces(trimmed, {
          lat: center?.lat,
          lng: center?.lng,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setSearchResults(results);
        setHasSearched(true);
      } catch (err) {
        if ((err as Error).name !== 'AbortError' && !controller.signal.aborted) {
          setHasSearched(true);
          setSearchError(
            err instanceof Error ? err.message : 'Search failed. Tap the map instead.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery, step]);

  if (requiresAuth) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 pt-20 pb-28 flex items-center justify-center">
        <div className="pixel-card-lg max-w-md w-full p-6 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px]">
            <SpriteIcon name="ui/lock" size={34} decorative />
          </div>
          <div className="space-y-2">
            <h1 className="font-sans text-base font-bold tracking-tight text-[#2B2118]">Sign in to write</h1>
            <p className="font-sans text-sm leading-relaxed text-[#5C4B3B]">
              Anyone with the link can browse our memories, and invited friends can sign in
              with Google to pin new stories and photos.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={onRequestSignIn}
              className="pixel-btn w-full bg-[#C96A4B] hover:bg-[#A64F34] py-3 font-pixel text-xs text-[#FFF7EF] cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="pixel-btn w-full bg-[#F6ECDF] py-2.5 font-pixel text-[11px] text-[#2B2118] cursor-pointer"
            >
              Back to Map
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleLocateMe = () => {
    setLocationHint(null);
    setLocatingGps(true);
    setRetryingGps(false);

    requestCurrentLocation({
      onSuccess: (pos) => {
        setLocatingGps(false);
        setRetryingGps(false);
        setLat(pos.latitude);
        setLng(pos.longitude);
        setHasChosenLocation(true);
        setLocationHint('GPS pin locked! Drag to fine-tune, or head straight to writing.');
        miniMapRef.current?.setView([pos.latitude, pos.longitude], 16);
      },
      onRetry: () => {
        setRetryingGps(true);
      },
      onError: (formattedMessage) => {
        setLocatingGps(false);
        setRetryingGps(false);
        setLocationHint(formattedMessage);
        onNotify(formattedMessage, 5000);
      },
    });
  };

  const handleSelectSearchResult = (place: PlaceSearchResult) => {
    setLat(place.lat);
    setLng(place.lng);
    setHasChosenLocation(true);
    if (!placeName.trim()) {
      setPlaceName(place.short_name);
    }
    setSearchQuery('');
    setSearchResults([]);
    setHasSearched(false);
    setLocationHint(`Pinned near ${place.short_name}. Drag the pin to adjust.`);
    miniMapRef.current?.setView([place.lat, place.lng], 15);
  };

  const blurActiveField = () => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      active.blur();
    }
  };

  const handleOpenPhotoPicker = () => {
    blurActiveField();
    pickerOpenRef.current = true;
    resetViewportScroll(true);
    fileInputRef.current?.click();
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    pickerOpenRef.current = false;
    blurActiveField();
    resetViewportScroll(true);

    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setFormError(null);
    setCompressing(true);

    try {
      const compressed: CompressedPhoto[] = [];
      for (const file of files.slice(0, 6)) {
        const result = await compressPhotoFile(file);
        compressed.push(result);
      }
      setNewPhotos((prev) => [...prev, ...compressed].slice(0, 6));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'One of the photos could not be compressed.'
      );
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      resetViewportScroll(true);
      window.setTimeout(() => resetViewportScroll(true), 150);
    }
  };

  const removeExistingPhoto = (idx: number) => {
    setExistingPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeNewPhoto = (id: string) => {
    setNewPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const moveNewPhoto = (index: number, direction: -1 | 1) => {
    setNewPhotos((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateEntryDraft({
      place_name: placeName,
      story,
      entry_date: entryDate,
      entry_time: entryTime,
      lat,
      lng,
    });
    if (!validation.valid) {
      setFormError(validation.error ?? 'Check your entry fields and try again.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          place_name: placeName,
          title: title.trim() || null,
          story,
          lat,
          lng,
          entry_date: entryDate,
          entry_time: entryTime,
          weather,
          category,
          existing_photo_urls: existingPhotos,
          new_photos: newPhotos,
        },
        editingEntry?.id ?? null
      );
      if (!editingEntry) {
        clearComposerDraft();
        setDraftRestored(false);
        setDraftSavedNotice(false);
      }
      onDirtyChange?.(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Something went wrong while saving.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col w-full">
      <div
        ref={scrollContainerRef}
        data-testid="composer-scroll-container"
        className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3 pt-[72px] pb-28 sm:px-4"
      >
        <div className="mx-auto max-w-2xl space-y-4">
        {/* Step header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-sans text-lg font-bold tracking-tight text-[#2B2118]">
              {editingEntry ? 'Edit Entry' : 'New Entry'}
            </h1>
            <p className="mt-0.5 font-sans text-xs tracking-tight text-[#786756]">
              {step === 1
                ? 'Step 1 of 2 · Drop a pin using GPS, search, or tap the map'
                : 'Step 2 of 2 · Capture the memory in your journal'}
              {!editingEntry && draftSavedNotice && (
                <span className="ml-2 text-[#52704E]">· Draft saved</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="pixel-btn bg-[#FFF7EF] px-3 py-2 font-pixel text-[10px] text-[#2B2118] min-h-[40px] cursor-pointer"
          >
            Cancel
          </button>
        </div>

        {!editingEntry && draftRestored && (
          <div
            role="status"
            data-testid="draft-restored-banner"
            className="flex items-center justify-between gap-3 bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px] px-3.5 py-2"
          >
            <span className="font-sans text-xs tracking-tight text-[#5C4B3B]">
              Restored your saved draft.
            </span>
            <button
              type="button"
              onClick={handleDiscardRestoredDraft}
              className="font-pixel text-[10px] text-[#A64F34] hover:underline shrink-0 cursor-pointer"
            >
              Discard
            </button>
          </div>
        )}

        {/* Step switcher tabs */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`py-2.5 px-3 font-pixel text-[11px] min-h-[44px] cursor-pointer ${
              step === 1
                ? 'pixel-btn bg-[#2B2118] text-[#FFF7EF]'
                : 'chip-inactive'
            }`}
          >
            1. Pin Location
          </button>
          <button
            type="button"
            onClick={() => setStep(2)}
            className={`py-2.5 px-3 font-pixel text-[11px] min-h-[44px] cursor-pointer ${
              step === 2
                ? 'pixel-btn bg-[#2B2118] text-[#FFF7EF]'
                : 'chip-inactive'
            }`}
          >
            2. Write Story
          </button>
        </div>

        {step === 1 ? (
          <section className="pixel-card p-4 sm:p-5 space-y-4">
            {/* Mode 1: One-tap GPS */}
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locatingGps}
              aria-busy={locatingGps}
              className="pixel-btn w-full bg-[#6F8F6B] hover:bg-[#52704E] py-3.5 px-4 font-pixel text-xs text-[#FFF7EF] flex items-center justify-center gap-2.5 min-h-[48px] cursor-pointer"
            >
              {locatingGps ? (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 border-2 border-[#FFF7EF]/45 border-t-[#FFF7EF] rounded-full animate-spin"
                />
              ) : (
                <UiSprite name="locate" size={20} invert />
              )}
              <span>
                {locatingGps
                  ? retryingGps
                    ? 'Retrying GPS...'
                    : 'Finding GPS...'
                  : 'Locate Me'}
              </span>
            </button>

            <div className="flex items-center gap-3 font-sans text-xs tracking-tight text-[#786756]">
              <span className="h-[1px] flex-1 bg-[#D8CFC2]" />
              <span>or log retroactively / at home</span>
              <span className="h-[1px] flex-1 bg-[#D8CFC2]" />
            </div>

            {/* Mode 2: Free Photon autocomplete search (with Nominatim fallback) */}
            <div className="relative">
              <label htmlFor="place-search-input" className="block text-xs font-bold text-[#2B2118] mb-1.5">
                Search neighborhood or spot
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3">
                  <SpriteIcon name="ui/search" size={16} decorative />
                </span>
                <input
                  id="place-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search a cafe, mall, park, or landmark..."
                  className={`pixel-input w-full pl-9 ${
                    searchQuery ? 'pr-9' : 'pr-3'
                  } py-2.5 text-sm min-h-[44px]`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                      setSearchError(null);
                      setHasSearched(false);
                    }}
                    className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-[2px] text-[#786756] hover:bg-[#F5ECE0] hover:text-[#2B2118] cursor-pointer"
                  >
                    <UiSprite name="close" size={11} />
                  </button>
                )}
              </div>

              {(searching || searchResults.length > 0 || searchError || (hasSearched && searchQuery.trim().length >= 2)) && (
                <div
                  data-testid="place-search-results"
                  className="mt-1.5 pixel-card-sm bg-[#FFFDF9] divide-y divide-[#2B2118]/12 overflow-hidden"
                >
                  {searching && (
                    <div className="px-3 py-2.5 text-xs text-[#786756]">
                      Searching nearby spots...
                    </div>
                  )}
                  {searchError && (
                    <div className="px-3 py-2.5 text-xs text-[#A64F34]">{searchError}</div>
                  )}
                  {!searching &&
                    searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectSearchResult(item)}
                        className="w-full px-3 py-2.5 text-left hover:bg-[#F6ECDF] transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-[#2B2118] truncate">
                          {item.short_name}
                          {item.area_label && (
                            <span className="font-normal text-[#786756]">
                              {' '}— {item.area_label}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  {!searching && !searchError && hasSearched && (
                    <div
                      data-testid="search-empty-helper"
                      className="bg-[#F5ECE0]/65 px-3 py-2 font-sans text-xs leading-snug text-[#5C4B3B]"
                    >
                      {EMPTY_SEARCH_HELPER_TEXT}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Interactive draggable mini map */}
            <div className="space-y-2">
              <div className="flex items-center justify-between font-sans text-xs tracking-tight text-[#5C4B3B]">
                <span className="font-semibold">Tap anywhere or drag the pin</span>
                <span className="tabular-nums text-[#786756]">
                  {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>
              <div className="border border-[#D8CFC2] rounded-[2px] overflow-hidden">
                <div
                  ref={mapDivRef}
                  data-testid="composer-mini-map"
                  className="warm-vintage-map h-[260px] w-full sm:h-[300px]"
                />
              </div>
              {locationHint && (
                <p className="text-xs font-medium text-[#52704E]">{locationHint}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setHasChosenLocation(true);
                setStep(2);
              }}
              className="pixel-btn w-full bg-[#C96A4B] hover:bg-[#A64F34] py-3.5 font-pixel text-xs text-[#FFF7EF] min-h-[48px] cursor-pointer"
            >
              {hasChosenLocation ? 'Continue to Journal →' : 'Use This Spot & Write →'}
            </button>
          </section>
        ) : (
          <form onSubmit={handleFormSubmit} className="pixel-card p-4 sm:p-6 space-y-5">
            {formError && (
              <div
                role="alert"
                className="bg-[#F7DDD3] border border-[#D49B87] rounded-[2px] px-3.5 py-2.5 text-sm font-medium text-[#7A301B]"
              >
                {formError}
              </div>
            )}

            {/* Compact selected pin summary */}
            <div className="flex items-center justify-between gap-2 bg-[#F5ECE0] border border-[#D8CFC2] rounded-[2px] px-3 py-2">
              <div className="flex items-center gap-2 font-sans text-xs tracking-tight text-[#5C4B3B] min-w-0">
                <SpriteIcon name="ui/pin" size={16} decorative />
                <span className="tabular-nums truncate">
                  Pinned at {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="font-pixel text-[10px] text-[#C96A4B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Move Pin
              </button>
            </div>

            {/* Place name */}
            <div>
              <label htmlFor="entry-place-name" className="block text-xs font-bold text-[#2B2118] mb-1.5">
                Where were you? *
              </label>
              <input
                id="entry-place-name"
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="e.g. Rooftop balcony, Corner chai spot, Living room"
                maxLength={120}
                required
                className="pixel-input w-full px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            {/* Optional title */}
            <div>
              <label htmlFor="entry-title" className="block text-xs font-bold text-[#2B2118] mb-1.5">
                Entry title <span className="font-normal text-[#786756]">(optional)</span>
              </label>
              <input
                id="entry-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Late chai & rainy window"
                maxLength={120}
                className="pixel-input w-full px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            {/* Date & Time pickers */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="entry-date" className="block text-xs font-bold text-[#2B2118] mb-1.5">
                  Date *
                </label>
                <input
                  id="entry-date"
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  required
                  className="pixel-input w-full px-3 py-2.5 text-sm min-h-[44px] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="entry-time" className="block text-xs font-bold text-[#2B2118] mb-1.5">
                  Time *
                </label>
                <input
                  id="entry-time"
                  type="time"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  required
                  className="pixel-input w-full px-3 py-2.5 text-sm min-h-[44px] tabular-nums"
                />
              </div>
            </div>

            {/* Category selector chips */}
            <div>
              <span className="block font-sans text-xs font-bold tracking-tight text-[#2B2118] mb-2">Category</span>
              <div className="flex flex-wrap gap-2">
                {ENTRY_CATEGORIES.map((item) => {
                  const active = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 font-pixel text-[10px] min-h-[40px] cursor-pointer ${
                        active
                          ? 'pixel-btn bg-[#C96A4B] text-[#FFF7EF]'
                          : 'chip-inactive'
                      }`}
                    >
                      <PinSprite category={item} size={20} decorative />
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weather selector chips */}
            <div>
              <span className="block font-sans text-xs font-bold tracking-tight text-[#2B2118] mb-2">Weather / Vibe</span>
              <div className="flex flex-wrap gap-2">
                {ENTRY_WEATHERS.map((item) => {
                  const active = weather === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setWeather(item)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 font-pixel text-[10px] min-h-[40px] cursor-pointer ${
                        active
                          ? 'pixel-btn bg-[#D9A441] text-[#2B2118]'
                          : 'chip-inactive'
                      }`}
                    >
                      <SpriteIcon name={getWeatherSprite(item)} size={16} decorative />
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spacious calm DM Sans multi-paragraph story editor */}
            <div>
              <label htmlFor="entry-story" className="block text-xs font-bold text-[#2B2118] mb-1.5">
                Your journal note *
              </label>
              <textarea
                ref={textareaRef}
                id="entry-story"
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Write freely about how it felt, who was there, what you drank or played..."
                required
                rows={6}
                className="pixel-input w-full px-4 py-3 font-sans text-[15px] leading-[1.68] tracking-[-0.005em] resize-none overflow-hidden"
              />
            </div>

            {/* Multi-photo uploader with automatic Canvas compression */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#2B2118]">
                  Photos <span className="font-normal text-[#786756]">(auto-compressed to ~350–500KB)</span>
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilesSelected}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="fixed top-0 left-0 h-px w-px opacity-0 pointer-events-none"
                  id="entry-photos-input"
                />
                <button
                  type="button"
                  disabled={compressing}
                  onPointerDown={blurActiveField}
                  onClick={handleOpenPhotoPicker}
                  data-testid="add-photos-btn"
                  className="pixel-btn inline-flex items-center gap-1.5 bg-[#F6ECDF] hover:bg-[#E8D9C5] px-3 py-2 font-pixel text-[10px] text-[#2B2118] min-h-[40px] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <SpriteIcon name="ui/camera" size={16} decorative />
                  <span>{compressing ? 'Shrinking...' : 'Add Photos'}</span>
                </button>
              </div>

              {(existingPhotos.length > 0 || newPhotos.length > 0) && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {existingPhotos.map((url, idx) => (
                    <div
                      key={`existing-${idx}`}
                      className="bg-[#FFFDF9] border border-[#D8CFC2] rounded-[2px] p-1.5 space-y-1.5"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#E8D9C5]">
                        <img
                          src={url}
                          alt={`Saved memory photo ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove saved photo ${idx + 1}`}
                          onClick={() => removeExistingPhoto(idx)}
                          className="pixel-btn absolute top-1.5 right-1.5 bg-[#FFF7EF] p-1 cursor-pointer"
                        >
                          <UiSprite name="close" size={12} />
                        </button>
                      </div>
                      <div className="font-sans text-[11px] tracking-tight text-[#786756] truncate">Saved photo</div>
                    </div>
                  ))}

                  {newPhotos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="bg-[#FFFDF9] border border-[#D8CFC2] rounded-[2px] p-1.5 space-y-1.5"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#E8D9C5]">
                        <img
                          src={photo.previewUrl}
                          alt={`New photo preview ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove new photo ${idx + 1}`}
                          onClick={() => removeNewPhoto(photo.id)}
                          className="pixel-btn absolute top-1.5 right-1.5 bg-[#FFF7EF] p-1 cursor-pointer"
                        >
                          <UiSprite name="close" size={12} />
                        </button>
                      </div>
                      <div className="text-[10px] font-semibold text-[#52704E] leading-tight tabular-nums">
                        {formatCompressionBadge(photo.originalBytes, photo.compressedBytes)}
                      </div>
                      {newPhotos.length > 1 && (
                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveNewPhoto(idx, -1)}
                            aria-label="Move photo left"
                            className="pixel-btn bg-[#F6ECDF] px-2 py-0.5 text-[10px] cursor-pointer"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            disabled={idx === newPhotos.length - 1}
                            onClick={() => moveNewPhoto(idx, 1)}
                            aria-label="Move photo right"
                            className="pixel-btn bg-[#F6ECDF] px-2 py-0.5 text-[10px] cursor-pointer"
                          >
                            →
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-col-reverse sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={onCancel}
                className="pixel-btn sm:w-auto bg-[#F5ECE0] hover:bg-[#EFE2D2] px-5 py-3 font-pixel text-xs text-[#2B2118] min-h-[48px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || compressing}
                className="pixel-btn flex-1 bg-[#C96A4B] hover:bg-[#A64F34] py-3.5 font-pixel text-xs text-[#FFF7EF] min-h-[48px] cursor-pointer"
              >
                {submitting
                  ? 'Saving Entry...'
                  : editingEntry
                    ? 'Save Changes'
                    : 'Pin This Entry'}
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>
  );
};
