'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      className="glass-panel animate-fade-in fixed right-5 bottom-5 z-40 flex h-11 w-11 items-center justify-center rounded-full border-sky-300/35 text-sky-200 shadow-[0_8px_30px_rgba(56,189,248,0.28)] transition hover:-translate-y-0.5 hover:border-sky-300/70 hover:bg-sky-950/80 hover:text-white"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
