'use client';

import { useEffect, useState } from 'react';
import { Plus, Shield, Trash2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import type { Movie } from '@/types';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    const d = await apiFetch<{ movies: Movie[] }>('/api/movies?limit=50');
    setMovies(d.movies);
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      void loadMovies();
    }
  }, [user]);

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

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/movies/${id}`, { method: 'DELETE' });
    setMovies((prev) => prev.filter((m) => m.id !== id));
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

      <form onSubmit={handleCreate} className="glass-panel grid gap-4 rounded-2xl p-6 md:grid-cols-2">
        <h2 className="md:col-span-2 text-lg font-semibold text-white">Thêm phim mới</h2>
        {message && (
          <div className="md:col-span-2 rounded-xl border border-sky-300/30 bg-sky-950/60 px-4 py-2.5 text-sm text-sky-200">
            {message}
          </div>
        )}
        {error && (
          <div className="md:col-span-2 rounded-xl border border-rose-400/35 bg-rose-950/60 px-4 py-2.5 text-sm text-rose-200">
            {error}
          </div>
        )}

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
            <div key={m.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-white">{m.title}</p>
                <p className="text-xs text-slate-400">
                  /{m.slug} • {m.releaseYear}
                </p>
              </div>
              <button
                onClick={() => handleDelete(m.id)}
                className="rounded-xl border border-sky-200/15 p-2 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
                title="Xóa phim"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
