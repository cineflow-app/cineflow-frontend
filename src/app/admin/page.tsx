'use client';

import { useEffect, useState } from 'react';
import { Download, Layers, Loader2, Plus, Search, Shield, Trash2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SmartImage } from '@/components/ui/SmartImage';
import type { ArchiveMovieItem, Movie } from '@/types';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Movie | null>(null);

  // Quick Archive Import state
  const [archiveQuery, setArchiveQuery] = useState('');
  const [archiveResults, setArchiveResults] = useState<ArchiveMovieItem[]>([]);
  const [archiveSearching, setArchiveSearching] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [bulkCategory, setBulkCategory] = useState('classic');
  const [bulkCount, setBulkCount] = useState(20);
  const [bulkSyncing, setBulkSyncing] = useState(false);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    releaseYear: 2024,
    durationSeconds: 600,
    posterUrl: '',
    backdropUrl: '',
    streamUrl: '',
    rating: 8.0,
    featured: false,
  });

  const loadMovies = async () => {
    const d = await apiFetch<{ movies: Movie[] }>('/api/movies?limit=100');
    setMovies(d.movies);
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      void loadMovies();
    }
  }, [user]);

  const handleArchiveSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setArchiveSearching(true);
    setError(null);
    try {
      const params = new URLSearchParams({ category: 'all', limit: '8' });
      if (archiveQuery.trim()) params.set('q', archiveQuery.trim());
      const d = await apiFetch<{ movies: ArchiveMovieItem[] }>(
        `/api/catalog/archive?${params.toString()}`,
      );
      setArchiveResults(d.movies);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tìm phim trên Internet Archive.');
    } finally {
      setArchiveSearching(false);
    }
  };

  const handleBulkSync = async () => {
    setBulkSyncing(true);
    setMessage(null);
    setError(null);
    try {
      const res = await apiFetch<{ synced: number; skipped: number; totalInDb: number }>(
        '/api/catalog/archive/bulk-sync',
        {
          method: 'POST',
          body: JSON.stringify({ category: bulkCategory, count: bulkCount }),
        },
      );
      setMessage(
        `Đồng bộ xong! Đã thêm ${res.synced} phim mới (bỏ qua ${res.skipped} phim trùng/không hợp lệ). Tổng kho DB hiện có ${res.totalInDb} phim.`,
      );
      await loadMovies();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Đồng bộ hàng loạt thất bại.');
    } finally {
      setBulkSyncing(false);
    }
  };

  const handleImportArchive = async (identifier: string) => {
    setImportingId(identifier);
    setMessage(null);
    setError(null);
    try {
      const res = await apiFetch<{ movie: Movie }>('/api/catalog/archive/import', {
        method: 'POST',
        body: JSON.stringify({ identifier, featured: false }),
      });
      setMessage(`Đã nhập phim "${res.movie.title}" vào kho CineFlow!`);
      await loadMovies();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể nhập phim từ Internet Archive.');
    } finally {
      setImportingId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      await apiFetch('/api/movies', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMessage('Đã thêm phim mới thành công!');
      setForm({
        title: '',
        slug: '',
        description: '',
        releaseYear: 2024,
        durationSeconds: 600,
        posterUrl: '',
        backdropUrl: '',
        streamUrl: '',
        rating: 8.0,
        featured: false,
      });
      await loadMovies();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể thêm phim.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    await apiFetch(`/api/movies/${pendingDelete.id}`, { method: 'DELETE' });
    setMovies((prev) => prev.filter((m) => m.id !== pendingDelete.id));
    toast(`Đã xóa phim "${pendingDelete.title}".`, 'info');
    setPendingDelete(null);
  };

  if (authLoading) {
    return <div className="h-40 animate-pulse rounded-2xl border border-sky-200/10 bg-[#0a1733]/60" />;
  }

  if (user?.role !== 'ADMIN') {
    return (
      <div className="glass-panel rounded-2xl py-16 text-center text-slate-400">
        Trang này chỉ dành cho tài khoản Quản trị viên (ADMIN).
      </div>
    );
  }

  const inputClass =
    'rounded-xl border border-sky-200/15 bg-[#040b1d]/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60';

  return (
    <div className="space-y-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
        <Shield className="h-6 w-6 text-sky-300" />
        Quản trị Kho phim
      </h1>

      {message && (
        <div className="rounded-xl border border-sky-300/30 bg-sky-950/60 px-4 py-2.5 text-sm text-sky-200">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-950/60 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Bulk Sync 20-40 movies into PostgreSQL in 1 click */}
      <div className="glass-panel space-y-4 rounded-2xl p-6">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Layers className="h-5 w-5 text-sky-300" />
            Đồng bộ hàng loạt phim thật vào PostgreSQL
          </h2>
          <p className="text-xs text-slate-400">
            Tự động lấy hàng loạt phim Public Domain đã lọc an toàn (Safe Search), gán thể loại và lưu thẳng vào Database Neon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Chọn thể loại đồng bộ"
            value={bulkCategory}
            onChange={(e) => setBulkCategory(e.target.value)}
            className={inputClass}
          >
            <option value="classic">Điện ảnh kinh điển</option>
            <option value="action">Hành động & Phiêu lưu</option>
            <option value="scifi">Khoa học Viễn tưởng</option>
            <option value="animation">Hoạt hình</option>
            <option value="comedy">Hài hước</option>
            <option value="horror">Kinh dị cổ điển</option>
            <option value="documentary">Tài liệu</option>
          </select>

          <select
            aria-label="Số lượng phim đồng bộ"
            value={bulkCount}
            onChange={(e) => setBulkCount(Number(e.target.value))}
            className={inputClass}
          >
            <option value={10}>10 phim / lần</option>
            <option value={20}>20 phim / lần</option>
            <option value={30}>30 phim / lần</option>
          </select>

          <button
            type="button"
            disabled={bulkSyncing}
            onClick={handleBulkSync}
            className="starlight-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {bulkSyncing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang đồng bộ phim thật...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Đồng bộ ngay
              </>
            )}
          </button>
        </div>
      </div>

      {/* 1-Click Import from Internet Archive */}
      <div className="glass-panel space-y-4 rounded-2xl p-6">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Nhập nhanh phim Full từ Internet Archive (1 chạm)
          </h2>
          <p className="text-xs text-slate-400">
            Tìm phim Public Domain miễn phí và lưu thẳng vào PostgreSQL của CineFlow (hỗ trợ lưu lịch sử xem & yêu thích).
          </p>
        </div>

        <form onSubmit={handleArchiveSearch} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/75" />
            <input
              type="text"
              value={archiveQuery}
              onChange={(e) => setArchiveQuery(e.target.value)}
              placeholder="Nhập từ khóa phim (vd: Chaplin, Horror, Space, Nosferatu...) hoặc để trống xem nổi bật"
              className={`w-full pl-10 ${inputClass}`}
            />
          </div>
          <button
            type="submit"
            disabled={archiveSearching}
            className="starlight-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {archiveSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Tìm phim
          </button>
        </form>

        {archiveResults.length > 0 && (
          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {archiveResults.map((item) => (
              <div
                key={item.identifier}
                className="flex items-center justify-between gap-3 rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-sky-200/15 bg-slate-900">
                    <SmartImage
                      src={item.posterUrl}
                      alt={item.title}
                      fallbackSrc="/images/fallback-poster.svg"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-slate-400">
                      {item.releaseYear} • {item.downloads.toLocaleString('vi-VN')} lượt xem
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={importingId === item.identifier}
                  onClick={() => handleImportArchive(item.identifier)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-sky-300/30 bg-sky-300/12 px-3.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-300/20 disabled:opacity-50"
                >
                  {importingId === item.identifier ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Nhập vào kho
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manual Create Form */}
      <form onSubmit={handleCreate} className="glass-panel grid gap-4 rounded-2xl p-6 md:grid-cols-2">
        <h2 className="md:col-span-2 text-lg font-semibold text-white">Thêm phim thủ công</h2>

        <input
          required
          placeholder="Tên phim"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className={inputClass}
        />
        <input
          required
          placeholder="Slug (vd: ten-phim-moi)"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
          className={inputClass}
        />
        <input
          required
          type="url"
          placeholder="Poster URL (https://...)"
          value={form.posterUrl}
          onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
          className={inputClass}
        />
        <input
          required
          type="url"
          placeholder="Backdrop URL (https://...)"
          value={form.backdropUrl}
          onChange={(e) => setForm({ ...form, backdropUrl: e.target.value })}
          className={inputClass}
        />
        <input
          required
          type="url"
          placeholder="Stream URL (.m3u8 hoặc .mp4)"
          value={form.streamUrl}
          onChange={(e) => setForm({ ...form, streamUrl: e.target.value })}
          className={`md:col-span-2 ${inputClass}`}
        />
        <textarea
          required
          rows={3}
          placeholder="Mô tả phim..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className={`md:col-span-2 ${inputClass}`}
        />
        <input
          type="number"
          placeholder="Năm phát hành"
          value={form.releaseYear}
          onChange={(e) => setForm({ ...form, releaseYear: Number(e.target.value) })}
          className={inputClass}
        />
        <input
          type="number"
          placeholder="Thời lượng (giây)"
          value={form.durationSeconds}
          onChange={(e) => setForm({ ...form, durationSeconds: Number(e.target.value) })}
          className={inputClass}
        />

        <div className="md:col-span-2">
          <button
            type="submit"
            className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
          >
            <Plus className="h-4 w-4" />
            Lưu phim mới
          </button>
        </div>
      </form>

      <div className="glass-panel rounded-2xl p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Danh sách phim ({movies.length})</h2>
        <div className="divide-y divide-sky-200/10">
          {movies.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-sky-200/15 bg-slate-900">
                  <SmartImage
                    src={m.posterUrl}
                    alt={m.title}
                    fallbackSrc="/images/fallback-poster.svg"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">{m.title}</p>
                  <p className="text-xs text-slate-400">
                    /{m.slug} • {m.releaseYear}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingDelete(m)}
                className="rounded-xl border border-sky-200/15 p-2 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
                title="Xóa phim"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xác nhận xóa phim?"
        description={`Bạn có chắc muốn xóa "${pendingDelete?.title || ''}" khỏi kho CineFlow không?`}
        confirmLabel="Xóa phim"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
