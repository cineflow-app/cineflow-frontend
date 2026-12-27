'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  ListVideo,
  Loader2,
  MessageSquare,
  Power,
  Send,
  Users,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PartyPlayer } from '@/components/party/PartyPlayer';
import type { WatchPartyDetail, WatchPartyMessageItem } from '@/types';

const QUICK_REACTIONS = ['🔥', '❤️', '😂', '😱', '👏', '✨'];

interface PartyPollResponse {
  room: WatchPartyDetail;
  messages: WatchPartyMessageItem[];
  serverTime: string;
}

export default function WatchPartyRoomPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [room, setRoom] = useState<WatchPartyDetail | null>(null);
  const [messages, setMessages] = useState<WatchPartyMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [chatText, setChatText] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [floatingEmoji, setFloatingEmoji] = useState<{ id: string; emoji: string } | null>(null);

  const lastMessageAtRef = useRef<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const appendMessages = useCallback((incoming: WatchPartyMessageItem[], replace = false) => {
    if (replace) {
      setMessages(incoming);
      if (incoming.length > 0) {
        lastMessageAtRef.current = incoming[incoming.length - 1].createdAt;
      }
      return;
    }
    if (incoming.length === 0) return;

    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = incoming.filter((m) => !seen.has(m.id));
      if (fresh.length === 0) return prev;
      const lastReaction = [...fresh].reverse().find((m) => m.kind === 'REACTION');
      if (lastReaction) {
        setFloatingEmoji({ id: lastReaction.id, emoji: lastReaction.content });
      }
      lastMessageAtRef.current = fresh[fresh.length - 1].createdAt;
      return [...prev, ...fresh].slice(-120);
    });
  }, []);

  const fetchRoomState = useCallback(
    async (incremental: boolean) => {
      try {
        const afterParam =
          incremental && lastMessageAtRef.current
            ? `?after=${encodeURIComponent(lastMessageAtRef.current)}`
            : '';
        const data = await apiFetch<PartyPollResponse>(
          `/api/watch-party/${encodeURIComponent(code)}${afterParam}`,
        );
        setRoom(data.room);
        appendMessages(data.messages, !incremental);
        setNotFound(false);
      } catch (err) {
        if (!incremental) {
          if (err instanceof ApiError && err.status === 404) {
            setNotFound(true);
          }
        }
      } finally {
        if (!incremental) setLoading(false);
      }
    },
    [code, appendMessages],
  );

  // Initial load
  useEffect(() => {
    lastMessageAtRef.current = null;
    setLoading(true);
    void fetchRoomState(false);
  }, [fetchRoomState, user?.id]);

  // Incremental live polling every 2s while tab is visible & room is active
  const isRoomActive = Boolean(room?.isActive);
  useEffect(() => {
    if (!isRoomActive) return;

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void fetchRoomState(true);
    }, 2000);

    return () => clearInterval(timer);
  }, [isRoomActive, fetchRoomState]);

  // Auto-scroll chat container to latest message
  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  // Clear floating reaction after 2s
  useEffect(() => {
    if (!floatingEmoji) return;
    const t = setTimeout(() => setFloatingEmoji(null), 2000);
    return () => clearTimeout(t);
  }, [floatingEmoji]);

  const activeEpisode = useMemo(() => {
    if (!room || !room.episodes.length) return null;
    return room.episodes.find((e) => e.id === room.episodeId) || room.episodes[0];
  }, [room]);

  const activeStreamUrl = activeEpisode?.streamUrl || room?.movie.streamUrl || '';

  const handleHostSync = async (
    isPlaying: boolean,
    playbackTime: number,
    announce?: string,
    episodeId?: string,
  ) => {
    if (!room) return;
    try {
      const res = await apiFetch<{
        sync: {
          isPlaying: boolean;
          playbackTime: number;
          effectivePlaybackTime: number;
          episodeId: string | null;
          lastSyncedAt: string;
        };
      }>(`/api/watch-party/${encodeURIComponent(room.code)}/sync`, {
        method: 'PATCH',
        body: JSON.stringify({
          isPlaying,
          playbackTime,
          ...(episodeId !== undefined ? { episodeId } : {}),
          ...(announce ? { announce } : {}),
        }),
      });
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              isPlaying: res.sync.isPlaying,
              playbackTime: res.sync.playbackTime,
              effectivePlaybackTime: res.sync.effectivePlaybackTime,
              episodeId: res.sync.episodeId,
              lastSyncedAt: res.sync.lastSyncedAt,
            }
          : prev,
      );
      if (announce) void fetchRoomState(true);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể đồng bộ phòng.', 'error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !chatText.trim() || sending) return;
    if (!user) {
      toast('Vui lòng đăng nhập để trò chuyện trong phòng.', 'info');
      router.push('/login');
      return;
    }

    setSending(true);
    try {
      const res = await apiFetch<{ message: WatchPartyMessageItem }>(
        `/api/watch-party/${encodeURIComponent(room.code)}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ content: chatText.trim(), kind: 'CHAT' }),
        },
      );
      appendMessages([res.message]);
      setChatText('');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể gửi tin nhắn.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleReaction = async (emoji: string) => {
    if (!room || !room.isActive) return;
    if (!user) {
      toast('Đăng nhập để thả biểu cảm cùng phòng xem chung!', 'info');
      return;
    }
    try {
      const res = await apiFetch<{ message: WatchPartyMessageItem }>(
        `/api/watch-party/${encodeURIComponent(room.code)}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ content: emoji, kind: 'REACTION' }),
        },
      );
      appendMessages([res.message]);
    } catch {
      // Ignore rate-limited clicks
    }
  };

  const handleCopyInvite = async () => {
    if (typeof window === 'undefined' || !room) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast(`Đã sao chép link mời phòng ${room.code}!`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Không thể sao chép liên kết.', 'error');
    }
  };

  const handleCloseRoom = async () => {
    if (!room) return;
    try {
      await apiFetch(`/api/watch-party/${encodeURIComponent(room.code)}`, { method: 'DELETE' });
      toast('Đã kết thúc phòng xem chung.', 'info');
      setCloseOpen(false);
      await fetchRoomState(true);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể đóng phòng.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-300">
        <Loader2 className="mr-2 h-6 w-6 animate-spin text-sky-300" />
        Đang kết nối phòng xem chung...
      </div>
    );
  }

  if (notFound || !room) {
    return (
      <div className="glass-panel mx-auto max-w-lg space-y-4 rounded-3xl p-10 text-center">
        <Users className="mx-auto h-10 w-10 text-sky-300/70" />
        <h1 className="text-xl font-bold text-white">Không tìm thấy phòng xem chung</h1>
        <p className="text-sm text-slate-400">
          Mã phòng <span className="font-mono text-sky-300">{code}</span> không tồn tại hoặc đã bị xóa.
        </p>
        <Link
          href="/party"
          className="starlight-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Sảnh Xem chung
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/party"
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-slate-900/60 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-sky-300/45 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Sảnh Xem chung
          </Link>
          <span className="rounded-full border border-sky-300/30 bg-sky-300/12 px-3 py-1 font-mono text-xs font-bold text-sky-200">
            {room.code}
          </span>
          {!room.isActive && (
            <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200">
              Phòng đã kết thúc
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-sky-300/12 px-4 py-1.5 text-xs font-semibold text-sky-100 transition hover:bg-sky-300/20"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Đã sao chép link' : 'Mời bạn bè'}
          </button>

          {room.isHost && room.isActive && (
            <button
              type="button"
              onClick={() => setCloseOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-950/50 px-4 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60"
            >
              <Power className="h-3.5 w-3.5" />
              Kết thúc phòng
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage: Player (Left) + Live Chat (Right) */}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="relative">
            <PartyPlayer
              streamUrl={activeStreamUrl}
              posterUrl={room.movie.backdropUrl || room.movie.posterUrl}
              isHost={room.isHost && room.isActive}
              isPlaying={room.isPlaying && room.isActive}
              effectivePlaybackTime={room.effectivePlaybackTime}
              syncVersion={room.lastSyncedAt}
              onHostSync={(playing, time, announce) => void handleHostSync(playing, time, announce)}
            />

            {floatingEmoji && (
              <div
                key={floatingEmoji.id}
                className="pointer-events-none absolute right-6 bottom-20 animate-bounce text-4xl drop-shadow-[0_0_16px_rgba(125,211,252,0.8)]"
              >
                {floatingEmoji.emoji}
              </div>
            )}
          </div>

          {/* Room & Movie Info */}
          <div className="glass-panel space-y-3 rounded-2xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-white">{room.title}</h1>
                <p className="mt-0.5 text-sm text-sky-300">
                  <Link href={`/movies/${room.movie.slug}`} className="hover:underline">
                    {room.movie.title}
                  </Link>
                  {activeEpisode ? ` • Tập ${activeEpisode.episodeNumber}: ${activeEpisode.title}` : ''}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
                <Crown className="h-3.5 w-3.5" />
                Host: {room.host.name}
              </span>
            </div>

            {/* Host Episode Switcher for Series */}
            {room.episodes.length > 0 && (
              <div className="space-y-2 border-t border-sky-200/10 pt-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <ListVideo className="h-3.5 w-3.5 text-sky-300" />
                  Danh sách tập ({room.episodes.length} tập)
                  {!room.isHost && <span className="font-normal text-slate-400">— Host điều khiển chuyển tập</span>}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {room.episodes.map((ep) => {
                    const selected = activeEpisode?.id === ep.id;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        disabled={!room.isHost || !room.isActive}
                        onClick={() =>
                          void handleHostSync(
                            true,
                            0,
                            `Host đã chuyển sang Tập ${ep.episodeNumber}: ${ep.title}`,
                            ep.id,
                          )
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          selected
                            ? 'starlight-btn'
                            : 'border border-sky-200/15 bg-[#040a1a]/75 text-slate-300 hover:border-sky-300/45 disabled:opacity-60'
                        }`}
                      >
                        Tập {ep.episodeNumber}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Realtime Chat Panel */}
        <aside className="glass-panel flex h-[540px] flex-col rounded-2xl border border-sky-200/15 lg:h-[620px]">
          <div className="flex items-center justify-between border-b border-sky-200/12 px-4 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <MessageSquare className="h-4 w-4 text-sky-300" />
              Trò chuyện trực tiếp
            </h2>
            <span className="text-[11px] text-slate-400">{messages.length} tin nhắn</span>
          </div>

          <div ref={chatScrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-4">
            {messages.map((m) => {
              if (m.kind === 'SYSTEM') {
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-sky-300/15 bg-sky-950/40 px-3 py-2 text-center text-[11px] text-sky-200/90"
                  >
                    {m.content}
                  </div>
                );
              }

              if (m.kind === 'REACTION') {
                return (
                  <div key={m.id} className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-sky-200">{m.senderName}</span>
                    <span>đã thả</span>
                    <span className="text-lg">{m.content}</span>
                  </div>
                );
              }

              const isMe = user?.id && m.userId === user.id;
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                    isMe
                      ? 'ml-6 border border-sky-300/30 bg-sky-400/15 text-white'
                      : 'mr-6 border border-sky-200/10 bg-[#040a1a]/80 text-slate-200'
                  }`}
                >
                  <div className="mb-0.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-sky-300">
                      {m.senderName}
                      {m.userId === room.host.id ? ' (Host)' : ''}
                    </span>
                    <span className="text-slate-500">
                      {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="break-words leading-relaxed">{m.content}</p>
                </div>
              );
            })}
          </div>

          {/* Quick Reactions */}
          <div className="flex items-center justify-between border-t border-sky-200/10 px-3 py-2">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={!room.isActive}
                onClick={() => void handleReaction(emoji)}
                aria-label={`Thả biểu cảm ${emoji}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-base transition hover:scale-125 hover:bg-white/10 disabled:opacity-40"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2 border-t border-sky-200/12 p-3"
          >
            <input
              type="text"
              maxLength={400}
              disabled={!room.isActive}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={
                !room.isActive
                  ? 'Phòng đã kết thúc'
                  : user
                    ? 'Nhập tin nhắn trò chuyện...'
                    : 'Đăng nhập để chat...'
              }
              className="flex-1 rounded-xl border border-sky-200/15 bg-[#040b1d]/90 px-3.5 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-300/60 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={sending || !room.isActive || !chatText.trim()}
              aria-label="Gửi tin nhắn"
              className="starlight-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </aside>
      </div>

      <ConfirmDialog
        open={closeOpen}
        title="Kết thúc phòng xem chung?"
        description="Phòng sẽ ngừng đồng bộ và không thể gửi thêm tin nhắn mới. Bạn chắc chắn muốn đóng phòng?"
        confirmLabel="Kết thúc phòng"
        onConfirm={handleCloseRoom}
        onCancel={() => setCloseOpen(false)}
      />
    </div>
  );
}
