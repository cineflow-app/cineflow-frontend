'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  Film,
  FolderPlus,
  ListVideo,
  Play,
  Share2,
  Star,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, extractYoutubeEmbedUrl, formatDuration } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { SmartImage } from '@/components/ui/SmartImage';
import { DetailSkeleton } from '@/components/ui/Skeletons';
import { RelatedMovies } from '@/components/movie/RelatedMovies';
import { MovieReviews } from '@/components/movie/MovieReviews';
import { SaveToPlaylistModal } from '@/components/movie/SaveToPlaylistModal';
import type { Episode, Movie, WatchProgress } from '@/types';

interface MovieDetailClientProps {
  slug: string;
  initialMovie: Movie | null;
  initialEpisodes: Episode[];
}

export function MovieDetailClient({
  slug,
  initialMovie,
  initialEpisodes,
}: MovieDetailClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [movie, setMovie] = useState<Movie | null>(initialMovie);
  const [episodes, setEpisodes] = useState<Episode[]>(initialEpisodes);
  const [progress, setProgress] = useState<WatchProgress | null>(null);
  const [episodeProgress, setEpisodeProgress] = useState<Record<string, WatchProgress>>({});
  const [lastWatchedEpisodeId, setLastWatchedEpisodeId] = useState<string | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(!initialMovie);
  const [toggling, setToggling] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [creatingParty, setCreatingParty] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(
    initialEpisodes[0]?.seasonNumber ?? 1,
  );

  useEffect(() => {
    setTrailerOpen(false);
    void apiFetch<{
      movie: Movie;
      episodes?: Episode[];
      watchProgress: WatchProgress | null;
      episodeProgress?: Record<string, WatchProgress>;
      lastWatchedEpisodeId?: string | null;
      inWatchlist: boolean;
    }>(`/api/movies/${slug}`)
      .then((d) => {
        setMovie(d.movie);
        const eps = d.episodes || [];
        setEpisodes(eps);
        if (eps.length > 0) setSelectedSeason(eps[0].seasonNumber);
        setProgress(d.watchProgress);
        setEpisodeProgress(d.episodeProgress || {});
        setLastWatchedEpisodeId(d.lastWatchedEpisodeId || null);
        setInWatchlist(d.inWatchlist);
      })
      .catch(() => {
        if (!initialMovie) setMovie(null);
      })
      .finally(() => setLoading(false));
  }, [slug, user?.id, initialMovie]);

  useEffect(() => {
    if (!trailerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTrailerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [trailerOpen]);

  const seasons = useMemo(() => {
    const set = new Set(episodes.map((e) => e.seasonNumber));
    return Array.from(set).sort((a, b) => a - b);
  }, [episodes]);

  const visibleEpisodes = useMemo(
    () => episodes.filter((e) => e.seasonNumber === selectedSeason),
    [episodes, selectedSeason],
  );

  const handleToggleWatchlist = async () => {
    if (!user) {
      toast('Vui lòng đăng nhập để lưu phim yêu thích.', 'info');
      router.push('/login');
      return;
    }
    if (!movie) return;
    setToggling(true);
    try {
      if (inWatchlist) {
        await apiFetch(`/api/watchlist/${movie.id}`, { method: 'DELETE' });
        setInWatchlist(false);
        toast('Đã bỏ khỏi danh sách yêu thích.', 'info');
      } else {
        await apiFetch(`/api/watchlist/${movie.id}`, { method: 'POST' });
        setInWatchlist(true);
        toast('Đã thêm vào danh sách yêu thích!');
      }
    } finally {
      setToggling(false);
    }
  };

  const handleShare = async () => {
    if (!movie || typeof window === 'undefined') return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: movie.title, text: movie.description, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast('Đã sao chép liên kết phim để chia sẻ!');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        toast('Đã sao chép liên kết phim để chia sẻ!');
      } catch {
        toast('Không thể sao chép liên kết.', 'error');
      }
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

  const trailerEmbedUrl = extractYoutubeEmbedUrl(movie.trailerUrl);
  const resumeEpisode =
    (lastWatchedEpisodeId ? episodes.find((e) => e.id === lastWatchedEpisodeId) : null) ||
    episodes[0] ||
    null;
  const resumeEpProgress = resumeEpisode ? episodeProgress[resumeEpisode.id] : undefined;

  return (
    <div className="space-y-10">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-sky-200/80 hover:text-sky-200"
      >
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
              {episodes.length > 0 && (
                <span className="rounded-full border border-emerald-300/35 bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-200">
                  Phim bộ • {episodes.length} tập
                </span>
              )}
              {movie.genres.map((g) => (
                <span
                  key={g.id}
                  className="rounded-full border border-sky-200/20 bg-sky-300/10 px-3 py-1 text-xs text-sky-100"
                >
                  {g.name}
                </span>
              ))}
            </div>

            <h1 className="starlight-text text-3xl font-extrabold sm:text-4xl">{movie.title}</h1>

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
                href={
                  resumeEpisode
                    ? `/watch/${movie.slug}?ep=${resumeEpisode.id}`
                    : `/watch/${movie.slug}`
                }
                className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition"
              >
                <Play className="h-4 w-4 fill-[#030a18]" />
                {resumeEpisode &&
                resumeEpProgress &&
                resumeEpProgress.progressSeconds > 5 &&
                !resumeEpProgress.completed
                  ? `Xem tiếp Tập ${resumeEpisode.episodeNumber} (${formatDuration(resumeEpProgress.progressSeconds)})`
                  : progress && progress.progressSeconds > 5 && !progress.completed && !episodes.length
                    ? `Xem tiếp từ ${formatDuration(progress.progressSeconds)}`
                    : episodes.length > 0
                      ? 'Xem Tập 1 ngay'
                      : 'Xem phim ngay'}
              </Link>

              <button
                type="button"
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

              {trailerEmbedUrl && (
                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-slate-900/60 px-5 py-3 text-sm font-medium text-sky-100 transition hover:border-sky-300/45 hover:bg-sky-950/60"
                >
                  <Film className="h-4 w-4 text-sky-300" />
                  Xem Trailer
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    toast('Vui lòng đăng nhập để lưu phim vào Bộ sưu tập.', 'info');
                    router.push('/login');
                    return;
                  }
                  setPlaylistModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-slate-900/60 px-5 py-3 text-sm font-medium text-sky-100 transition hover:border-sky-300/45 hover:bg-sky-950/60"
              >
                <FolderPlus className="h-4 w-4 text-sky-300" />
                Bộ sưu tập
              </button>

              <button
                type="button"
                disabled={creatingParty}
                onClick={async () => {
                  if (!user) {
                    toast('Vui lòng đăng nhập để tạo phòng Xem chung.', 'info');
                    router.push('/login');
                    return;
                  }
                  setCreatingParty(true);
                  try {
                    const res = await apiFetch<{ room: { code: string } }>('/api/watch-party', {
                      method: 'POST',
                      body: JSON.stringify({
                        movieId: movie.id,
                        ...(resumeEpisode ? { episodeId: resumeEpisode.id } : {}),
                      }),
                    });
                    toast(`Đã tạo phòng xem chung ${res.room.code}!`);
                    router.push(`/party/${res.room.code}`);
                  } catch {
                    toast('Không thể tạo phòng xem chung lúc này.', 'error');
                  } finally {
                    setCreatingParty(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-5 py-3 text-sm font-medium text-cyan-100 transition hover:border-cyan-300/60 hover:bg-cyan-400/20 disabled:opacity-50"
              >
                <Users className="h-4 w-4 text-cyan-300" />
                {creatingParty ? 'Đang tạo phòng...' : 'Xem chung'}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 rounded-full border border-sky-200/15 bg-slate-900/50 px-4 py-3 text-sm font-medium text-slate-300 transition hover:border-sky-300/40 hover:text-white"
              >
                <Share2 className="h-4 w-4" />
                Chia sẻ
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Seasons & Episodes Section */}
      {episodes.length > 0 && (
        <section className="glass-panel space-y-5 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-white">
              <ListVideo className="h-5 w-5 text-sky-300" />
              Danh sách tập phim
            </h2>
            {seasons.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {seasons.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSeason(s)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      selectedSeason === s
                        ? 'starlight-btn'
                        : 'border border-sky-200/15 bg-[#040a1a]/75 text-slate-300 hover:border-sky-300/40'
                    }`}
                  >
                    Mùa {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {visibleEpisodes.map((ep) => {
              const epProg = episodeProgress[ep.id];
              const epPct =
                epProg && epProg.durationSeconds > 0
                  ? Math.min(100, Math.round((epProg.progressSeconds / epProg.durationSeconds) * 100))
                  : 0;
              return (
                <Link
                  key={ep.id}
                  href={`/watch/${movie.slug}?ep=${ep.id}`}
                  className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-sky-200/12 bg-[#040a1a]/70 p-4 transition hover:border-sky-300/40 hover:bg-sky-950/35"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold text-sky-300">
                      Mùa {ep.seasonNumber} • Tập {ep.episodeNumber}
                      {epProg?.completed && (
                        <span className="ml-2 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] text-emerald-300">
                          Đã xem
                        </span>
                      )}
                    </p>
                    <p className="truncate text-sm font-bold text-white group-hover:text-sky-200">
                      {ep.title}
                    </p>
                    {ep.description && (
                      <p className="line-clamp-2 text-xs text-slate-400">{ep.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="starlight-btn flex h-9 w-9 items-center justify-center rounded-full">
                      <Play className="ml-0.5 h-4 w-4 fill-[#030a18]" />
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {epProg && epProg.progressSeconds > 5
                        ? `${formatDuration(epProg.progressSeconds)} / ${formatDuration(ep.durationSeconds)}`
                        : formatDuration(ep.durationSeconds)}
                    </span>
                  </div>
                  {epPct > 0 && (
                    <div className="absolute right-0 bottom-0 left-0 h-1 bg-slate-900/90">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-400 to-cyan-300"
                        style={{ width: `${epPct}%` }}
                      />
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Community Reviews & Ratings */}
      <MovieReviews movieId={movie.id} />

      {/* Related Movies */}
      <RelatedMovies
        currentMovieId={movie.id}
        primaryGenreSlug={movie.genres[0]?.slug}
        title="Có thể bạn cũng thích"
      />

      <SaveToPlaylistModal
        open={playlistModalOpen}
        movieId={movie.id}
        movieTitle={movie.title}
        onClose={() => setPlaylistModalOpen(false)}
      />

      {/* Inline Trailer Modal */}
      {trailerOpen && trailerEmbedUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#020611]/85 p-4 backdrop-blur-md"
          onClick={() => setTrailerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Trailer ${movie.title}`}
        >
          <div
            className="glass-panel animate-fade-in relative w-full max-w-4xl overflow-hidden rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-sky-200/12 px-5 py-3.5">
              <span className="text-sm font-semibold text-white">Trailer — {movie.title}</span>
              <button
                type="button"
                onClick={() => setTrailerOpen(false)}
                aria-label="Đóng trailer"
                className="rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={trailerEmbedUrl}
                title={`Trailer ${movie.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
