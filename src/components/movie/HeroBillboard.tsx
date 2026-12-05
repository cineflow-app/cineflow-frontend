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

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const current = slides[index % Math.max(1, slides.length)];
  if (!current) return null;

  return (
    <section className="glass-panel relative overflow-hidden rounded-3xl shadow-[0_24px_80px_rgba(3,10,28,0.88)]">
      <div className="absolute inset-0">
        <SmartImage
          key={current.id}
          src={current.backdropUrl}
          alt={current.title}
          fallbackSrc="/images/fallback-backdrop.svg"
          priority
          className="opacity-55 transition-opacity duration-700"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#030816] via-[#050e24]/82 to-sky-950/15" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030816] via-transparent to-transparent" />
      </div>

      <div className="relative z-10 flex min-h-[340px] max-w-2xl flex-col justify-end gap-4 p-7 sm:min-h-[400px] sm:p-12 lg:p-14">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/12 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            Đêm chiếu nổi bật
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200/15 bg-[#040a1a]/75 px-3 py-1 text-xs font-semibold text-sky-200">
            <Star className="h-3 w-3 fill-sky-300 text-sky-300" />
            {current.rating.toFixed(1)}
          </span>
          <span className="text-xs font-medium text-slate-300">
            {current.releaseYear} • {formatDuration(current.durationSeconds)}
          </span>
        </div>

        <h1 className="starlight-text text-3xl font-extrabold tracking-tight drop-shadow-[0_2px_20px_rgba(125,211,252,0.2)] sm:text-5xl">
          {current.title}
        </h1>

        <p className="line-clamp-3 text-sm leading-relaxed text-slate-300 sm:text-base">
          {current.description}
        </p>

        {current.genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {current.genres.map((g) => (
              <span
                key={g.id}
                className="rounded-full border border-sky-200/15 bg-sky-300/10 px-2.5 py-0.5 text-xs text-sky-100/90"
              >
                {g.name}
              </span>
            ))}
          </div>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-3">
          <Link
            href={`/watch/${current.slug}`}
            className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition"
          >
            <Play className="h-4 w-4 fill-[#030a18]" />
            Xem ngay
          </Link>
          <button
            type="button"
            onClick={() => onPreview(current)}
            className="inline-flex items-center gap-2 rounded-full border border-sky-200/25 bg-slate-900/65 px-5 py-3 text-sm font-semibold text-sky-100 backdrop-blur-md transition hover:border-sky-300/50 hover:bg-sky-950/60"
          >
            <Info className="h-4 w-4" />
            Xem nhanh & Trailer
          </button>
          <Link
            href={`/movies/${current.slug}`}
            className="hidden items-center gap-2 rounded-full border border-sky-200/15 bg-slate-900/40 px-5 py-3 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:border-sky-300/35 hover:text-white sm:inline-flex"
          >
            Trang chi tiết
          </Link>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-sky-200/10 bg-[#040a1a]/55 px-7 py-3 backdrop-blur-md sm:px-12">
          <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Chuyển đến phim nổi bật ${s.title}`}
                onClick={() => setIndex(i)}
                className={`group flex shrink-0 items-center gap-2 rounded-full border p-1 pr-3 transition-all ${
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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Phim nổi bật trước"
              onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-200/15 bg-slate-900/60 text-sky-200 transition hover:border-sky-300/45"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Phim nổi bật tiếp theo"
              onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-200/15 bg-slate-900/60 text-sky-200 transition hover:border-sky-300/45"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
