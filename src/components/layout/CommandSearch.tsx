'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Film, Loader2, Play, Search, Sparkles, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { SmartImage } from '@/components/ui/SmartImage';
import type { ArchiveMovieItem, Movie } from '@/types';

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
}

export function CommandSearch({ open, onClose }: CommandSearchProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [localMovies, setLocalMovies] = useState<Movie[]>([]);
  const [archiveMovies, setArchiveMovies] = useState<ArchiveMovieItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q) {
      setLocalMovies([]);
      setArchiveMovies([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      // Progressive search: show fast Neon DB results immediately without waiting for external Archive API
      const localDone = apiFetch<{ movies: Movie[] }>(
        `/api/movies?q=${encodeURIComponent(q)}&limit=6`,
        { signal: controller.signal },
      )
        .then((res) => {
          if (active) setLocalMovies(res.movies);
        })
        .catch(() => {
          if (active) setLocalMovies([]);
        });

      const archiveDone = apiFetch<{ movies: ArchiveMovieItem[] }>(
        `/api/catalog/archive?q=${encodeURIComponent(q)}&limit=6`,
        { signal: controller.signal },
      )
        .then((res) => {
          if (active) setArchiveMovies(res.movies);
        })
        .catch(() => {
          if (active) setArchiveMovies([]);
        });

      void Promise.allSettled([localDone, archiveDone]).finally(() => {
        if (active) setLoading(false);
      });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  if (!open) return null;

  const hasResults = localMovies.length > 0 || archiveMovies.length > 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-[#020611]/82 px-4 pt-16 backdrop-blur-md sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm phim toàn cục"
    >
      <div
        className="glass-panel animate-fade-in w-full max-w-2xl overflow-hidden rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-sky-200/15 px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-sky-300" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh phim trên CineFlow & 50.000+ phim miễn phí..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 outline-none sm:text-base"
          />
          {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-300" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm"
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4">
          {!query.trim() ? (
            <div className="space-y-2 py-8 text-center text-xs text-slate-400">
              <Sparkles className="mx-auto h-6 w-6 text-sky-300/70" />
              <p>Nhập tên phim bất kỳ (vd: Sintel, Chaplin, Space, Horror, Batman...)</p>
              <p className="text-[11px] text-slate-500">Mẹo: Nhấn Ctrl+K ở bất kỳ trang nào để mở nhanh</p>
            </div>
          ) : loading && !hasResults ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-sky-200">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tìm kiếm trên toàn hệ thống...
            </div>
          ) : !hasResults ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Không tìm thấy kết quả nào cho &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-5">
              {localMovies.length > 0 && (
                <div className="space-y-2">
                  <h3 className="px-2 text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
                    Kho CineFlow HD ({localMovies.length})
                  </h3>
                  <div className="space-y-1.5">
                    {localMovies.map((m) => (
                      <Link
                        key={m.id}
                        href={`/movies/${m.slug}`}
                        onClick={onClose}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-transparent p-2 transition hover:border-sky-300/25 hover:bg-sky-300/10"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-sky-200/15 bg-slate-900">
                            <SmartImage
                              src={m.posterUrl}
                              alt={m.title}
                              fallbackSrc="/images/fallback-poster.svg"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{m.title}</p>
                            <p className="text-xs text-slate-400">
                              {m.releaseYear} • ★ {m.rating.toFixed(1)}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-300/15 px-3 py-1 text-xs font-semibold text-sky-200">
                          <Play className="h-3 w-3 fill-sky-200" />
                          Xem
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {archiveMovies.length > 0 && (
                <div className="space-y-2">
                  <h3 className="px-2 text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
                    Kho Phim Full Miễn Phí — Internet Archive ({archiveMovies.length})
                  </h3>
                  <div className="space-y-1.5">
                    {archiveMovies.map((m) => (
                      <Link
                        key={m.identifier}
                        href={`/watch/archive/${encodeURIComponent(m.identifier)}`}
                        onClick={onClose}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-transparent p-2 transition hover:border-emerald-300/25 hover:bg-emerald-300/10"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-sky-200/15 bg-slate-900">
                            <SmartImage
                              src={m.posterUrl}
                              alt={m.title}
                              fallbackSrc="/images/fallback-poster.svg"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{m.title}</p>
                            <p className="text-xs text-slate-400">{m.releaseYear} • Public Domain</p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-300/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                          <Film className="h-3 w-3" />
                          Xem Full
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
