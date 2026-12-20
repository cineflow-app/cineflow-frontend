'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import { AuthShell } from '@/components/auth/AuthShell';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const tokenFromUrl = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checks = useMemo(
    () => ({
      length: newPassword.length >= 8,
      upper: /[A-Z]/.test(newPassword),
      lower: /[a-z]/.test(newPassword),
      digit: /[0-9]/.test(newPassword),
    }),
    [newPassword],
  );

  const score =
    (checks.length ? 1 : 0) +
    (checks.upper ? 1 : 0) +
    (checks.lower ? 1 : 0) +
    (checks.digit ? 1 : 0);

  const isPasswordValid = score === 4 && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenFromUrl) {
      setError('Thiếu mã khôi phục hợp lệ trong liên kết.');
      return;
    }
    if (!isPasswordValid) {
      setError('Mật khẩu chưa đạt yêu cầu hoặc chưa khớp.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: tokenFromUrl, newPassword }),
      });
      toast('Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.');
      router.push('/login?reset=success');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!tokenFromUrl) {
    return (
      <AuthShell
        badge="Liên kết không hợp lệ"
        title="Thiếu mã khôi phục"
        subtitle="Liên kết đặt lại mật khẩu thiếu mã xác thực hoặc đã bị cắt ngắn."
      >
        <div className="space-y-4 text-center">
          <p className="text-sm text-slate-300">
            Vui lòng yêu cầu gửi lại liên kết mới từ trang Quên mật khẩu.
          </p>
          <Link
            href="/forgot-password"
            className="starlight-btn inline-flex w-full items-center justify-center rounded-xl py-2.5 text-sm font-bold"
          >
            Yêu cầu liên kết mới
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      badge="Bảo mật tài khoản"
      title="Đặt lại mật khẩu"
      subtitle="Tạo mật khẩu mới mạnh hơn. Toàn bộ các phiên đăng nhập cũ sẽ tự động được đăng xuất."
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-400/35 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reset-password" className="mb-1.5 block text-xs font-medium text-sky-100/90">
            Mật khẩu mới
          </label>
          <div className="relative">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Ít nhất 8 ký tự, chữ hoa, thường và số"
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

          {/* 4-bar strength meter */}
          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className={`h-1.5 rounded-full transition ${
                  score >= level
                    ? score === 4
                      ? 'bg-emerald-400'
                      : score >= 2
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                    : 'bg-slate-800'
                }`}
              />
            ))}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-slate-400">
            {[
              { ok: checks.length, label: 'Tối thiểu 8 ký tự' },
              { ok: checks.upper, label: 'Ít nhất 1 chữ hoa' },
              { ok: checks.lower, label: 'Ít nhất 1 chữ thường' },
              { ok: checks.digit, label: 'Ít nhất 1 chữ số' },
            ].map((item) => (
              <span
                key={item.label}
                className={`inline-flex items-center gap-1 ${item.ok ? 'text-emerald-300' : ''}`}
              >
                <Check className="h-3 w-3" />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="reset-confirm-password"
            className="mb-1.5 block text-xs font-medium text-sky-100/90"
          >
            Xác nhận mật khẩu mới
          </label>
          <input
            id="reset-confirm-password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
            className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/85 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60"
          />
          {confirmPassword && confirmPassword !== newPassword && (
            <p className="mt-1 text-xs text-rose-300">Mật khẩu xác nhận chưa khớp.</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || !isPasswordValid}
          className="starlight-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang cập nhật mật khẩu...
            </>
          ) : (
            <>
              <KeyRound className="h-4 w-4" />
              Xác nhận đổi mật khẩu
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto mt-10 h-96 max-w-5xl animate-pulse rounded-3xl bg-[#0a1733]/60" />
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
