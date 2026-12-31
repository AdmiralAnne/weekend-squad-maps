import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatGpsErrorMessage,
  HIGH_ACCURACY_GPS_OPTIONS,
  LOW_ACCURACY_GPS_OPTIONS,
  requestCurrentLocation,
} from './geolocation';

function createMockGeo(
  outcomes: Array<
    | { ok: true; lat: number; lng: number }
    | { ok: false; code: number; message: string }
  >
) {
  const calls: PositionOptions[] = [];
  const api = {
    getCurrentPosition(
      success: PositionCallback,
      error?: PositionErrorCallback | null,
      options?: PositionOptions
    ) {
      calls.push(options ?? {});
      const next = outcomes.shift();
      assert.ok(next, 'Unexpected extra getCurrentPosition call');
      if (next.ok) {
        success({
          coords: { latitude: next.lat, longitude: next.lng, accuracy: 25 },
        } as GeolocationPosition);
      } else {
        error?.({ code: next.code, message: next.message } as GeolocationPositionError);
      }
    },
  };
  return { api, calls };
}

test('succeeds on first high-accuracy attempt without retrying', () => {
  const { api, calls } = createMockGeo([{ ok: true, lat: 17.4, lng: 78.5 }]);
  let received: { latitude: number; longitude: number } | null = null;
  let errorMsg: string | null = null;

  requestCurrentLocation(
    {
      onSuccess: (p) => {
        received = p;
      },
      onError: (m) => {
        errorMsg = m;
      },
    },
    api
  );

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], HIGH_ACCURACY_GPS_OPTIONS);
  assert.deepEqual(received, { latitude: 17.4, longitude: 78.5, accuracy: 25 });
  assert.equal(errorMsg, null);
});

test('retries once with low accuracy on code 2 (POSITION_UNAVAILABLE) and succeeds', () => {
  const { api, calls } = createMockGeo([
    { ok: false, code: 2, message: 'Location unavailable' },
    { ok: true, lat: 17.41, lng: 78.52 },
  ]);
  let retried = false;
  let received: { latitude: number; longitude: number } | null = null;

  requestCurrentLocation(
    {
      onSuccess: (p) => {
        received = p;
      },
      onError: () => assert.fail('Should not error'),
      onRetry: () => {
        retried = true;
      },
    },
    api
  );

  assert.equal(retried, true);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], HIGH_ACCURACY_GPS_OPTIONS);
  assert.deepEqual(calls[1], LOW_ACCURACY_GPS_OPTIONS);
  assert.deepEqual(received, { latitude: 17.41, longitude: 78.52, accuracy: 25 });
});

test('retries once with low accuracy on code 3 (TIMEOUT) and surfaces exact error when retry fails', () => {
  const { api, calls } = createMockGeo([
    { ok: false, code: 3, message: 'Timeout expired' },
    { ok: false, code: 3, message: 'Still timed out' },
  ]);
  let errorMsg: string | null = null;

  requestCurrentLocation(
    {
      onSuccess: () => assert.fail('Should not succeed'),
      onError: (m) => {
        errorMsg = m;
      },
    },
    api
  );

  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1], LOW_ACCURACY_GPS_OPTIONS);
  assert.equal(errorMsg, 'GPS Error (3): Still timed out');
});

test('does NOT retry on code 1 (PERMISSION_DENIED) and formats exact error message', () => {
  const { api, calls } = createMockGeo([
    { ok: false, code: 1, message: 'User denied Geolocation' },
  ]);
  let errorMsg: string | null = null;

  requestCurrentLocation(
    {
      onSuccess: () => assert.fail('Should not succeed'),
      onError: (m) => {
        errorMsg = m;
      },
    },
    api
  );

  assert.equal(calls.length, 1);
  assert.equal(errorMsg, 'GPS Error (1): User denied Geolocation');
});

test('formats diagnostic GPS error strings clearly', () => {
  assert.equal(
    formatGpsErrorMessage({ code: 2, message: 'Position update is unavailable' }),
    'GPS Error (2): Position update is unavailable'
  );
});
