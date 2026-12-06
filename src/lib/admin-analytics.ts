import type { Genre, Movie } from '@/types';

export interface GenreMetric {
  id: string;
  name: string;
  count: number;
  percentage: number;
}

export interface RatingBucket {
  label: string;
  count: number;
  percentage: number;
}

export interface EraBucket {
  label: string;
  range: string;
  count: number;
  percentage: number;
}

export interface CatalogAnalytics {
  totalMovies: number;
  featuredCount: number;
  highRatedCount: number;
  averageRating: number;
  totalHours: number;
  hlsCount: number;
  mp4Count: number;
  hlsPercentage: number;
  topGenres: GenreMetric[];
  ratingBuckets: RatingBucket[];
  eraBuckets: EraBucket[];
}

export function computeCatalogAnalytics(movies: Movie[], genres: Genre[]): CatalogAnalytics {
  const totalMovies = movies.length;
  if (totalMovies === 0) {
    return {
      totalMovies: 0,
      featuredCount: 0,
      highRatedCount: 0,
      averageRating: 0,
      totalHours: 0,
      hlsCount: 0,
      mp4Count: 0,
      hlsPercentage: 0,
      topGenres: [],
      ratingBuckets: [
        { label: '9.0+', count: 0, percentage: 0 },
        { label: '8.0–8.9', count: 0, percentage: 0 },
        { label: '7.0–7.9', count: 0, percentage: 0 },
        { label: '< 7.0', count: 0, percentage: 0 },
      ],
      eraBuckets: [
        { label: 'Kinh điển', range: 'Trước 1970', count: 0, percentage: 0 },
        { label: 'Cổ điển', range: '1970–1999', count: 0, percentage: 0 },
        { label: 'Hiện đại', range: '2000+', count: 0, percentage: 0 },
      ],
    };
  }

  let featuredCount = 0;
  let highRatedCount = 0;
  let ratingSum = 0;
  let totalSeconds = 0;
  let hlsCount = 0;

  let r9 = 0;
  let r8 = 0;
  let r7 = 0;
  let rLow = 0;

  let eraClassic = 0;
  let eraRetro = 0;
  let eraModern = 0;

  const genreCounts = new Map<string, { id: string; name: string; count: number }>();
  for (const g of genres) {
    genreCounts.set(g.id, { id: g.id, name: g.name, count: 0 });
  }

  for (const m of movies) {
    if (m.featured) featuredCount += 1;
    if (m.rating >= 8) highRatedCount += 1;
    ratingSum += m.rating;
    totalSeconds += Math.max(0, m.durationSeconds || 0);
    if (m.streamUrl.includes('.m3u8')) hlsCount += 1;

    if (m.rating >= 9) r9 += 1;
    else if (m.rating >= 8) r8 += 1;
    else if (m.rating >= 7) r7 += 1;
    else rLow += 1;

    if (m.releaseYear < 1970) eraClassic += 1;
    else if (m.releaseYear < 2000) eraRetro += 1;
    else eraModern += 1;

    for (const g of m.genres) {
      const existing = genreCounts.get(g.id);
      if (existing) {
        existing.count += 1;
      } else {
        genreCounts.set(g.id, { id: g.id, name: g.name, count: 1 });
      }
    }
  }

  const mp4Count = totalMovies - hlsCount;
  const pct = (n: number) => Math.round((n / totalMovies) * 100);

  const topGenres = Array.from(genreCounts.values())
    .filter((g) => g.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((g) => ({
      ...g,
      percentage: pct(g.count),
    }));

  return {
    totalMovies,
    featuredCount,
    highRatedCount,
    averageRating: Number((ratingSum / totalMovies).toFixed(1)),
    totalHours: Number((totalSeconds / 3600).toFixed(1)),
    hlsCount,
    mp4Count,
    hlsPercentage: pct(hlsCount),
    topGenres,
    ratingBuckets: [
      { label: '9.0+', count: r9, percentage: pct(r9) },
      { label: '8.0–8.9', count: r8, percentage: pct(r8) },
      { label: '7.0–7.9', count: r7, percentage: pct(r7) },
      { label: '< 7.0', count: rLow, percentage: pct(rLow) },
    ],
    eraBuckets: [
      { label: 'Kinh điển', range: 'Trước 1970', count: eraClassic, percentage: pct(eraClassic) },
      { label: 'Cổ điển', range: '1970–1999', count: eraRetro, percentage: pct(eraRetro) },
      { label: 'Hiện đại', range: '2000+', count: eraModern, percentage: pct(eraModern) },
    ],
  };
}
