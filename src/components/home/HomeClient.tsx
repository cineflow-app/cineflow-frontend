'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Compass,
  Film,
  Flame,
  Globe2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Tv,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { getCached, setCached } from '@/lib/cache';
import { useAuth } from '@/hooks/useAuth';
import { MovieCard } from '@/components/movie/MovieCard';
import { HeroBillboard } from '@/components/movie/HeroBillboard';
import { MovieRow } from '@/components/movie/MovieRow';
import { QuickPreviewModal } from '@/components/movie/QuickPreviewModal';
import {
  ArchiveMovieCard,
  TmdbMovieCard,
  YoutubeMovieCard,
} from '@/components/movie/ExternalMovieCards';
import { InfiniteArchiveFeed } from '@/components/movie/InfiniteArchiveFeed';
import { HeroSkeleton, MovieGridSkeleton } from '@/components/ui/Skeletons';
import type {
  ArchiveHomeRow,
  Genre,
  Movie,
  PreviewTarget,
  TmdbMovieSummary,
  WatchHistoryItem,
  YoutubeMovieItem,
} from '@/types';

type SortOption =
  | 'featured'
  | 'rating'
  | 'rating_asc'
  | 'newest'
  | 'oldest'
  | 'duration_desc'
  | 'duration_asc'
  | 'title'
  | 'title_desc';

type SectionOrderOption =
  | 'default'
  | 'vn_first'
  | 'intl_first'
  | 'genres_count'
  | 'genres_az';

interface HomeClientProps {
  initialMovies: Movie[];
  initialGenres: Genre[];
  initialArchiveRows: ArchiveHomeRow[];
  initialArchiveTotalAvailable: number;
  initialTmdbMovies: TmdbMovieSummary[];
  initialTmdbConfigured: boolean;
  hasServerData: boolean;
}

