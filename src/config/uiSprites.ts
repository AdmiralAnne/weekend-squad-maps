export interface UiSpriteEntry {
  path: string;
  size: number;
  alt: string;
}

/**
 * Centralized manifest for 16x16px pixel UI icons served from `/public/sprites/ui/`.
 * Drop or replace PNG files at these paths to swap icons app-wide without changing JSX.
 */
export const UI_SPRITES = {
  map: {
    path: '/sprites/ui/map.png',
    size: 16,
    alt: 'Map',
  },
  new: {
    path: '/sprites/ui/new.png',
    size: 16,
    alt: 'New entry',
  },
  friends: {
    path: '/sprites/ui/friends.png',
    size: 16,
    alt: 'Friends',
  },
  share: {
    path: '/sprites/ui/share.png',
    size: 16,
    alt: 'Share link',
  },
  install: {
    path: '/sprites/ui/install.png',
    size: 16,
    alt: 'Install app',
  },
  locate: {
    path: '/sprites/ui/locate.png',
    size: 16,
    alt: 'Locate me',
  },
  edit: {
    path: '/sprites/ui/edit.png',
    size: 16,
    alt: 'Edit',
  },
  trash: {
    path: '/sprites/ui/trash.png',
    size: 16,
    alt: 'Delete',
  },
  close: {
    path: '/sprites/ui/close.png',
    size: 16,
    alt: 'Close',
  },
  expand: {
    path: '/sprites/ui/expand.png',
    size: 16,
    alt: 'Expand photo',
  },
  marji: {
    path: '/sprites/ui/marji.png',
    size: 16,
    alt: 'Marjiba Jamir',
  },
} as const satisfies Record<string, UiSpriteEntry>;

export type UiSpriteName = keyof typeof UI_SPRITES;
