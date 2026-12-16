'use client';

import { useEffect, useState } from 'react';
import { Check, FolderPlus, Globe2, Loader2, Lock, Plus, X } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import type { PlaylistSummary } from '@/types';

interface SaveToPlaylistModalProps {
  open: boolean;
  movieId: string;
  movieTitle: string;
  onClose: () => void;
}

export function SaveToPlaylistModal({
  open,
  movieId,
  movieTitle,
  onClose,
}: SaveToPlaylistModalProps) {
  const { toast } = useToast();
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newPublic, setNewPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    void apiFetch<{ playlists: PlaylistSummary[] }>('/api/playlists/mine')
      .then((d) => setPlaylists(d.playlists))
      .catch(() => toast('Không thể tải danh sách bộ sưu tập.', 'error'))
      .finally(() => setLoading(false));
  }, [open, toast]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleMovie = async (pl: PlaylistSummary) => {
    const hasMovie = pl.movieIds?.includes(movieId);
    setBusyId(pl.id);
    try {
      if (hasMovie) {
        await apiFetch(`/api/playlists/${pl.id}/movies/${movieId}`, { method: 'DELETE' });
        setPlaylists((prev) =>
          prev.map((p) =>
            p.id === pl.id
              ? {
                  ...p,
                  movieCount: Math.max(0, p.movieCount - 1),
                  movieIds: (p.movieIds || []).filter((id) => id !== movieId),
                }
              : p,
          ),
        );
        toast(`Đã gỡ khỏi "${pl.title}"`, 'info');
      } else {
        await apiFetch(`/api/playlists/${pl.id}/movies`, {
          method: 'POST',
          body: JSON.stringify({ movieId }),
        });
        setPlaylists((prev) =>
          prev.map((p) =>
            p.id === pl.id
              ? {
                  ...p,
                  movieCount: p.movieCount + 1,
                  movieIds: [...(p.movieIds || []), movieId],
                }
              : p,
          ),
        );
        toast(`Đã lưu vào "${pl.title}"!`);
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể cập nhật bộ sưu tập.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (title.length < 2) return;
    setCreating(true);
    try {
      const created = await apiFetch<{ playlist: PlaylistSummary }>('/api/playlists', {
        method: 'POST',
        body: JSON.stringify({ title, isPublic: newPublic }),
      });
      await apiFetch(`/api/playlists/${created.playlist.id}/movies`, {
        method: 'POST',
        body: JSON.stringify({ movieId }),
      });
      setPlaylists((prev) => [
        { ...created.playlist, movieCount: 1, movieIds: [movieId] },
        ...prev,
      ]);
      setNewTitle('');
      toast(`Đã tạo "${title}" và thêm phim vào!`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể tạo bộ sưu tập.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#020611]/82 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Lưu vào bộ sưu tập"
    >
      <div
        className="glass-panel animate-fade-in w-full max-w-md overflow-hidden rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-sky-200/12 px-5 py-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <FolderPlus className="h-4 w-4 text-sky-300" />
              Lưu vào Bộ sưu tập
            </h2>
            <p className="truncate text-xs text-slate-400">{movieTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-sky-200">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tải bộ sưu tập...
            </div>
          ) : playlists.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Bạn chưa có bộ sưu tập nào. Tạo nhanh bên dưới!
            </p>
          ) : (
            playlists.map((pl) => {
              const checked = Boolean(pl.movieIds?.includes(movieId));
              return (
                <button
                  key={pl.id}
                  type="button"
                  disabled={busyId === pl.id}
                  onClick={() => void toggleMovie(pl)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    checked
                      ? 'border-sky-300/45 bg-sky-300/12 text-white'
                      : 'border-white/10 bg-[#050b1d]/70 text-slate-200 hover:border-sky-300/30'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{pl.title}</p>
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      {pl.isPublic ? (
                        <Globe2 className="h-3 w-3 text-emerald-300" />
                      ) : (
                        <Lock className="h-3 w-3 text-slate-400" />
                      )}
                      {pl.isPublic ? 'Công khai' : 'Riêng tư'} • {pl.movieCount} phim
                    </p>
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      checked
                        ? 'border-sky-300 bg-sky-300 text-[#030a18]'
                        : 'border-white/20 bg-transparent text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleQuickCreate}
          className="space-y-3 border-t border-sky-200/12 bg-[#040919]/70 p-4"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Tên bộ sưu tập mới (vd: Anime cuối tuần)..."
              minLength={2}
              maxLength={100}
              required
              className="flex-1 rounded-xl border border-sky-200/15 bg-[#040b1d] px-3.5 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-300/60"
            />
            <button
              type="submit"
              disabled={creating || newTitle.trim().length < 2}
              className="starlight-btn inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tạo & Lưu
            </button>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={newPublic}
              onChange={(e) => setNewPublic(e.target.checked)}
              className="accent-sky-400"
            />
            Cho phép mọi người xem qua liên kết chia sẻ (Công khai)
          </label>
        </form>
      </div>
    </div>
  );
}
