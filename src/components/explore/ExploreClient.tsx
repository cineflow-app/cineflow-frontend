'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Film,
  KeyRound,
  Search,
  Sparkles,
  TrendingUp,
  Tv,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { TmdbMovieCard, YoutubeMovieCard } from '@/components/movie/ExternalMovieCards';
import {
  InfiniteArchiveFeed,
  type ArchiveSortOption,
} from '@/components/movie/InfiniteArchiveFeed';
import { QuickPreviewModal } from '@/components/movie/QuickPreviewModal';
import { MovieGridSkeleton } from '@/components/ui/Skeletons';
import type {
  ArchiveMovieItem,
  PreviewTarget,
  TmdbMovieSummary,
  YoutubeMovieItem,
} from '@/types';

const ARCHIVE_CATEGORIES = [
  { id: 'all', label: 'Tất cả nổi bật' },
  { id: 'classic', label: 'Điện ảnh kinh điển' },
  { id: 'action', label: 'Hành động & Phiêu lưu' },
  { id: 'scifi', label: 'Viễn tưởng' },
  { id: 'horror', label: 'Kinh dị cổ điển' },
  { id: 'animation', label: 'Hoạt hình' },
  { id: 'comedy', label: 'Hài hước' },
  { id: 'documentary', label: 'Tài liệu' },
] as const;

const TMDB_CATEGORIES = [
  { id: 'trending', label: 'Thịnh hành 2025–2026' },
  { id: 'vietnam', label: 'Phim Việt Nam' },
  { id: 'now_playing', label: 'Đang chiếu rạp' },
  { id: 'popular', label: 'Phổ biến nhất' },
  { id: 'top_rated', label: 'Đánh giá cao nhất' },
  { id: 'upcoming', label: 'Sắp ra mắt' },
] as const;

const YOUTUBE_REGIONS = [
  { id: 'all', label: 'Tất cả Việt Nam & Quốc tế' },
  { id: 'vn', label: 'Phim Việt Nam Full HD' },
  { id: 'intl', label: 'Quốc tế mới 4K / HD' },
] as const;

interface ExploreClientProps {
  initialArchiveMovies: ArchiveMovieItem[];
  initialArchiveTotal: number;
  initialArchiveTotalPages: number;
  initialTmdbConfigured: boolean | null;
}

