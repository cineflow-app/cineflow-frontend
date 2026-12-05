'use client';

import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { MovieCard } from '@/components/movie/MovieCard';
import { MovieRow } from '@/components/movie/MovieRow';
import { QuickPreviewModal } from '@/components/movie/QuickPreviewModal';
import type { Movie, PreviewTarget } from '@/types';

interface RelatedMoviesProps {
  currentMovieId: string;
  primaryGenreSlug?: string;
  title?: string;
}

export function RelatedMovies({
  currentMovieId,
  primaryGenreSlug,
  title = 'Có thể bạn cũng thích',
}: RelatedMoviesProps) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const params = new URLSearchParams({ limit: '12', sort: 'rating' });
        if (primaryGenreSlug) params.set('genre', primaryGenreSlug);
        const primaryRes = await apiFetch<{ movies: Movie[] }>(`/api/movies?${params.toString()}`);
        let list = primaryRes.movies.filter((m) => m.id !== currentMovieId);

        if (list.length < 4 && primaryGenreSlug) {
          const fallbackRes = await apiFetch<{ movies: Movie[] }>('/api/movies?limit=12&sort=rating');
          const seen = new Set([currentMovieId, ...list.map((m) => m.id)]);
          for (const m of fallbackRes.movies) {
            if (!seen.has(m.id)) {
              list.push(m);
              seen.add(m.id);
            }
          }
        }

        if (active) setMovies(list.slice(0, 10));
      } catch {
        // Ignore non-critical recommendation error
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [currentMovieId, primaryGenreSlug]);

  if (movies.length === 0) return null;

  return (
    <>
      <MovieRow title={title} icon={<Sparkles className="h-5 w-5 text-sky-300" />}>
        {movies.map((m) => (
          <div key={m.id} className="w-44 shrink-0 snap-start sm:w-48">
            <MovieCard
              movie={m}
              onPreview={(movie) => setPreviewTarget({ kind: 'local', movie })}
            />
          </div>
        ))}
      </MovieRow>
      <QuickPreviewModal target={previewTarget} onClose={() => setPreviewTarget(null)} />
    </>
  );
}
