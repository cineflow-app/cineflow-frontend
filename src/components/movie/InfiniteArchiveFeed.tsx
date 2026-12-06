'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Infinity as InfinityIcon, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ArchiveMovieCard } from '@/components/movie/ExternalMovieCards';
import { MovieGridSkeleton } from '@/components/ui/Skeletons';
import type { ArchiveMovieItem } from '@/types';

export type ArchiveSortOption = 'popular' | 'newest' | 'oldest' | 'title_asc' | 'title_desc';

interface InfiniteArchiveFeedProps {
  category?: string;
  searchQuery?: string;
  sortBy?: ArchiveSortOption;
  initialMovies?: ArchiveMovieItem[];
  initialTotal?: number;
  initialTotalPages?: number;
  title?: string;
  subtitle?: string;
  onPreview: (movie: ArchiveMovieItem) => void;
}

export function InfiniteArchiveFeed({
  category = 'all',
  searchQuery = '',
  sortBy = 'popular',
  initialMovies = [],
  initialTotal = 0,
  initialTotalPages = 500,
  title = 'Kho Phim Vô Hạn — Xem Full Miễn Phí',
  subtitle = 'Cuộn xuống để tự động tải thêm từ hơn 30.000+ bộ phim Public Domain thật',
  onPreview,
}: InfiniteArchiveFeedProps) {
  const [items, setItems] = useState<ArchiveMovieItem[]>(initialMovies);
  const [page, setPage] = useState(initialMovies.length > 0 ? 1 : 0);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);
  const pageRef = useRef(page);
  const totalPagesRef = useRef(totalPages);
  const filterKeyRef = useRef(`${category}|${searchQuery}`);

  pageRef.current = page;
  totalPagesRef.current = totalPages;

  const loadNextPage = useCallback(
    async (reset = false) => {
      if (loadingRef.current) return;
      const targetPage = reset ? 1 : pageRef.current + 1;
      if (!reset && targetPage > totalPagesRef.current) return;

      loadingRef.current = true;
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          category,
          page: String(targetPage),
          limit: '24',
        });
        if (searchQuery.trim()) params.set('q', searchQuery.trim());

        const res = await apiFetch<{
          movies: ArchiveMovieItem[];
          total: number;
          page: number;
          totalPages: number;
        }>(`/api/catalog/archive?${params.toString()}`);

        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
        setItems((prev) => {
          if (reset) return res.movies;
          const seen = new Set(prev.map((m) => m.identifier));
          const uniqueNew = res.movies.filter((m) => !seen.has(m.identifier));
          return [...prev, ...uniqueNew];
        });
      } catch {
        setError('Tạm thời không tải được thêm phim. Bấm "Tải thêm" để thử lại.');
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [category, searchQuery],
  );

  // Reset & reload when category or search changes
  useEffect(() => {
    const nextKey = `${category}|${searchQuery}`;
    if (filterKeyRef.current !== nextKey) {
      filterKeyRef.current = nextKey;
      setItems([]);
      setPage(0);
      setTotalPages(500);
      const timer = setTimeout(() => {
        void loadNextPage(true);
      }, searchQuery.trim() ? 240 : 0);
      return () => clearTimeout(timer);
    }

    if (items.length === 0 && page === 0) {
      void loadNextPage(true);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, searchQuery, loadNextPage]);

  // IntersectionObserver for automatic infinite scroll
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingRef.current && pageRef.current < totalPagesRef.current) {
          void loadNextPage(false);
        }
      },
      { rootMargin: '420px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [loadNextPage]);

  const hasMore = page < totalPages;

  const sortedItems = useMemo(() => {
    if (sortBy === 'popular') return items;
    const copy = [...items];
    if (sortBy === 'newest') return copy.sort((a, b) => b.releaseYear - a.releaseYear);
    if (sortBy === 'oldest') return copy.sort((a, b) => a.releaseYear - b.releaseYear);
    if (sortBy === 'title_asc') return copy.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    if (sortBy === 'title_desc') return copy.sort((a, b) => b.title.localeCompare(a.title, 'vi'));
    return copy;
  }, [items, sortBy]);

  return (
    <section className="space-y-5">
      {title && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white sm:text-xl">
              <InfinityIcon className="h-5 w-5 text-sky-300" />
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          {total > 0 && (
            <span className="rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1 text-xs font-semibold text-sky-200">
              Đang hiển thị {items.length.toLocaleString('vi-VN')} / {total.toLocaleString('vi-VN')}{' '}
              phim
            </span>
          )}
        </div>
      )}

      {items.length === 0 && loading ? (
        <MovieGridSkeleton count={10} />
      ) : items.length === 0 && !loading ? (
        <div className="glass-panel rounded-2xl py-14 text-center text-sm text-slate-400">
          Không tìm thấy phim phù hợp cho từ khóa này.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {sortedItems.map((m) => (
            <div key={m.identifier} className="card-virtual">
              <ArchiveMovieCard movie={m} onPreview={onPreview} />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-950/45 px-4 py-3 text-center text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Sentinel & manual load-more button */}
      <div ref={sentinelRef} className="flex flex-col items-center justify-center py-4">
        {loading && items.length > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-[#071229]/80 px-5 py-2 text-xs font-medium text-sky-200">
            <Loader2 className="h-4 w-4 animate-spin text-sky-300" />
            Đang tải thêm phim miễn phí...
          </div>
        ) : hasMore && items.length > 0 ? (
          <button
            type="button"
            onClick={() => void loadNextPage(false)}
            className="rounded-full border border-sky-200/20 bg-[#071229]/80 px-6 py-2.5 text-xs font-semibold text-sky-100 transition hover:border-sky-300/50 hover:bg-sky-950/70"
          >
            Tải thêm phim ({items.length.toLocaleString('vi-VN')} đã tải)
          </button>
        ) : null}
      </div>
    </section>
  );
}