export function HomeClient({
  initialMovies,
  initialGenres,
  initialArchiveRows,
  initialArchiveTotalAvailable,
  initialTmdbMovies,
  initialTmdbConfigured,
  hasServerData,
}: HomeClientProps) {
  const { user } = useAuth();
  const [movies, setMovies] = useState<Movie[]>(
    () => (initialMovies.length ? initialMovies : getCached<Movie[]>('movies:home') || []),
  );
  const [genres, setGenres] = useState<Genre[]>(
    () => (initialGenres.length ? initialGenres : getCached<Genre[]>('genres:all') || []),
  );
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [archiveRows, setArchiveRows] = useState<ArchiveHomeRow[]>(
    () =>
      initialArchiveRows.length
        ? initialArchiveRows
        : getCached<ArchiveHomeRow[]>('archive:home-rows') || [],
  );
  const [archiveTotalAvailable, setArchiveTotalAvailable] = useState<number>(
    initialArchiveTotalAvailable,
  );
  const [tmdbMovies, setTmdbMovies] = useState<TmdbMovieSummary[]>(
    () =>
      initialTmdbMovies.length
        ? initialTmdbMovies
        : getCached<TmdbMovieSummary[]>('tmdb:home') || [],
  );
  const [tmdbConfigured, setTmdbConfigured] = useState<boolean>(initialTmdbConfigured);
  const [tmdbNowPlaying, setTmdbNowPlaying] = useState<TmdbMovieSummary[]>(
    () => getCached<TmdbMovieSummary[]>('tmdb:now_playing') || [],
  );
  const [tmdbVietnam, setTmdbVietnam] = useState<TmdbMovieSummary[]>(
    () => getCached<TmdbMovieSummary[]>('tmdb:vietnam') || [],
  );
  const [vnYoutubeMovies, setVnYoutubeMovies] = useState<YoutubeMovieItem[]>(
    () => getCached<YoutubeMovieItem[]>('youtube:vn') || [],
  );
  const [intlYoutubeMovies, setIntlYoutubeMovies] = useState<YoutubeMovieItem[]>(
    () => getCached<YoutubeMovieItem[]>('youtube:intl') || [],
  );

  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [sort, setSort] = useState<SortOption>('featured');
  const [sectionOrder, setSectionOrder] = useState<SectionOrderOption>('default');
  const [minRating, setMinRating] = useState('');
  const [loading, setLoading] = useState(
    () => !hasServerData && !getCached<Movie[]>('movies:home'),
  );
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const skippedInitialMoviesFetch = useRef(false);

  const isFiltering = Boolean(
    search.trim() || selectedGenre || sort !== 'featured' || minRating,
  );

  // Seed client memory cache from SSR payload so back-navigation is instant
  useEffect(() => {
    if (initialMovies.length > 0) setCached('movies:home', initialMovies, 60_000);
    if (initialGenres.length > 0) setCached('genres:all', initialGenres, 120_000);
    if (initialArchiveRows.length > 0) setCached('archive:home-rows', initialArchiveRows, 300_000);
    if (initialTmdbMovies.length > 0) setCached('tmdb:home', initialTmdbMovies, 300_000);
  }, [initialMovies, initialGenres, initialArchiveRows, initialTmdbMovies]);

  useEffect(() => {
    if (genres.length > 0) return;
    void apiFetch<{ genres: Genre[] }>('/api/movies/genres')
      .then((d) => {
        setGenres(d.genres);
        setCached('genres:all', d.genres, 120_000);
      })
      .catch(() => {});
  }, [genres.length]);

  useEffect(() => {
    if (!user) {
      setHistory([]);
      return;
    }
    void apiFetch<{ history: WatchHistoryItem[] }>('/api/history')
      .then((d) => setHistory(d.history.slice(0, 10)))
      .catch(() => setHistory([]));
  }, [user]);

  useEffect(() => {
    if (archiveRows.length > 0) return;
    void apiFetch<{ rows: ArchiveHomeRow[]; totalAvailable: number }>(
      '/api/catalog/archive/home-rows',
    )
      .then((d) => {
        setArchiveRows(d.rows);
        setArchiveTotalAvailable(d.totalAvailable);
        setCached('archive:home-rows', d.rows, 300_000);
      })
      .catch(() => {});
  }, [archiveRows.length]);

  useEffect(() => {
    if (vnYoutubeMovies.length === 0) {
      void apiFetch<{ movies: YoutubeMovieItem[] }>('/api/catalog/youtube?region=vn&limit=10')
        .then((d) => {
          setVnYoutubeMovies(d.movies);
          setCached('youtube:vn', d.movies, 300_000);
        })
        .catch(() => {});
    }
    if (intlYoutubeMovies.length === 0) {
      void apiFetch<{ movies: YoutubeMovieItem[] }>('/api/catalog/youtube?region=intl&limit=10')
        .then((d) => {
          setIntlYoutubeMovies(d.movies);
          setCached('youtube:intl', d.movies, 300_000);
        })
        .catch(() => {});
    }
  }, [vnYoutubeMovies.length, intlYoutubeMovies.length]);

  useEffect(() => {
    if (tmdbMovies.length === 0) {
      void apiFetch<{ configured: boolean; movies: TmdbMovieSummary[] }>(
        '/api/catalog/tmdb/discover?category=trending',
      )
        .then((d) => {
          setTmdbConfigured(d.configured);
          if (d.configured) {
            setTmdbMovies(d.movies.slice(0, 18));
            setCached('tmdb:home', d.movies.slice(0, 18), 300_000);
          }
        })
        .catch(() => {});
    }
    if (tmdbNowPlaying.length === 0) {
      void apiFetch<{ configured: boolean; movies: TmdbMovieSummary[] }>(
        '/api/catalog/tmdb/discover?category=now_playing',
      )
        .then((d) => {
          if (d.configured) {
            setTmdbConfigured(true);
            setTmdbNowPlaying(d.movies.slice(0, 18));
            setCached('tmdb:now_playing', d.movies.slice(0, 18), 300_000);
          }
        })
        .catch(() => {});
    }
    if (tmdbVietnam.length === 0) {
      void apiFetch<{ configured: boolean; movies: TmdbMovieSummary[] }>(
        '/api/catalog/tmdb/discover?category=vietnam',
      )
        .then((d) => {
          if (d.configured) {
            setTmdbConfigured(true);
            setTmdbVietnam(d.movies.slice(0, 18));
            setCached('tmdb:vietnam', d.movies.slice(0, 18), 300_000);
          }
        })
        .catch(() => {});
    }
  }, [tmdbMovies.length, tmdbNowPlaying.length, tmdbVietnam.length]);

  useEffect(() => {
    // If SSR already provided fresh unfiltered movies, skip redundant initial client fetch
    if (!isFiltering && hasServerData && !skippedInitialMoviesFetch.current) {
      skippedInitialMoviesFetch.current = true;
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    params.set('limit', '120');
    if (search.trim()) params.set('q', search.trim());
    if (selectedGenre) params.set('genre', selectedGenre);
    if (sort !== 'featured') params.set('sort', sort);
    if (minRating) params.set('minRating', minRating);

    const cacheKey = isFiltering ? `movies:${params.toString()}` : 'movies:home';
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

    if (search.trim()) {
      const timer = setTimeout(fetchMovies, 180);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }

    fetchMovies();
    return () => controller.abort();
  }, [search, selectedGenre, sort, minRating, isFiltering, hasServerData]);

  const featuredMovies = useMemo(() => {
    const list = movies.filter((m) => m.featured);
    return list.length > 0 ? list : movies.slice(0, 4);
  }, [movies]);

  const topRatedMovies = useMemo(
    () =>
      [...movies]
        .sort((a, b) => b.releaseYear - a.releaseYear || b.rating - a.rating)
        .slice(0, 12),
    [movies],
  );

  const genreRows = useMemo(() => {
    const rows = genres
      .map((g) => ({
        genre: g,
        items: movies.filter((m) => m.genres.some((mg) => mg.slug === g.slug)),
      }))
      .filter((row) => row.items.length > 0);

    if (sectionOrder === 'genres_count') {
      return [...rows].sort((a, b) => b.items.length - a.items.length);
    }
    if (sectionOrder === 'genres_az') {
      return [...rows].sort((a, b) => a.genre.name.localeCompare(b.genre.name, 'vi'));
    }
    return rows;
  }, [genres, movies, sectionOrder]);

  const orderedSectionKeys = useMemo(() => {
    if (sectionOrder === 'vn_first') {
      return ['continue', 'vn', 'tmdb_vn', 'genres', 'top', 'intl', 'tmdb', 'tmdb_now'] as const;
    }
    if (sectionOrder === 'intl_first') {
      return ['continue', 'tmdb', 'tmdb_now', 'intl', 'top', 'vn', 'tmdb_vn', 'genres'] as const;
    }
    if (sectionOrder === 'genres_count' || sectionOrder === 'genres_az') {
      return ['continue', 'genres', 'top', 'tmdb', 'tmdb_now', 'vn', 'tmdb_vn', 'intl'] as const;
    }
    return ['continue', 'top', 'tmdb', 'tmdb_now', 'tmdb_vn', 'vn', 'intl', 'genres'] as const;
  }, [sectionOrder]);

  const resetFilters = () => {
    setSearch('');
    setSelectedGenre('');
    setSort('featured');
    setSectionOrder('default');
    setMinRating('');
  };

  return (
    <div className="space-y-10">
      {/* Hero Billboard */}
      {!isFiltering &&
        (loading && featuredMovies.length === 0 ? (
          <HeroSkeleton />
        ) : (
          <HeroBillboard
            movies={featuredMovies}
            onPreview={(movie) => setPreviewTarget({ kind: 'local', movie })}
          />
        ))}

      {/* Netflix-style Search & Advanced Filter Toolbar */}
      <section className="glass-panel space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/75" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên phim trong kho CineFlow..."
              className="w-full rounded-full border border-sky-200/15 bg-[#050d21]/80 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-300/60 focus:shadow-[0_0_20px_rgba(125,211,252,0.18)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden sm:inline">Lọc:</span>
            </div>
            <select
              aria-label="Sắp xếp phim"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="rounded-full border border-sky-200/15 bg-[#050d21]/85 px-3.5 py-2 text-xs text-sky-100 outline-none focus:border-sky-300/60"
            >
              <option value="featured">Phim: Nổi bật nhất</option>
              <option value="newest">Phim: Mới phát hành</option>
              <option value="oldest">Phim: Kinh điển lâu năm</option>
              <option value="rating">Phim: Điểm ★ cao → thấp</option>
              <option value="rating_asc">Phim: Điểm ★ thấp → cao</option>
              <option value="duration_desc">Phim: Dài nhất (Trọn bộ)</option>
              <option value="duration_asc">Phim: Ngắn → Dài</option>
              <option value="title">Phim: Tên A → Z</option>
              <option value="title_desc">Phim: Tên Z → A</option>
            </select>

            <select
              aria-label="Sắp xếp thứ tự các hạng mục"
              value={sectionOrder}
              onChange={(e) => setSectionOrder(e.target.value as SectionOrderOption)}
              className="rounded-full border border-sky-200/15 bg-[#050d21]/85 px-3.5 py-2 text-xs text-sky-100 outline-none focus:border-sky-300/60"
            >
              <option value="default">Hạng mục: Đề xuất mặc định</option>
              <option value="vn_first">Hạng mục: Ưu tiên Phim Việt Nam</option>
              <option value="intl_first">Hạng mục: Ưu tiên Quốc tế &amp; TMDB</option>
              <option value="genres_count">Hạng mục: Thể loại nhiều phim nhất</option>
              <option value="genres_az">Hạng mục: Thể loại A → Z</option>
            </select>

            <select
              aria-label="Điểm đánh giá tối thiểu"
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="rounded-full border border-sky-200/15 bg-[#050d21]/85 px-3.5 py-2 text-xs text-sky-100 outline-none focus:border-sky-300/60"
            >
              <option value="">Mọi điểm số</option>
              <option value="7">Từ 7.0★ trở lên</option>
              <option value="8">Từ 8.0★ trở lên</option>
              <option value="8.5">Từ 8.5★ trở lên</option>
            </select>

            {(isFiltering || sectionOrder !== 'default') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-sky-950/60 px-3 py-2 text-xs font-medium text-sky-200 transition hover:border-sky-300/45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Đặt lại
              </button>
            )}
          </div>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedGenre('')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
              selectedGenre === ''
                ? 'starlight-btn font-semibold'
                : 'border border-sky-200/15 bg-[#071229]/60 text-slate-300 hover:border-sky-300/35 hover:text-sky-100'
            }`}
          >
            Tất cả thể loại
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGenre(g.slug)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                selectedGenre === g.slug
                  ? 'starlight-btn font-semibold'
                  : 'border border-sky-200/15 bg-[#071229]/60 text-slate-300 hover:border-sky-300/35 hover:text-sky-100'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </section>

      {/* Filtered Grid Mode vs Netflix Rows Mode */}
      {isFiltering ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Kết quả lọc ({movies.length} phim)</h2>
            <Link href="/explore" className="text-xs font-medium text-sky-300 hover:text-sky-200">
              Tìm thêm ở kho mở rộng →
            </Link>
          </div>
          {loading && movies.length === 0 ? (
            <MovieGridSkeleton count={5} />
          ) : movies.length === 0 ? (
            <div className="glass-panel space-y-3 rounded-2xl py-14 text-center text-slate-400">
              <p>Không tìm thấy phim phù hợp trong kho CineFlow.</p>
              <Link
                href="/explore"
                className="starlight-btn inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold"
              >
                <Compass className="h-4 w-4" />
                Tìm trên kho hàng nghìn phim miễn phí
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {movies.map((m) => (
                <MovieCard
                  key={m.id}
                  movie={m}
                  onPreview={(movie) => setPreviewTarget({ kind: 'local', movie })}
                />
              ))}
            </div>
          )}

          {search.trim() && (
            <div className="border-t border-sky-200/10 pt-8">
              <InfiniteArchiveFeed
                category="all"
                searchQuery={search.trim()}
                title={`Kết quả mở rộng trên kho 30.000+ phim miễn phí cho "${search.trim()}"`}
                subtitle="Xem Full trực tiếp không giới hạn từ Internet Archive"
                onPreview={(movie) => setPreviewTarget({ kind: 'archive', movie })}
              />
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-11">
          {orderedSectionKeys.map((sectionKey) => {
            if (sectionKey === 'continue' && user && history.length > 0) {
              return (
                <MovieRow
                  key="continue"
                  title="Tiếp tục xem"
                  subtitle="Xem tiếp đúng khoảnh khắc bạn đang dừng"
                  icon={<Clock className="h-5 w-5 text-sky-300" />}
                  seeAllHref="/history"
                >
                  {history.map((item) => (
                    <div key={item.id} className="w-44 shrink-0 snap-start sm:w-48">
                      <MovieCard
                        movie={item.movie}
                        progressSeconds={item.progressSeconds}
                        durationSeconds={item.durationSeconds}
                        directWatch
                        onPreview={(movie) => setPreviewTarget({ kind: 'local', movie })}
                      />
                    </div>
                  ))}
                </MovieRow>
              );
            }

            if (sectionKey === 'top' && topRatedMovies.length > 0) {
              return (
                <MovieRow
                  key="top"
                  title="Phim Mới Trọn Bộ Nổi Bật (2020–2026)"
                  subtitle="100% phim lẻ & phim bộ mới trọn bộ Full HD — xem ngay không cần đợi"
                  icon={<Flame className="h-5 w-5 text-sky-300" />}
                >
                  {topRatedMovies.map((m, idx) => (
                    <div key={m.id} className="w-44 shrink-0 snap-start sm:w-48">
                      <MovieCard
                        movie={m}
                        rank={idx + 1}
                        onPreview={(movie) => setPreviewTarget({ kind: 'local', movie })}
                      />
                    </div>
                  ))}
                </MovieRow>
              );
            }

            if (sectionKey === 'vn' && vnYoutubeMovies.length > 0) {
              return (
                <MovieRow
                  key="vn"
                  title="Phim Việt Nam — Trọn Bộ Full HD"
                  subtitle="Web-drama & phim Việt phát hành chính chủ công khai trên YouTube"
                  icon={<Tv className="h-5 w-5 text-emerald-300" />}
                  seeAllHref="/explore?tab=youtube&region=vn"
                  seeAllLabel="Xem thêm phim Việt →"
                >
                  {vnYoutubeMovies.map((m) => (
                    <div key={m.videoId} className="w-64 shrink-0 snap-start sm:w-72">
                      <YoutubeMovieCard movie={m} />
                    </div>
                  ))}
                </MovieRow>
              );
            }

            if (sectionKey === 'intl' && intlYoutubeMovies.length > 0) {
              return (
                <MovieRow
                  key="intl"
                  title="Phim Lẻ Quốc Tế Mới — Trọn Bộ Full HD"
                  subtitle="Phim chiếu rạp bản quyền miễn phí trọn bộ (85–110 phút) từ Movie Central, Popcornflix & Maverick"
                  icon={<Globe2 className="h-5 w-5 text-sky-300" />}
                  seeAllHref="/explore?tab=youtube&region=intl"
                  seeAllLabel="Xem thêm Quốc tế →"
                >
                  {intlYoutubeMovies.map((m) => (
                    <div key={m.videoId} className="w-64 shrink-0 snap-start sm:w-72">
                      <YoutubeMovieCard movie={m} />
                    </div>
                  ))}
                </MovieRow>
              );
            }

            if (sectionKey === 'tmdb_now' && tmdbNowPlaying.length > 0) {
              return (
                <MovieRow
                  key="tmdb_now"
                  title="Đang Chiếu Rạp Mới Nhất (2025–2026)"
                  subtitle="Cập nhật phim chiếu rạp hiện hành kèm Trailer HD & dàn diễn viên"
                  icon={<Film className="h-5 w-5 text-sky-300" />}
                  seeAllHref="/explore?tab=tmdb"
                  seeAllLabel="Xem thêm TMDB →"
                >
                  {tmdbNowPlaying.map((m) => (
                    <div key={m.id} className="w-44 shrink-0 snap-start sm:w-48">
                      <TmdbMovieCard
                        movie={m}
                        onPreview={(movie) => setPreviewTarget({ kind: 'tmdb', movie })}
                      />
                    </div>
                  ))}
                </MovieRow>
              );
            }

            if (sectionKey === 'tmdb_vn' && tmdbVietnam.length > 0) {
              return (
                <MovieRow
                  key="tmdb_vn"
                  title="Phim Chiếu Rạp Việt Nam Mới (2025–2026)"
                  subtitle="Tuyển chọn phim điện ảnh Việt Nam mới nhất kèm Trailer chính thức"
                  icon={<Sparkles className="h-5 w-5 text-emerald-300" />}
                  seeAllHref="/explore?tab=tmdb"
                  seeAllLabel="Xem tất cả phim Việt →"
                >
                  {tmdbVietnam.map((m) => (
                    <div key={m.id} className="w-44 shrink-0 snap-start sm:w-48">
                      <TmdbMovieCard
                        movie={m}
                        onPreview={(movie) => setPreviewTarget({ kind: 'tmdb', movie })}
                      />
                    </div>
                  ))}
                </MovieRow>
              );
            }

            if (sectionKey === 'tmdb') {
              return tmdbConfigured && tmdbMovies.length > 0 ? (
                <MovieRow
                  key="tmdb"
                  title="Thịnh Hành Toàn Cầu (TMDB 2025–2026)"
                  subtitle="Cập nhật phim chiếu rạp mới nhất kèm Trailer chính thức & dàn diễn viên"
                  icon={<TrendingUp className="h-5 w-5 text-sky-300" />}
                  seeAllHref="/explore?tab=tmdb"
                  seeAllLabel="Xem kho TMDB →"
                >
                  {tmdbMovies.map((m) => (
                    <div key={m.id} className="w-44 shrink-0 snap-start sm:w-48">
                      <TmdbMovieCard
                        movie={m}
                        onPreview={(movie) => setPreviewTarget({ kind: 'tmdb', movie })}
                      />
                    </div>
                  ))}
                </MovieRow>
              ) : (
                <section
                  key="tmdb-banner"
                  className="glass-panel flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Kho phim miễn phí bản quyền công cộng
                    </span>
                    <h3 className="text-lg font-bold text-white">
                      {archiveTotalAvailable > 0
                        ? `Khám phá hơn ${archiveTotalAvailable.toLocaleString('vi-VN')} bộ phim Full miễn phí`
                        : 'Khám phá hàng chục nghìn bộ phim Full miễn phí'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Tìm kiếm tức thì theo tên phim hoặc duyệt theo từng thể loại tại trang Khám phá.
                    </p>
                  </div>
                  <Link
                    href="/explore"
                    className="starlight-btn inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
                  >
                    <Compass className="h-4 w-4" />
                    Mở trang Khám phá
                  </Link>
                </section>
              );
            }

            if (sectionKey === 'genres' && genreRows.length > 0) {
              return (
                <div key="genres" className="space-y-11">
                  {genreRows.map(({ genre, items }) => (
                    <MovieRow key={genre.id} title={`${genre.name} (${items.length})`}>
                      {items.map((m) => (
                        <div key={m.id} className="w-44 shrink-0 snap-start sm:w-48">
                          <MovieCard
                            movie={m}
                            onPreview={(movie) => setPreviewTarget({ kind: 'local', movie })}
                          />
                        </div>
                      ))}
                    </MovieRow>
                  ))}
                </div>
              );
            }

            return null;
          })}

          {/* Keep homepage 100% focused on new 2020-2026 movies */}
        </div>
      )}

      <QuickPreviewModal target={previewTarget} onClose={() => setPreviewTarget(null)} />
    </div>
  );
}
