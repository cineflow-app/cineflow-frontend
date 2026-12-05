'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { MovieCard } from '@/components/MovieCard';
import type { WatchlistItem } from '@/types';

export default function WatchlistPage() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setLoading(true);
      void apiFetch<{ watchlist: WatchlistItem[] }>('/api/watchlist')
        .then((d) => setItems(d.watchlist))
        .finally(() => setLoading(false));
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  const remove = async (movieId: string) => {
    await apiFetch(`/api/watchlist/${movieId}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((i) => i.movieId !== movieId));
  };

  if (!authLoading && !user) {
    return (
      <div className="glass-panel rounded-2xl py-16 text-center">
        <p className="text-slate-300">Vui lòng đăng nhập để xem danh sách yêu thích.</p>
        <Link
          href="/login"
          className="starlight-btn mt-4 inline-block rounded-full px-6 py-2.5 text-sm font-semibold"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
        <Bookmark className="h-6 w-6 text-sky-300" />
        Danh sách yêu thích
      </h1>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] animate-pulse rounded-2xl border border-sky-200/10 bg-[#0a1733]/60"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-2xl py-16 text-center text-slate-400">
          Chưa có phim nào trong danh sách yêu thích.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item) => (
            <div key={item.id} className="relative">
              <MovieCard movie={item.movie} />
              <button
                onClick={() => remove(item.movieId)}
                title="Bỏ yêu thích"
                className="absolute top-2.5 left-2.5 z-10 rounded-full border border-sky-200/15 bg-[#040a1a]/80 p-1.5 text-slate-200 backdrop-blur-md transition hover:bg-rose-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
