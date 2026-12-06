'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MovieRowProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  seeAllHref?: string;
  seeAllLabel?: string;
  children: ReactNode;
}

export function MovieRow({
  title,
  subtitle,
  icon,
  seeAllHref,
  seeAllLabel = 'Xem tất cả →',
  children,
}: MovieRowProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="group/row relative space-y-3.5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white sm:text-xl">
            {icon}
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          {seeAllHref && (
            <Link
              href={seeAllHref}
              className="text-xs font-medium text-sky-300 transition hover:text-sky-200 sm:text-sm"
            >
              {seeAllLabel}
            </Link>
          )}
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scrollByAmount('left')}
              aria-label={`Cuộn trái ${title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-sky-200/15 bg-[#071229]/80 text-sky-200 transition hover:border-sky-300/45 hover:bg-sky-950/80"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount('right')}
              aria-label={`Cuộn phải ${title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-sky-200/15 bg-[#071229]/80 text-sky-200 transition hover:border-sky-300/45 hover:bg-sky-950/80"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
      >
        {children}
      </div>
    </section>
  );
}
