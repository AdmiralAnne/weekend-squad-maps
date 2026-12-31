import { useEffect, useRef } from 'react';
import {
  computeHistorySyncPlan,
  isOverlayHistoryState,
  resolveBackPress,
  type OverlayHistoryState,
  type OverlayLayerId,
  type OverlayStackItem,
} from '../utils/backHistory';

interface PendingAfterPop {
  replaceLayer?: OverlayLayerId;
  pushLayers?: OverlayLayerId[];
  targetUrl?: string;
}

interface UseBackButtonOptions {
  enabled: boolean;
  desiredLayers: OverlayLayerId[];
  targetUrl: string;
  composerDirty: boolean;
  onCloseTopLayer: (layer: OverlayLayerId) => void;
  onGuardDirtyComposer: () => void;
  onExternalRouteSync: () => void;
}

function makeHistoryState(overlayId: OverlayLayerId, seq: number): OverlayHistoryState {
  return {
    __squadOverlay: true,
    overlayId,
    seq,
  };
}

function getCurrentRelativeUrl(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

/**
 * Centralized History API back-button controller.
 * Keeps a single tracked overlay/tab stack synchronized with window.history so:
 * - Hardware/browser Back closes only the topmost open layer first.
 * - Closing overlays via UI buttons pops the matching history entry without leaving ghosts.
 * - Dirty composer drafts trigger the discard confirmation instead of losing text.
 * - URLs preserve pathname, query parameters (such as ?demo=true), and hash fragments.
 */
export function useBackButton({
  enabled,
  desiredLayers,
  targetUrl,
  composerDirty,
  onCloseTopLayer,
  onGuardDirtyComposer,
  onExternalRouteSync,
}: UseBackButtonOptions): void {
  const stackRef = useRef<OverlayStackItem[]>([]);
  const seqRef = useRef(0);
  const ignorePopCountRef = useRef(0);
  const pendingAfterPopRef = useRef<PendingAfterPop | null>(null);
  const awaitingPopRef = useRef(false);

  const composerDirtyRef = useRef(composerDirty);
  const targetUrlRef = useRef(targetUrl);
  const onCloseTopLayerRef = useRef(onCloseTopLayer);
  const onGuardDirtyComposerRef = useRef(onGuardDirtyComposer);
  const onExternalRouteSyncRef = useRef(onExternalRouteSync);
  const desiredLayersRef = useRef(desiredLayers);

  composerDirtyRef.current = composerDirty;
  targetUrlRef.current = targetUrl;
  onCloseTopLayerRef.current = onCloseTopLayer;
  onGuardDirtyComposerRef.current = onGuardDirtyComposer;
  onExternalRouteSyncRef.current = onExternalRouteSync;
  desiredLayersRef.current = desiredLayers;

  const applyPendingAfterPop = () => {
    const pending = pendingAfterPopRef.current;
    pendingAfterPopRef.current = null;
    if (!pending) return;

    const url = pending.targetUrl ?? targetUrlRef.current;

    if (pending.replaceLayer) {
      seqRef.current += 1;
      const nextState = makeHistoryState(pending.replaceLayer, seqRef.current);
      window.history.replaceState(nextState, '', url);
      stackRef.current = [
        ...stackRef.current.slice(0, Math.max(0, stackRef.current.length - 1)),
        { overlayId: pending.replaceLayer, seq: seqRef.current },
      ];
    } else if (url && getCurrentRelativeUrl() !== url) {
      window.history.replaceState(window.history.state, '', url);
    }

    if (pending.pushLayers && pending.pushLayers.length > 0) {
      const pushed: OverlayStackItem[] = [];
      for (const layer of pending.pushLayers) {
        seqRef.current += 1;
        window.history.pushState(makeHistoryState(layer, seqRef.current), '', url);
        pushed.push({ overlayId: layer, seq: seqRef.current });
      }
      stackRef.current = [...stackRef.current, ...pushed];
    }
  };

  // Single global popstate listener for the entire app
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      // Ignore synthetic popstate events triggered by our own UI-close history.go(-n) calls
      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        if (ignorePopCountRef.current === 0) {
          awaitingPopRef.current = false;
          applyPendingAfterPop();
        }
        return;
      }

      const stack = stackRef.current;
      if (stack.length > 0) {
        const top = stack[stack.length - 1];
        // Browser Forward onto a newer overlay state should not close the current layer
        if (isOverlayHistoryState(event.state) && event.state.seq > top.seq) {
          onExternalRouteSyncRef.current();
          return;
        }

        const resolution = resolveBackPress(stack, composerDirtyRef.current);
        if (resolution.action === 'guard-dirty-composer') {
          // Immediately restore the compose history slot so the user stays in the editor
          // and a subsequent Back/Discard behaves predictably.
          seqRef.current += 1;
          window.history.pushState(
            makeHistoryState('compose', seqRef.current),
            '',
            window.location.href
          );
          stackRef.current = [
            ...stack.slice(0, stack.length - 1),
            { overlayId: 'compose', seq: seqRef.current },
          ];
          onGuardDirtyComposerRef.current();
          return;
        }

        if (resolution.action === 'close-layer') {
          stackRef.current = stack.slice(0, stack.length - 1);
          onCloseTopLayerRef.current(resolution.layer);
          return;
        }
      }

      // No app overlay on stack — let base route changes (/credits, /privacy, /) sync normally
      onExternalRouteSyncRef.current();
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Reconcile desired overlay/tab stack with browser history whenever state changes
  const desiredKey = desiredLayers.join('|');
  useEffect(() => {
    if (!enabled) return;
    if (awaitingPopRef.current) return;

    const layers = desiredLayersRef.current;
    const plan = computeHistorySyncPlan(stackRef.current, layers);

    if (plan.type === 'noop') {
      // Keep query params (e.g., ?friend=..., ?entry=...) synced without clobbering history.state
      if (getCurrentRelativeUrl() !== targetUrl) {
        window.history.replaceState(window.history.state, '', targetUrl);
      }
      return;
    }

    if (plan.type === 'push') {
      const nextItems: OverlayStackItem[] = [];
      for (const layer of plan.pushLayers) {
        const pushUrl =
          layer === 'credits' || layer === 'privacy'
            ? targetUrl
            : window.location.href;
        seqRef.current += 1;
        window.history.pushState(makeHistoryState(layer, seqRef.current), '', pushUrl);
        nextItems.push({ overlayId: layer, seq: seqRef.current });
      }
      stackRef.current = [...stackRef.current, ...nextItems];
      // Ensure non-route filter URLs stay accurate on top entry
      if (getCurrentRelativeUrl() !== targetUrl) {
        window.history.replaceState(window.history.state, '', targetUrl);
      }
      return;
    }

    if (plan.type === 'pop') {
      const popCount = plan.popCount;
      stackRef.current = stackRef.current.slice(
        0,
        Math.max(0, stackRef.current.length - popCount)
      );
      ignorePopCountRef.current += popCount;
      awaitingPopRef.current = true;
      pendingAfterPopRef.current = { targetUrl };
      window.history.go(-popCount);
      return;
    }

    // plan.type === 'replace'
    if (plan.popCount > 0) {
      stackRef.current = stackRef.current.slice(
        0,
        Math.max(0, stackRef.current.length - plan.popCount)
      );
      ignorePopCountRef.current += plan.popCount;
      awaitingPopRef.current = true;
      pendingAfterPopRef.current = {
        replaceLayer: plan.replaceLayer,
        pushLayers: plan.pushLayers,
        targetUrl,
      };
      window.history.go(-plan.popCount);
      return;
    }

    // Immediate in-place replace at the same stack depth (e.g., timeline -> entry-detail)
    seqRef.current += 1;
    const replacedItem: OverlayStackItem = {
      overlayId: plan.replaceLayer,
      seq: seqRef.current,
    };
    window.history.replaceState(
      makeHistoryState(plan.replaceLayer, seqRef.current),
      '',
      targetUrl
    );
    stackRef.current = [
      ...stackRef.current.slice(0, Math.max(0, stackRef.current.length - 1)),
      replacedItem,
    ];

    if (plan.pushLayers.length > 0) {
      const pushed: OverlayStackItem[] = [];
      for (const layer of plan.pushLayers) {
        seqRef.current += 1;
        window.history.pushState(makeHistoryState(layer, seqRef.current), '', targetUrl);
        pushed.push({ overlayId: layer, seq: seqRef.current });
      }
      stackRef.current = [...stackRef.current, ...pushed];
    }
  }, [enabled, desiredKey, targetUrl]);
}
