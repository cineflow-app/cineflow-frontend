'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Film,
  Loader2,
  MessageSquare,
  Plus,
  Radio,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiFetch, ApiError, formatDuration } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { SmartImage } from '@/components/ui/SmartImage';
import type { Movie, WatchPartyRoomSummary } from '@/types';

export default function WatchPartyHubPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [rooms, setRooms] = useState<WatchPartyRoomSummary[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);

  const [joinCode, setJoinCode] = useState('');
  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [roomTitle, setRoomTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const loadHub = async () => {
    try {
      const [roomRes, movieRes] = await Promise.all([
        apiFetch<{ rooms: WatchPartyRoomSummary[] }>('/api/watch-party/active'),
        apiFetch<{ movies: Movie[] }>('/api/movies?limit=40'),
      ]);
      setRooms(roomRes.rooms);
      setMovies(movieRes.movies);
      if (movieRes.movies.length > 0 && !selectedMovieId) {
        setSelectedMovieId(movieRes.movies[0].id);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/party/${encodeURIComponent(cleaned)}`);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Vui lòng đăng nhập để tạo phòng xem chung.', 'info');
      router.push('/login');
      return;
    }
    if (!selectedMovieId) {
      toast('Vui lòng chọn một bộ phim để mở phòng.', 'error');
      return;
    }

    setCreating(true);
    try {
      const res = await apiFetch<{ room: { code: string } }>('/api/watch-party', {
        method: 'POST',
        body: JSON.stringify({
          movieId: selectedMovieId,
          ...(roomTitle.trim() ? { title: roomTitle.trim() } : {}),
        }),
      });
      toast(`Đã tạo phòng ${res.room.code}!`);
      router.push(`/party/${res.room.code}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể tạo phòng xem chung.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const inputClass =
    'rounded-xl border border-sky-200/15 bg-[#040b1d]/85 px-4 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-300/60';

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              CineFlow Watch Party
            </span>
            <h1 className="starlight-text text-3xl font-extrabold sm:text-4xl">
              Xem phim chung dưới bầu trời sao
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Tạo phòng xem chung chỉ với 1 chạm, chia sẻ mã mời cho bạn bè để đồng bộ thời điểm
              phát/tạm dừng theo thời gian thực và trò chuyện trực tiếp ngay bên cạnh màn hình.
            </p>

            {/* Join by Room Code */}
            <form onSubmit={handleJoinByCode} className="flex flex-wrap items-center gap-2.5 pt-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Nhập mã phòng (vd: CF-7K9M)"
                aria-label="Mã phòng xem chung"
                className={`w-60 font-mono uppercase ${inputClass}`}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/35 bg-sky-300/15 px-5 py-2.5 text-sm font-semibold text-sky-100 transition hover:bg-sky-300/25"
              >
                Vào phòng
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Quick Create Room Form */}
          <form
            onSubmit={handleCreateRoom}
            className="space-y-3.5 rounded-2xl border border-sky-200/15 bg-[#040a1a]/80 p-5"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Plus className="h-4 w-4 text-sky-300" />
              Tạo phòng xem chung mới
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="party-movie-select" className="text-xs font-medium text-slate-300">
                Chọn bộ phim muốn xem
              </label>
              <select
                id="party-movie-select"
                value={selectedMovieId}
                onChange={(e) => setSelectedMovieId(e.target.value)}
                className={`w-full ${inputClass}`}
              >
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.releaseYear})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="party-room-title" className="text-xs font-medium text-slate-300">
                Tên phòng (tùy chọn)
              </label>
              <input
                id="party-room-title"
                type="text"
                maxLength={80}
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Vd: Đêm Anime chữa lành cuối tuần"
                className={`w-full ${inputClass}`}
              />
            </div>

            <button
              type="submit"
              disabled={creating || movies.length === 0}
              className="starlight-btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
            >
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang mở phòng...
                </>
              ) : (
                <>
                  <Users className="h-4 w-4" />
                  {user ? 'Tạo phòng ngay' : 'Đăng nhập để tạo phòng'}
                </>
              )}
            </button>
          </form>
        </div>
      </section>

      {/* Active Rooms List */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Radio className="h-5 w-5 text-emerald-300" />
            Phòng đang mở ({rooms.length})
          </h2>
          <button
            type="button"
            onClick={() => void loadHub()}
            className="rounded-full border border-sky-200/15 bg-slate-900/60 px-4 py-1.5 text-xs font-medium text-sky-200 transition hover:border-sky-300/45"
          >
            Làm mới
          </button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-2xl border border-sky-200/10 bg-[#0a1733]/60"
              />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="glass-panel rounded-3xl py-16 text-center">
            <Film className="mx-auto mb-3 h-10 w-10 text-sky-300/60" />
            <p className="text-base font-semibold text-white">
              Hiện chưa có phòng xem chung nào đang mở
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Hãy là người đầu tiên tạo phòng và gửi mã mời cho bạn bè cùng thưởng thức!
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <Link
                key={room.id}
                href={`/party/${room.code}`}
                className="glass-panel group overflow-hidden rounded-2xl border border-sky-200/12 transition hover:-translate-y-1 hover:border-sky-300/45"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                  <SmartImage
                    src={room.movie.backdropUrl || room.movie.posterUrl}
                    alt={room.movie.title}
                    fallbackSrc="/images/fallback-backdrop.svg"
                    className="transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030816] via-[#030816]/40 to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950">
                      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-slate-950" />
                      LIVE
                    </span>
                    <span className="rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200 backdrop-blur-md">
                      {room.code}
                    </span>
                  </div>
                  <div className="absolute right-3 bottom-3 rounded-full bg-black/65 px-2.5 py-0.5 font-mono text-[11px] text-slate-200">
                    {room.isPlaying ? '▶ ' : '⏸ '}
                    {formatDuration(room.effectivePlaybackTime)}
                  </div>
                </div>

                <div className="space-y-2 p-4">
                  <h3 className="line-clamp-1 text-base font-bold text-white group-hover:text-sky-200">
                    {room.title}
                  </h3>
                  <p className="line-clamp-1 text-xs text-sky-300/90">{room.movie.title}</p>
                  <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                    <span>Host: {room.host.name}</span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5 text-sky-300/80" />
                      {room.messageCount}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
