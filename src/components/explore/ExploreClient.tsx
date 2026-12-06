'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Compass, Film, Search, Sparkles, Tv } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { YoutubeMovieCard } from '@/components/movie/ExternalMovieCards';
import {
  InfiniteArchiveFeed,
  type ArchiveSortOption,
} from '@/components/movie/InfiniteArchiveFeed';
import { QuickPreviewModal } from '@/components/movie/QuickPreviewModal';
import { MovieGridSkeleton } from '@/components/ui/Skeletons';
import type { ArchiveMovieItem, PreviewTarget, YoutubeMovieItem } from '@/types';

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

const YOUTUBE_REGIONS = [
  { id: 'all', label: 'Tất cả (Anime, Việt Nam & Quốc tế)' },
  { id: 'anime', label: 'Anime Vietsub Full HD' },
  { id: 'vn', label: 'Phim Việt Nam Full HD' },
  { id: 'intl', label: 'Phim Lẻ Quốc Tế Trọn Bộ' },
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
  const initialTab = rawTab === 'archive' ? 'archive' : 'youtube';
  const initialCategory = searchParams.get('category') || 'all';
  const initialRegion = (searchParams.get('region') as 'all' | 'vn' | 'intl' | 'anime') || 'all';
  void user;
  void initialTmdbConfigured;

  const [activeTab, setActiveTab] = useState<'archive' | 'youtube'>(initialTab);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  const [archiveCategory, setArchiveCategory] = useState<string>(initialCategory);
  const [archiveSearch, setArchiveSearch] = useState('');
  const [archiveSort, setArchiveSort] = useState<ArchiveSortOption>('popular');

  const [ytRegion, setYtRegion] = useState<'all' | 'vn' | 'intl' | 'anime'>(
    initialRegion === 'vn' || initialRegion === 'intl' || initialRegion === 'anime'
      ? initialRegion
      : 'all',
  );
  const [ytSearch, setYtSearch] = useState('');
  const [ytSort, setYtSort] = useState<
    'default' | 'newest' | 'oldest' | 'title_asc' | 'title_desc' | 'vn_first' | 'intl_first'
  >('default');
  const [ytMovies, setYtMovies] = useState<YoutubeMovieItem[]>([]);
  const [ytLoading, setYtLoading] = useState(false);

  useEffect(() => {
    if (activeTab !== 'youtube') return;
    const controller = new AbortController();
    setYtLoading(true);
    const params = new URLSearchParams({ region: ytRegion, limit: '36' });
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
              100% phim trọn bộ &amp; Anime Vietsub Full HD xem ngay lập tức — không còn mục chỉ có
              trailer.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-full border border-white/10 bg-[#060712]/85 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('youtube');
                setYtRegion('anime');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                activeTab === 'youtube' && ytRegion === 'anime'
                  ? 'starlight-btn'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Anime Vietsub HD
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('youtube');
                if (ytRegion === 'anime') setYtRegion('all');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                activeTab === 'youtube' && ytRegion !== 'anime'
                  ? 'starlight-btn'
                  : 'text-slate-300 hover:text-white'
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
              Kho Phim Mở Rộng
            </button>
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

      <QuickPreviewModal target={previewTarget} onClose={() => setPreviewTarget(null)} />
    </div>
  );
}
