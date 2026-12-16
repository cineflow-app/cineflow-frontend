'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ListVideo, Play, Share2, SkipForward, X } from 'lucide-react';
import { apiFetch, formatDuration } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { VideoPlayer } from '@/components/movie/VideoPlayer';
import { RelatedMovies } from '@/components/movie/RelatedMovies';
import { PlayerSkeleton } from '@/components/ui/Skeletons';
import type { Episode, Movie, WatchProgress } from '@/types';

function WatchContent() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [progress, setProgress] = useState<WatchProgress | null>(null);
  const [episodeProgress, setEpisodeProgress] = useState<Record<string, WatchProgress>>({});
  const [loading, setLoading] = useState(true);
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);

  const epId = searchParams.get('ep');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [slug, epId]);

  useEffect(() => {
    setLoading(true);
    setNextCountdown(null);
    void apiFetch<{
      movie: Movie;
      episodes?: Episode[];
      watchProgress: WatchProgress | null;
      episodeProgress?: Record<string, WatchProgress>;
    }>(`/api/movies/${slug}`)
      .then((d) => {
        setMovie(d.movie);
        setEpisodes(d.episodes || []);
        setProgress(d.watchProgress);
        setEpisodeProgress(d.episodeProgress || {});
        // Ghi nhận lượt xem thật phục vụ bảng xếp hạng Top 10 Xu Hướng
        void apiFetch(`/api/movies/${d.movie.id}/view`, { method: 'POST' }).catch(() => {});
      })
      .catch(() => setMovie(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const currentEpisodeIndex = useMemo(() => {
    if (episodes.length === 0) return -1;
    if (!epId) return 0;
    const found = episodes.findIndex((e) => e.id === epId);
    return found >= 0 ? found : 0;
  }, [episodes, epId]);

  const currentEpisode = currentEpisodeIndex >= 0 ? episodes[currentEpisodeIndex] : null;
  const nextEpisode =
    currentEpisodeIndex >= 0 && currentEpisodeIndex + 1 < episodes.length
      ? episodes[currentEpisodeIndex + 1]
      : null;

  useEffect(() => {
    if (nextCountdown === null || !nextEpisode || !movie) return;
    if (nextCountdown <= 0) {
      setNextCountdown(null);
      router.push(`/watch/${movie.slug}?ep=${nextEpisode.id}`);
      return;
    }
    const timer = setTimeout(() => setNextCountdown((n) => (n !== null ? n - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [nextCountdown, nextEpisode, movie, router]);

  const handleShare = async () => {
    if (!movie || typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Đã sao chép liên kết xem phim!');
    } catch {
      toast('Không thể sao chép liên kết.', 'error');
    }
  };

  if (loading) {
    return <PlayerSkeleton />;
  }

  if (!movie) {
    return (
      <div className="glass-panel rounded-2xl py-20 text-center">
        <p className="text-slate-400">Không tìm thấy phim để phát.</p>
        <Link href="/" className="mt-4 inline-block text-sky-300 hover:underline">
          ← Quay về trang chủ
        </Link>
      </div>
    );
  }

  const activeStreamUrl = currentEpisode?.streamUrl || movie.streamUrl;
  const activePoster = currentEpisode?.thumbnailUrl || movie.backdropUrl;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/movies/${movie.slug}`}
          className="inline-flex items-center gap-2 text-sm text-sky-200/80 hover:text-sky-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại chi tiết phim
        </Link>
        <div className="flex items-center gap-2">
          {nextEpisode && (
            <button
              type="button"
              onClick={() => router.push(`/watch/${movie.slug}?ep=${nextEpisode.id}`)}
              className="starlight-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Tập tiếp theo
            </button>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-slate-900/60 px-3 py-1 text-xs text-slate-300 transition hover:border-sky-300/40 hover:text-sky-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            Chia sẻ
          </button>
          <span className="rounded-full border border-sky-200/15 bg-sky-300/10 px-3 py-1 text-xs text-sky-200">
            {movie.releaseYear}
          </span>
        </div>
      </div>

      <div className="relative">
        <VideoPlayer
          key={activeStreamUrl}
          movieId={movie.id}
          episodeId={currentEpisode?.id}
          localStorageKey={
            currentEpisode ? `cineflow:ep-progress:${currentEpisode.id}` : undefined
          }
          streamUrl={activeStreamUrl}
          posterUrl={activePoster}
          initialProgressSeconds={
            currentEpisode
              ? episodeProgress[currentEpisode.id]?.progressSeconds || 0
              : progress?.progressSeconds || 0
          }
          isAuthenticated={Boolean(user)}
          onEnded={() => {
            if (nextEpisode) setNextCountdown(8);
          }}
        />

        {/* Netflix-style Auto Next Episode Countdown */}
        {nextCountdown !== null && nextEpisode && (
          <div className="glass-panel animate-fade-in absolute inset-x-3 bottom-20 z-30 space-y-3 rounded-2xl border-sky-300/40 p-4 shadow-[0_16px_60px_rgba(0,0,0,0.85)] sm:inset-x-auto sm:right-4 sm:bottom-24 sm:w-80">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
                  Tập tiếp theo sau {nextCountdown}s
                </p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  Mùa {nextEpisode.seasonNumber} • Tập {nextEpisode.episodeNumber}:{' '}
                  {nextEpisode.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNextCountdown(null)}
                aria-label="Hủy tự động chuyển tập"
                className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setNextCountdown(null);
                  router.push(`/watch/${movie.slug}?ep=${nextEpisode.id}`);
                }}
                className="starlight-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold"
              >
                <Play className="h-3.5 w-3.5 fill-[#030a18]" />
                Phát ngay
              </button>
              <button
                type="button"
                onClick={() => setNextCountdown(null)}
                className="rounded-full border border-sky-200/20 px-3.5 py-1.5 text-xs text-slate-300 hover:text-white"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="glass-panel space-y-2 rounded-2xl p-4 sm:p-6">
        <h1 className="starlight-text text-xl font-bold sm:text-2xl">
          {movie.title}
          {currentEpisode && (
            <span className="ml-2 text-sm font-medium text-sky-200 sm:text-base">
              — Mùa {currentEpisode.seasonNumber}, Tập {currentEpisode.episodeNumber}:{' '}
              {currentEpisode.title}
            </span>
          )}
        </h1>
        <p className="max-w-[72ch] text-sm leading-relaxed text-slate-300">
          {currentEpisode?.description || movie.description}
        </p>
      </div>

      {/* Episode Switcher for TV Series */}
      {episodes.length > 0 && (
        <section className="glass-panel space-y-4 rounded-2xl p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <ListVideo className="h-5 w-5 text-sky-300" />
            Danh sách tập ({episodes.length} tập)
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {episodes.map((ep) => {
              const isActive = currentEpisode?.id === ep.id;
              return (
                <Link
                  key={ep.id}
                  href={`/watch/${movie.slug}?ep=${ep.id}`}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                    isActive
                      ? 'border-sky-300/60 bg-sky-300/15 shadow-[0_0_16px_rgba(125,211,252,0.2)]'
                      : 'border-sky-200/12 bg-[#040a1a]/70 hover:border-sky-300/35'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-sky-300">
                      Mùa {ep.seasonNumber} • Tập {ep.episodeNumber}
                    </p>
                    <p className="truncate text-sm font-medium text-white">{ep.title}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">
                    {formatDuration(ep.durationSeconds)}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <RelatedMovies
        currentMovieId={movie.id}
        primaryGenreSlug={movie.genres[0]?.slug}
        title="Xem tiếp phim tương tự"
      />
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense fallback={<PlayerSkeleton />}>
      <WatchContent />
    </Suspense>
  );
}
