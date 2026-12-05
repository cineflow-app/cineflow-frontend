'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export function WakeupBanner() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const onSlow = (e: Event) => {
      const detail = (e as CustomEvent<{ slow: boolean }>).detail;
      setSlow(Boolean(detail?.slow));
    };
    window.addEventListener('cineflow:slow-network', onSlow);
    return () => window.removeEventListener('cineflow:slow-network', onSlow);
  }, []);

  if (!slow) return null;

  return (
    <div className="fixed top-20 left-1/2 z-[65] -translate-x-1/2">
      <div className="glass-panel animate-fade-in flex items-center gap-2.5 rounded-full border-sky-300/35 px-4 py-2 text-xs font-medium text-sky-100 shadow-[0_12px_40px_rgba(0,0,0,0.75)]">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300" />
        <span>Đang đánh thức máy chủ rạp phim (~15–30s cho lượt mở đầu tiên)...</span>
      </div>
    </div>
  );
}
