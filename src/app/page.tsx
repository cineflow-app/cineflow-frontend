'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Play, Search, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { getCached, setCached } from '@/lib/cache';
import { useAuth } from '@/hooks/useAuth';
import { MovieCard } from '@/components/movie/MovieCard';
import { SmartImage } from '@/components/ui/SmartImage';
import { HeroSkeleton, MovieGridSkeleton } from '@/components/ui/Skeletons';
import type { Genre, Movie, WatchHistoryItem } from '@/types';

export default function HomePage() {
  const { user } = useAuth();
  const [movies, setMovies] = useState<Movie[]>(() => getCached<Movie[]>('movies:all') || []);
  const [genres, setGenres] = useState<Genre[]>(() => getCached<Genre[]>('genres:all') || []);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [loading, setLoading] = useState(() => !getCached<Movie[]>('movies:all'));

  useEffect(() => {
    const cachedGenres = getCached<Genre[]>('genres:all');
    if (cachedGenres) return;
    void apiFetch<{ genres: Genre[] }>('/api/movies/genres')
      .then((d) => {
        setGenres(d.genres);
        setCached('genres:all', d.genres, 60_000);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setHistory([]);
      return;
    }
    void apiFetch<{ history: WatchHistoryItem[] }>('/api/history')
      .then((d) => setHistory(d.history.slice(0, 5)))
      .catch(() => setHistory([]));
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (selectedGenre) params.set('genre', selectedGenre);

    const cacheKey = `movies:${params.toString() || 'all'}`;
    const cached = getCached<Movie[]>(cacheKey);
    if (cached) {
      setMovies(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const fetchMovies = () => {
      void apiFetch<{ movies: Movie[] }>(`/api/movies?${params.toString()}`, {
        signal: controller.signal,
      })
        .then((d) => {
          setMovies(d.movies);
          setCached(cacheKey, d.movies, 30_000);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    };

    // Không debounce khi load lần đầu hoặc bấm chọn thể loại — chỉ debounce khi đang gõ tìm kiếm
    if (search.trim()) {
      const timer = setTimeout(fetchMovies, 180);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }

    fetchMovies();
    return () => controller.abort();
  }, [search, selectedGenre]);

  const heroMovie = movies.find((m) => m.featured) || movies[0];

  return (
    <div className="space-y-12">
      {/* Hero Banner */}
      {!search && !selectedGenre && (
        loading && !heroMovie ? (
          <HeroSkeleton />
        ) : heroMovie ? (
          <section className="glass-panel relative overflow-hidden rounded-3xl shadow-[0_20px_70px_rgba(3,10,28,0.85)]">
            <div className="absolute inset-0">
              <SmartImage
                src={heroMovie.backdropUrl}
                alt={heroMovie.title}
                fallbackSrc="/images/fallback-backdrop.svg"
                priority
                className="opacity-55"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#030816] via-[#050e24]/82 to-sky-950/15" />
            </div>

            <div className="relative z-10 flex max-w-2xl flex-col gap-4 p-8 sm:p-12 lg:p-16">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/12 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                Đêm chiếu nổi bật
              </span>
              <h1 className="starlight-text text-3xl font-extrabold tracking-tight drop-shadow-[0_2px_20px_rgba(125,211,252,0.2)] sm:text-5xl">
                {heroMovie.title}
              </h1>
              <p className="line-clamp-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                {heroMovie.description}
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <Link
                  href={`/watch/${heroMovie.slug}`}
                  className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition"
                >
                  <Play className="h-4 w-4 fill-[#030a18]" />
                  Xem ngay
                </Link>
                <Link
                  href={`/movies/${heroMovie.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-slate-900/60 px-6 py-3 text-sm font-semibold text-sky-100 backdrop-blur-md transition hover:border-sky-300/40 hover:bg-sky-950/50"
                >
                  Chi tiết phim
                </Link>
              </div>
            </div>
          </section>
        ) : null
      )}

      {/* Continue Watching */}
      {user && history.length > 0 && !search && !selectedGenre && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-white">
              <Clock className="h-5 w-5 text-sky-300" />
              Tiếp tục xem
            </h2>
            <Link href="/history" className="text-sm text-sky-300 hover:text-sky-200">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {history.map((item) => (
              <MovieCard
                key={item.id}
                movie={item.movie}
                progressSeconds={item.progressSeconds}
                durationSeconds={item.durationSeconds}
                directWatch
              />
            ))}
          </div>
        </section>
      )}

      {/* Search & Genre Filter */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Kho phim</h2>
            <p className="text-xs text-slate-400">
              Thưởng thức điện ảnh trong không gian trời đêm dịu mắt
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/70" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên phim..."
              className="w-full rounded-full border border-sky-200/15 bg-[#071229]/75 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 backdrop-blur-md outline-none transition focus:border-sky-300/60 focus:shadow-[0_0_20px_rgba(125,211,252,0.18)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedGenre('')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              selectedGenre === ''
                ? 'starlight-btn font-semibold'
                : 'border border-sky-200/15 bg-[#071229]/60 text-slate-300 hover:border-sky-300/35 hover:text-sky-100'
            }`}
          >
            Tất cả
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedGenre(g.slug)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                selectedGenre === g.slug
                  ? 'starlight-btn font-semibold'
                  : 'border border-sky-200/15 bg-[#071229]/60 text-slate-300 hover:border-sky-300/35 hover:text-sky-100'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        {loading && movies.length === 0 ? (
          <MovieGridSkeleton count={4} />
        ) : movies.length === 0 ? (
          <div className="glass-panel rounded-2xl py-16 text-center text-slate-400">
            Không tìm thấy bộ phim nào phù hợp.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {movies.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
