export interface GpsPosition {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface GpsErrorLike {
  code: number;
  message: string;
}

export const HIGH_ACCURACY_GPS_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 60000,
};

export const LOW_ACCURACY_GPS_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 15000,
  maximumAge: 300000,
};

export function formatGpsErrorMessage(err: GpsErrorLike): string {
  const msg = err.message?.trim() || 'Unknown location error';
  return `GPS Error (${err.code}): ${msg}`;
}

export function shouldRetryWithLowAccuracy(code: number): boolean {
  // 2 = POSITION_UNAVAILABLE, 3 = TIMEOUT
  return code === 2 || code === 3;
}

type GeolocationApiLike = Pick<Geolocation, 'getCurrentPosition'>;

/**
 * Fetches current coordinates with automatic single low-accuracy retry:
 * 1. First tries high accuracy ({ enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }).
 * 2. If it fails with code 2 (POSITION_UNAVAILABLE) or code 3 (TIMEOUT), retries once
 *    with low accuracy ({ enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }).
 * 3. On final failure, invokes onError with `GPS Error (${err.code}): ${err.message}`.
 */
export function requestCurrentLocation(
  handlers: {
    onSuccess: (position: GpsPosition) => void;
    onError: (formattedMessage: string, rawError?: GpsErrorLike) => void;
    onRetry?: () => void;
  },
  geolocationApi: GeolocationApiLike | undefined = typeof navigator !== 'undefined'
    ? navigator.geolocation
    : undefined
): void {
  if (!geolocationApi) {
    handlers.onError('GPS Error (0): Geolocation is not supported in this browser.');
    return;
  }

  geolocationApi.getCurrentPosition(
    (pos) => {
      handlers.onSuccess({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      });
    },
    (firstErr) => {
      if (!shouldRetryWithLowAccuracy(firstErr.code)) {
        handlers.onError(formatGpsErrorMessage(firstErr), firstErr);
        return;
      }

      handlers.onRetry?.();
      geolocationApi.getCurrentPosition(
        (retryPos) => {
          handlers.onSuccess({
            latitude: retryPos.coords.latitude,
            longitude: retryPos.coords.longitude,
            accuracy: retryPos.coords.accuracy,
          });
        },
        (retryErr) => {
          handlers.onError(formatGpsErrorMessage(retryErr), retryErr);
        },
        LOW_ACCURACY_GPS_OPTIONS
      );
    },
    HIGH_ACCURACY_GPS_OPTIONS
  );
}
