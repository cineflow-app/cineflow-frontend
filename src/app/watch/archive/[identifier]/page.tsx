'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Download, ExternalLink, Film, Loader2 } from 'lucide-react';
import { apiFetch, ApiError, formatDuration } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { VideoPlayer } from '@/components/movie/VideoPlayer';
import type { ArchiveStreamDetail, Movie } from '@/types';

export default function WatchArchivePage() {
  const { identifier } = useParams<{ identifier: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [movie, setMovie] = useState<ArchiveStreamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importedMovie, setImportedMovie] = useState<Movie | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (!identifier) return;
    setLoading(true);
    setError(null);
    void apiFetch<{ movie: ArchiveStreamDetail }>(
      `/api/catalog/archive/${encodeURIComponent(identifier)}/stream`,
    )
      .then((d) => setMovie(d.movie))
      .catch((err) => {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Không thể tải luồng phim từ Internet Archive.',
        );
      })
      .finally(() => setLoading(false));
  }, [identifier]);

  const handleImport = async () => {
    if (!movie) return;
    setImporting(true);
    setImportError(null);
    try {
      const res = await apiFetch<{ movie: Movie }>('/api/catalog/archive/import', {
        method: 'POST',
        body: JSON.stringify({ identifier: movie.identifier, featured: false }),
      });
      setImportedMovie(res.movie);
    } catch (err) {
      setImportError(err instanceof ApiError ? err.message : 'Không thể lưu phim vào kho.');
    } finally {
      setImporting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-full bg-[#0a1733]/70" />
        <div className="glass-panel flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl">
          <Loader2 className="h-9 w-9 animate-spin text-sky-300" />
          <p className="text-sm text-sky-100">Đang kết nối luồng phim miễn phí từ Internet Archive...</p>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="glass-panel space-y-4 rounded-2xl p-10 text-center">
        <Film className="mx-auto h-10 w-10 text-sky-300/70" />
        <p className="text-slate-300">{error || 'Không tìm thấy nguồn phát khả dụng.'}</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-full border border-sky-200/20 bg-slate-900/60 px-5 py-2 text-sm text-sky-100 hover:border-sky-300/40"
          >
            Quay lại
          </button>
          <Link href="/explore" className="starlight-btn rounded-full px-5 py-2 text-sm font-semibold">
            Khám phá phim khác
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-2 rounded-full border border-sky-200/15 bg-[#071229]/70 px-4 py-1.5 text-sm text-sky-100 transition hover:border-sky-300/40"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Khám phá
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {user?.role === 'ADMIN' && (
            importedMovie ? (
              <Link
                href={`/movies/${importedMovie.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/35 bg-emerald-950/60 px-4 py-1.5 text-xs font-semibold text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4" />
                Đã lưu vào CineFlow • Xem trang phim
              </Link>
            ) : (
              <button
                type="button"
                disabled={importing}
                onClick={handleImport}
                className="starlight-btn inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold disabled:opacity-60"
              >
                {importing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Lưu vào kho CineFlow
              </button>
            )
          )}
          <a
            href={movie.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-slate-900/60 px-3.5 py-1.5 text-xs text-slate-300 transition hover:border-sky-300/35 hover:text-sky-100"
          >
            Nguồn Archive.org
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {importError && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-950/50 px-4 py-2.5 text-sm text-rose-200">
          {importError}
        </div>
      )}

      <VideoPlayer
        localStorageKey={`cineflow:archive-progress:${movie.identifier}`}
        streamUrl={movie.streamUrl}
        qualitySources={movie.qualities}
        posterUrl={movie.posterUrl}
        isAuthenticated={Boolean(user)}
        sourceLabel="ARCHIVE MP4"
      />

      <div className="glass-panel space-y-3 rounded-2xl p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-sky-300/25 bg-sky-300/12 px-3 py-0.5 text-xs font-semibold text-sky-200">
            Public Domain • Xem Full Miễn Phí
          </span>
          <span className="text-xs text-slate-400">
            {movie.releaseYear} • {formatDuration(movie.durationSeconds)}
          </span>
        </div>
        <h1 className="starlight-text text-2xl font-extrabold sm:text-3xl">{movie.title}</h1>
        <p className="text-sm leading-relaxed text-slate-300">{movie.description}</p>
        {movie.subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {movie.subjects.map((sub) => (
              <span
                key={sub}
                className="rounded-full border border-sky-200/15 bg-sky-300/8 px-3 py-0.5 text-xs text-sky-100/85"
              >
                {sub}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
