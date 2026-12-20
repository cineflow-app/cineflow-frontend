'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, Zap } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { AuthShell } from '@/components/auth/AuthShell';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function LoginContent() {
  const { login, loginDemo } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [providers, setProviders] = useState({ google: false, github: false });

  useEffect(() => {
    const resetParam = searchParams.get('reset');
    if (resetParam === 'success') {
      setNotice('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.');
    }

    const errParam = searchParams.get('error');
    if (errParam) {
      const messages: Record<string, string> = {
        google_not_configured: 'Đăng nhập Google chưa được bật khóa OAuth trên máy chủ.',
        github_not_configured: 'Đăng nhập GitHub chưa được bật khóa OAuth trên máy chủ.',
        oauth_state_invalid: 'Phiên xác thực OAuth đã hết hạn. Vui lòng thử lại.',
        oauth_no_email: 'Không lấy được email từ tài khoản mạng xã hội.',
        oauth_failed: 'Đăng nhập mạng xã hội thất bại. Vui lòng thử lại.',
      };
      setError(messages[errParam] || 'Đăng nhập thất bại.');
    }

    void apiFetch<{ google: boolean; github: boolean }>('/api/auth/providers')
      .then((d) => setProviders({ google: d.google, github: d.github }))
      .catch(() => {});
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      toast('Đăng nhập thành công! Chào mừng trở lại CineFlow.');
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      await loginDemo();
      toast('Đã đăng nhập nhanh bằng tài khoản Demo!');
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể đăng nhập nhanh.');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleOAuthClick = (provider: 'google' | 'github') => {
    if (!providers[provider]) {
      toast(
        `Chức năng ${provider === 'google' ? 'Google' : 'GitHub'} OAuth đã sẵn sàng — chỉ cần thêm Client ID/Secret trên Vercel!`,
        'info',
      );
      return;
    }
    window.location.href = `/api/auth/oauth/${provider}`;
  };

  return (
    <AuthShell
      badge="Chào mừng trở lại"
      title="Đăng nhập"
      subtitle="Chọn phương thức đăng nhập nhanh hoặc dùng tài khoản CineFlow của bạn."
    >
      {/* Social & Instant Demo Buttons */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={demoLoading}
          data-testid="demo-login-btn"
          className="starlight-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition disabled:opacity-60"
        >
          {demoLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4 fill-[#030a18]" />
          )}
          Trải nghiệm nhanh 1 chạm (Tài khoản Demo)
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleOAuthClick('google')}
            className="flex items-center justify-center gap-2 rounded-xl border border-sky-200/18 bg-[#040b1d]/85 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-sky-300/45 hover:bg-sky-950/50"
          >
            <GoogleIcon />
            Google
          </button>
          <button
            type="button"
            onClick={() => handleOAuthClick('github')}
            className="flex items-center justify-center gap-2 rounded-xl border border-sky-200/18 bg-[#040b1d]/85 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-sky-300/45 hover:bg-sky-950/50"
          >
            <GitHubIcon />
            GitHub
          </button>
        </div>
      </div>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-sky-200/12" />
        <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
          hoặc bằng email
        </span>
        <div className="h-px flex-1 bg-sky-200/12" />
      </div>

      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-400/35 bg-emerald-950/45 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-400/35 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-sky-100/90">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="demo@cineflow.local"
            className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/85 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="text-xs font-medium text-sky-100/90">
              Mật khẩu
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-sky-300 transition hover:text-sky-200 hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/85 py-2.5 pr-11 pl-4 text-sm text-white outline-none transition focus:border-sky-300/60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-sky-200"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl border border-sky-300/35 bg-sky-300/15 py-2.5 text-sm font-bold text-sky-100 transition hover:bg-sky-300/25 disabled:opacity-50"
        >
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập bằng Email'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-400">
        Chưa có tài khoản?{' '}
        <Link href="/register" className="font-semibold text-sky-300 hover:underline">
          Đăng ký miễn phí ngay
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-96 max-w-5xl animate-pulse rounded-3xl bg-[#0a1733]/60" />}>
      <LoginContent />
    </Suspense>
  );
}
