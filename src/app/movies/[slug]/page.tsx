'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Bookmark, BookmarkCheck, Calendar, Clock, Play, Star } from 'lucide-react';
import { apiFetch, formatDuration } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { SmartImage } from '@/components/ui/SmartImage';
import { DetailSkeleton } from '@/components/ui/Skeletons';
import type { Movie, WatchProgress } from '@/types';

export default function MovieDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [progress, setProgress] = useState<WatchProgress | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setLoading(true);
    void apiFetch<{ movie: Movie; watchProgress: WatchProgress | null; inWatchlist: boolean }>(
      `/api/movies/${slug}`,
    )
      .then((d) => {
        setMovie(d.movie);
        setProgress(d.watchProgress);
        setInWatchlist(d.inWatchlist);
      })
      .catch(() => setMovie(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleToggleWatchlist = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!movie) return;
    setToggling(true);
    try {
      if (inWatchlist) {
        await apiFetch(`/api/watchlist/${movie.id}`, { method: 'DELETE' });
        setInWatchlist(false);
      } else {
        await apiFetch(`/api/watchlist/${movie.id}`, { method: 'POST' });
        setInWatchlist(true);
      }
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return <DetailSkeleton />;
  }

  if (!movie) {
    return (
      <div className="glass-panel rounded-2xl py-20 text-center">
        <p className="text-slate-400">Không tìm thấy bộ phim này.</p>
        <Link href="/" className="mt-4 inline-block text-sky-300 hover:underline">
          ← Quay về trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-sky-200/80 hover:text-sky-200">
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách phim
      </Link>

      <div className="glass-panel relative overflow-hidden rounded-3xl shadow-[0_20px_70px_rgba(3,10,28,0.85)]">
        <div className="absolute inset-0">
          <SmartImage
            src={movie.backdropUrl}
            alt={movie.title}
            fallbackSrc="/images/fallback-backdrop.svg"
            priority
            className="opacity-40"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030816] via-[#050e24]/85 to-[#050e24]/45" />
        </div>

        <div className="relative z-10 grid gap-8 p-6 sm:p-10 md:grid-cols-[240px_1fr]">
          <div className="aspect-[2/3] w-full overflow-hidden rounded-2xl border border-sky-200/15 shadow-2xl">
            <SmartImage
              src={movie.posterUrl}
              alt={movie.title}
              fallbackSrc="/images/fallback-poster.svg"
              priority
            />
          </div>

          <div className="flex flex-col justify-center space-y-5">
            <div className="flex flex-wrap gap-2">
              {movie.genres.map((g) => (
                <span
                  key={g.id}
                  className="rounded-full border border-sky-200/20 bg-sky-300/10 px-3 py-1 text-xs text-sky-100"
                >
                  {g.name}
                </span>
              ))}
            </div>

            <h1 className="text-3xl font-extrabold text-white sm:text-4xl">{movie.title}</h1>

            <div className="flex flex-wrap items-center gap-5 text-sm text-slate-300">
              <span className="flex items-center gap-1.5 text-sky-300">
                <Star className="h-4 w-4 fill-sky-300" />
                {movie.rating.toFixed(1)} / 10
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-sky-200/70" />
                {movie.releaseYear}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-sky-200/70" />
                {formatDuration(movie.durationSeconds)}
              </span>
            </div>

            <p className="max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {movie.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={`/watch/${movie.slug}`}
                className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition"
              >
                <Play className="h-4 w-4 fill-[#030a18]" />
                {progress && progress.progressSeconds > 5 && !progress.completed
                  ? `Xem tiếp từ ${formatDuration(progress.progressSeconds)}`
                  : 'Xem phim ngay'}
              </Link>

              <button
                onClick={handleToggleWatchlist}
                disabled={toggling}
                className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-sky-100 transition hover:border-sky-300/40 hover:bg-sky-950/60 disabled:opacity-50"
              >
                {inWatchlist ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-sky-300" />
                    Đã lưu yêu thích
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Thêm vào yêu thích
                  </>
                )}
              </button>

              {movie.trailerUrl && (
                <a
                  href={movie.trailerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-sky-200/15 px-5 py-3 text-sm font-medium text-slate-300 transition hover:border-sky-300/35 hover:text-white"
                >
                  Xem Trailer
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
