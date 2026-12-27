import Link from 'next/link';
import { Info, Play, Star } from 'lucide-react';
import { formatDuration } from '@/lib/api';
import { SmartImage } from '@/components/ui/SmartImage';
import type { Movie } from '@/types';

interface MovieCardProps {
  movie: Movie;
  progressSeconds?: number;
  durationSeconds?: number;
  directWatch?: boolean;
  rank?: number;
  onPreview?: (movie: Movie) => void;
}

export function MovieCard({
  movie,
  progressSeconds,
  durationSeconds,
  directWatch = false,
  rank,
  onPreview,
}: MovieCardProps) {
  const total = durationSeconds || movie.durationSeconds || 1;
  const pct =
    typeof progressSeconds === 'number'
      ? Math.min(100, Math.round((progressSeconds / total) * 100))
      : null;

  const href = directWatch ? `/watch/${movie.slug}` : `/movies/${movie.slug}`;

  return (
    <div className="glass-panel group relative flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1.5 hover:border-indigo-400/45 hover:shadow-[0_14px_40px_rgba(99,102,241,0.22)]">
      <Link href={href} className="relative block aspect-[2/3] w-full overflow-hidden bg-slate-900">
        <SmartImage
          src={movie.posterUrl}
          alt={movie.title}
          fallbackSrc="/images/fallback-poster.svg"
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040a1a] via-[#040a1a]/15 to-transparent opacity-80" />

        {typeof rank === 'number' && (
          <div className="rank-stroke pointer-events-none absolute bottom-1 left-2.5 text-5xl leading-none font-black select-none">
            {rank}
          </div>
        )}

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full border border-amber-400/30 bg-[#060712]/85 px-2.5 py-0.5 text-xs font-semibold text-amber-300 tabular-nums backdrop-blur-md">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {movie.rating.toFixed(1)}
        </div>

        {pct !== null && (
          <div className="absolute right-0 bottom-0 left-0 h-1.5 bg-slate-900/90">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-cyan-200 shadow-[0_0_10px_rgba(125,211,252,0.8)] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </Link>

      {/* Quick actions on hover — wrapper stays pointer-events-none so poster clicks are never blocked */}
      <div className="pointer-events-none absolute top-[34%] left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 opacity-0 transition duration-300 group-focus-within:opacity-100 group-hover:opacity-100">
        <Link
          href={`/watch/${movie.slug}`}
          aria-label={`Xem ngay ${movie.title}`}
          className="starlight-btn pointer-events-none flex h-11 w-11 items-center justify-center rounded-full transition group-focus-within:pointer-events-auto group-hover:pointer-events-auto hover:scale-105"
        >
          <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
        </Link>
        {onPreview && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPreview(movie);
            }}
            aria-label={`Xem nhanh ${movie.title}`}
            className="pointer-events-none flex h-10 w-10 items-center justify-center rounded-full border border-sky-200/30 bg-[#040a1a]/85 text-sky-100 backdrop-blur-md transition group-focus-within:pointer-events-auto group-hover:pointer-events-auto hover:scale-105 hover:border-sky-300/60 hover:bg-sky-950/90"
          >
            <Info className="h-4 w-4" />
          </button>
        )}
      </div>

      <Link href={href} className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-1 text-sm font-semibold text-slate-100 transition group-hover:text-sky-200">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{movie.releaseYear}</span>
          <span className="text-sky-200/75">
            {typeof progressSeconds === 'number'
              ? `${formatDuration(progressSeconds)} / ${formatDuration(total)}`
              : formatDuration(movie.durationSeconds)}
          </span>
        </div>
        {movie.genres.length > 0 && (
          <div className="mt-0.5 flex flex-wrap gap-1">
            {movie.genres.slice(0, 2).map((g) => (
              <span
                key={g.id}
                className="rounded-full border border-sky-200/12 bg-sky-300/8 px-2 py-0.5 text-[10px] text-sky-100/85"
              >
                {g.name}
              </span>
            ))}
          </div>
        )}
      </Link>
    </div>
  );
}