export function ExploreClient({
  initialArchiveMovies,
  initialArchiveTotal,
  initialArchiveTotalPages,
  initialTmdbConfigured,
}: ExploreClientProps) {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const rawTab = searchParams.get('tab');
  const initialTab =
    rawTab === 'tmdb' ? 'tmdb' : rawTab === 'archive' ? 'archive' : 'youtube';
  const initialCategory = searchParams.get('category') || 'all';
  const initialRegion = (searchParams.get('region') as 'all' | 'vn' | 'intl') || 'all';
  const showTmdbTab = initialTmdbConfigured !== false || user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'archive' | 'youtube' | 'tmdb'>(
    initialTab === 'tmdb' && !showTmdbTab ? 'archive' : initialTab,
  );
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  const [archiveCategory, setArchiveCategory] = useState<string>(initialCategory);
  const [archiveSearch, setArchiveSearch] = useState('');
  const [archiveSort, setArchiveSort] = useState<ArchiveSortOption>('popular');

  const [ytRegion, setYtRegion] = useState<'all' | 'vn' | 'intl'>(
    initialRegion === 'vn' || initialRegion === 'intl' ? initialRegion : 'all',
  );
  const [ytSearch, setYtSearch] = useState('');
  const [ytSort, setYtSort] = useState<
    'default' | 'newest' | 'oldest' | 'title_asc' | 'title_desc' | 'vn_first' | 'intl_first'
  >('default');
  const [ytMovies, setYtMovies] = useState<YoutubeMovieItem[]>([]);
  const [ytLoading, setYtLoading] = useState(false);

  const [tmdbConfigured, setTmdbConfigured] = useState<boolean | null>(initialTmdbConfigured);
  const [tmdbCategory, setTmdbCategory] = useState<string>('trending');
  const [tmdbSearch, setTmdbSearch] = useState('');
  const [tmdbSort, setTmdbSort] = useState<
    'default' | 'rating_desc' | 'newest' | 'oldest' | 'title_asc' | 'title_desc'
  >('default');
  const [tmdbPage, setTmdbPage] = useState(1);
  const [tmdbTotalPages, setTmdbTotalPages] = useState(1);
  const [tmdbMovies, setTmdbMovies] = useState<TmdbMovieSummary[]>([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbError, setTmdbError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab !== 'youtube') return;
    const controller = new AbortController();
    setYtLoading(true);
    const params = new URLSearchParams({ region: ytRegion, limit: '24' });
    if (ytSearch.trim()) params.set('q', ytSearch.trim());

    const run = () => {
      void apiFetch<{ movies: YoutubeMovieItem[] }>(
        `/api/catalog/youtube?${params.toString()}`,
        { signal: controller.signal },
      )
        .then((d) => setYtMovies(d.movies))
        .catch(() => {})
        .finally(() => setYtLoading(false));
    };

    if (ytSearch.trim()) {
      const timer = setTimeout(run, 220);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }

    run();
    return () => controller.abort();
  }, [activeTab, ytRegion, ytSearch]);

  useEffect(() => {
    if (activeTab !== 'tmdb') return;
    const controller = new AbortController();
    setTmdbLoading(true);
    setTmdbError(null);

    const params = new URLSearchParams({
      category: tmdbCategory,
      page: String(tmdbPage),
    });
    if (tmdbSearch.trim()) params.set('q', tmdbSearch.trim());

    const run = () => {
      void apiFetch<{
        configured: boolean;
        movies: TmdbMovieSummary[];
        page: number;
        totalPages: number;
      }>(`/api/catalog/tmdb/discover?${params.toString()}`, { signal: controller.signal })
        .then((d) => {
          setTmdbConfigured(d.configured);
          setTmdbMovies(d.movies);
          setTmdbTotalPages(d.totalPages);
        })
        .catch((err) => {
          if ((err as Error)?.name === 'AbortError') return;
          setTmdbError(err instanceof ApiError ? err.message : 'Không thể tải dữ liệu TMDB.');
        })
        .finally(() => setTmdbLoading(false));
    };

    if (tmdbSearch.trim()) {
      const timer = setTimeout(run, 260);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }

    run();
    return () => controller.abort();
  }, [activeTab, tmdbCategory, tmdbSearch, tmdbPage]);

  const sortedYtMovies = useMemo(() => {
    if (ytSort === 'default') return ytMovies;
    const copy = [...ytMovies];
    if (ytSort === 'newest') return copy.sort((a, b) => b.releaseYear - a.releaseYear);
    if (ytSort === 'oldest') return copy.sort((a, b) => a.releaseYear - b.releaseYear);
    if (ytSort === 'title_asc') return copy.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    if (ytSort === 'title_desc') return copy.sort((a, b) => b.title.localeCompare(a.title, 'vi'));
    if (ytSort === 'vn_first') return copy.sort((a, b) => (a.region === 'vn' ? -1 : 1) - (b.region === 'vn' ? -1 : 1));
    if (ytSort === 'intl_first') return copy.sort((a, b) => (a.region === 'intl' ? -1 : 1) - (b.region === 'intl' ? -1 : 1));
    return copy;
  }, [ytMovies, ytSort]);

  const sortedTmdbMovies = useMemo(() => {
    if (tmdbSort === 'default') return tmdbMovies;
    const copy = [...tmdbMovies];
    if (tmdbSort === 'rating_desc') return copy.sort((a, b) => b.rating - a.rating);
    if (tmdbSort === 'newest') return copy.sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));
    if (tmdbSort === 'oldest') return copy.sort((a, b) => (a.releaseYear || 9999) - (b.releaseYear || 9999));
    if (tmdbSort === 'title_asc') return copy.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    if (tmdbSort === 'title_desc') return copy.sort((a, b) => b.title.localeCompare(a.title, 'vi'));
    return copy;
  }, [tmdbMovies, tmdbSort]);

  return (
    <div className="space-y-8">
      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/12 px-3 py-1 text-xs font-semibold text-sky-200">
              <Compass className="h-3.5 w-3.5 text-sky-300" />
              Kho Phim Mở Rộng Hợp Pháp & Miễn Phí
            </span>
            <h1 className="starlight-text text-2xl font-extrabold sm:text-4xl">
              Khám phá hàng nghìn bộ phim
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Xem trực tiếp hàng nghìn phim Full miễn phí từ Internet Archive (Public Domain) hoặc
              duyệt phim chiếu rạp mới nhất kèm Trailer chính thức từ TMDB.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-full border border-sky-200/15 bg-[#040a1a]/80 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('youtube')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                activeTab === 'youtube' ? 'starlight-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Tv className="h-4 w-4" />
              Việt Nam &amp; Quốc Tế HD
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                activeTab === 'archive' ? 'starlight-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Film className="h-4 w-4" />
              Kho Kinh Điển
            </button>
            {showTmdbTab && (
              <button
                type="button"
                onClick={() => setActiveTab('tmdb')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                  activeTab === 'tmdb' ? 'starlight-btn' : 'text-slate-300 hover:text-white'
                }`}
              >
                <TrendingUp className="h-4 w-4" />
                TMDB Chiếu Rạp
              </button>
            )}
          </div>
        </div>
      </section>

      {activeTab === 'youtube' && (
        <section className="space-y-6">
          <div className="glass-panel space-y-4 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/75" />
                <input
                  type="text"
                  value={ytSearch}
                  onChange={(e) => setYtSearch(e.target.value)}
                  placeholder="Tìm phim Việt Nam hoặc phim lẻ Quốc tế trọn bộ (vd: Bố Già, Hẻm Cụt, Rendel...)"
                  className="w-full rounded-full border border-sky-200/15 bg-[#050d21]/85 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-300/60"
                />
              </div>
              <select
                aria-label="Sắp xếp phim Việt Nam và Quốc tế"
                value={ytSort}
                onChange={(e) => setYtSort(e.target.value as typeof ytSort)}
                className="rounded-full border border-sky-200/15 bg-[#050d21]/85 px-3.5 py-2.5 text-xs text-sky-100 outline-none focus:border-sky-300/60"
              >
                <option value="default">Sắp xếp: Mới đề xuất</option>
                <option value="newest">Năm: Mới nhất trước</option>
                <option value="oldest">Năm: Cũ nhất trước</option>
                <option value="vn_first">Khu vực: Phim Việt Nam trước</option>
                <option value="intl_first">Khu vực: Quốc tế trước</option>
                <option value="title_asc">Tên phim: A → Z</option>
                <option value="title_desc">Tên phim: Z → A</option>
              </select>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              {YOUTUBE_REGIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setYtRegion(r.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                    ytRegion === r.id
                      ? 'starlight-btn font-semibold'
                      : 'border border-sky-200/15 bg-[#071229]/60 text-slate-300 hover:border-sky-300/35 hover:text-sky-100'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {ytLoading ? (
            <MovieGridSkeleton count={6} />
          ) : ytMovies.length === 0 ? (
            <div className="glass-panel rounded-2xl py-14 text-center text-sm text-slate-400">
              Không tìm thấy phim phù hợp với từ khóa này.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sortedYtMovies.map((m) => (
                <YoutubeMovieCard key={m.videoId} movie={m} />
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'archive' && (
        <section className="space-y-6">
          <div className="glass-panel space-y-4 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/75" />
                <input
                  type="text"
                  value={archiveSearch}
                  onChange={(e) => setArchiveSearch(e.target.value)}
                  placeholder="Tìm phim kinh điển (vd: Night of the Living Dead, Chaplin, Space, Batman...)"
                  className="w-full rounded-full border border-sky-200/15 bg-[#050d21]/85 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-300/60"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Sắp xếp kho phim kinh điển"
                  value={archiveSort}
                  onChange={(e) => setArchiveSort(e.target.value as ArchiveSortOption)}
                  className="rounded-full border border-sky-200/15 bg-[#050d21]/85 px-3.5 py-2.5 text-xs text-sky-100 outline-none focus:border-sky-300/60"
                >
                  <option value="popular">Sắp xếp: Phổ biến nhất</option>
                  <option value="newest">Năm: Mới nhất trước</option>
                  <option value="oldest">Năm: Kinh điển lâu năm</option>
                  <option value="title_asc">Tên phim: A → Z</option>
                  <option value="title_desc">Tên phim: Z → A</option>
                </select>
                {initialArchiveTotal > 0 && (
                  <span className="shrink-0 text-xs text-sky-200/80 tabular-nums">
                    {initialArchiveTotal.toLocaleString('vi-VN')}+ phim
                  </span>
                )}
              </div>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              {ARCHIVE_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setArchiveCategory(c.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                    archiveCategory === c.id
                      ? 'starlight-btn font-semibold'
                      : 'border border-sky-200/15 bg-[#071229]/60 text-slate-300 hover:border-sky-300/35 hover:text-sky-100'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <InfiniteArchiveFeed
            category={archiveCategory}
            searchQuery={archiveSearch}
            sortBy={archiveSort}
            initialMovies={
              archiveCategory === 'all' && !archiveSearch.trim() ? initialArchiveMovies : []
            }
            initialTotal={
              archiveCategory === 'all' && !archiveSearch.trim() ? initialArchiveTotal : 0
            }
            initialTotalPages={
              archiveCategory === 'all' && !archiveSearch.trim() ? initialArchiveTotalPages : 500
            }
            title=""
            subtitle=""
            onPreview={(movie) => setPreviewTarget({ kind: 'archive', movie })}
          />
        </section>
      )}

      {activeTab === 'tmdb' && (
        <section className="space-y-6">
          {tmdbConfigured === false ? (
            <div className="glass-panel mx-auto max-w-2xl space-y-4 rounded-3xl p-8">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-sky-300/30 bg-sky-300/12 text-sky-200">
                <KeyRound className="h-5 w-5" />
              </div>
              <h2 className="starlight-text text-2xl font-bold">
                Kích hoạt TMDB API miễn phí trong 1 phút
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Backend CineFlow đã tích hợp sẵn toàn bộ API TMDB (Thịnh hành, Phổ biến, Tìm kiếm,
                Trailer YouTube chính thức & Dàn diễn viên). Bạn chỉ cần thêm 1 khóa miễn phí:
              </p>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-300">
                <li>
                  Đăng ký tài khoản miễn phí tại{' '}
                  <a
                    href="https://www.themoviedb.org/settings/api"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-sky-300 underline hover:text-sky-200"
                  >
                    themoviedb.org/settings/api
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>{' '}
                  và lấy <strong>API Key (v3 auth)</strong> hoặc <strong>Read Access Token</strong>.
                </li>
                <li>
                  Mở Render → service <code className="text-sky-200">cineflow-backend</code> →{' '}
                  <strong>Environment</strong> → thêm biến{' '}
                  <code className="rounded bg-sky-950/80 px-1.5 py-0.5 text-sky-200">
                    TMDB_API_KEY
                  </code>{' '}
                  và bấm <strong>Save Changes</strong>.
                </li>
                <li>Tải lại trang này — hàng trăm nghìn bộ phim mới nhất sẽ lập tức hiện ra!</li>
              </ol>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('archive')}
                  className="starlight-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
                >
                  <Sparkles className="h-4 w-4" />
                  Xem phim Full miễn phí ngay trên Internet Archive
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="glass-panel space-y-4 rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/75" />
                    <input
                      type="text"
                      value={tmdbSearch}
                      onChange={(e) => {
                        setTmdbSearch(e.target.value);
                        setTmdbPage(1);
                      }}
                      placeholder="Tìm phim chiếu rạp mới nhất trên TMDB (vd: Dune, Interstellar, Avengers...)"
                      className="w-full rounded-full border border-sky-200/15 bg-[#050d21]/85 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-300/60"
                    />
                  </div>
                  <select
                    aria-label="Sắp xếp phim TMDB"
                    value={tmdbSort}
                    onChange={(e) => setTmdbSort(e.target.value as typeof tmdbSort)}
                    className="rounded-full border border-sky-200/15 bg-[#050d21]/85 px-3.5 py-2.5 text-xs text-sky-100 outline-none focus:border-sky-300/60"
                  >
                    <option value="default">Sắp xếp: Mặc định TMDB</option>
                    <option value="rating_desc">Điểm ★ cao nhất</option>
                    <option value="newest">Năm: Mới nhất trước</option>
                    <option value="oldest">Năm: Cũ nhất trước</option>
                    <option value="title_asc">Tên phim: A → Z</option>
                    <option value="title_desc">Tên phim: Z → A</option>
                  </select>
                </div>

                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
                  {TMDB_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setTmdbCategory(c.id);
                        setTmdbSearch('');
                        setTmdbPage(1);
                      }}
                      className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                        tmdbCategory === c.id && !tmdbSearch
                          ? 'starlight-btn font-semibold'
                          : 'border border-sky-200/15 bg-[#071229]/60 text-slate-300 hover:border-sky-300/35 hover:text-sky-100'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {tmdbError && (
                <div className="rounded-2xl border border-rose-400/35 bg-rose-950/50 px-5 py-4 text-sm text-rose-200">
                  {tmdbError}
                </div>
              )}

              {tmdbLoading ? (
                <MovieGridSkeleton count={10} />
              ) : tmdbMovies.length === 0 ? (
                <div className="glass-panel rounded-2xl py-16 text-center text-slate-400">
                  Không tìm thấy phim phù hợp trên TMDB.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {sortedTmdbMovies.map((m) => (
                      <TmdbMovieCard
                        key={m.id}
                        movie={m}
                        onPreview={(movie) => setPreviewTarget({ kind: 'tmdb', movie })}
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={tmdbPage <= 1}
                      onClick={() => setTmdbPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-[#071229]/80 px-4 py-2 text-xs font-medium text-sky-100 transition hover:border-sky-300/45 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Trang trước
                    </button>
                    <span className="text-xs text-slate-300">
                      Trang <strong className="text-sky-200">{tmdbPage}</strong> / {tmdbTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={tmdbPage >= tmdbTotalPages}
                      onClick={() => setTmdbPage((p) => Math.min(tmdbTotalPages, p + 1))}
                      className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-[#071229]/80 px-4 py-2 text-xs font-medium text-sky-100 transition hover:border-sky-300/45 disabled:opacity-40"
                    >
                      Trang sau
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      )}

      <QuickPreviewModal target={previewTarget} onClose={() => setPreviewTarget(null)} />
    </div>
  );
}
