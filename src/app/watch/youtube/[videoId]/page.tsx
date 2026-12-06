'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Share2,
  Tv,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { VideoPlayer } from '@/components/movie/VideoPlayer';
import type { Movie, YoutubeMovieItem } from '@/types';

export default function WatchYoutubePage() {
  const { videoId } = useParams<{ videoId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [movie, setMovie] = useState<YoutubeMovieItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importedMovie, setImportedMovie] = useState<Movie | null>(null);

  useEffect(() => {
    if (!videoId) return;
    setLoading(true);
    setError(null);
    void apiFetch<{ movie: YoutubeMovieItem }>(
      `/api/catalog/youtube/${encodeURIComponent(videoId)}`,
    )
      .then((d) => setMovie(d.movie))
      .catch((err) => {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Không thể tải thông tin phim YouTube này.',
        );
      })
      .finally(() => setLoading(false));
  }, [videoId]);

  const handleImport = async () => {
    if (!movie) return;
    setImporting(true);
    try {
      const res = await apiFetch<{ movie: Movie }>('/api/catalog/youtube/import', {
        method: 'POST',
        body: JSON.stringify({
          videoId: movie.videoId,
          title: movie.title,
          description: movie.description,
          releaseYear: movie.releaseYear,
          region: movie.region,
          featured: false,
        }),
      });
      setImportedMovie(res.movie);
      toast(`Đã lưu "${res.movie.title}" vào kho CineFlow!`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Không thể lưu phim vào kho.',
        'error',
      );
    } finally {
      setImporting(false);
    }
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Đã sao chép liên kết xem phim!');
    } catch {
      toast('Không thể sao chép liên kết.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-8 w-44 animate-pulse rounded-full bg-[#0a1733]/70" />
        <div className="glass-panel flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl">
          <Loader2 className="h-9 w-9 animate-spin text-sky-300" />
          <p className="text-sm text-sky-100">Đang mở rạp YouTube Full HD...</p>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="glass-panel mx-auto max-w-3xl space-y-4 rounded-2xl p-10 text-center">
        <Film className="mx-auto h-10 w-10 text-sky-300/70" />
        <p className="text-slate-300">{error || 'Không tìm thấy phim khả dụng.'}</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-full border border-sky-200/20 bg-slate-900/60 px-5 py-2 text-sm text-sky-100 hover:border-sky-300/40"
          >
            Quay lại
          </button>
          <Link href="/" className="starlight-btn rounded-full px-5 py-2 text-sm font-semibold">
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-sky-200/15 bg-[#071229]/70 px-4 py-1.5 text-sm text-sky-100 transition hover:border-sky-300/40"
        >
          <ArrowLeft className="h-4 w-4" />
          Trang chủ
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {user?.role === 'ADMIN' &&
            (importedMovie ? (
              <Link
                href={`/movies/${importedMovie.slug}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-emerald-300/35 bg-emerald-950/60 px-4 py-1.5 text-xs font-semibold text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4" />
                Đã lưu vào CineFlow • Xem trang phim
              </Link>
            ) : (
              <button
                type="button"
                disabled={importing}
                onClick={handleImport}
                className="starlight-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold disabled:opacity-60"
              >
                {importing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Lưu vào kho CineFlow
              </button>
            ))}

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-slate-900/60 px-3.5 py-1.5 text-xs text-slate-300 transition hover:border-sky-300/40 hover:text-sky-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            Chia sẻ
          </button>

          <a
            href={movie.watchUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-slate-900/60 px-3.5 py-1.5 text-xs text-slate-300 transition hover:border-sky-300/35 hover:text-sky-100"
          >
            Mở trên YouTube
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <VideoPlayer
        streamUrl={movie.watchUrl}
        posterUrl={movie.backdropUrl}
        isAuthenticated={Boolean(user)}
        sourceLabel={movie.qualityLabel}
      />

      <div className="glass-panel space-y-3 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-0.5 text-xs font-semibold text-emerald-200">
            <Tv className="h-3.5 w-3.5" />
            {movie.region === 'anime'
              ? 'Anime Bản Quyền Full HD'
              : movie.region === 'vn'
                ? 'Phim Việt Nam Chính Chủ'
                : 'Phim Lẻ Quốc Tế Full HD'}
          </span>
          <span className="text-xs text-slate-400 tabular-nums">
            {movie.channelTitle} • {movie.releaseYear} • {movie.durationLabel}
          </span>
        </div>

        <h1 className="starlight-text text-xl font-extrabold sm:text-2xl">{movie.title}</h1>
        <p className="max-w-[72ch] text-sm leading-relaxed text-slate-300">{movie.description}</p>

        {movie.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {movie.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-sky-200/15 bg-sky-300/8 px-3 py-0.5 text-xs text-sky-100/85"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
