'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Check,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Play,
  Star,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, ApiError, extractYoutubeEmbedUrl, formatDuration } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { SmartImage } from '@/components/ui/SmartImage';
import type { Movie, PreviewTarget, TmdbMovieDetail } from '@/types';

interface QuickPreviewModalProps {
  target: PreviewTarget | null;
  onClose: () => void;
}

export function QuickPreviewModal({ target, onClose }: QuickPreviewModalProps) {
  const { user } = useAuth();
  const [showTrailer, setShowTrailer] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [watchlistBusy, setWatchlistBusy] = useState(false);
  const [tmdbDetail, setTmdbDetail] = useState<TmdbMovieDetail | null>(null);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importedMovie, setImportedMovie] = useState<Movie | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setShowTrailer(false);
    setTmdbDetail(null);
    setImportedMovie(null);
    setNotice(null);
    setInWatchlist(false);

    if (!target) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    if (target.kind === 'local' && user) {
      void apiFetch<{ inWatchlist: boolean }>(`/api/movies/${target.movie.slug}`)
        .then((d) => setInWatchlist(d.inWatchlist))
        .catch(() => {});
    }

    if (target.kind === 'tmdb') {
      setTmdbLoading(true);
      void apiFetch<{ movie: TmdbMovieDetail }>(`/api/catalog/tmdb/${target.movie.id}`)
        .then((d) => setTmdbDetail(d.movie))
        .catch(() => {})
        .finally(() => setTmdbLoading(false));
    }

    return () => window.removeEventListener('keydown', onKey);
  }, [target, user, onClose]);

  if (!target) return null;

  const title = target.movie.title;
  const backdropUrl = target.movie.backdropUrl;
  const description =
    target.kind === 'tmdb' ? tmdbDetail?.overview || target.movie.overview : target.movie.description;
  const releaseYear = target.movie.releaseYear;

  const trailerEmbedUrl =
    target.kind === 'local'
      ? extractYoutubeEmbedUrl(target.movie.trailerUrl)
      : target.kind === 'tmdb'
        ? extractYoutubeEmbedUrl(tmdbDetail?.trailerUrl)
        : null;

  const handleToggleWatchlist = async () => {
    if (target.kind !== 'local' || !user) return;
    setWatchlistBusy(true);
    try {
      if (inWatchlist) {
        await apiFetch(`/api/watchlist/${target.movie.id}`, { method: 'DELETE' });
        setInWatchlist(false);
      } else {
        await apiFetch(`/api/watchlist/${target.movie.id}`, { method: 'POST' });
        setInWatchlist(true);
      }
    } finally {
      setWatchlistBusy(false);
    }
  };

  const handleImportArchive = async () => {
    if (target.kind !== 'archive') return;
    setImporting(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ movie: Movie }>('/api/catalog/archive/import', {
        method: 'POST',
        body: JSON.stringify({ identifier: target.movie.identifier, featured: false }),
      });
      setImportedMovie(res.movie);
      setNotice('Đã lưu phim vào kho CineFlow thành công!');
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Không thể lưu phim vào kho.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020611]/82 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Xem nhanh ${title}`}
    >
      <div
        className="glass-panel animate-fade-in relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp xem nhanh"
          className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-sky-200/25 bg-[#040a1a]/85 text-sky-100 backdrop-blur-md transition hover:border-sky-300/60 hover:bg-sky-950"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Visual / Trailer Header */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#030816]">
          {showTrailer && trailerEmbedUrl ? (
            <iframe
              src={trailerEmbedUrl}
              title={`Trailer ${title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          ) : (
            <>
              <SmartImage
                src={backdropUrl}
                alt={title}
                fallbackSrc="/images/fallback-backdrop.svg"
                className="opacity-80"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071229] via-[#071229]/30 to-transparent" />
              <div className="absolute right-6 bottom-5 left-6 flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-[#040a1a]/75 px-3 py-0.5 text-[11px] font-semibold text-sky-200 backdrop-blur-md">
                    {target.kind === 'local'
                      ? 'CineFlow HD'
                      : target.kind === 'archive'
                        ? 'Public Domain • Xem Full Miễn Phí'
                        : 'TMDB • Trailer Chính Thức'}
                  </span>
                  <h2 className="starlight-text text-2xl font-extrabold sm:text-3xl">{title}</h2>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Content */}
        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            {target.kind !== 'archive' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-sky-300/12 px-2.5 py-0.5 font-semibold text-sky-200">
                <Star className="h-3.5 w-3.5 fill-sky-300 text-sky-300" />
                {target.movie.rating.toFixed(1)}
              </span>
            )}
            {releaseYear && <span>{releaseYear}</span>}
            {target.kind === 'local' && <span>{formatDuration(target.movie.durationSeconds)}</span>}
            {target.kind === 'tmdb' && tmdbDetail && (
              <span>{formatDuration(tmdbDetail.runtimeSeconds)}</span>
            )}
            {target.kind === 'archive' && target.movie.downloads > 0 && (
              <span>{target.movie.downloads.toLocaleString('vi-VN')} lượt xem trên Archive</span>
            )}
          </div>

          {/* Primary Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {target.kind === 'local' && (
              <>
                <Link
                  href={`/watch/${target.movie.slug}`}
                  onClick={onClose}
                  className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                >
                  <Play className="h-4 w-4 fill-[#030a18]" />
                  Xem ngay
                </Link>
                {trailerEmbedUrl && (
                  <button
                    type="button"
                    onClick={() => setShowTrailer((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-full border border-sky-200/25 bg-slate-900/70 px-4 py-2.5 text-sm font-semibold text-sky-100 transition hover:border-sky-300/50"
                  >
                    <Film className="h-4 w-4" />
                    {showTrailer ? 'Ẩn Trailer' : 'Xem Trailer'}
                  </button>
                )}
                {user && (
                  <button
                    type="button"
                    disabled={watchlistBusy}
                    onClick={handleToggleWatchlist}
                    className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/20 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-sky-100 transition hover:border-sky-300/45 disabled:opacity-60"
                  >
                    {inWatchlist ? (
                      <>
                        <Check className="h-4 w-4 text-sky-300" />
                        Đã lưu
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" />
                        Yêu thích
                      </>
                    )}
                  </button>
                )}
                <Link
                  href={`/movies/${target.movie.slug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 px-4 py-2.5 text-sm text-slate-300 transition hover:border-sky-300/35 hover:text-white"
                >
                  Chi tiết
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </>
            )}

            {target.kind === 'archive' && (
              <>
                <Link
                  href={`/watch/archive/${encodeURIComponent(target.movie.identifier)}`}
                  onClick={onClose}
                  className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                >
                  <Play className="h-4 w-4 fill-[#030a18]" />
                  Xem Full Miễn Phí ngay
                </Link>
                {user?.role === 'ADMIN' && (
                  importedMovie ? (
                    <Link
                      href={`/movies/${importedMovie.slug}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/35 bg-emerald-950/60 px-4 py-2.5 text-xs font-semibold text-emerald-200"
                    >
                      <Check className="h-4 w-4" />
                      Đã lưu vào kho CineFlow
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={importing}
                      onClick={handleImportArchive}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/25 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-sky-100 transition hover:border-sky-300/50 disabled:opacity-60"
                    >
                      {importing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      Nhập vào kho CineFlow
                    </button>
                  )
                )}
              </>
            )}

            {target.kind === 'tmdb' && (
              <>
                {tmdbLoading ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-slate-900/60 px-4 py-2.5 text-sm text-sky-200">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang tải trailer & dàn diễn viên...
                  </span>
                ) : trailerEmbedUrl ? (
                  <button
                    type="button"
                    onClick={() => setShowTrailer((v) => !v)}
                    className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                  >
                    <Play className="h-4 w-4 fill-[#030a18]" />
                    {showTrailer ? 'Đóng Trailer' : 'Phát Trailer chính thức'}
                  </button>
                ) : (
                  <span className="rounded-full border border-sky-200/15 bg-slate-900/60 px-4 py-2 text-xs text-slate-400">
                    Chưa có trailer YouTube cho phim này
                  </span>
                )}
                <a
                  href={`https://www.themoviedb.org/movie/${target.movie.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/20 bg-slate-900/60 px-4 py-2.5 text-sm text-sky-100 transition hover:border-sky-300/45"
                >
                  Xem trên TMDB
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            )}
          </div>

          {notice && (
            <div className="rounded-xl border border-sky-300/30 bg-sky-950/60 px-4 py-2.5 text-xs text-sky-100">
              {notice}
            </div>
          )}

          <p className="text-sm leading-relaxed text-slate-300">{description}</p>

          {/* Genres / Subjects */}
          {target.kind === 'local' && target.movie.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {target.movie.genres.map((g) => (
                <span
                  key={g.id}
                  className="rounded-full border border-sky-200/15 bg-sky-300/8 px-3 py-0.5 text-xs text-sky-100/90"
                >
                  {g.name}
                </span>
              ))}
            </div>
          )}

          {target.kind === 'archive' && target.movie.subjects.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {target.movie.subjects.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-sky-200/15 bg-sky-300/8 px-3 py-0.5 text-xs text-sky-100/90"
                >
                  {s}
                </span>
              ))}
            </div>
          )}

          {target.kind === 'tmdb' && tmdbDetail && (
            <>
              {tmdbDetail.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tmdbDetail.genres.map((g) => (
                    <span
                      key={g.id}
                      className="rounded-full border border-sky-200/15 bg-sky-300/8 px-3 py-0.5 text-xs text-sky-100/90"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              )}
              {tmdbDetail.cast.length > 0 && (
                <div className="space-y-2 border-t border-sky-200/10 pt-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-sky-200 uppercase">
                    <Users className="h-3.5 w-3.5" />
                    Diễn viên chính
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {tmdbDetail.cast.slice(0, 4).map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center gap-2.5 rounded-xl border border-sky-200/10 bg-[#040a1a]/70 p-2"
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-sky-200/20 bg-slate-900">
                          <SmartImage
                            src={c.profileUrl || '/images/fallback-poster.svg'}
                            alt={c.name}
                            fallbackSrc="/images/fallback-poster.svg"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-1 text-xs font-semibold text-white">{c.name}</p>
                          <p className="line-clamp-1 text-[11px] text-slate-400">{c.character}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
