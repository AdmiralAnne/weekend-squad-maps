import type { AvatarSpriteKey, EntryCategory, EntryWeather } from '../types';

export type SpriteName =
  // UI icons
  | 'ui/gps'
  | 'ui/share'
  | 'ui/plus'
  | 'ui/map'
  | 'ui/friends'
  | 'ui/edit'
  | 'ui/trash'
  | 'ui/camera'
  | 'ui/close'
  | 'ui/search'
  | 'ui/install'
  | 'ui/lock'
  | 'ui/user'
  | 'ui/check'
  | 'ui/chevron-left'
  | 'ui/chevron-right'
  | 'ui/calendar'
  | 'ui/clock'
  | 'ui/pin'
  // Category map pins
  | 'pins/hangout'
  | 'pins/cafe'
  | 'pins/food'
  | 'pins/viewpoint'
  | 'pins/home'
  | 'pins/trip'
  // Weather icons
  | 'weather/sunny'
  | 'weather/cloudy'
  | 'weather/rainy'
  | 'weather/breezy'
  | 'weather/golden-hour'
  | 'weather/night'
  | 'weather/cozy-indoor'
  // Friend avatars
  | 'avatars/cat'
  | 'avatars/fox'
  | 'avatars/frog'
  | 'avatars/bear'
  | 'avatars/bunny'
  | 'avatars/shiba'
  | 'avatars/duck'
  | 'avatars/owl';

export interface SpriteDefinition {
  path: string;
  label: string;
  accentHex?: string;
}

/**
 * Central sprite manifest mapping every UI icon, category map pin, weather icon,
 * and avatar slot to its replaceable PNG file in `/public/sprites/`.
 * Drop custom hand-drawn PNGs at these paths to override built-in fallbacks automatically.
 */
export const SPRITE_MANIFEST: Record<SpriteName, SpriteDefinition> = {
  // UI Icons
  'ui/gps': { path: '/sprites/ui/gps.png', label: 'Locate me' },
  'ui/share': { path: '/sprites/ui/share.png', label: 'Share link' },
  'ui/plus': { path: '/sprites/ui/plus.png', label: 'New entry' },
  'ui/map': { path: '/sprites/ui/map.png', label: 'Map' },
  'ui/friends': { path: '/sprites/ui/friends.png', label: 'Friends' },
  'ui/edit': { path: '/sprites/ui/edit.png', label: 'Edit' },
  'ui/trash': { path: '/sprites/ui/trash.png', label: 'Delete' },
  'ui/camera': { path: '/sprites/ui/camera.png', label: 'Photos' },
  'ui/close': { path: '/sprites/ui/close.png', label: 'Close' },
  'ui/search': { path: '/sprites/ui/search.png', label: 'Search' },
  'ui/install': { path: '/sprites/ui/install.png', label: 'Install app' },
  'ui/lock': { path: '/sprites/ui/lock.png', label: 'Sign in' },
  'ui/user': { path: '/sprites/ui/user.png', label: 'Profile' },
  'ui/check': { path: '/sprites/ui/check.png', label: 'Confirm' },
  'ui/chevron-left': { path: '/sprites/ui/chevron-left.png', label: 'Previous' },
  'ui/chevron-right': { path: '/sprites/ui/chevron-right.png', label: 'Next' },
  'ui/calendar': { path: '/sprites/ui/calendar.png', label: 'Date' },
  'ui/clock': { path: '/sprites/ui/clock.png', label: 'Time' },
  'ui/pin': { path: '/sprites/ui/pin.png', label: 'Pin' },

  // Category Map Pins
  'pins/hangout': {
    path: '/sprites/pins/hangout.png',
    label: 'Hangout',
    accentHex: '#C96A4B',
  },
  'pins/cafe': {
    path: '/sprites/pins/cafe.png',
    label: 'Cafe',
    accentHex: '#8C5B3E',
  },
  'pins/food': {
    path: '/sprites/pins/food.png',
    label: 'Food',
    accentHex: '#D98241',
  },
  'pins/viewpoint': {
    path: '/sprites/pins/viewpoint.png',
    label: 'Viewpoint',
    accentHex: '#5D7E94',
  },
  'pins/home': {
    path: '/sprites/pins/home.png',
    label: 'At Home',
    accentHex: '#6F8F6B',
  },
  'pins/trip': {
    path: '/sprites/pins/trip.png',
    label: 'Trip',
    accentHex: '#D9A441',
  },

  // Weather Icons
  'weather/sunny': { path: '/sprites/weather/sunny.png', label: 'Sunny' },
  'weather/cloudy': { path: '/sprites/weather/cloudy.png', label: 'Cloudy' },
  'weather/rainy': { path: '/sprites/weather/rainy.png', label: 'Rainy' },
  'weather/breezy': { path: '/sprites/weather/breezy.png', label: 'Breezy' },
  'weather/golden-hour': {
    path: '/sprites/weather/golden-hour.png',
    label: 'Golden Hour',
  },
  'weather/night': { path: '/sprites/weather/night.png', label: 'Night' },
  'weather/cozy-indoor': {
    path: '/sprites/weather/cozy-indoor.png',
    label: 'Cozy Indoor',
  },

  // Friend Avatars
  'avatars/cat': { path: '/sprites/avatars/cat.png', label: 'Tabby Cat' },
  'avatars/fox': { path: '/sprites/avatars/fox.png', label: 'Red Fox' },
  'avatars/frog': { path: '/sprites/avatars/frog.png', label: 'Garden Frog' },
  'avatars/bear': { path: '/sprites/avatars/bear.png', label: 'Honey Bear' },
  'avatars/bunny': { path: '/sprites/avatars/bunny.png', label: 'Cloud Bunny' },
  'avatars/shiba': { path: '/sprites/avatars/shiba.png', label: 'Sunny Shiba' },
  'avatars/duck': { path: '/sprites/avatars/duck.png', label: 'Pond Duck' },
  'avatars/owl': { path: '/sprites/avatars/owl.png', label: 'Night Owl' },
};

