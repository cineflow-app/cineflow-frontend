'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, FolderHeart, Globe2, Lock, Share2, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { MovieCard } from '@/components/movie/MovieCard';
import { MovieGridSkeleton } from '@/components/ui/Skeletons';
import type { PlaylistDetail } from '@/types';

export default function PlaylistDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
    void apiFetch<{ playlist: PlaylistDetail }>(`/api/playlists/${slug}`)
      .then((d) => setPlaylist(d.playlist))
      .catch((err) => {
        setPlaylist(null);
        setErrorMsg(err instanceof Error ? err.message : 'Không thể tải bộ sưu tập.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Đã sao chép liên kết bộ sưu tập!');
    } catch {
      toast('Không thể sao chép liên kết.', 'error');
    }
  };

  const removeMovie = async (movieId: string) => {
    if (!playlist) return;
    try {
      await apiFetch(`/api/playlists/${playlist.id}/movies/${movieId}`, { method: 'DELETE' });
      setPlaylist((prev) =>
        prev ? { ...prev, movies: prev.movies.filter((m) => m.id !== movieId) } : null,
      );
      toast('Đã gỡ phim khỏi bộ sưu tập.', 'info');
    } catch {
      toast('Không thể gỡ phim khỏi bộ sưu tập.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-shimmer h-36 rounded-3xl" />
        <MovieGridSkeleton count={4} />
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="glass-panel rounded-2xl py-20 text-center">
        <p className="text-slate-300">{errorMsg || 'Không tìm thấy bộ sưu tập này.'}</p>
        <Link href="/playlists" className="mt-4 inline-block text-sky-300 hover:underline">
          ← Quay lại danh sách Bộ sưu tập
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Link
        href="/playlists"
        className="inline-flex items-center gap-2 text-sm text-sky-200/80 hover:text-sky-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại Bộ sưu tập
      </Link>

      <section className="glass-panel flex flex-wrap items-center justify-between gap-6 rounded-3xl p-6 sm:p-8">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-sky-300/10 px-3 py-1 text-sky-200">
              {playlist.isPublic ? <Globe2 className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {playlist.isPublic ? 'Công khai' : 'Riêng tư'}
            </span>
            <span className="text-slate-400">
              Tạo bởi <strong className="text-slate-200">{playlist.owner.name}</strong> •{' '}
              {playlist.movies.length} phim
            </span>
          </div>
          <h1 className="starlight-text flex items-center gap-2.5 text-2xl font-extrabold sm:text-3xl">
            <FolderHeart className="h-7 w-7 text-sky-300" />
            {playlist.title}
          </h1>
          {playlist.description && (
            <p className="max-w-2xl text-sm text-slate-300">{playlist.description}</p>
          )}
        </div>

        {playlist.isPublic && (
          <button
            type="button"
            onClick={() => void handleShare()}
            className="starlight-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <Share2 className="h-4 w-4" />
            Chia sẻ bộ sưu tập
          </button>
        )}
      </section>

      {playlist.movies.length === 0 ? (
        <div className="glass-panel rounded-2xl py-16 text-center text-sm text-slate-400">
          Bộ sưu tập này chưa có phim nào. Hãy duyệt{' '}
          <Link href="/" className="text-sky-300 hover:underline">
            Trang chủ
          </Link>{' '}
          và bấm &ldquo;Bộ sưu tập&rdquo; ở bất kỳ bộ phim nào để thêm vào!
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {playlist.movies.map((m) => (
            <div key={m.id} className="relative">
              <MovieCard movie={m} />
              {playlist.isOwner && (
                <button
                  type="button"
                  onClick={() => void removeMovie(m.id)}
                  aria-label="Gỡ khỏi bộ sưu tập"
                  title="Gỡ khỏi bộ sưu tập"
                  className="absolute top-2.5 left-2.5 z-10 rounded-full border border-sky-200/15 bg-[#040a1a]/80 p-1.5 text-slate-200 backdrop-blur-md transition hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
