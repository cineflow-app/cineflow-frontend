'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Loader2,
  Play,
  RefreshCw,
  Server,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface SystemLogItem {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR' | string;
  source: string;
  message: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

interface ObservabilitySummary {
  runtime: {
    version: string;
    nodeEnv: string;
    platform: string;
    dbLatencyMs: number;
    cacheBackend: string;
    sentryEnabled: boolean;
    cronSecretConfigured: boolean;
    cronSchedule: string;
  };
  stats24h: {
    info: number;
    warn: number;
    error: number;
  };
  lastCron: {
    id: string;
    level: string;
    message: string;
    createdAt: string;
    meta: Record<string, unknown> | null;
  } | null;
  logs: SystemLogItem[];
}

export function AdminObservability() {
  const { toast } = useToast();
  const [summary, setSummary] = useState<ObservabilitySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR'>('ALL');
  const [runningCron, setRunningCron] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const qs = levelFilter === 'ALL' ? '' : `?level=${levelFilter}`;
      const data = await apiFetch<ObservabilitySummary>(`/api/observability/summary${qs}`);
      setSummary(data);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Không thể tải dữ liệu giám sát hệ thống.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  }, [levelFilter, toast]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleRunCronNow = async () => {
    setRunningCron(true);
    try {
      const res = await apiFetch<{
        checked: number;
        healthy: number;
        unhealthy: number;
        durationMs: number;
      }>('/api/cron/stream-health?limit=10');
      toast(
        `Cron quét xong ${res.checked} luồng (${res.healthy} ổn định, ${res.unhealthy} lỗi) trong ${res.durationMs}ms.`,
        res.unhealthy > 0 ? 'info' : 'success',
      );
      await loadSummary();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể chạy Cron kiểm tra luồng.', 'error');
    } finally {
      setRunningCron(false);
    }
  };

  const handleClearLogs = async () => {
    try {
      const res = await apiFetch<{ deletedCount: number }>('/api/observability/logs', {
        method: 'DELETE',
      });
      toast(`Đã dọn sạch ${res.deletedCount} bản ghi nhật ký hệ thống.`, 'info');
      setConfirmClear(false);
      await loadSummary();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể xóa nhật ký.', 'error');
    }
  };

  const levelBadge = (level: string) => {
    if (level === 'ERROR') {
      return 'border-rose-400/40 bg-rose-950/60 text-rose-200';
    }
    if (level === 'WARN') {
      return 'border-amber-400/40 bg-amber-950/60 text-amber-200';
    }
    return 'border-sky-300/35 bg-sky-950/60 text-sky-200';
  };

  return (
    <div className="space-y-6">
      {/* Runtime Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Runtime & Phiên bản</span>
            <Server className="h-4 w-4 text-sky-300" />
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            v{summary?.runtime.version || '2.7.0'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {summary?.runtime.platform || 'vercel-serverless'} • Cache:{' '}
            <span className="text-sky-200">{summary?.runtime.cacheBackend || 'memory'}</span>
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Độ trễ Neon PostgreSQL</span>
            <Database className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-2 text-lg font-bold text-emerald-300">
            {summary ? `${summary.runtime.dbLatencyMs} ms` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Kết nối trực tiếp ổn định</p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Giám sát Sentry</span>
            <ShieldAlert className="h-4 w-4 text-indigo-300" />
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {summary?.runtime.sentryEnabled ? 'Đã kích hoạt' : 'Ghi DB cục bộ'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {summary?.runtime.sentryEnabled
              ? 'Tự đẩy lỗi 5xx lên Sentry Envelope'
              : 'Thêm SENTRY_DSN để đồng bộ Sentry'}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sự kiện 24 giờ qua</span>
            <Cpu className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 flex items-center gap-3 text-sm font-bold">
            <span className="text-sky-200">{summary?.stats24h.info ?? 0} INFO</span>
            <span className="text-amber-300">{summary?.stats24h.warn ?? 0} WARN</span>
            <span className="text-rose-300">{summary?.stats24h.error ?? 0} ERR</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Cron: {summary?.runtime.cronSchedule || '03:00 UTC hàng ngày'}
          </p>
        </div>
      </div>

      {/* Automated Stream Health Cron Card */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Clock className="h-4 w-4 text-sky-300" />
            Cron Quét Sức khỏe Luồng phát Tự động
          </h2>
          {summary?.lastCron ? (
            <p className="flex items-center gap-2 text-xs text-slate-300">
              {summary.lastCron.level === 'WARN' ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              )}
              <span>
                {summary.lastCron.message} •{' '}
                {new Date(summary.lastCron.createdAt).toLocaleString('vi-VN')}
              </span>
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              Chưa có bản ghi quét tự động nào. Bấm nút bên phải để chạy quét thử ngay!
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunCronNow}
            disabled={runningCron}
            className="starlight-btn inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-60"
          >
            {runningCron ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            {runningCron ? 'Đang quét luồng...' : 'Chạy Cron Quét Ngay'}
          </button>

          <button
            type="button"
            onClick={() => void loadSummary()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/20 bg-[#040a1a]/80 px-3.5 py-2 text-xs font-semibold text-sky-100 transition hover:border-sky-300/45"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      {/* System Logs Table */}
      <div className="glass-panel space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'INFO', 'WARN', 'ERROR'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  levelFilter === lvl
                    ? 'starlight-btn'
                    : 'border border-sky-200/15 bg-[#040a1a]/75 text-slate-300 hover:border-sky-300/40'
                }`}
              >
                {lvl === 'ALL' ? 'Tất cả nhật ký' : lvl}
              </button>
            ))}
          </div>

          {summary && summary.logs.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-950/40 px-3.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Dọn nhật ký
            </button>
          )}
        </div>

        {loading && !summary ? (
          <div className="h-32 animate-pulse rounded-xl bg-[#0a1733]/60" />
        ) : !summary || summary.logs.length === 0 ? (
          <div className="rounded-xl border border-sky-200/10 bg-[#040a1a]/60 py-10 text-center text-xs text-slate-400">
            Hệ thống vận hành sạch sẽ — chưa có nhật ký nào ở bộ lọc này.
          </div>
        ) : (
          <div className="divide-y divide-sky-200/10">
            {summary.logs.map((log) => (
              <div key={log.id} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${levelBadge(log.level)}`}
                    >
                      {log.level}
                    </span>
                    <span className="font-mono text-[11px] text-sky-300">{log.source}</span>
                  </div>
                  <p className="text-xs text-slate-200">{log.message}</p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {new Date(log.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Xóa toàn bộ nhật ký hệ thống?"
        description="Thao tác này sẽ xóa toàn bộ các bản ghi trong bảng system_logs để làm gọn cơ sở dữ liệu."
        confirmLabel="Xóa nhật ký"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => void handleClearLogs()}
      />
    </div>
  );
}
