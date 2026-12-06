import Link from 'next/link';
import { Film, Info, Play, Star, Tv } from 'lucide-react';
import { SmartImage } from '@/components/ui/SmartImage';
import type { ArchiveMovieItem, TmdbMovieSummary, YoutubeMovieItem } from '@/types';

const prefetchedStreams = new Set<string>();

function prefetchArchiveStream(identifier: string) {
  if (prefetchedStreams.has(identifier)) return;
  if (prefetchedStreams.size >= 40) {
    const first = prefetchedStreams.values().next().value;
    if (first) prefetchedStreams.delete(first);
  }
  prefetchedStreams.add(identifier);
  void fetch(`/api/catalog/archive/${encodeURIComponent(identifier)}/stream`, {
    priority: 'low',
  } as RequestInit).catch(() => {
    prefetchedStreams.delete(identifier);
  });
}

export function ArchiveMovieCard({
  movie,
  onPreview,
}: {
  movie: ArchiveMovieItem;
  onPreview: (movie: ArchiveMovieItem) => void;
}) {
  return (
    <div
      onMouseEnter={() => prefetchArchiveStream(movie.identifier)}
      className="glass-panel group relative flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1.5 hover:border-sky-300/35 hover:shadow-[0_12px_36px_rgba(56,189,248,0.16)]"
    >
      <div
        onClick={() => onPreview(movie)}
        className="relative block aspect-[2/3] w-full cursor-pointer overflow-hidden bg-slate-900"
      >
        <SmartImage
          src={movie.posterUrl}
          alt={movie.title}
          fallbackSrc="/images/fallback-poster.svg"
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040a1a] via-[#040a1a]/15 to-transparent opacity-85" />
        <div className="absolute top-2.5 left-2.5 rounded-full border border-emerald-300/30 bg-[#040a1a]/80 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur-md">
          FULL FREE
        </div>
      </div>

      <div className="pointer-events-none absolute top-[34%] left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 opacity-0 transition duration-300 group-hover:pointer-events-auto group-hover:opacity-100">
        <Link
          href={`/watch/archive/${encodeURIComponent(movie.identifier)}`}
          aria-label={`Xem full ${movie.title}`}
          className="starlight-btn flex h-11 w-11 items-center justify-center rounded-full transition hover:scale-105"
        >
          <Play className="ml-0.5 h-5 w-5 fill-[#030a18] text-[#030a18]" />
        </Link>
        <button
          type="button"
          onClick={() => onPreview(movie)}
          aria-label={`Xem nhanh ${movie.title}`}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-sky-200/30 bg-[#040a1a]/85 text-sky-100 backdrop-blur-md transition hover:scale-105 hover:border-sky-300/60"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onPreview(movie)}
        className="flex flex-1 flex-col gap-1.5 p-3.5 text-left"
      >
        <h3 className="line-clamp-1 text-sm font-semibold text-slate-100 transition group-hover:text-sky-200">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{movie.releaseYear}</span>
          <span className="text-sky-200/75">Archive.org</span>
        </div>
      </button>
    </div>
  );
}

export function TmdbMovieCard({
  movie,
  onPreview,
}: {
  movie: TmdbMovieSummary;
  onPreview: (movie: TmdbMovieSummary) => void;
}) {
  return (
    <div className="glass-panel group relative flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1.5 hover:border-sky-300/35 hover:shadow-[0_12px_36px_rgba(56,189,248,0.16)]">
      <div
        onClick={() => onPreview(movie)}
        className="relative block aspect-[2/3] w-full cursor-pointer overflow-hidden bg-slate-900"
      >
        <SmartImage
          src={movie.posterUrl}
          alt={movie.title}
          fallbackSrc="/images/fallback-poster.svg"
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040a1a] via-[#040a1a]/15 to-transparent opacity-85" />
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full border border-amber-400/30 bg-[#060712]/85 px-2.5 py-0.5 text-xs font-semibold text-amber-300 tabular-nums backdrop-blur-md">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {movie.rating.toFixed(1)}
        </div>
        <div className="absolute top-2.5 left-2.5 rounded-full border border-indigo-400/35 bg-[#060712]/85 px-2 py-0.5 text-[10px] font-semibold text-indigo-200 backdrop-blur-md">
          TMDB
        </div>
      </div>

      <button
        type="button"
        onClick={() => onPreview(movie)}
        aria-label={`Xem trailer ${movie.title}`}
        className="starlight-btn pointer-events-none absolute top-[34%] left-1/2 z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full opacity-0 transition duration-300 group-hover:pointer-events-auto group-hover:scale-105 group-hover:opacity-100"
      >
        <Film className="h-5 w-5 text-white" />
      </button>

      <button
        type="button"
        onClick={() => onPreview(movie)}
        className="flex flex-1 flex-col gap-1.5 p-3.5 text-left"
      >
        <h3 className="line-clamp-1 text-sm font-semibold text-slate-100 transition group-hover:text-sky-200">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="tabular-nums">{movie.releaseYear || 'Mới'}</span>
          <span className="text-sky-200/75">Trailer HD</span>
        </div>
      </button>
    </div>
  );
}

export function YoutubeMovieCard({ movie }: { movie: YoutubeMovieItem }) {
  const href = `/watch/youtube/${encodeURIComponent(movie.videoId)}`;

  return (
    <Link
      href={href}
      className="glass-panel group relative flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1.5 hover:border-sky-300/35 hover:shadow-[0_12px_36px_rgba(56,189,248,0.16)]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
        <SmartImage
          src={movie.posterUrl || movie.backdropUrl}
          alt={movie.title}
          fallbackSrc="/images/fallback-backdrop.svg"
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040a1a] via-[#040a1a]/15 to-transparent opacity-85" />
        <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-[#040a1a]/85 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur-md">
          <Tv className="h-3 w-3" />
          {movie.qualityLabel}
        </div>
        <div className="starlight-btn absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full opacity-0 transition duration-300 group-hover:scale-105 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-1 text-sm font-semibold text-slate-100 transition group-hover:text-sky-200">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="truncate text-sky-200/80">{movie.channelTitle}</span>
          <span className="shrink-0 tabular-nums">{movie.releaseYear}</span>
        </div>
      </div>
    </Link>
  );
}
