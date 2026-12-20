import type { ArchiveMovieItem, Episode, Genre, Movie } from '@/types';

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
  const [moviesRes, genresRes, trendingRes] = await Promise.all([
    fetchBackendServer<{ movies: Movie[] }>('/api/movies?limit=150', 60),
    fetchBackendServer<{ genres: Genre[] }>('/api/movies/genres', 120),
    fetchBackendServer<{ movies: Movie[] }>('/api/movies/trending?limit=10', 60),
  ]);

  return {
    initialMovies: moviesRes?.movies ?? [],
    initialGenres: genresRes?.genres ?? [],
    initialTrendingMovies: trendingRes?.movies ?? [],
    hasServerData: Boolean(moviesRes?.movies?.length),
  };
}

export async function getExploreInitialData() {
  const archiveRes = await fetchBackendServer<{
    movies: ArchiveMovieItem[];
    total: number;
    page: number;
    totalPages: number;
  }>('/api/catalog/archive?category=all&page=1&limit=20', 180);

  return {
    initialArchiveMovies: archiveRes?.movies ?? [],
    initialArchiveTotal: archiveRes?.total ?? 0,
    initialArchiveTotalPages: archiveRes?.totalPages ?? 1,
  };
}

export async function getMovieDetailServer(slug: string) {
  return fetchBackendServer<{ movie: Movie; episodes?: Episode[] }>(
    `/api/movies/${encodeURIComponent(slug)}`,
    60,
  );
}
