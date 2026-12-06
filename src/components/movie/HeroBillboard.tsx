'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Info, Play, Sparkles, Star } from 'lucide-react';
import { formatDuration } from '@/lib/api';
import { SmartImage } from '@/components/ui/SmartImage';
import type { Movie } from '@/types';

interface HeroBillboardProps {
  movies: Movie[];
  onPreview: (movie: Movie) => void;
}

export function HeroBillboard({ movies, onPreview }: HeroBillboardProps) {
  const slides = movies.slice(0, 6);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const current = slides[index % Math.max(1, slides.length)];
  if (!current) return null;

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="glass-panel relative overflow-hidden rounded-3xl shadow-[0_24px_80px_rgba(3,10,28,0.88)]"
    >
      <div className="absolute inset-0">
        <SmartImage
          key={current.id}
          src={current.backdropUrl}
          alt={current.title}
          fallbackSrc="/images/fallback-backdrop.svg"
          priority
          className="opacity-55 transition-opacity duration-700"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05060d] via-[#080a18]/86 to-indigo-950/15" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060d] via-[#05060d]/35 to-transparent" />
      </div>

      <div className="relative z-10 flex min-h-[360px] max-w-2xl flex-col justify-end gap-3.5 p-5 sm:min-h-[420px] sm:gap-4 sm:p-10 lg:p-14">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            Đêm chiếu nổi bật
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-[#070814]/80 px-3 py-1 text-xs font-semibold text-amber-300 tabular-nums">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {current.rating.toFixed(1)}
          </span>
          <span className="text-xs font-medium text-slate-300 tabular-nums">
            {current.releaseYear} • {formatDuration(current.durationSeconds)}
          </span>
        </div>

        <h1 className="starlight-text text-2xl leading-[1.12] font-extrabold tracking-tight drop-shadow-[0_2px_20px_rgba(125,211,252,0.2)] sm:text-4xl lg:text-5xl">
          {current.title}
        </h1>

        <p className="line-clamp-3 max-w-[62ch] text-sm leading-relaxed text-slate-300 sm:text-base">
          {current.description}
        </p>

        {current.genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {current.genres.slice(0, 4).map((g) => (
              <span
                key={g.id}
                className="rounded-full border border-sky-200/15 bg-sky-300/10 px-2.5 py-0.5 text-xs text-sky-100/90"
              >
                {g.name}
              </span>
            ))}
          </div>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Link
            href={`/watch/${current.slug}`}
            className="starlight-btn inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition sm:px-6 sm:py-3"
          >
            <Play className="h-4 w-4 fill-white text-white" />
            Xem ngay
          </Link>
          <button
            type="button"
            onClick={() => onPreview(current)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-sky-200/25 bg-slate-900/70 px-4 py-2.5 text-sm font-semibold text-sky-100 backdrop-blur-md transition hover:border-sky-300/50 hover:bg-sky-950/60 sm:px-5 sm:py-3"
          >
            <Info className="h-4 w-4" />
            Xem nhanh &amp; Trailer
          </button>
          <Link
            href={`/movies/${current.slug}`}
            className="hidden min-h-[42px] items-center gap-2 rounded-full border border-sky-200/15 bg-slate-900/40 px-5 py-3 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:border-sky-300/35 hover:text-white sm:inline-flex"
          >
            Trang chi tiết
          </Link>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="relative z-10 flex items-center justify-between gap-3 border-t border-sky-200/10 bg-[#040a1a]/60 px-4 py-2.5 backdrop-blur-md sm:px-10 sm:py-3">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Chuyển đến phim nổi bật ${s.title}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => setIndex(i)}
                className={`group flex shrink-0 items-center gap-2 rounded-full border p-1 transition-all md:pr-3 ${
                  i === index
                    ? 'border-sky-300/60 bg-sky-300/15 shadow-[0_0_16px_rgba(125,211,252,0.28)]'
                    : 'border-sky-200/12 bg-slate-900/55 opacity-70 hover:border-sky-300/35 hover:opacity-100'
                }`}
              >
                <div className="h-7 w-7 overflow-hidden rounded-full border border-sky-200/25 bg-slate-900">
                  <SmartImage
                    src={s.posterUrl}
                    alt={s.title}
                    fallbackSrc="/images/fallback-poster.svg"
                  />
                </div>
                <span className="hidden max-w-[110px] truncate text-xs font-medium text-sky-100 md:inline">
                  {s.title}
                </span>
              </button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label="Phim nổi bật trước"
              onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-sky-200/15 bg-slate-900/65 text-sky-200 transition hover:border-sky-300/45 hover:bg-sky-950/60"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Phim nổi bật tiếp theo"
              onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-sky-200/15 bg-slate-900/65 text-sky-200 transition hover:border-sky-300/45 hover:bg-sky-950/60"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
