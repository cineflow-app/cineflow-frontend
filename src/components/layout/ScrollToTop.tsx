'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Ensures every App Router navigation starts cleanly at the top of the viewport,
 * preventing preserved scrollY from tall pages (Home/Explore/RelatedMovies) from
 * landing users at the bottom of movie detail or watch pages.
 */
export function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash) return;

    const reset = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    reset();
    const rafId = window.requestAnimationFrame(reset);
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname]);

  return null;
}
