'use client';

import { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { ArchiveMovieCard, TmdbMovieCard } from '@/components/movie/ExternalMovieCards';
import { QuickPreviewModal } from '@/components/movie/QuickPreviewModal';
import { MovieGridSkeleton } from '@/components/ui/Skeletons';
import type { ArchiveMovieItem, PreviewTarget, TmdbMovieSummary } from '@/types';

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
  { id: 'trending', label: 'Thịnh hành tuần này' },
  { id: 'popular', label: 'Phổ biến nhất' },
  { id: 'top_rated', label: 'Đánh giá cao nhất' },
  { id: 'now_playing', label: 'Đang chiếu rạp' },
  { id: 'upcoming', label: 'Sắp ra mắt' },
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
  const initialTab = searchParams.get('tab') === 'tmdb' ? 'tmdb' : 'archive';
  const initialCategory = searchParams.get('category') || 'all';
  const showTmdbTab = initialTmdbConfigured !== false || user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'archive' | 'tmdb'>(
    initialTab === 'tmdb' && showTmdbTab ? 'tmdb' : 'archive',
  );
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  const [archiveCategory, setArchiveCategory] = useState<string>(initialCategory);
  const [archiveSearch, setArchiveSearch] = useState('');
  const [archivePage, setArchivePage] = useState(1);
  const [archiveTotalPages, setArchiveTotalPages] = useState(initialArchiveTotalPages);
  const [archiveTotal, setArchiveTotal] = useState(initialArchiveTotal);
  const [archiveMovies, setArchiveMovies] = useState<ArchiveMovieItem[]>(initialArchiveMovies);
  const [archiveLoading, setArchiveLoading] = useState(initialArchiveMovies.length === 0);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const skippedInitialArchiveFetch = useRef(false);

  const [tmdbConfigured, setTmdbConfigured] = useState<boolean | null>(initialTmdbConfigured);
  const [tmdbCategory, setTmdbCategory] = useState<string>('trending');
  const [tmdbSearch, setTmdbSearch] = useState('');
  const [tmdbPage, setTmdbPage] = useState(1);
  const [tmdbTotalPages, setTmdbTotalPages] = useState(1);
  const [tmdbMovies, setTmdbMovies] = useState<TmdbMovieSummary[]>([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbError, setTmdbError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab !== 'archive') return;
    if (
      initialArchiveMovies.length > 0 &&
      archiveCategory === 'all' &&
      !archiveSearch.trim() &&
      archivePage === 1 &&
      !skippedInitialArchiveFetch.current
    ) {
      skippedInitialArchiveFetch.current = true;
      return;
    }

    const controller = new AbortController();
    setArchiveLoading(true);
    setArchiveError(null);

    const params = new URLSearchParams({
      category: archiveCategory,
      page: String(archivePage),
      limit: '20',
    });
    if (archiveSearch.trim()) params.set('q', archiveSearch.trim());

    const run = () => {
      void apiFetch<{
        movies: ArchiveMovieItem[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/catalog/archive?${params.toString()}`, { signal: controller.signal })
        .then((d) => {
          setArchiveMovies(d.movies);
          setArchiveTotal(d.total);
          setArchiveTotalPages(d.totalPages);
        })
        .catch((err) => {
          if ((err as Error)?.name === 'AbortError') return;
          setArchiveError(
            err instanceof ApiError ? err.message : 'Không thể tải kho phim Internet Archive.',
          );
        })
        .finally(() => setArchiveLoading(false));
    };

    if (archiveSearch.trim()) {
      const timer = setTimeout(run, 260);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }

    run();
    return () => controller.abort();
  }, [activeTab, archiveCategory, archiveSearch, archivePage, initialArchiveMovies.length]);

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

          {showTmdbTab && (
            <div className="inline-flex rounded-full border border-sky-200/15 bg-[#040a1a]/80 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('archive')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  activeTab === 'archive' ? 'starlight-btn' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Film className="h-4 w-4" />
                Phim Full Miễn Phí
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tmdb')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  activeTab === 'tmdb' ? 'starlight-btn' : 'text-slate-300 hover:text-white'
                }`}
              >
                <TrendingUp className="h-4 w-4" />
                TMDB & Trailer
              </button>
            </div>
          )}
        </div>
      </section>

      {activeTab === 'archive' && (
        <section className="space-y-6">
          <div className="glass-panel space-y-4 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/75" />
                <input
                  type="text"
                  value={archiveSearch}
                  onChange={(e) => {
                    setArchiveSearch(e.target.value);
                    setArchivePage(1);
                  }}
                  placeholder="Tìm phim kinh điển (vd: Night of the Living Dead, Chaplin, Space, Batman...)"
                  className="w-full rounded-full border border-sky-200/15 bg-[#050d21]/85 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-300/60"
                />
              </div>
              {archiveTotal > 0 && (
                <span className="shrink-0 text-xs text-sky-200/80">
                  Tìm thấy {archiveTotal.toLocaleString('vi-VN')} tựa phim
                </span>
              )}
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              {ARCHIVE_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setArchiveCategory(c.id);
                    setArchivePage(1);
                  }}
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

          {archiveError && (
            <div className="rounded-2xl border border-rose-400/35 bg-rose-950/50 px-5 py-4 text-sm text-rose-200">
              {archiveError}
            </div>
          )}

          {archiveLoading ? (
            <MovieGridSkeleton count={10} />
          ) : archiveMovies.length === 0 ? (
            <div className="glass-panel rounded-2xl py-16 text-center text-slate-400">
              Không tìm thấy phim nào khớp từ khóa này trên Internet Archive.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {archiveMovies.map((m) => (
                  <ArchiveMovieCard
                    key={m.identifier}
                    movie={m}
                    onPreview={(movie) => setPreviewTarget({ kind: 'archive', movie })}
                  />
                ))}
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={archivePage <= 1}
                  onClick={() => setArchivePage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-[#071229]/80 px-4 py-2 text-xs font-medium text-sky-100 transition hover:border-sky-300/45 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Trang trước
                </button>
                <span className="text-xs text-slate-300">
                  Trang <strong className="text-sky-200">{archivePage}</strong> / {archiveTotalPages}
                </span>
                <button
                  type="button"
                  disabled={archivePage >= archiveTotalPages}
                  onClick={() => setArchivePage((p) => Math.min(archiveTotalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-[#071229]/80 px-4 py-2 text-xs font-medium text-sky-100 transition hover:border-sky-300/45 disabled:opacity-40"
                >
                  Trang sau
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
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
                <div className="relative">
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
                    {tmdbMovies.map((m) => (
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
