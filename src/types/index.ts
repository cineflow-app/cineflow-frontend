export interface User {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  createdAt?: string;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Movie {
  id: string;
  slug: string;
  title: string;
  description: string;
  releaseYear: number;
  durationSeconds: number;
  posterUrl: string;
  backdropUrl: string;
  streamUrl: string;
  trailerUrl: string | null;
  rating: number;
  featured: boolean;
  isPublished: boolean;
  genres: Genre[];
}

export interface WatchProgress {
  progressSeconds: number;
  durationSeconds: number;
  completed: boolean;
}

export interface WatchHistoryItem {
  id: string;
  movieId: string;
  progressSeconds: number;
  durationSeconds: number;
  completed: boolean;
  lastWatchedAt: string;
  movie: Movie;
}

export interface WatchlistItem {
  id: string;
  movieId: string;
  createdAt: string;
  movie: Movie;
}
