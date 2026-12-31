import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAppRelativeUrl,
  buildDesiredOverlayStack,
  computeHistorySyncPlan,
  isOverlayHistoryState,
  resolveBackPress,
  type DesiredOverlayInput,
  type OverlayStackItem,
} from './backHistory';

const baseInput: DesiredOverlayInput = {
  view: 'map',
  initialBaseView: 'map',
  privacyFromCredits: false,
  entryDetailOpen: false,
  timelineOpen: false,
  profileModalOpen: false,
  signInModalOpen: false,
  confirmDeleteOpen: false,
  confirmDiscardOpen: false,
  lightboxOpen: false,
};

test('isOverlayHistoryState accepts tagged states and rejects null/untagged values', () => {
  assert.equal(isOverlayHistoryState(null), false);
  assert.equal(isOverlayHistoryState({ overlayId: 'timeline' }), false);
  assert.equal(
    isOverlayHistoryState({ __squadOverlay: true, overlayId: 'lightbox', seq: 3 }),
    true
  );
});

test('buildDesiredOverlayStack orders all overlay layers by priority with lightbox on top', () => {
  const stack = buildDesiredOverlayStack({
    ...baseInput,
    view: 'compose',
    entryDetailOpen: true,
    timelineOpen: true,
    profileModalOpen: true,
    signInModalOpen: true,
    confirmDeleteOpen: true,
    confirmDiscardOpen: true,
    lightboxOpen: true,
  });

  assert.deepEqual(stack, [
    'compose',
    'entry-detail',
    'timeline',
    'profile',
    'signin',
    'confirm-delete',
    'confirm-discard',
    'lightbox',
  ]);
});

test('buildDesiredOverlayStack ignores lightbox when entry detail is closed', () => {
  const stack = buildDesiredOverlayStack({
    ...baseInput,
    entryDetailOpen: false,
    lightboxOpen: true,
  });
  assert.deepEqual(stack, []);
});

test('buildDesiredOverlayStack handles direct /credits and /privacy landings without extra base pushes', () => {
  assert.deepEqual(
    buildDesiredOverlayStack({
      ...baseInput,
      view: 'credits',
      initialBaseView: 'credits',
    }),
    []
  );

  assert.deepEqual(
    buildDesiredOverlayStack({
      ...baseInput,
      view: 'privacy',
      initialBaseView: 'credits',
      privacyFromCredits: true,
    }),
    ['privacy']
  );

  assert.deepEqual(
    buildDesiredOverlayStack({
      ...baseInput,
      view: 'privacy',
      initialBaseView: 'map',
      privacyFromCredits: true,
    }),
    ['credits', 'privacy']
  );
});

test('computeHistorySyncPlan produces push, pop, replace, and noop plans with no ghost entries', () => {
  const entryDetail: OverlayStackItem[] = [{ overlayId: 'entry-detail', seq: 1 }];
  const withLightbox: OverlayStackItem[] = [
    { overlayId: 'entry-detail', seq: 1 },
    { overlayId: 'lightbox', seq: 2 },
  ];
  const dirtyComposeDiscard: OverlayStackItem[] = [
    { overlayId: 'compose', seq: 3 },
    { overlayId: 'confirm-discard', seq: 4 },
  ];

  assert.deepEqual(computeHistorySyncPlan([], []), { type: 'noop' });
  assert.deepEqual(computeHistorySyncPlan(entryDetail, ['entry-detail', 'lightbox']), {
    type: 'push',
    pushLayers: ['lightbox'],
  });
  assert.deepEqual(computeHistorySyncPlan(withLightbox, ['entry-detail']), {
    type: 'pop',
    popCount: 1,
  });
  assert.deepEqual(computeHistorySyncPlan(dirtyComposeDiscard, []), {
    type: 'pop',
    popCount: 2,
  });
  assert.deepEqual(
    computeHistorySyncPlan([{ overlayId: 'timeline', seq: 5 }], ['entry-detail']),
    {
      type: 'replace',
      popCount: 0,
      replaceLayer: 'entry-detail',
      pushLayers: [],
    }
  );
  assert.deepEqual(computeHistorySyncPlan(dirtyComposeDiscard, ['friends']), {
    type: 'replace',
    popCount: 1,
    replaceLayer: 'friends',
    pushLayers: [],
  });
});

test('resolveBackPress unwinds topmost layer and guards dirty compose drafts', () => {
  assert.deepEqual(resolveBackPress([], false), { action: 'allow-browser-exit' });

  assert.deepEqual(
    resolveBackPress(
      [
        { overlayId: 'entry-detail', seq: 1 },
        { overlayId: 'lightbox', seq: 2 },
      ],
      false
    ),
    { action: 'close-layer', layer: 'lightbox' }
  );

  assert.deepEqual(resolveBackPress([{ overlayId: 'compose', seq: 1 }], true), {
    action: 'guard-dirty-composer',
  });

  assert.deepEqual(resolveBackPress([{ overlayId: 'compose', seq: 1 }], false), {
    action: 'close-layer',
    layer: 'compose',
  });

  assert.deepEqual(
    resolveBackPress(
      [
        { overlayId: 'compose', seq: 1 },
        { overlayId: 'confirm-discard', seq: 2 },
      ],
      true
    ),
    { action: 'close-layer', layer: 'confirm-discard' }
  );
});

test('buildAppRelativeUrl preserves ?demo=true, filters, and hash fragments', () => {
  assert.equal(
    buildAppRelativeUrl({
      view: 'credits',
      isReadOnlyDemo: true,
      friendFilterId: 'f1',
      selectedEntryId: 'e1',
      hash: '#top',
    }),
    '/credits?demo=true#top'
  );

  assert.equal(
    buildAppRelativeUrl({
      view: 'privacy',
      isReadOnlyDemo: true,
      friendFilterId: null,
      selectedEntryId: null,
      hash: '',
    }),
    '/privacy?demo=true'
  );

  assert.equal(
    buildAppRelativeUrl({
      view: 'map',
      isReadOnlyDemo: true,
      friendFilterId: 'f1',
      selectedEntryId: 'e1',
      hash: '#pin',
    }),
    '/?demo=true&friend=f1&entry=e1#pin'
  );

  assert.equal(
    buildAppRelativeUrl({
      view: 'friends',
      isReadOnlyDemo: false,
      friendFilterId: 'f1',
      selectedEntryId: 'e1',
      hash: '',
    }),
    '/?friend=f1'
  );
});
