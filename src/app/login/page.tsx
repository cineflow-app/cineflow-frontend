'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, Zap } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { AuthShell } from '@/components/auth/AuthShell';
import { getOAuthErrorMessage, SocialAuthButtons } from '@/components/auth/SocialAuthButtons';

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

  useEffect(() => {
    const resetParam = searchParams.get('reset');
    if (resetParam === 'success') {
      setNotice('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.');
    }

    const errParam = searchParams.get('error');
    if (errParam) {
      setError(getOAuthErrorMessage(errParam));
    }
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

  return (
    <AuthShell
      badge="Chào mừng trở lại"
      title="Đăng nhập"
      subtitle="Chọn phương thức đăng nhập nhanh bằng mạng xã hội hoặc dùng tài khoản CineFlow."
    >
      {/* Social & Instant Demo Buttons */}
      <div className="space-y-3">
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

        <SocialAuthButtons mode="login" />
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
