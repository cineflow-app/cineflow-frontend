import type { Metadata } from 'next';
import { getMovieDetailServer } from '@/lib/server-api';
import { MovieDetailClient } from '@/components/movie/MovieDetailClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getMovieDetailServer(slug);
  if (!data?.movie) {
    return {
      title: 'Chi tiết phim — CineFlow',
    };
  }

  const { movie } = data;
  const description = movie.description.slice(0, 160);
  const imageUrl = movie.backdropUrl.startsWith('http')
    ? movie.backdropUrl
    : movie.posterUrl.startsWith('http')
      ? movie.posterUrl
      : undefined;

  return {
    title: `${movie.title} (${movie.releaseYear}) — CineFlow`,
    description,
    openGraph: {
      title: `${movie.title} (${movie.releaseYear}) — Xem trên CineFlow`,
      description,
      type: 'video.movie',
      ...(imageUrl ? { images: [{ url: imageUrl, alt: movie.title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${movie.title} (${movie.releaseYear}) — CineFlow`,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default async function MovieDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getMovieDetailServer(slug);

  return (
    <MovieDetailClient
      slug={slug}
      initialMovie={data?.movie ?? null}
      initialEpisodes={data?.episodes ?? []}
    />
  );
}
