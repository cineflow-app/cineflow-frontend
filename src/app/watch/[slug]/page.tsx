'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Share2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { VideoPlayer } from '@/components/movie/VideoPlayer';
import { RelatedMovies } from '@/components/movie/RelatedMovies';
import { PlayerSkeleton } from '@/components/ui/Skeletons';
import type { Movie, WatchProgress } from '@/types';

export default function WatchPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [progress, setProgress] = useState<WatchProgress | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void apiFetch<{ movie: Movie; watchProgress: WatchProgress | null }>(`/api/movies/${slug}`)
      .then((d) => {
        setMovie(d.movie);
        setProgress(d.watchProgress);
      })
      .catch(() => setMovie(null))
      .finally(() => setLoading(false));
  }, [slug]);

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

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/movies/${movie.slug}`}
          className="inline-flex items-center gap-2 text-sm text-sky-200/80 hover:text-sky-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại chi tiết phim
        </Link>
        <div className="flex items-center gap-2">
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

      <VideoPlayer
        movieId={movie.id}
        streamUrl={movie.streamUrl}
        posterUrl={movie.backdropUrl}
        initialProgressSeconds={progress?.progressSeconds || 0}
        isAuthenticated={Boolean(user)}
      />

      <div className="glass-panel space-y-2 rounded-2xl p-6">
        <h1 className="starlight-text text-2xl font-bold">{movie.title}</h1>
        <p className="text-sm leading-relaxed text-slate-300">{movie.description}</p>
      </div>

      <RelatedMovies
        currentMovieId={movie.id}
        primaryGenreSlug={movie.genres[0]?.slug}
        title="Xem tiếp phim tương tự"
      />
    </div>
  );
}
