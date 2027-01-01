export interface SwReloadDecisionInput {
  isProd: boolean;
  hadPreviousController: boolean;
  alreadyReloading: boolean;
  hasAuthCallbackParams: boolean;
}

/**
 * Prevents first-install reloads, double reloads, dev-mode reload loops,
 * and reloading over an in-progress OAuth callback URL.
 */
export function shouldReloadOnControllerChange(input: SwReloadDecisionInput): boolean {
  if (!input.isProd) return false;
  if (!input.hadPreviousController) return false;
  if (input.alreadyReloading) return false;
  if (input.hasAuthCallbackParams) return false;
  return true;
}

/**
 * Throttle interval for checking for a newer service worker when returning
 * to the app or keeping an installed PWA open in the background.
 */
export const SW_UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000; // 1 hour
export const SW_VISIBILITY_CHECK_MIN_GAP_MS = 60 * 1000; // 1 minute

export function shouldCheckForSwUpdate(
  lastCheckAtMs: number,
  nowMs: number,
  minGapMs = SW_VISIBILITY_CHECK_MIN_GAP_MS
): boolean {
  if (!Number.isFinite(lastCheckAtMs) || lastCheckAtMs <= 0) return true;
  return nowMs - lastCheckAtMs >= minGapMs;
}
