'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { MovieCard } from '@/components/movie/MovieCard';
import { MovieGridSkeleton } from '@/components/ui/Skeletons';
import type { WatchHistoryItem } from '@/types';

export default function HistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const d = await apiFetch<{ history: WatchHistoryItem[] }>('/api/history');
      setItems(d.history);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      void loadHistory();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  const removeOne = async (movieId: string) => {
    try {
      await apiFetch(`/api/history/${movieId}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((i) => i.movieId !== movieId));
      toast('Đã xóa phim khỏi lịch sử xem.', 'info');
    } catch {
      toast('Không thể xóa phim khỏi lịch sử xem.', 'error');
    }
  };

  const clearAll = async () => {
    try {
      await apiFetch('/api/history', { method: 'DELETE' });
      setItems([]);
      setConfirmClearOpen(false);
      toast('Đã xóa toàn bộ lịch sử xem.', 'info');
    } catch {
      toast('Không thể xóa toàn bộ lịch sử xem.', 'error');
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="glass-panel rounded-2xl py-16 text-center">
        <p className="text-slate-300">Vui lòng đăng nhập để xem lịch sử xem phim của bạn.</p>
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
          <Clock className="h-6 w-6 text-sky-300" />
          Lịch sử xem phim
        </h1>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-slate-900/70 px-4 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-400/40 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa toàn bộ lịch sử
          </button>
        )}
      </div>

      {loading ? (
        <MovieGridSkeleton count={4} />
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-2xl py-16 text-center text-slate-400">
          Bạn chưa xem bộ phim nào. Hãy bắt đầu xem ngay từ{' '}
          <Link href="/" className="text-sky-300 hover:underline">
            Trang chủ
          </Link>
          .
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item) => (
            <div key={item.id} className="relative">
              <MovieCard
                movie={item.movie}
                progressSeconds={item.progressSeconds}
                durationSeconds={item.durationSeconds}
                directWatch
              />
              <button
                type="button"
                onClick={() => void removeOne(item.movieId)}
                aria-label="Xóa khỏi lịch sử"
                title="Xóa khỏi lịch sử"
                className="absolute top-2.5 left-2.5 z-10 rounded-full border border-sky-200/15 bg-[#040a1a]/80 p-1.5 text-slate-200 backdrop-blur-md transition hover:bg-rose-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={confirmClearOpen}
        title="Xóa toàn bộ lịch sử xem?"
        description="Hành động này sẽ xóa toàn bộ tiến độ xem phim của bạn và không thể hoàn tác."
        confirmLabel="Xóa tất cả"
        onConfirm={clearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
