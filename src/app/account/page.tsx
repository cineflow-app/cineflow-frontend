'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  KeyRound,
  Laptop,
  Link2,
  Loader2,
  LogOut,
  Save,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import {
  SOCIAL_PROVIDERS,
  SocialProviderIcon,
  type AuthProvidersResponse,
} from '@/components/auth/SocialAuthButtons';
import type { UserSession } from '@/types';

interface LinkedSocialAccount {
  provider: string;
  email: string | null;
  createdAt: string;
}

export default function AccountPage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [linkedAccounts, setLinkedAccounts] = useState<LinkedSocialAccount[]>([]);
  const [configuredProviders, setConfiguredProviders] = useState<Record<string, boolean>>({});

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const [sessionsRes, accountsRes, providersRes] = await Promise.all([
        apiFetch<{ sessions: UserSession[] }>('/api/auth/sessions'),
        apiFetch<{ accounts: LinkedSocialAccount[] }>('/api/auth/oauth/accounts').catch(() => ({
          accounts: [],
        })),
        apiFetch<AuthProvidersResponse>('/api/auth/providers').catch(() => ({
          google: false,
          facebook: false,
          discord: false,
          github: false,
        })),
      ]);
      setSessions(sessionsRes.sessions);
      setLinkedAccounts(accountsRes.accounts);
      setConfiguredProviders({
        google: Boolean(providersRes.google),
        facebook: Boolean(providersRes.facebook),
        discord: Boolean(providersRes.discord),
        github: Boolean(providersRes.github),
      });
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name);
      void loadSessions();
    }
  }, [user]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingName(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      });
      await refreshUser();
      toast('Đã cập nhật tên hiển thị!');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể cập nhật tên.', 'error');
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }
    setChangingPass(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('Đổi mật khẩu thành công! Các thiết bị khác đã được đăng xuất.');
      await loadSessions();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Không thể đổi mật khẩu.', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  const handleRevokeSession = async (id: string) => {
    await apiFetch(`/api/auth/sessions/${id}`, { method: 'DELETE' });
    setSessions((prev) => prev.filter((s) => s.id !== id));
    toast('Đã đăng xuất thiết bị khỏi tài khoản.', 'info');
  };

  const handleRevokeOthers = async () => {
    const res = await apiFetch<{ revokedCount: number }>('/api/auth/sessions', {
      method: 'DELETE',
    });
    toast(`Đã đăng xuất ${res.revokedCount} thiết bị khác.`, 'info');
    await loadSessions();
  };

  if (authLoading) {
    return <div className="h-48 animate-pulse rounded-3xl bg-[#0a1733]/60" />;
  }

  if (!user) {
    return (
      <div className="glass-panel rounded-3xl py-16 text-center">
        <p className="text-slate-300">Vui lòng đăng nhập để quản lý tài khoản của bạn.</p>
        <Link
          href="/login"
          className="starlight-btn mt-4 inline-block rounded-full px-6 py-2.5 text-sm font-bold"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  const inputClass =
    'w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/85 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60';

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-300/30 bg-sky-300/15 text-lg font-bold text-sky-200">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <h1 className="starlight-text text-2xl font-extrabold sm:text-3xl">Quản lý Tài khoản</h1>
          <p className="text-xs text-slate-400">
            {user.email} • Vai trò: <strong className="text-sky-200">{user.role}</strong>
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Name */}
        <form onSubmit={handleSaveName} className="glass-panel space-y-4 rounded-3xl p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <UserIcon className="h-5 w-5 text-sky-300" />
            Thông tin cá nhân
          </h2>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Email</label>
            <input disabled value={user.email} className={`${inputClass} opacity-60`} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Tên hiển thị</label>
            <input
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            className="starlight-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {savingName ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Lưu thay đổi
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="glass-panel space-y-4 rounded-3xl p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <KeyRound className="h-5 w-5 text-sky-300" />
            Đổi mật khẩu
          </h2>
          <input
            required
            type="password"
            placeholder="Mật khẩu hiện tại"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className={inputClass}
          />
          <input
            required
            type="password"
            placeholder="Mật khẩu mới (>= 8 ký tự, chữ hoa, thường, số)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputClass}
          />
          <input
            required
            type="password"
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={changingPass}
            className="starlight-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {changingPass ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            Cập nhật mật khẩu
          </button>
        </form>
      </div>

      {/* Linked Social Accounts (only shows linked or actively configured providers) */}
      {SOCIAL_PROVIDERS.some(
        (p) => linkedAccounts.some((a) => a.provider === p.id) || Boolean(configuredProviders[p.id]),
      ) && (
        <section className="glass-panel space-y-4 rounded-3xl p-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Link2 className="h-5 w-5 text-sky-300" />
              Tài khoản mạng xã hội đã liên kết
            </h2>
            <p className="text-xs text-slate-400">
              Đăng nhập 1 chạm bằng mạng xã hội cùng email sẽ tự động liên kết với tài khoản CineFlow.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {SOCIAL_PROVIDERS.filter(
              (provider) =>
                linkedAccounts.some((a) => a.provider === provider.id) ||
                Boolean(configuredProviders[provider.id]),
            ).map((provider) => {
              const linked = linkedAccounts.find((a) => a.provider === provider.id);
              return (
                <div
                  key={provider.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200/12 bg-[#040b1d]/75 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <SocialProviderIcon provider={provider.id} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{provider.label}</p>
                      <p className="truncate text-[11px] text-slate-400">
                        {linked ? linked.email || 'Đã liên kết tài khoản' : 'Sẵn sàng liên kết'}
                      </p>
                    </div>
                  </div>
                  {linked ? (
                    <span className="shrink-0 rounded-full border border-emerald-300/35 bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                      Đã liên kết
                    </span>
                  ) : (
                    <a
                      href={`/api/auth/oauth/${provider.id}?intent=login`}
                      className="shrink-0 rounded-full border border-sky-300/35 bg-sky-300/15 px-3 py-1 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-300/25"
                    >
                      Liên kết
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Sessions */}
      <section className="glass-panel space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Laptop className="h-5 w-5 text-sky-300" />
              Thiết bị đang đăng nhập ({sessions.length})
            </h2>
            <p className="text-xs text-slate-400">
              Thu hồi phiên đăng nhập từ xa nếu bạn thấy thiết bị lạ.
            </p>
          </div>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={handleRevokeOthers}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-950/40 px-4 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất tất cả thiết bị khác
            </button>
          )}
        </div>

        {loadingSessions ? (
          <div className="h-24 animate-pulse rounded-2xl bg-[#0a1733]/50" />
        ) : (
          <div className="divide-y divide-sky-200/10">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-white">{s.userAgent}</p>
                    {s.isCurrent && (
                      <span className="shrink-0 rounded-full border border-emerald-300/35 bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                        Phiên hiện tại
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    IP: {s.ipAddress} • Đăng nhập lúc{' '}
                    {new Date(s.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="rounded-xl border border-sky-200/15 p-2 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
                    title="Đăng xuất thiết bị này"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