export const CATEGORY_TO_SPRITE: Record<EntryCategory, SpriteName> = {
  Hangout: 'pins/hangout',
  Cafe: 'pins/cafe',
  Food: 'pins/food',
  Viewpoint: 'pins/viewpoint',
  'At Home': 'pins/home',
  Trip: 'pins/trip',
};

export const WEATHER_TO_SPRITE: Record<EntryWeather, SpriteName> = {
  Sunny: 'weather/sunny',
  Cloudy: 'weather/cloudy',
  Rainy: 'weather/rainy',
  Breezy: 'weather/breezy',
  'Golden Hour': 'weather/golden-hour',
  Night: 'weather/night',
  'Cozy Indoor': 'weather/cozy-indoor',
};

export const AVATAR_TO_SPRITE: Record<AvatarSpriteKey, SpriteName> = {
  cat: 'avatars/cat',
  fox: 'avatars/fox',
  frog: 'avatars/frog',
  bear: 'avatars/bear',
  bunny: 'avatars/bunny',
  shiba: 'avatars/shiba',
  duck: 'avatars/duck',
  owl: 'avatars/owl',
};

export function getCategorySprite(category: string): SpriteName {
  return CATEGORY_TO_SPRITE[category as EntryCategory] ?? 'pins/hangout';
}

export function getWeatherSprite(weather: string): SpriteName {
  return WEATHER_TO_SPRITE[weather as EntryWeather] ?? 'weather/sunny';
}

export function getAvatarSprite(avatar: string | null | undefined): SpriteName {
  if (!avatar) return 'avatars/cat';
  const cleaned = avatar.replace(/^avatars\//, '').replace(/\.png$/i, '');
  return AVATAR_TO_SPRITE[cleaned as AvatarSpriteKey] ?? 'avatars/cat';
}
