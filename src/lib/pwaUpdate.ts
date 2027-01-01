import { registerSW } from 'virtual:pwa-register';
import { hasSupabaseAuthCallbackParams } from '../utils/authUrl';
import {
  shouldCheckForSwUpdate,
  shouldReloadOnControllerChange,
  SW_UPDATE_CHECK_INTERVAL_MS,
} from '../utils/pwaUpdate';

let initialized = false;

/**
 * Registers the VitePWA service worker with automatic update checks and a
 * guarded soft reload when a newly deployed service worker takes control.
 */
export function registerAppServiceWorker(): void {
  if (initialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  initialized = true;

  let hadPreviousController = Boolean(navigator.serviceWorker.controller);
  let alreadyReloading = false;
  let lastCheckAt = 0;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const hasAuthCallback = hasSupabaseAuthCallbackParams(
      window.location.search,
      window.location.hash
    );

    if (
      shouldReloadOnControllerChange({
        isProd: import.meta.env.PROD,
        hadPreviousController,
        alreadyReloading,
        hasAuthCallbackParams: hasAuthCallback,
      })
    ) {
      alreadyReloading = true;
      window.location.reload();
      return;
    }

    hadPreviousController = true;
  });

  const checkForUpdate = (registration: ServiceWorkerRegistration) => {
    const now = Date.now();
    if (!shouldCheckForSwUpdate(lastCheckAt, now)) return;
    lastCheckAt = now;
    void registration.update().catch(() => {
      // Ignore transient offline update check errors
    });
  };

  const updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Activate waiting worker immediately and let controllerchange handle reload safely
      void updateServiceWorker(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      lastCheckAt = Date.now();

      // Check for new deployments when returning to an installed PWA / tab
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdate(registration);
        }
      });

      // Also check periodically for long-lived open tabs
      window.setInterval(() => {
        checkForUpdate(registration);
      }, SW_UPDATE_CHECK_INTERVAL_MS);
    },
  });
}
