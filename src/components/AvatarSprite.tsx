import React from 'react';
import { getAvatarSprite } from '../config/avatarSprites';

export interface AvatarSpriteProps {
  avatar?: string | null;
  size?: number;
  animate?: boolean;
  delayIndex?: number;
  animationDelayMs?: number;
  className?: string;
  alt?: string;
  decorative?: boolean;
}

/**
 * Computes a deterministic negative animation-delay (0..1099ms) from an index or key
 * so adjacent animated sprites start at slightly different moments of their 1.1s loop.
 */
function computeStaggerDelayMs(avatar: string | null | undefined, delayIndex?: number): number {
  if (typeof delayIndex === 'number' && Number.isFinite(delayIndex)) {
    return ((Math.abs(Math.floor(delayIndex)) * 277) % 1100);
  }
  const source = avatar ?? '';
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) >>> 0;
  }
  return hash % 1100;
}

/**
 * Renders a 2-frame horizontal animated pixel sprite sheet (`32×16px` PNG, two `16×16`
 * frames side-by-side) using CSS `steps(2)` background shifting.
 */
export const AvatarSprite: React.FC<AvatarSpriteProps> = ({
  avatar,
  size = 32,
  animate = true,
  delayIndex,
  animationDelayMs,
  className = '',
  alt,
  decorative = true,
}) => {
  const sprite = getAvatarSprite(avatar);
  const delayMs =
    typeof animationDelayMs === 'number'
      ? animationDelayMs
      : computeStaggerDelayMs(sprite.key, delayIndex);

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : alt ?? sprite.label}
      className={`inline-block shrink-0 overflow-hidden select-none pixelated ${
        animate ? 'avatar-sprite-animated' : ''
      } ${className}`.trim()}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        backgroundImage: `url(${sprite.path})`,
        backgroundSize: '200% 100%',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: '0% 0%',
        animationDelay: animate ? `-${delayMs}ms` : undefined,
      }}
    />
  );
};
