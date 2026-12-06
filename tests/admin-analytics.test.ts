import { describe, expect, it } from 'vitest';
import { computeCatalogAnalytics } from '@/lib/admin-analytics';
import type { Genre, Movie } from '@/types';

const GENRES: Genre[] = [
  { id: 'g1', name: 'Viễn tưởng', slug: 'vien-tuong' },
  { id: 'g2', name: 'Hoạt hình', slug: 'hoat-hinh' },
  { id: 'g3', name: 'Kinh điển', slug: 'kinh-dien' },
];

const MOCK_MOVIES: Movie[] = [
  {
    id: 'm1',
    title: 'Sintel',
    slug: 'sintel',
    description: 'Animation',
    releaseYear: 2010,
    durationSeconds: 3600,
    posterUrl: '/p1.jpg',
    backdropUrl: '/b1.jpg',
    streamUrl: 'https://cdn.example.com/sintel/master.m3u8',
    trailerUrl: null,
    rating: 9.1,
    featured: true,
    isPublished: true,
    genres: [GENRES[1]],
  },
  {
    id: 'm2',
    title: 'Tears of Steel',
    slug: 'tears-of-steel',
    description: 'Sci-Fi',
    releaseYear: 2012,
    durationSeconds: 1800,
    posterUrl: '/p2.jpg',
    backdropUrl: '/b2.jpg',
    streamUrl: 'https://cdn.example.com/tos/master.m3u8',
    trailerUrl: null,
    rating: 8.4,
    featured: false,
    isPublished: true,
    genres: [GENRES[0]],
  },
  {
    id: 'm3',
    title: 'Metropolis',
    slug: 'metropolis',
    description: 'Classic',
    releaseYear: 1927,
    durationSeconds: 5400,
    posterUrl: '/p3.jpg',
    backdropUrl: '/b3.jpg',
    streamUrl: 'https://archive.org/download/metropolis/metropolis.mp4',
    trailerUrl: null,
    rating: 7.5,
    featured: false,
    isPublished: true,
    genres: [GENRES[0], GENRES[2]],
  },
];

describe('computeCatalogAnalytics', () => {
  it('handles empty movie arrays safely', () => {
    const res = computeCatalogAnalytics([], GENRES);
    expect(res.totalMovies).toBe(0);
    expect(res.averageRating).toBe(0);
    expect(res.topGenres).toEqual([]);
  });

  it('computes accurate KPIs, genre counts, rating buckets, and era breakdown', () => {
    const res = computeCatalogAnalytics(MOCK_MOVIES, GENRES);
    expect(res.totalMovies).toBe(3);
    expect(res.featuredCount).toBe(1);
    expect(res.highRatedCount).toBe(2);
    expect(res.averageRating).toBe(8.3);
    expect(res.totalHours).toBe(3);
    expect(res.hlsCount).toBe(2);
    expect(res.mp4Count).toBe(1);
    expect(res.hlsPercentage).toBe(67);
    expect(res.topGenres[0]).toMatchObject({ name: 'Viễn tưởng', count: 2 });
    expect(res.ratingBuckets.find((b) => b.label === '9.0+')?.count).toBe(1);
    expect(res.eraBuckets.find((e) => e.label === 'Hiện đại')?.count).toBe(2);
    expect(res.eraBuckets.find((e) => e.label === 'Kinh điển')?.count).toBe(1);
  });
});
