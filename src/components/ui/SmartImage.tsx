'use client';

import { useEffect, useRef, useState } from 'react';

interface SmartImageProps {
  src: string;
  alt: string;
  fallbackSrc?: string;
  className?: string;
  priority?: boolean;
}

export function SmartImage({
  src,
  alt,
  fallbackSrc = '/images/fallback-poster.svg',
  className = '',
  priority = false,
}: SmartImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setLoaded(false);
  }, [src, fallbackSrc]);

  const resolveNextFallback = (url: string, width: number, height: number): string | null => {
    // YouTube returns a 120x90 gray placeholder JPEG when maxresdefault.jpg doesn't exist
    if (
      url.includes('ytimg.com') &&
      url.includes('maxresdefault.jpg') &&
      width <= 120 &&
      height <= 90
    ) {
      return url.replace('maxresdefault.jpg', 'hqdefault.jpg');
    }
    if (width < 20 && url !== fallbackSrc) {
      return fallbackSrc;
    }
    return null;
  };

  // Handle already-cached images that finish before onLoad attaches + 6s safety timeout
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete) {
      const nextFallback = resolveNextFallback(currentSrc, img.naturalWidth, img.naturalHeight);
      if (nextFallback) {
        setCurrentSrc(nextFallback);
      } else {
        setLoaded(true);
      }
      return;
    }

    const timeout = setTimeout(() => {
      setLoaded((alreadyLoaded) => {
        if (alreadyLoaded) return true;
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
          return false;
        }
        return true;
      });
    }, 6000);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSrc, fallbackSrc]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#07132b]">
      {!loaded && <div aria-hidden="true" className="skeleton-shimmer absolute inset-0" />}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const el = e.currentTarget;
          const nextFallback = resolveNextFallback(currentSrc, el.naturalWidth, el.naturalHeight);
          if (nextFallback) {
            setCurrentSrc(nextFallback);
          } else {
            setLoaded(true);
          }
        }}
        onError={() => {
          if (currentSrc.includes('ytimg.com') && currentSrc.includes('maxresdefault.jpg')) {
            setCurrentSrc(currentSrc.replace('maxresdefault.jpg', 'hqdefault.jpg'));
          } else if (currentSrc !== fallbackSrc) {
            setCurrentSrc(fallbackSrc);
          } else {
            setLoaded(true);
          }
        }}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
}
