'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { AdminReviewItem } from '@/types';

type ModerationFilter = 'all' | 'visible' | 'hidden';

interface AdminReviewsResponse {
  reviews: AdminReviewItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: {
    totalAll: number;
    visibleCount: number;
    hiddenCount: number;
  };
}

export function AdminReviewsModeration() {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [stats, setStats] = useState({ totalAll: 0, visibleCount: 0, hiddenCount: 0 });
  const [status, setStatus] = useState<ModerationFilter>('all');
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminReviewItem | null>(null);

  const loadReviews = async (
    targetPage = page,
    targetStatus: ModerationFilter = status,
    targetQuery = appliedQuery,
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: '12',
        status: targetStatus,
      });
      if (targetQuery.trim()) params.set('q', targetQuery.trim());

      const d = await apiFetch<AdminReviewsResponse>(`/api/reviews/admin/list?${params.toString()}`);
      setReviews(d.reviews);
      setStats(d.stats);
      setPage(d.page);
      setTotalPages(d.totalPages);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Không thể tải danh sách bình luận.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReviews(1, status, appliedQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, appliedQuery]);

  const handleToggleVisibility = async (item: AdminReviewItem) => {
    setBusyId(item.id);
    try {
      const nextHidden = !item.isHidden;
      await apiFetch(`/api/reviews/admin/${item.id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({
          isHidden: nextHidden,
          moderationNote: nextHidden ? 'Đã ẩn bởi Quản trị viên' : undefined,
        }),
      });
      toast(nextHidden ? 'Đã ẩn bình luận khỏi công khai.' : 'Đã khôi phục hiển thị bình luận.');
      await loadReviews(page, status, appliedQuery);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Thao tác kiểm duyệt thất bại.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    try {
      await apiFetch(`/api/reviews/admin/${pendingDelete.id}`, { method: 'DELETE' });
      toast('Đã xóa vĩnh viễn bình luận.', 'info');
      setPendingDelete(null);
      await loadReviews(page, status, appliedQuery);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể xóa bình luận.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Tổng bình luận</p>
          <p className="mt-1 text-2xl font-bold text-white">{stats.totalAll}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Đang hiển thị công khai</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300">{stats.visibleCount}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Đã ẩn kiểm duyệt</p>
          <p className="mt-1 text-2xl font-bold text-amber-300">{stats.hiddenCount}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-panel space-y-4 rounded-2xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Tất cả (${stats.totalAll})` },
                { id: 'visible', label: `Hiển thị (${stats.visibleCount})` },
                { id: 'hidden', label: `Đã ẩn (${stats.hiddenCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatus(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  status === tab.id
                    ? 'starlight-btn'
                    : 'border border-sky-200/15 bg-[#040a1a]/75 text-slate-300 hover:border-sky-300/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedQuery(query);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-sky-300/70" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm nội dung, phim, user..."
                className="rounded-xl border border-sky-200/15 bg-[#040b1d]/80 py-2 pr-3 pl-9 text-xs text-white outline-none focus:border-sky-300/60"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border border-sky-300/30 bg-sky-300/12 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-300/20"
            >
              Lọc
            </button>
          </form>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-sky-300" />
            Đang tải danh sách bình luận...
          </div>
        ) : reviews.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            <MessageSquare className="mx-auto mb-2 h-7 w-7 text-slate-500" />
            Không có bình luận nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition ${
                  item.isHidden
                    ? 'border-amber-400/30 bg-amber-950/20'
                    : 'border-sky-200/12 bg-[#040a1a]/70'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">{item.user.name}</span>
                      <span className="text-xs text-slate-400">({item.user.email})</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-300/15 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                        <Star className="h-3 w-3 fill-sky-300 text-sky-300" />
                        {item.rating}/10
                      </span>
                      {item.isHidden && (
                        <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                          ĐÃ ẨN
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      Phim:{' '}
                      <Link
                        href={`/movies/${item.movie.slug}`}
                        className="font-medium text-sky-300 hover:underline"
                      >
                        {item.movie.title}
                      </Link>{' '}
                      • {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleToggleVisibility(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-300/45 hover:text-amber-200 disabled:opacity-50"
                    >
                      {item.isHidden ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Hiện lại
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Ẩn
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => setPendingDelete(item)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-400/20 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-950/50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-200">{item.comment}</p>
                {item.moderationNote && (
                  <p className="mt-2 text-xs text-amber-300/90">Ghi chú: {item.moderationNote}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-sky-200/10 pt-4 text-xs text-slate-300">
            <span>
              Trang {page} / {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => void loadReviews(page - 1, status, appliedQuery)}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-200/15 px-3 py-1.5 hover:border-sky-300/45 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => void loadReviews(page + 1, status, appliedQuery)}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-200/15 px-3 py-1.5 hover:border-sky-300/45 disabled:opacity-40"
              >
                Sau
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xóa vĩnh viễn bình luận?"
        description={`Bạn có chắc muốn xóa bình luận của "${pendingDelete?.user.name || ''}" trên phim "${pendingDelete?.movie.title || ''}" không?`}
        confirmLabel="Xóa vĩnh viễn"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
