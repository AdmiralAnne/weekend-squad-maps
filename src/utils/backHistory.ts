import type { AppView } from '../types';

export type OverlayLayerId =
  | 'friends'
  | 'credits'
  | 'privacy'
  | 'compose'
  | 'entry-detail'
  | 'timeline'
  | 'profile'
  | 'signin'
  | 'confirm-delete'
  | 'confirm-discard'
  | 'lightbox';

export interface OverlayHistoryState {
  __squadOverlay: true;
  overlayId: OverlayLayerId;
  seq: number;
}

export interface OverlayStackItem {
  overlayId: OverlayLayerId;
  seq: number;
}

export interface DesiredOverlayInput {
  view: AppView;
  initialBaseView: AppView;
  privacyFromCredits: boolean;
  entryDetailOpen: boolean;
  timelineOpen: boolean;
  profileModalOpen: boolean;
  signInModalOpen: boolean;
  confirmDeleteOpen: boolean;
  confirmDiscardOpen: boolean;
  lightboxOpen: boolean;
}

export type HistorySyncPlan =
  | { type: 'noop' }
  | { type: 'push'; pushLayers: OverlayLayerId[] }
  | { type: 'pop'; popCount: number }
  | {
      type: 'replace';
      popCount: number;
      replaceLayer: OverlayLayerId;
      pushLayers: OverlayLayerId[];
    };

export type BackPressResolution =
  | { action: 'allow-browser-exit' }
  | { action: 'guard-dirty-composer' }
  | { action: 'close-layer'; layer: OverlayLayerId };

export function isOverlayHistoryState(value: unknown): value is OverlayHistoryState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.__squadOverlay === true &&
    typeof candidate.overlayId === 'string' &&
    typeof candidate.seq === 'number'
  );
}

/**
 * Returns the ordered overlay/tab stack from lowest priority (bottom)
 * to highest priority (topmost). The topmost entry is always closed first
 * when the user presses Android/browser Back.
 */
export function buildDesiredOverlayStack(input: DesiredOverlayInput): OverlayLayerId[] {
  const layers: OverlayLayerId[] = [];

  if (input.view === 'friends') {
    layers.push('friends');
  } else if (input.view === 'credits') {
    if (input.initialBaseView !== 'credits') {
      layers.push('credits');
    }
  } else if (input.view === 'privacy') {
    if (input.initialBaseView !== 'privacy') {
      if (input.privacyFromCredits && input.initialBaseView !== 'credits') {
        layers.push('credits');
      }
      layers.push('privacy');
    }
  } else if (input.view === 'compose') {
    layers.push('compose');
  }

  if (input.entryDetailOpen) layers.push('entry-detail');
  if (input.timelineOpen) layers.push('timeline');
  if (input.profileModalOpen) layers.push('profile');
  if (input.signInModalOpen) layers.push('signin');
  if (input.confirmDeleteOpen) layers.push('confirm-delete');
  if (input.confirmDiscardOpen) layers.push('confirm-discard');
  if (input.lightboxOpen && input.entryDetailOpen) layers.push('lightbox');

  return layers;
}

/**
 * Computes the minimal History API operations needed to keep the tracked
 * overlay history stack aligned with the current React overlay state without
 * leaving stale ghost entries behind.
 */
export function computeHistorySyncPlan(
  currentStack: OverlayStackItem[],
  desiredLayers: OverlayLayerId[]
): HistorySyncPlan {
  let commonPrefix = 0;
  const maxPrefix = Math.min(currentStack.length, desiredLayers.length);
  while (
    commonPrefix < maxPrefix &&
    currentStack[commonPrefix].overlayId === desiredLayers[commonPrefix]
  ) {
    commonPrefix += 1;
  }

  const removedCount = currentStack.length - commonPrefix;
  const added = desiredLayers.slice(commonPrefix);

  if (removedCount === 0 && added.length === 0) {
    return { type: 'noop' };
  }
  if (removedCount === 0) {
    return { type: 'push', pushLayers: added };
  }
  if (added.length === 0) {
    return { type: 'pop', popCount: removedCount };
  }
  return {
    type: 'replace',
    popCount: removedCount - 1,
    replaceLayer: added[0],
    pushLayers: added.slice(1),
  };
}

/**
 * Determines what a hardware/browser Back event should do given the stack
 * BEFORE the browser popped its top entry.
 */
export function resolveBackPress(
  stackBeforePop: OverlayStackItem[],
  composerDirty: boolean
): BackPressResolution {
  if (stackBeforePop.length === 0) {
    return { action: 'allow-browser-exit' };
  }
  const top = stackBeforePop[stackBeforePop.length - 1];
  if (top.overlayId === 'compose' && composerDirty) {
    return { action: 'guard-dirty-composer' };
  }
  return { action: 'close-layer', layer: top.overlayId };
}

/**
 * Builds the canonical relative URL for the active app view while preserving
 * query flags like `?demo=true`, map filters, and any existing hash fragment.
 */
export function buildAppRelativeUrl(options: {
  view: AppView;
  isReadOnlyDemo: boolean;
  friendFilterId: string | null;
  selectedEntryId: string | null;
  hash: string;
}): string {
  const safeHash = options.hash || '';
  const demoSuffix = options.isReadOnlyDemo ? '?demo=true' : '';

  if (options.view === 'privacy') {
    return `/privacy${demoSuffix}${safeHash}`;
  }
  if (options.view === 'credits') {
    return `/credits${demoSuffix}${safeHash}`;
  }

  const params = new URLSearchParams();
  if (options.isReadOnlyDemo) params.set('demo', 'true');
  if (options.friendFilterId) params.set('friend', options.friendFilterId);
  if (options.selectedEntryId && options.view === 'map') {
    params.set('entry', options.selectedEntryId);
  }
  const query = params.toString();
  return `/${query ? `?${query}` : ''}${safeHash}`;
}
