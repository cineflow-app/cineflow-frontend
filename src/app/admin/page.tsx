'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Cpu,
  Download,
  Film,
  Layers,
  ListVideo,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { extractYoutubeId, getYoutubeThumbnails } from '@/lib/youtube';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SmartImage } from '@/components/ui/SmartImage';
import { AdminAnalyticsDashboard } from '@/components/admin/AdminAnalyticsDashboard';
import { AdminReviewsModeration } from '@/components/admin/AdminReviewsModeration';
import { AdminStreamHealth } from '@/components/admin/AdminStreamHealth';
import { AdminObservability } from '@/components/admin/AdminObservability';
import type { ArchiveMovieItem, Episode, Genre, Movie } from '@/types';

const EMPTY_FORM = {
  title: '',
  slug: '',
  description: '',
  releaseYear: 2024,
  durationSeconds: 600,
  posterUrl: '',
  backdropUrl: '',
  streamUrl: '',
  trailerUrl: '',
  rating: 8.0,
  featured: false,
  genreSlugs: [] as string[],
};

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'catalog' | 'reviews' | 'streams' | 'observability'>('catalog');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Movie | null>(null);

  // Edit mode
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Episode manager modal
  const [epMovie, setEpMovie] = useState<Movie | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [epLoading, setEpLoading] = useState(false);
  const [epForm, setEpForm] = useState({
    seasonNumber: 1,
    episodeNumber: 1,
    title: '',
    description: '',
    durationSeconds: 1200,
    streamUrl: '',
  });

  // Archive import & bulk sync
  const [archiveQuery, setArchiveQuery] = useState('');
  const [archiveResults, setArchiveResults] = useState<ArchiveMovieItem[]>([]);
  const [archiveSearching, setArchiveSearching] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [bulkCategory, setBulkCategory] = useState('classic');
  const [bulkCount, setBulkCount] = useState(20);
  const [bulkSyncing, setBulkSyncing] = useState(false);

  const loadData = async () => {
    const [mRes, gRes] = await Promise.all([
      apiFetch<{ movies: Movie[] }>('/api/movies?limit=150'),
      apiFetch<{ genres: Genre[] }>('/api/movies/genres'),
    ]);
    setMovies(mRes.movies);
    setGenres(gRes.genres);
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      void loadData();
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
      const msg = `Đồng bộ xong! Thêm ${res.synced} phim mới (tổng kho DB: ${res.totalInDb} phim).`;
      setMessage(msg);
      toast(msg);
      await loadData();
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
      toast(`Đã nhập phim "${res.movie.title}"!`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể nhập phim từ Internet Archive.');
    } finally {
      setImportingId(null);
    }
  };

  const startEdit = (m: Movie) => {
    setEditingId(m.id);
    setForm({
      title: m.title,
      slug: m.slug,
      description: m.description,
      releaseYear: m.releaseYear,
      durationSeconds: m.durationSeconds,
      posterUrl: m.posterUrl,
      backdropUrl: m.backdropUrl,
      streamUrl: m.streamUrl,
      trailerUrl: m.trailerUrl || '',
      rating: m.rating,
      featured: m.featured,
      genreSlugs: m.genres.map((g) => g.slug),
    });
    window.scrollTo({ top: 360, behavior: 'smooth' });
  };

  const toggleGenreSlug = (slug: string) => {
    setForm((prev) => ({
      ...prev,
      genreSlugs: prev.genreSlugs.includes(slug)
        ? prev.genreSlugs.filter((s) => s !== slug)
        : [...prev.genreSlugs, slug],
    }));
  };

  const handleSubmitMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    try {
      if (editingId) {
        await apiFetch(`/api/movies/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        toast('Đã cập nhật thông tin phim!');
        setEditingId(null);
      } else {
        await apiFetch('/api/movies', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast('Đã thêm phim mới thành công!');
      }
      setForm(EMPTY_FORM);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể lưu phim.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    await apiFetch(`/api/movies/${pendingDelete.id}`, { method: 'DELETE' });
    setMovies((prev) => prev.filter((m) => m.id !== pendingDelete.id));
    toast(`Đã xóa phim "${pendingDelete.title}".`, 'info');
    setPendingDelete(null);
  };

  const openEpisodesModal = async (m: Movie) => {
    setEpMovie(m);
    setEpLoading(true);
    try {
      const d = await apiFetch<{ episodes?: Episode[] }>(`/api/movies/${m.slug}`);
      const list = d.episodes || [];
      setEpisodes(list);
      setEpForm((prev) => ({
        ...prev,
        episodeNumber: list.length + 1,
      }));
    } finally {
      setEpLoading(false);
    }
  };

  const handleAddEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!epMovie) return;
    try {
      await apiFetch(`/api/movies/${epMovie.id}/episodes`, {
        method: 'POST',
        body: JSON.stringify(epForm),
      });
      toast(`Đã lưu Tập ${epForm.episodeNumber}!`);
      await openEpisodesModal(epMovie);
      setEpForm((prev) => ({ ...prev, title: '', description: '', streamUrl: '' }));
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể thêm tập phim.', 'error');
    }
  };

  const handleDeleteEpisode = async (epId: string) => {
    if (!epMovie) return;
    await apiFetch(`/api/movies/${epMovie.id}/episodes/${epId}`, { method: 'DELETE' });
    setEpisodes((prev) => prev.filter((e) => e.id !== epId));
    toast('Đã xóa tập phim.', 'info');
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
          <Shield className="h-6 w-6 text-sky-300" />
          Quản trị CineFlow
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'catalog', label: 'Kho phim & Phân tích', icon: Film },
              { id: 'reviews', label: 'Kiểm duyệt Bình luận', icon: MessageSquare },
              { id: 'streams', label: 'Sức khỏe Luồng phát', icon: Activity },
              { id: 'observability', label: 'Giám sát & Cron', icon: Cpu },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'starlight-btn'
                    : 'border border-sky-200/15 bg-[#040a1a]/75 text-slate-300 hover:border-sky-300/45 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'reviews' && <AdminReviewsModeration />}
      {activeTab === 'streams' && <AdminStreamHealth movies={movies} />}
      {activeTab === 'observability' && <AdminObservability />}

      {activeTab === 'catalog' && (
        <div className="space-y-8">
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

      {/* Real-time Neon DB Catalog Analytics Dashboard */}
      <AdminAnalyticsDashboard movies={movies} genres={genres} />

      {/* Bulk Sync */}
      <div className="glass-panel space-y-4 rounded-2xl p-6">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Layers className="h-5 w-5 text-sky-300" />
            Đồng bộ hàng loạt phim thật vào PostgreSQL
          </h2>
          <p className="text-xs text-slate-400">
            Tự động lấy hàng loạt phim Public Domain đã lọc an toàn (Safe Search), gán thể loại và lưu thẳng vào Neon PostgreSQL.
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

      {/* 1-Click Import */}
      <div className="glass-panel space-y-4 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-white">Tìm & nhập lẻ phim từ Internet Archive</h2>
        <form onSubmit={handleArchiveSearch} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/75" />
            <input
              type="text"
              value={archiveQuery}
              onChange={(e) => setArchiveQuery(e.target.value)}
              placeholder="Nhập từ khóa phim (vd: Chaplin, Space, Nosferatu...)"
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
                  Nhập
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Movie Form */}
      <form onSubmit={handleSubmitMovie} className="glass-panel grid gap-4 rounded-2xl p-6 md:grid-cols-2">
        <div className="flex items-center justify-between md:col-span-2">
          <h2 className="text-lg font-semibold text-white">
            {editingId ? 'Chỉnh sửa thông tin phim' : 'Thêm phim thủ công'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="rounded-full border border-sky-200/20 px-3 py-1 text-xs text-slate-300 hover:text-white"
            >
              Hủy chỉnh sửa
            </button>
          )}
        </div>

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
          placeholder="Poster URL (https://... hoặc /images/...)"
          value={form.posterUrl}
          onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
          className={inputClass}
        />
        <input
          required
          placeholder="Backdrop URL (https://... hoặc /images/...)"
          value={form.backdropUrl}
          onChange={(e) => setForm({ ...form, backdropUrl: e.target.value })}
          className={inputClass}
        />
        <div className="space-y-1">
          <input
            required
            type="url"
            placeholder="Stream URL (.m3u8, .mp4 hoặc link YouTube chính chủ)"
            value={form.streamUrl}
            onChange={(e) => {
              const val = e.target.value;
              const ytId = extractYoutubeId(val);
              if (ytId) {
                const thumbs = getYoutubeThumbnails(ytId);
                setForm((prev) => ({
                  ...prev,
                  streamUrl: val,
                  posterUrl: prev.posterUrl || thumbs.posterUrl,
                  backdropUrl: prev.backdropUrl || thumbs.backdropUrl,
                }));
              } else {
                setForm((prev) => ({ ...prev, streamUrl: val }));
              }
            }}
            className={`w-full ${inputClass}`}
          />
          {extractYoutubeId(form.streamUrl) && (
            <p className="text-[11px] font-medium text-emerald-300">
              ✓ Đã nhận diện link YouTube Full HD (tự động điền Poster &amp; Backdrop nếu còn trống)
            </p>
          )}
        </div>
        <input
          type="url"
          placeholder="Trailer YouTube URL (tùy chọn)"
          value={form.trailerUrl}
          onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })}
          className={inputClass}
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

        {/* Genres Multi-select */}
        {genres.length > 0 && (
          <div className="space-y-2 md:col-span-2">
            <p className="text-xs font-medium text-slate-300">Thể loại phim:</p>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => {
                const selected = form.genreSlugs.includes(g.slug);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGenreSlug(g.slug)}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'starlight-btn font-semibold'
                        : 'border border-sky-200/15 bg-[#040a1a]/75 text-slate-300 hover:border-sky-300/40'
                    }`}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-xs text-slate-300 md:col-span-2">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            className="h-4 w-4 accent-sky-300"
          />
          Hiển thị trên Hero Billboard nổi bật ở Trang chủ
        </label>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition"
          >
            {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Lưu thay đổi' : 'Lưu phim mới'}
          </button>
        </div>
      </form>

      {/* Movie List */}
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
                    /{m.slug} • {m.releaseYear} • ★ {m.rating.toFixed(1)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEpisodesModal(m)}
                  className="rounded-xl border border-sky-200/15 p-2 text-slate-300 transition hover:border-sky-300/45 hover:text-sky-200"
                  title="Quản lý tập phim (Phim bộ)"
                >
                  <ListVideo className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(m)}
                  className="rounded-xl border border-sky-200/15 p-2 text-slate-300 transition hover:border-sky-300/45 hover:text-sky-200"
                  title="Chỉnh sửa phim"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(m)}
                  className="rounded-xl border border-sky-200/15 p-2 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
                  title="Xóa phim"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Episodes Modal */}
      {epMovie && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#020611]/85 p-4 backdrop-blur-md"
          onClick={() => setEpMovie(null)}
        >
          <div
            className="glass-panel animate-fade-in max-h-[88vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-sky-200/12 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">Quản lý Tập phim (Phim bộ)</h3>
                <p className="text-xs text-sky-300">{epMovie.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setEpMovie(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddEpisode} className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min={1}
                placeholder="Mùa (Season)"
                value={epForm.seasonNumber}
                onChange={(e) => setEpForm({ ...epForm, seasonNumber: Number(e.target.value) })}
                className={inputClass}
              />
              <input
                type="number"
                min={1}
                placeholder="Tập số (Episode)"
                value={epForm.episodeNumber}
                onChange={(e) => setEpForm({ ...epForm, episodeNumber: Number(e.target.value) })}
                className={inputClass}
              />
              <input
                required
                placeholder="Tên tập phim"
                value={epForm.title}
                onChange={(e) => setEpForm({ ...epForm, title: e.target.value })}
                className={`sm:col-span-2 ${inputClass}`}
              />
              <input
                required
                type="url"
                placeholder="Link phát (.m3u8 hoặc .mp4)"
                value={epForm.streamUrl}
                onChange={(e) => setEpForm({ ...epForm, streamUrl: e.target.value })}
                className={`sm:col-span-2 ${inputClass}`}
              />
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="starlight-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm / Cập nhật tập
                </button>
              </div>
            </form>

            <div className="space-y-2 border-t border-sky-200/10 pt-4">
              {epLoading ? (
                <p className="text-xs text-slate-400">Đang tải danh sách tập...</p>
              ) : episodes.length === 0 ? (
                <p className="text-xs text-slate-400">Phim này chưa có tập nào (đang là phim lẻ).</p>
              ) : (
                episodes.map((ep) => (
                  <div
                    key={ep.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-sky-200/10 bg-[#040a1a]/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-sky-300">
                        Mùa {ep.seasonNumber} • Tập {ep.episodeNumber}
                      </p>
                      <p className="truncate text-sm text-white">{ep.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteEpisode(ep.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xác nhận xóa phim?"
        description={`Bạn có chắc muốn xóa "${pendingDelete?.title || ''}" khỏi kho CineFlow không?`}
        confirmLabel="Xóa phim"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
        </div>
      )}
    </div>
  );
}
