'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { AuthShell } from '@/components/auth/AuthShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean>(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ ok: boolean; emailConfigured: boolean; message: string }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        },
      );
      setSentMessage(res.message);
      setEmailConfigured(res.emailConfigured);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Khôi phục tài khoản"
      title="Quên mật khẩu"
      subtitle="Nhập địa chỉ email đã đăng ký CineFlow để nhận liên kết đặt lại mật khẩu an toàn."
    >
      {sentMessage ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/35 p-4 text-sm text-emerald-100">
            <div className="mb-1.5 flex items-center gap-2 font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Đã tiếp nhận yêu cầu
            </div>
            <p className="leading-relaxed text-emerald-100/90">{sentMessage}</p>
            {!emailConfigured && (
              <p className="mt-2 text-xs text-amber-200/90">
                Lưu ý quản trị: Máy chủ chưa gắn biến <code>RESEND_API_KEY</code> nên email thực tế
                chưa được gửi đi.
              </p>
            )}
          </div>

          <Link
            href="/login"
            className="starlight-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại trang Đăng nhập
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-medium text-sky-100/90">
              Địa chỉ Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300/70" />
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/85 py-2.5 pr-4 pl-10 text-sm text-white outline-none transition focus:border-sky-300/60"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="starlight-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang gửi yêu cầu...
              </>
            ) : (
              'Gửi liên kết đặt lại mật khẩu'
            )}
          </button>

          <p className="pt-2 text-center text-xs text-slate-400">
            Nhớ lại mật khẩu rồi?{' '}
            <Link href="/login" className="font-semibold text-sky-300 hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
