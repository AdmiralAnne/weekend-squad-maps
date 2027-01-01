import assert from 'node:assert/strict';
import test from 'node:test';
import {
  shouldCheckForSwUpdate,
  shouldReloadOnControllerChange,
  SW_VISIBILITY_CHECK_MIN_GAP_MS,
} from './pwaUpdate';

test('shouldReloadOnControllerChange only reloads in prod when replacing an existing SW outside OAuth', () => {
  assert.equal(
    shouldReloadOnControllerChange({
      isProd: true,
      hadPreviousController: true,
      alreadyReloading: false,
      hasAuthCallbackParams: false,
    }),
    true
  );

  assert.equal(
    shouldReloadOnControllerChange({
      isProd: false,
      hadPreviousController: true,
      alreadyReloading: false,
      hasAuthCallbackParams: false,
    }),
    false
  );

  assert.equal(
    shouldReloadOnControllerChange({
      isProd: true,
      hadPreviousController: false,
      alreadyReloading: false,
      hasAuthCallbackParams: false,
    }),
    false
  );

  assert.equal(
    shouldReloadOnControllerChange({
      isProd: true,
      hadPreviousController: true,
      alreadyReloading: true,
      hasAuthCallbackParams: false,
    }),
    false
  );

  assert.equal(
    shouldReloadOnControllerChange({
      isProd: true,
      hadPreviousController: true,
      alreadyReloading: false,
      hasAuthCallbackParams: true,
    }),
    false
  );
});

test('shouldCheckForSwUpdate throttles visibility-resume update checks cleanly', () => {
  assert.equal(shouldCheckForSwUpdate(0, 10_000), true);
  assert.equal(shouldCheckForSwUpdate(10_000, 10_000 + SW_VISIBILITY_CHECK_MIN_GAP_MS - 1), false);
  assert.equal(shouldCheckForSwUpdate(10_000, 10_000 + SW_VISIBILITY_CHECK_MIN_GAP_MS), true);
});
