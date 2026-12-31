export interface PinSpriteEntry {
  path: string;
  size: number;
  selectedSize: number;
  alt: string;
}

/**
 * Centralized manifest for floating pixel category map pins served from `/public/sprites/pins/`.
 * Drop or replace PNG files at these paths to swap map pins and category icons app-wide.
 *
 * Note: `at_home` maps to `/sprites/pins/home.png`, which is the existing filename in
 * `public/sprites/pins/`.
 */
export const PIN_SPRITES = {
  hangout: {
    path: '/sprites/pins/hangout.png',
    size: 36,
    selectedSize: 44,
    alt: 'Hangout pin',
  },
  cafe: {
    path: '/sprites/pins/cafe.png',
    size: 36,
    selectedSize: 44,
    alt: 'Cafe pin',
  },
  food: {
    path: '/sprites/pins/food.png',
    size: 36,
    selectedSize: 44,
    alt: 'Food pin',
  },
  viewpoint: {
    path: '/sprites/pins/viewpoint.png',
    size: 36,
    selectedSize: 44,
    alt: 'Viewpoint pin',
  },
  at_home: {
    path: '/sprites/pins/home.png',
    size: 36,
    selectedSize: 44,
    alt: 'At Home pin',
  },
  trip: {
    path: '/sprites/pins/trip.png',
    size: 36,
    selectedSize: 44,
    alt: 'Trip pin',
  },
} as const satisfies Record<string, PinSpriteEntry>;

export type PinSpriteKey = keyof typeof PIN_SPRITES;

/**
 * Normalizes any app category label (e.g. "At Home", "at-home", "Cafe") to a `PIN_SPRITES` key.
 */
export function resolvePinSpriteKey(category: string | null | undefined): PinSpriteKey {
  const normalized = (category ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  if (normalized in PIN_SPRITES) {
    return normalized as PinSpriteKey;
  }
  if (normalized === 'home') {
    return 'at_home';
  }
  return 'hangout';
}

export function getPinSprite(category: string | null | undefined): PinSpriteEntry {
  return PIN_SPRITES[resolvePinSpriteKey(category)];
}
