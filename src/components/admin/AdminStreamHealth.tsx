'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import type { Movie, StreamHealthCheckItem } from '@/types';

interface AdminStreamHealthProps {
  movies: Movie[];
}

export function AdminStreamHealth({ movies }: AdminStreamHealthProps) {
  const { toast } = useToast();
  const [results, setResults] = useState<StreamHealthCheckItem[]>([]);
  const [summary, setSummary] = useState<{
    checked: number;
    healthy: number;
    degraded: number;
    broken: number;
  } | null>(null);
  const [checkingBatch, setCheckingBatch] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [batchLimit, setBatchLimit] = useState(12);

  const handleBatchCheck = async () => {
    setCheckingBatch(true);
    try {
      const data = await apiFetch<{
        results: StreamHealthCheckItem[];
        summary: { checked: number; healthy: number; degraded: number; broken: number };
      }>('/api/movies/admin/check-streams', {
        method: 'POST',
        body: JSON.stringify({ limit: batchLimit }),
      });
      setResults(data.results);
      setSummary(data.summary);
      toast(
        `Đã quét ${data.summary.checked} luồng phát: ${data.summary.healthy} khỏe, ${data.summary.broken} lỗi.`,
      );
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Không thể kiểm tra sức khỏe luồng phát.',
        'error',
      );
    } finally {
      setCheckingBatch(false);
    }
  };

  const handleSingleCheck = async (movieId: string) => {
    setCheckingId(movieId);
    try {
      const data = await apiFetch<{ result: StreamHealthCheckItem }>(
        `/api/movies/${movieId}/check-stream`,
        { method: 'POST' },
      );
      setResults((prev) => {
        const exists = prev.some((r) => r.movieId === movieId);
        const next = exists
          ? prev.map((r) => (r.movieId === movieId ? data.result : r))
          : [data.result, ...prev];
        setSummary({
          checked: next.length,
          healthy: next.filter((r) => r.status === 'healthy').length,
          degraded: next.filter((r) => r.status === 'degraded').length,
          broken: next.filter((r) => r.status === 'broken' || r.status === 'blocked').length,
        });
        return next;
      });
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Kiểm tra luồng phát thất bại.', 'error');
    } finally {
      setCheckingId(null);
    }
  };

  const renderBadge = (status: StreamHealthCheckItem['status']) => {
    if (status === 'healthy') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Khỏe mạnh
        </span>
      );
    }
    if (status === 'degraded') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          Phản hồi chậm
        </span>
      );
    }
    if (status === 'blocked') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
          <ShieldAlert className="h-3.5 w-3.5" />
          Bị chặn SSRF
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
        <XCircle className="h-3.5 w-3.5" />
        Lỗi / Chết link
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel space-y-4 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <Activity className="h-5 w-5 text-sky-300" />
              Kiểm tra Sức khỏe Luồng phát (Stream Health Checker)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Quét nhanh tình trạng HTTP / YouTube oEmbed / HLS của các phim nổi bật (có bảo vệ chống SSRF chuẩn OWASP).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Số lượng phim kiểm tra"
              value={batchLimit}
              onChange={(e) => setBatchLimit(Number(e.target.value))}
              className="rounded-xl border border-sky-200/15 bg-[#040b1d]/80 px-3 py-2 text-xs text-white outline-none focus:border-sky-300/60"
            >
              <option value={6}>6 phim nổi bật</option>
              <option value={12}>12 phim nổi bật</option>
              <option value={15}>15 phim nổi bật</option>
            </select>
            <button
              type="button"
              disabled={checkingBatch}
              onClick={handleBatchCheck}
              className="starlight-btn inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold disabled:opacity-60"
            >
              {checkingBatch ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang quét luồng phát...
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4" />
                  Quét ngay ({batchLimit} phim)
                </>
              )}
            </button>
          </div>
        </div>

        {summary && (
          <div className="grid gap-3 pt-2 sm:grid-cols-4">
            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-3">
              <p className="text-[11px] text-slate-400">Đã kiểm tra</p>
              <p className="text-xl font-bold text-white">{summary.checked}</p>
            </div>
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/20 p-3">
              <p className="text-[11px] text-emerald-300/80">Khỏe mạnh</p>
              <p className="text-xl font-bold text-emerald-300">{summary.healthy}</p>
            </div>
            <div className="rounded-xl border border-amber-400/20 bg-amber-950/20 p-3">
              <p className="text-[11px] text-amber-300/80">Phản hồi chậm</p>
              <p className="text-xl font-bold text-amber-300">{summary.degraded}</p>
            </div>
            <div className="rounded-xl border border-rose-400/20 bg-rose-950/20 p-3">
              <p className="text-[11px] text-rose-300/80">Lỗi / Chết link</p>
              <p className="text-xl font-bold text-rose-300">{summary.broken}</p>
            </div>
          </div>
        )}
      </div>

      {results.length > 0 ? (
        <div className="glass-panel rounded-2xl p-6">
          <h3 className="mb-4 text-sm font-semibold text-white">Kết quả kiểm tra gần nhất</h3>
          <div className="divide-y divide-sky-200/10">
            {results.map((item) => (
              <div
                key={item.movieId}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/watch/${item.slug}`}
                      className="truncate text-sm font-semibold text-white hover:text-sky-300"
                    >
                      {item.title}
                    </Link>
                    <span className="rounded-md border border-sky-200/15 bg-sky-300/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-200">
                      {item.streamType}
                    </span>
                    {renderBadge(item.status)}
                  </div>
                  <p className="truncate text-xs text-slate-400">
                    {item.httpStatus ? `HTTP ${item.httpStatus} • ` : ''}
                    {item.latencyMs}ms
                    {item.reason ? ` • ${item.reason}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={checkingId === item.movieId}
                  onClick={() => handleSingleCheck(item.movieId)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-200/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-300/45 hover:text-sky-200 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${checkingId === item.movieId ? 'animate-spin' : ''}`}
                  />
                  Quét lại
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl p-6">
          <p className="text-sm text-slate-300">
            Bấm <strong>&ldquo;Quét ngay&rdquo;</strong> để kiểm tra tự động hoặc chọn từng phim bên dưới:
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {movies.slice(0, 8).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-sky-200/12 bg-[#040a1a]/70 px-3.5 py-2.5"
              >
                <span className="truncate text-xs font-medium text-white">{m.title}</span>
                <button
                  type="button"
                  disabled={checkingId === m.id}
                  onClick={() => handleSingleCheck(m.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-300/25 bg-sky-300/10 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-300/20 disabled:opacity-50"
                >
                  {checkingId === m.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Activity className="h-3 w-3" />
                  )}
                  Kiểm tra
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
