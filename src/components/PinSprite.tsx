import { MapPin } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getPinSprite, PIN_SPRITES, type PinSpriteKey } from '../config/pinSprites';

export interface PinSpriteProps {
  name?: PinSpriteKey;
  category?: string;
  size?: number;
  className?: string;
  alt?: string;
  decorative?: boolean;
}

/**
 * Renders a crisp pixelated category pin PNG from `PIN_SPRITES` (`/sprites/pins/*.png`).
 * Falls back gracefully to a Lucide MapPin icon if the PNG hasn't been uploaded yet.
 */
export const PinSprite: React.FC<PinSpriteProps> = ({
  name,
  category,
  size = 20,
  className = '',
  alt,
  decorative = true,
}) => {
  const sprite = name ? PIN_SPRITES[name] : getPinSprite(category);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [sprite.path]);

  if (failed) {
    return (
      <MapPin
        size={size}
        strokeWidth={2.2}
        aria-hidden={decorative ? true : undefined}
        aria-label={decorative ? undefined : alt ?? sprite.alt}
        className={`shrink-0 ${className}`.trim()}
      />
    );
  }

  return (
    <img
      src={sprite.path}
      alt={decorative ? '' : alt ?? sprite.alt}
      aria-hidden={decorative ? true : undefined}
      width={size}
      height={size}
      draggable={false}
      onError={() => setFailed(true)}
      className={`inline-block shrink-0 select-none pixelated object-contain ${className}`.trim()}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
      }}
    />
  );
};
