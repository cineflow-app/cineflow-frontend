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

  // Handle already-cached images that finish before onLoad attaches + 6s safety timeout
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth >= 20) {
        setLoaded(true);
      } else if (currentSrc !== fallbackSrc) {
        setCurrentSrc(fallbackSrc);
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
          if (el.naturalWidth < 20 && currentSrc !== fallbackSrc) {
            setCurrentSrc(fallbackSrc);
          } else {
            setLoaded(true);
          }
        }}
        onError={() => {
          if (currentSrc !== fallbackSrc) {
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
