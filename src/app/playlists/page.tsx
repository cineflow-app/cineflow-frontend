'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FolderHeart, Globe2, Lock, Plus, Share2, Trash2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SmartImage } from '@/components/ui/SmartImage';
import type { PlaylistSummary } from '@/types';

function PlaylistCard({
  playlist,
  canManage,
  onShare,
  onDelete,
}: {
  playlist: PlaylistSummary;
  canManage: boolean;
  onShare: (slug: string) => void;
  onDelete?: (id: string) => void;
}) {
  const posters = playlist.previewPosters.slice(0, 4);

  return (
    <div className="glass-panel group flex flex-col overflow-hidden rounded-2xl transition hover:-translate-y-1 hover:border-indigo-400/45">
      <Link href={`/playlists/${playlist.slug}`} className="relative block aspect-[16/10] bg-[#060c1f]">
        {posters.length === 0 ? (
          <div className="flex h-full w-full items-center justify-center text-slate-500">
            <FolderHeart className="h-10 w-10 text-sky-300/40" />
          </div>
        ) : (
          <div className="grid h-full w-full grid-cols-2 gap-0.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="overflow-hidden bg-slate-900">
                {posters[idx] ? (
                  <SmartImage
                    src={posters[idx]}
                    alt={playlist.title}
                    fallbackSrc="/images/fallback-poster.svg"
                  />
                ) : (
                  <div className="h-full w-full bg-[#081229]" />
                )}
              </div>
            ))}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040a1a] via-transparent to-transparent" />
        <span className="absolute right-2.5 bottom-2.5 rounded-full border border-sky-200/20 bg-[#040a1a]/85 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 backdrop-blur-md">
          {playlist.movieCount} phim
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <Link href={`/playlists/${playlist.slug}`} className="space-y-1">
          <h3 className="line-clamp-1 text-base font-bold text-white group-hover:text-sky-200">
            {playlist.title}
          </h3>
          {playlist.description && (
            <p className="line-clamp-2 text-xs text-slate-400">{playlist.description}</p>
          )}
        </Link>

        <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            {playlist.isPublic ? (
              <Globe2 className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-slate-400" />
            )}
            {playlist.owner?.name || (playlist.isPublic ? 'Công khai' : 'Riêng tư')}
          </span>
          <div className="flex items-center gap-1.5">
            {playlist.isPublic && (
              <button
                type="button"
                onClick={() => onShare(playlist.slug)}
                aria-label="Sao chép link chia sẻ"
                title="Sao chép link chia sẻ"
                className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:border-sky-300/40 hover:text-sky-200"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
            )}
            {canManage && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(playlist.id)}
                aria-label="Xóa bộ sưu tập"
                title="Xóa bộ sưu tập"
                className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-rose-400/40 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlaylistsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [mine, setMine] = useState<PlaylistSummary[]>([]);
  const [community, setCommunity] = useState<PlaylistSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const reqs: Promise<unknown>[] = [
      apiFetch<{ playlists: PlaylistSummary[] }>('/api/playlists/public')
        .then((d) => setCommunity(d.playlists))
        .catch(() => setCommunity([])),
    ];
    if (user) {
      reqs.push(
        apiFetch<{ playlists: PlaylistSummary[] }>('/api/playlists/mine')
          .then((d) => setMine(d.playlists))
          .catch(() => setMine([])),
      );
    } else {
      setMine([]);
    }
    void Promise.allSettled(reqs).finally(() => setLoading(false));
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ playlist: PlaylistSummary }>('/api/playlists', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), description: description.trim(), isPublic }),
      });
      setMine((prev) => [res.playlist, ...prev]);
      if (res.playlist.isPublic && user) {
        setCommunity((prev) => [
          { ...res.playlist, owner: { id: user.id, name: user.name } },
          ...prev,
        ]);
      }
      setTitle('');
      setDescription('');
      toast('Đã tạo bộ sưu tập mới!');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể tạo bộ sưu tập.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/playlists/${id}`, { method: 'DELETE' });
      setMine((prev) => prev.filter((p) => p.id !== id));
      setCommunity((prev) => prev.filter((p) => p.id !== id));
      setPendingDeleteId(null);
      toast('Đã xóa bộ sưu tập.', 'info');
    } catch {
      toast('Không thể xóa bộ sưu tập.', 'error');
    }
  };

  const handleShare = async (slug: string) => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/playlists/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('Đã sao chép liên kết bộ sưu tập!');
    } catch {
      toast('Không thể sao chép liên kết.', 'error');
    }
  };

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <h1 className="starlight-text flex items-center gap-2.5 text-3xl font-extrabold">
          <FolderHeart className="h-7 w-7 text-sky-300" />
          Bộ sưu tập phim
        </h1>
        <p className="text-sm text-slate-400">
          Tự tạo danh sách phim theo tâm trạng của riêng bạn và chia sẻ công khai với bạn bè.
        </p>
      </div>

      {user ? (
        <section className="space-y-6">
          <form onSubmit={handleCreate} className="glass-panel grid gap-3 rounded-2xl p-5 md:grid-cols-3">
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tên bộ sưu tập (vd: Anime chữa lành cuối tuần)"
              className="rounded-xl border border-sky-200/15 bg-[#040b1d]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-300/60"
            />
            <input
              type="text"
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn (tùy chọn)..."
              className="rounded-xl border border-sky-200/15 bg-[#040b1d]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-300/60"
            />
            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="accent-sky-400"
                />
                Công khai
              </label>
              <button
                type="submit"
                disabled={creating}
                className="starlight-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Tạo mới
              </button>
            </div>
          </form>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Bộ sưu tập của tôi ({mine.length})</h2>
            {mine.length === 0 ? (
              <div className="glass-panel rounded-2xl py-10 text-center text-sm text-slate-400">
                Bạn chưa tạo bộ sưu tập nào. Hãy tạo ở khung trên hoặc bấm nút &ldquo;Bộ sưu tập&rdquo; trên trang chi tiết phim!
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {mine.map((pl) => (
                  <PlaylistCard
                    key={pl.id}
                    playlist={pl}
                    canManage
                    onShare={handleShare}
                    onDelete={(id) => setPendingDeleteId(id)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
          <p className="text-sm text-slate-300">
            Đăng nhập để tự tạo bộ sưu tập phim cá nhân và chia sẻ liên kết cho bạn bè.
          </p>
          <Link href="/login" className="starlight-btn rounded-full px-5 py-2 text-xs font-bold">
            Đăng nhập ngay
          </Link>
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-white">Bộ sưu tập cộng đồng ({community.length})</h2>
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer aspect-[16/10] rounded-2xl" />
            ))}
          </div>
        ) : community.length === 0 ? (
          <div className="glass-panel rounded-2xl py-12 text-center text-sm text-slate-400">
            Chưa có bộ sưu tập công khai nào. Hãy là người đầu tiên chia sẻ gu xem phim của bạn!
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {community.map((pl) => (
              <PlaylistCard
                key={pl.id}
                playlist={pl}
                canManage={Boolean(user && pl.owner?.id === user.id)}
                onShare={handleShare}
                onDelete={(id) => setPendingDeleteId(id)}
              />
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Xóa bộ sưu tập này?"
        description="Bộ sưu tập sẽ bị xóa vĩnh viễn khỏi tài khoản của bạn. Các phim bên trong vẫn còn nguyên trên CineFlow."
        confirmLabel="Xóa bộ sưu tập"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) void handleDelete(pendingDeleteId);
        }}
      />
    </div>
  );
}
