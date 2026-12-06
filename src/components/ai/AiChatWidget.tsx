'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bot, Loader2, Play, Send, Sparkles, Star, X } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { SmartImage } from '@/components/ui/SmartImage';

interface AiMovieRecommendation {
  id: string;
  slug: string;
  title: string;
  releaseYear: number;
  rating: number;
  posterUrl: string;
  genres: string[];
  reason: string;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  recommendations?: AiMovieRecommendation[];
}

const QUICK_PROMPTS = [
  'Gợi ý Anime Vietsub hay nhất',
  'Phim Việt Nam hài gia đình',
  'Phim hành động mới 2026',
  'Top phim điểm cao nhất',
];

export function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Chào bạn! Mình là trợ lý CineFlow AI. Bạn muốn xem Anime Vietsub, phim Việt Nam hay phim lẻ hành động/kinh dị mới nào hôm nay?',
    },
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const data = await apiFetch<{
        reply: string;
        recommendations: AiMovieRecommendation[];
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          recommendations: data.recommendations,
        },
      ]);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Trợ lý AI tạm bận, bạn thử lại sau vài giây nhé!';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: msg,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed right-4 bottom-20 z-50 sm:right-6">
      {open && (
        <section
          aria-label="Hộp chat trợ lý chọn phim CineFlow AI"
          className="glass-panel animate-fade-in mb-3 flex h-[480px] max-h-[75vh] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border-indigo-400/30 shadow-[0_24px_80px_rgba(4,5,14,0.92)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#070918]/90 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="starlight-btn flex h-8 w-8 items-center justify-center rounded-xl">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">CineFlow AI</h2>
                <p className="text-[11px] text-cyan-300/85">Trợ lý chọn phim trọn bộ Full HD</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hộp chat AI"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-2 ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white'
                      : 'border border-white/10 bg-[#0b0e20]/90 text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="w-full space-y-2">
                    {msg.recommendations.map((movie) => (
                      <Link
                        key={movie.id}
                        href={`/watch/${movie.slug}`}
                        onClick={() => setOpen(false)}
                        className="group flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#090b1a]/85 p-2 transition hover:border-indigo-400/45 hover:bg-indigo-950/35"
                      >
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                          <SmartImage
                            src={movie.posterUrl}
                            alt={movie.title}
                            fallbackSrc="/images/fallback-poster.svg"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white group-hover:text-cyan-200">
                            {movie.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                            <span className="inline-flex items-center gap-0.5 font-semibold text-amber-300">
                              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                              {movie.rating.toFixed(1)}
                            </span>
                            <span>• {movie.releaseYear}</span>
                          </p>
                        </div>
                        <span className="starlight-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-white text-white" />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0b0e20]/90 px-3.5 py-2 text-slate-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
                Đang tìm phim hợp gu bạn...
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-white/8 bg-[#070918]/75 px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(q)}
                className="shrink-0 rounded-full border border-indigo-400/25 bg-indigo-500/12 px-2.5 py-1 text-[11px] font-medium text-indigo-100 transition hover:border-cyan-300/45 hover:bg-indigo-500/25 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-white/10 bg-[#060712]/95 p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={400}
              placeholder="Hỏi AI tìm phim, Anime, thể loại..."
              aria-label="Nhập câu hỏi cho CineFlow AI"
              className="flex-1 rounded-full border border-white/12 bg-[#0c0f1f] px-3.5 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-indigo-400/60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Gửi tin nhắn cho AI"
              className="starlight-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-45"
            >
              <Send className="h-4 w-4 text-white" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Đóng trợ lý CineFlow AI' : 'Mở trợ lý chọn phim CineFlow AI'}
        aria-expanded={open}
        className="starlight-btn ml-auto flex h-12 items-center gap-2 rounded-full px-4 text-xs font-bold shadow-[0_12px_36px_rgba(99,102,241,0.45)]"
      >
        <Sparkles className="h-4 w-4 text-white" />
        <span className="hidden sm:inline">CineFlow AI</span>
      </button>
    </div>
  );
}
