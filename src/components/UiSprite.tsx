import {
  Crosshair,
  Download,
  Map as MapIcon,
  Maximize2,
  Pencil,
  Plus,
  Share2,
  Trash2,
  User,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { UI_SPRITES, type UiSpriteName } from '../config/uiSprites';

export interface UiSpriteProps {
  name: UiSpriteName;
  size?: number;
  className?: string;
  invert?: boolean;
  alt?: string;
  decorative?: boolean;
}

const FALLBACK_ICONS: Record<UiSpriteName, LucideIcon> = {
  map: MapIcon,
  new: Plus,
  friends: Users,
  share: Share2,
  install: Download,
  locate: Crosshair,
  edit: Pencil,
  trash: Trash2,
  close: X,
  expand: Maximize2,
  marji: User,
};

/**
 * Renders a crisp pixelated UI sprite from `/sprites/ui/*.png` defined in `UI_SPRITES`.
 * Falls back gracefully to the matching Lucide icon if the PNG asset has not been added yet.
 */
export const UiSprite: React.FC<UiSpriteProps> = ({
  name,
  size,
  className = '',
  invert = false,
  alt,
  decorative = true,
}) => {
  const sprite = UI_SPRITES[name];
  const resolvedSize = size ?? sprite.size ?? 16;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [name, sprite.path]);

  const invertClass = invert ? 'brightness-0 invert' : '';

  if (failed) {
    const FallbackIcon = FALLBACK_ICONS[name];
    return (
      <FallbackIcon
        size={resolvedSize}
        strokeWidth={2.2}
        aria-hidden={decorative ? true : undefined}
        aria-label={decorative ? undefined : alt ?? sprite.alt}
        className={`shrink-0 ${invert ? 'text-[#FFF7EF]' : ''} ${className}`.trim()}
      />
    );
  }

  return (
    <img
      src={sprite.path}
      alt={decorative ? '' : alt ?? sprite.alt}
      aria-hidden={decorative ? true : undefined}
      width={resolvedSize}
      height={resolvedSize}
      draggable={false}
      onError={() => setFailed(true)}
      className={`inline-block shrink-0 select-none pixelated ${invertClass} ${className}`.trim()}
      style={{
        width: resolvedSize,
        height: resolvedSize,
        imageRendering: 'pixelated',
      }}
    />
  );
};
