import type { ArchiveHomeRow, ArchiveMovieItem, Episode, Genre, Movie, TmdbMovieSummary } from '@/types';

const BACKEND_URL = (process.env.BACKEND_INTERNAL_URL || 'http://localhost:4000').replace(/\/+$/, '');

async function fetchBackendServer<T>(path: string, revalidateSeconds = 60): Promise<T | null> {
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      next: { revalidate: revalidateSeconds },
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getHomeInitialData() {
  const [moviesRes, genresRes, archiveRowsRes, tmdbRes] = await Promise.all([
    fetchBackendServer<{ movies: Movie[] }>('/api/movies?limit=100', 60),
    fetchBackendServer<{ genres: Genre[] }>('/api/movies/genres', 120),
    fetchBackendServer<{ rows: ArchiveHomeRow[]; totalAvailable: number }>(
      '/api/catalog/archive/home-rows',
      300,
    ),
    fetchBackendServer<{ configured: boolean; movies: TmdbMovieSummary[] }>(
      '/api/catalog/tmdb/discover?category=trending',
      180,
    ),
  ]);

  return {
    initialMovies: moviesRes?.movies ?? [],
    initialGenres: genresRes?.genres ?? [],
    initialArchiveRows: archiveRowsRes?.rows ?? [],
    initialArchiveTotalAvailable: archiveRowsRes?.totalAvailable ?? 0,
    initialTmdbMovies: tmdbRes?.configured ? tmdbRes.movies.slice(0, 14) : [],
    initialTmdbConfigured: Boolean(tmdbRes?.configured),
    hasServerData: Boolean(moviesRes?.movies?.length),
  };
}

export async function getExploreInitialData() {
  const [archiveRes, tmdbStatusRes] = await Promise.all([
    fetchBackendServer<{
      movies: ArchiveMovieItem[];
      total: number;
      page: number;
      totalPages: number;
    }>('/api/catalog/archive?category=all&page=1&limit=20', 180),
    fetchBackendServer<{ configured: boolean }>('/api/catalog/tmdb/status', 180),
  ]);

  return {
    initialArchiveMovies: archiveRes?.movies ?? [],
    initialArchiveTotal: archiveRes?.total ?? 0,
    initialArchiveTotalPages: archiveRes?.totalPages ?? 1,
    initialTmdbConfigured: tmdbStatusRes ? tmdbStatusRes.configured : null,
  };
}

export async function getMovieDetailServer(slug: string) {
  return fetchBackendServer<{ movie: Movie; episodes?: Episode[] }>(
    `/api/movies/${encodeURIComponent(slug)}`,
    60,
  );
}
