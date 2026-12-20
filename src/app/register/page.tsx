'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { AuthShell } from '@/components/auth/AuthShell';
import { getOAuthErrorMessage, SocialAuthButtons } from '@/components/auth/SocialAuthButtons';

function RegisterContent() {
  const { register } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const errParam = searchParams.get('error');
    if (errParam) {
      setError(getOAuthErrorMessage(errParam));
    }
  }, [searchParams]);

  const checks = useMemo(
    () => ({
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      digit: /[0-9]/.test(password),
    }),
    [password],
  );
  const score = Object.values(checks).filter(Boolean).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(name, email, password);
      toast('Tạo tài khoản thành công! Chào mừng đến với CineFlow.');
      router.push('/');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstDetail = err.details ? Object.values(err.details).flat()[0] : null;
        setError(firstDetail || err.message);
      } else {
        setError('Đăng ký thất bại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      badge="Thành viên mới"
      title="Tạo tài khoản"
      subtitle="Đăng ký nhanh bằng Google, Facebook, Discord, GitHub hoặc email — miễn phí 100%."
    >
      {/* Quick Social Registration */}
      <SocialAuthButtons mode="register" />

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-sky-200/12" />
        <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
          hoặc đăng ký bằng email
        </span>
        <div className="h-px flex-1 bg-sky-200/12" />
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-400/35 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="mb-1.5 block text-xs font-medium text-sky-100/90">
            Tên hiển thị
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nguyễn Văn A"
            className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/85 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1.5 block text-xs font-medium text-sky-100/90">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/85 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="mb-1.5 block text-xs font-medium text-sky-100/90"
          >
            Mật khẩu
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ví dụ: CineFlow2026"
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

          {/* Live Password Strength Meter */}
          <div className="mt-2.5 space-y-2">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((bar) => (
                <div
                  key={bar}
                  className={`h-1.5 rounded-full transition-all ${
                    score >= bar
                      ? score === 4
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
                        : score >= 2
                          ? 'bg-sky-400'
                          : 'bg-amber-400'
                      : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              {[
                { ok: checks.length, label: 'Tối thiểu 8 ký tự' },
                { ok: checks.upper, label: 'Có chữ in hoa (A-Z)' },
                { ok: checks.lower, label: 'Có chữ thường (a-z)' },
                { ok: checks.digit, label: 'Có chữ số (0-9)' },
              ].map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex items-center gap-1 ${
                    item.ok ? 'text-emerald-300' : 'text-slate-500'
                  }`}
                >
                  <Check className={`h-3 w-3 ${item.ok ? 'opacity-100' : 'opacity-30'}`} />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || score < 4}
          className="starlight-btn w-full rounded-xl py-2.5 text-sm font-bold transition disabled:opacity-50"
        >
          {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản ngay'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-400">
        Đã có tài khoản?{' '}
        <Link href="/login" className="font-semibold text-sky-300 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-96 max-w-5xl animate-pulse rounded-3xl bg-[#0a1733]/60" />}>
      <RegisterContent />
    </Suspense>
  );
}
