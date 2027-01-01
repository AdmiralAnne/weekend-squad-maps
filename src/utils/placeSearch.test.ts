import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPhotonSearchUrl,
  DEFAULT_SEARCH_BIAS,
  EMPTY_SEARCH_HELPER_TEXT,
  formatPlaceResultLabel,
  parsePhotonFeatures,
} from './placeSearch';

test('buildPhotonSearchUrl encodes query and defaults bias to Hyderabad coordinates', () => {
  const defaultUrl = buildPhotonSearchUrl('  Grevo Cafe  ');
  assert.equal(
    defaultUrl,
    `https://photon.komoot.io/api/?q=Grevo%20Cafe&lat=${DEFAULT_SEARCH_BIAS.lat}&lon=${DEFAULT_SEARCH_BIAS.lng}&limit=6`
  );

  const customUrl = buildPhotonSearchUrl('Roastery', 17.4123, 78.4321, 6);
  assert.equal(
    customUrl,
    'https://photon.komoot.io/api/?q=Roastery&lat=17.4123&lon=78.4321&limit=6'
  );
});

test('parsePhotonFeatures swaps [lon, lat], formats Name — Area, City, and skips invalid entries', () => {
  const parsed = parsePhotonFeatures({
    features: [
      {
        geometry: { coordinates: [78.4847, 17.4021] },
        properties: {
          osm_id: 101,
          osm_type: 'N',
          name: 'Grevo Cafe',
          district: 'Himayatnagar',
          city: 'Hyderabad',
          state: 'Telangana',
        },
      },
      {
        geometry: { coordinates: [78.4738, 17.4239] },
        properties: {
          osm_id: 102,
          name: 'Hyderabad',
          city: 'Hyderabad',
          state: 'Telangana',
        },
      },
      {
        geometry: { coordinates: [Number.NaN, 17.4] },
        properties: { name: 'Broken Spot' },
      },
    ],
  });

  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0], {
    id: 'N-101',
    display_name: 'Grevo Cafe — Himayatnagar, Hyderabad',
    short_name: 'Grevo Cafe',
    area_label: 'Himayatnagar, Hyderabad',
    lat: 17.4021,
    lng: 78.4847,
  });
  assert.equal(parsed[1].short_name, 'Hyderabad');
  assert.equal(parsed[1].area_label, undefined);
  assert.equal(parsed[1].display_name, 'Hyderabad');
});

test('formatPlaceResultLabel avoids duplicating identical name and area strings', () => {
  assert.equal(
    formatPlaceResultLabel('Grevo Cafe', 'Himayatnagar, Hyderabad'),
    'Grevo Cafe — Himayatnagar, Hyderabad'
  );
  assert.equal(formatPlaceResultLabel('Hyderabad', 'Hyderabad'), 'Hyderabad');
  assert.equal(
    EMPTY_SEARCH_HELPER_TEXT,
    "Can't find this spot? Close search and drag the pin manually onto the map."
  );
});
