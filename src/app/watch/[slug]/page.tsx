'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { VideoPlayer } from '@/components/VideoPlayer';
import type { Movie, WatchProgress } from '@/types';

export default function WatchPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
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

  if (loading) {
    return (
      <div className="aspect-video w-full animate-pulse rounded-2xl border border-sky-200/10 bg-[#0a1733]/60" />
    );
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={`/movies/${movie.slug}`}
          className="inline-flex items-center gap-2 text-sm text-sky-200/80 hover:text-sky-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại chi tiết phim
        </Link>
        <span className="rounded-full border border-sky-200/15 bg-sky-300/10 px-3 py-0.5 text-xs text-sky-200">
          {movie.releaseYear}
        </span>
      </div>

      <VideoPlayer
        movieId={movie.id}
        streamUrl={movie.streamUrl}
        posterUrl={movie.backdropUrl}
        initialProgressSeconds={progress?.progressSeconds || 0}
        isAuthenticated={Boolean(user)}
      />

      <div className="glass-panel space-y-2 rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-white">{movie.title}</h1>
        <p className="text-sm leading-relaxed text-slate-300">{movie.description}</p>
      </div>
    </div>
  );
}
