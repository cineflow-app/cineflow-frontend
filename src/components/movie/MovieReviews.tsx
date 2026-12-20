'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, EyeOff, Loader2, MessageSquare, Send, Star, Trash2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import type { ReviewItem } from '@/types';

interface MovieReviewsProps {
  movieId: string;
}

type ReviewSort = 'newest' | 'highest' | 'lowest';

interface ReviewsResponse {
  reviews: ReviewItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  averageRating: number | null;
  myReview?: ReviewItem | null;
}

const PAGE_LIMIT = 6;

export function MovieReviews({ movieId }: MovieReviewsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [sort, setSort] = useState<ReviewSort>('newest');
  const [averageRating, setAverageRating] = useState<number | null>(null);
  const [myReview, setMyReview] = useState<ReviewItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [rating, setRating] = useState(9);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = async (targetPage = 1, append = false, targetSort: ReviewSort = sort) => {
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(PAGE_LIMIT),
        sort: targetSort,
      });
      const d = await apiFetch<ReviewsResponse>(`/api/reviews/${movieId}?${params.toString()}`);

      setReviews((prev) => (append ? [...prev, ...d.reviews] : d.reviews));
      setTotal(d.total);
      setPage(d.page);
      setHasMore(Boolean(d.hasMore));
      setAverageRating(d.averageRating);

      if (!append) {
        const own = d.myReview ?? (user ? d.reviews.find((r) => r.userId === user.id) ?? null : null);
        setMyReview(own);
        if (own) {
          setRating(own.rating);
          setComment(own.comment);
        }
      }
    } catch {
      // Ignore non-critical error
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    void loadReviews(1, false, sort);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, user?.id, sort]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    void loadReviews(page + 1, true, sort);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/reviews/${movieId}`, {
        method: 'PUT',
        body: JSON.stringify({ rating, comment }),
      });
      toast('Đã gửi đánh giá của bạn!');
      await loadReviews(1, false, sort);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể gửi đánh giá.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOwn = async () => {
    await apiFetch(`/api/reviews/${movieId}`, { method: 'DELETE' });
    setComment('');
    setMyReview(null);
    toast('Đã xóa đánh giá của bạn.', 'info');
    await loadReviews(1, false, sort);
  };

  const handleAdminHide = async (reviewId: string) => {
    await apiFetch(`/api/reviews/admin/${reviewId}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ isHidden: true, moderationNote: 'Ẩn nhanh từ trang chi tiết phim' }),
    });
    toast('Đã ẩn bình luận vi phạm.', 'info');
    await loadReviews(1, false, sort);
  };

  const handleAdminDelete = async (reviewId: string) => {
    await apiFetch(`/api/reviews/admin/${reviewId}`, { method: 'DELETE' });
    toast('Đã xóa bình luận.', 'info');
    await loadReviews(1, false, sort);
  };

  return (
    <section className="glass-panel space-y-6 rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <MessageSquare className="h-5 w-5 text-sky-300" />
            Đánh giá & Bình luận ({total})
          </h2>
          {averageRating !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/12 px-3.5 py-1 text-sm font-bold text-sky-200">
              <Star className="h-4 w-4 fill-sky-300 text-sky-300" />
              {averageRating.toFixed(1)} / 10
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/75 p-1 text-xs">
          {(
            [
              { id: 'newest', label: 'Mới nhất' },
              { id: 'highest', label: 'Điểm cao' },
              { id: 'lowest', label: 'Điểm thấp' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSort(opt.id)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                sort === opt.id
                  ? 'bg-sky-300/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Review Form */}
      {user ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-sky-200/12 bg-[#040a1a]/65 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-200">
              {myReview ? 'Cập nhật đánh giá của bạn' : 'Chấm điểm bộ phim này'}
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setRating(val)}
                  aria-label={`Chấm ${val} sao`}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold transition ${
                    val <= rating
                      ? 'bg-sky-300/25 text-sky-200 ring-1 ring-sky-300/40'
                      : 'bg-slate-900/70 text-slate-500 hover:text-slate-200'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          <textarea
            required
            minLength={3}
            maxLength={1000}
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ cảm nhận của bạn về bộ phim này..."
            className="w-full rounded-xl border border-sky-200/15 bg-[#050d21]/90 px-4 py-3 text-sm text-white placeholder-slate-400 outline-none focus:border-sky-300/60"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            {myReview ? (
              <button
                type="button"
                onClick={handleDeleteOwn}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/25 px-3.5 py-1.5 text-xs text-rose-300 transition hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa đánh giá của tôi
              </button>
            ) : (
              <span className="text-xs text-slate-400">Điểm đang chọn: {rating}/10 ★</span>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="starlight-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {myReview ? 'Cập nhật' : 'Gửi đánh giá'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/12 bg-[#040a1a]/65 px-5 py-4 text-sm text-slate-300">
          <span>Đăng nhập để chấm điểm và chia sẻ bình luận với cộng đồng CineFlow.</span>
          <Link href="/login" className="starlight-btn rounded-full px-4 py-1.5 text-xs font-bold">
            Đăng nhập ngay
          </Link>
        </div>
      )}

      {/* Reviews List */}
      {loading ? (
        <div className="h-24 animate-pulse rounded-2xl bg-[#0a1733]/50" />
      ) : reviews.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">
          Chưa có đánh giá nào. Hãy là người đầu tiên nhận xét về bộ phim này!
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-sky-200/10 bg-[#040a1a]/60 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-sky-300/30 bg-sky-300/15 text-xs font-bold text-sky-200">
                    {r.user.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{r.user.name}</span>
                      {r.user.role === 'ADMIN' && (
                        <span className="rounded-full bg-sky-300/20 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                          ADMIN
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-sky-300/12 px-2.5 py-0.5 text-xs font-bold text-sky-200">
                    <Star className="h-3 w-3 fill-sky-300 text-sky-300" />
                    {r.rating}/10
                  </span>
                  {user?.role === 'ADMIN' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAdminHide(r.id)}
                        title="Ẩn bình luận"
                        className="rounded-lg p-1 text-slate-500 transition hover:text-amber-300"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdminDelete(r.id)}
                        title="Xóa bình luận"
                        className="rounded-lg p-1 text-slate-500 transition hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">{r.comment}</p>
            </div>
          ))}

          {hasMore && (
            <div className="pt-2 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-[#040a1a]/75 px-5 py-2 text-xs font-semibold text-sky-200 transition hover:border-sky-300/50 hover:bg-sky-300/10 disabled:opacity-50"
              >
                {loadingMore ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                Xem thêm bình luận ({total - reviews.length} còn lại)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
