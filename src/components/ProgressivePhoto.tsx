import React, { useEffect, useRef, useState } from 'react';

interface ProgressivePhotoProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  eager?: boolean;
}

/**
 * Displays a warm-taupe pulsing skeleton (#E8DFD3 / #F5ECE0) inside the fixed
 * photo frame while high-res images load, preventing layout jumps or blank flashes.
 */
export const ProgressivePhoto: React.FC<ProgressivePhotoProps> = ({
  src,
  alt,
  className = 'h-full w-full object-cover',
  wrapperClassName = 'relative h-full w-full',
  eager = false,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <span className={`block overflow-hidden ${!loaded ? 'bg-[#E8DFD3]' : ''} ${wrapperClassName}`}>
      {!loaded && (
        <span
          aria-hidden="true"
          data-testid="photo-skeleton"
          className="skeleton-warm absolute inset-0 block"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`${className} transition-opacity duration-300 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </span>
  );
};
