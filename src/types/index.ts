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
  viewCount?: number;
  featured: boolean;
  isSeries?: boolean;
  isPublished: boolean;
  genres: Genre[];
}

export interface Episode {
  id: string;
  movieId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  description: string | null;
  durationSeconds: number;
  streamUrl: string;
  thumbnailUrl: string | null;
}

export interface ReviewReplyItem {
  id: string;
  reviewId: string;
  userId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    role: 'USER' | 'ADMIN';
  };
}

export interface ReviewItem {
  id: string;
  userId: string;
  movieId: string;
  rating: number;
  comment: string;
  isHidden?: boolean;
  moderationNote?: string | null;
  moderatedAt?: string | null;
  createdAt: string;
  likesCount?: number;
  likedByMe?: boolean;
  repliesCount?: number;
  replies?: ReviewReplyItem[];
  user: {
    id: string;
    name: string;
    role: 'USER' | 'ADMIN';
  };
}

export interface AdminReviewItem extends ReviewItem {
  user: {
    id: string;
    name: string;
    email: string;
    role: 'USER' | 'ADMIN';
  };
  movie: {
    id: string;
    slug: string;
    title: string;
  };
}

export interface StreamHealthCheckItem {
  movieId: string;
  slug: string;
  title: string;
  url: string;
  streamType: 'hls' | 'mp4' | 'youtube' | 'other';
  status: 'healthy' | 'degraded' | 'broken' | 'blocked';
  httpStatus: number | null;
  latencyMs: number;
  checkedAt: string;
  reason?: string;
}

export interface UserSession {
  id: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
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

export interface PlaylistSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  movieCount: number;
  movieIds?: string[];
  previewPosters: string[];
  owner?: { id: string; name: string };
}

export interface PlaylistDetail {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  owner: { id: string; name: string };
  isOwner: boolean;
  movies: Movie[];
}

export interface ArchiveMovieItem {
  identifier: string;
  title: string;
  description: string;
  releaseYear: number;
  posterUrl: string;
  backdropUrl: string;
  downloads: number;
  subjects: string[];
  runtimeText: string | null;
}

export interface ArchiveHomeRow {
  id: string;
  title: string;
  subtitle: string;
  movies: ArchiveMovieItem[];
}

export interface ArchiveQualitySource {
  label: string;
  url: string;
  sizeMb: number;
}

export interface ArchiveStreamDetail {
  identifier: string;
  title: string;
  description: string;
  releaseYear: number;
  durationSeconds: number;
  posterUrl: string;
  backdropUrl: string;
  streamUrl: string;
  qualities?: ArchiveQualitySource[];
  subjects: string[];
  sourceUrl: string;
}

export interface TmdbMovieSummary {
  id: number;
  title: string;
  originalTitle: string;
  overview: string;
  releaseYear: number | null;
  posterUrl: string;
  backdropUrl: string;
  rating: number;
  voteCount: number;
  genreIds: number[];
}

export interface TmdbMovieDetail extends TmdbMovieSummary {
  runtimeSeconds: number;
  genres: { id: number; name: string }[];
  trailerKey: string | null;
  trailerUrl: string | null;
  cast: { id: number; name: string; character: string; profileUrl: string | null }[];
  similar: TmdbMovieSummary[];
  watchProviders?: { name: string; logoUrl: string | null }[];
}

export interface YoutubeMovieItem {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  releaseYear: number;
  durationLabel: string;
  region: 'vn' | 'intl' | 'anime';
  qualityLabel: string;
  posterUrl: string;
  backdropUrl: string;
  embedUrl: string;
  watchUrl: string;
  tags: string[];
}

export type PreviewTarget =
  | { kind: 'local'; movie: Movie }
  | { kind: 'archive'; movie: ArchiveMovieItem }
  | { kind: 'tmdb'; movie: TmdbMovieSummary };

export interface WatchPartyRoomSummary {
  id: string;
  code: string;
  title: string;
  isPlaying: boolean;
  playbackTime: number;
  effectivePlaybackTime: number;
  lastSyncedAt: string;
  isActive: boolean;
  createdAt: string;
  host: { id: string; name: string };
  movie: {
    id: string;
    slug: string;
    title: string;
    posterUrl: string;
    backdropUrl: string;
    releaseYear: number;
    durationSeconds: number;
    rating: number;
  };
  messageCount: number;
}

export interface WatchPartyMessageItem {
  id: string;
  userId: string | null;
  senderName: string;
  content: string;
  kind: 'CHAT' | 'SYSTEM' | 'REACTION';
  createdAt: string;
}

export interface WatchPartyDetail {
  id: string;
  code: string;
  title: string;
  episodeId: string | null;
  isPlaying: boolean;
  playbackTime: number;
  effectivePlaybackTime: number;
  lastSyncedAt: string;
  isActive: boolean;
  isHost: boolean;
  host: { id: string; name: string };
  movie: Movie;
  episodes: Episode[];
}
