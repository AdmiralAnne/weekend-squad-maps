import React, { useState } from 'react';
import { SPRITE_MANIFEST, type SpriteName } from '../sprites/manifest';
import { PIXEL_SPRITES } from '../sprites/pixelData';

// Track sprites that failed to load so we don't retry broken PNG URLs repeatedly
const failedSpritePaths = new Set<string>();

interface SpriteIconProps {
  name: SpriteName;
  size?: number;
  className?: string;
  alt?: string;
  decorative?: boolean;
}

export const PixelFallbackSvg: React.FC<{
  name: SpriteName;
  size: number;
  className?: string;
  label: string;
  decorative?: boolean;
}> = ({ name, size, className = '', label, decorative }) => {
  const grid = PIXEL_SPRITES[name] ?? PIXEL_SPRITES['ui/pin'];
  const rects: React.ReactNode[] = [];

  for (let y = 0; y < grid.rows.length; y++) {
    const row = grid.rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const color = grid.palette[ch];
      if (!color) {
        x++;
        continue;
      }
      // Run-length horizontal merge for fewer SVG DOM nodes
      let runEnd = x + 1;
      while (runEnd < row.length && row[runEnd] === ch) {
        runEnd++;
      }
      rects.push(
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={runEnd - x}
          height={1}
          fill={color}
        />
      );
      x = runEnd;
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid.size} ${grid.size}`}
      shapeRendering="crispEdges"
      className={`pixelated shrink-0 ${className}`}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      {rects}
    </svg>
  );
};

/**
 * Reusable pixel-art sprite component.
 * Loads custom PNG from `/public/sprites/` with `image-rendering: pixelated`
 * and seamlessly falls back to the built-in crisp inline pixel SVG if missing.
 */
export const SpriteIcon: React.FC<SpriteIconProps> = ({
  name,
  size = 20,
  className = '',
  alt,
  decorative = false,
}) => {
  const def = SPRITE_MANIFEST[name];
  const label = alt ?? def.label;
  const [useFallback, setUseFallback] = useState<boolean>(() =>
    failedSpritePaths.has(def.path)
  );

  if (useFallback) {
    return (
      <PixelFallbackSvg
        name={name}
        size={size}
        className={className}
        label={label}
        decorative={decorative}
      />
    );
  }

  return (
    <img
      src={def.path}
      width={size}
      height={size}
      alt={decorative ? '' : label}
      aria-hidden={decorative ? true : undefined}
      referrerPolicy="no-referrer"
      draggable={false}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className={`pixelated shrink-0 select-none ${className}`}
      onError={() => {
        failedSpritePaths.add(def.path);
        setUseFallback(true);
      }}
    />
  );
};

/**
 * Renders an inline SVG markup string of a sprite for Leaflet DivIcon markers.
 */
export function buildSpriteMarkerImgHtml(name: SpriteName, size = 28): string {
  const def = SPRITE_MANIFEST[name];
  const grid = PIXEL_SPRITES[name] ?? PIXEL_SPRITES['pins/hangout'];
  const fallbackRects: string[] = [];
  for (let y = 0; y < grid.rows.length; y++) {
    const row = grid.rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const color = grid.palette[ch];
      if (!color) {
        x++;
        continue;
      }
      let runEnd = x + 1;
      while (runEnd < row.length && row[runEnd] === ch) runEnd++;
      fallbackRects.push(
        `<rect x="${x}" y="${y}" width="${runEnd - x}" height="1" fill="${color}"/>`
      );
      x = runEnd;
    }
  }
  const safePath = def.path.replace(/"/g, '&quot;');
  if (failedSpritePaths.has(def.path)) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${grid.size} ${grid.size}" shape-rendering="crispEdges" class="pixelated">${fallbackRects.join('')}</svg>`;
  }
  // Use PNG sprite directly (and fall back cleanly via DOM swap on error)
  return `<img src="${safePath}" width="${size}" height="${size}" alt="" draggable="false" class="pixelated" style="width:${size}px;height:${size}px;image-rendering:pixelated;" />`;
}
