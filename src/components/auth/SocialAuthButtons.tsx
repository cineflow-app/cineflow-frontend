'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export type SocialProviderId = 'google' | 'facebook' | 'discord' | 'github';

export interface AuthProvidersResponse {
  google: boolean;
  facebook: boolean;
  discord: boolean;
  github: boolean;
  emailReset?: boolean;
  demo?: boolean;
}

export const SOCIAL_PROVIDERS: ReadonlyArray<{
  id: SocialProviderId;
  label: string;
  envHint: string;
  hoverClass: string;
}> = [
  {
    id: 'google',
    label: 'Google',
    envHint: 'GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET',
    hoverClass: 'hover:border-sky-300/50 hover:bg-sky-950/55',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    envHint: 'FACEBOOK_CLIENT_ID / FACEBOOK_CLIENT_SECRET',
    hoverClass: 'hover:border-[#1877F2]/60 hover:bg-[#1877F2]/15',
  },
  {
    id: 'discord',
    label: 'Discord',
    envHint: 'DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET',
    hoverClass: 'hover:border-[#5865F2]/60 hover:bg-[#5865F2]/15',
  },
  {
    id: 'github',
    label: 'GitHub',
    envHint: 'GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET',
    hoverClass: 'hover:border-slate-300/45 hover:bg-slate-800/60',
  },
];

export function filterActiveSocialProviders(
  providers: Partial<Record<SocialProviderId, boolean>>,
) {
  return SOCIAL_PROVIDERS.filter((p) => Boolean(providers[p.id]));
}

export function getOAuthErrorMessage(errCode: string): string {
  const messages: Record<string, string> = {
    google_not_configured: 'Google OAuth hiện tạm ngưng. Vui lòng dùng phương thức khác.',
    facebook_not_configured: 'Facebook OAuth hiện tạm ngưng. Vui lòng dùng phương thức khác.',
    discord_not_configured: 'Discord OAuth hiện tạm ngưng. Vui lòng dùng phương thức khác.',
    github_not_configured: 'GitHub OAuth hiện tạm ngưng. Vui lòng dùng phương thức khác.',
    oauth_state_invalid: 'Phiên xác thực OAuth đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.',
    oauth_no_email: 'Không lấy được email đã xác minh từ tài khoản mạng xã hội.',
    oauth_denied: 'Bạn đã hủy cấp quyền đăng nhập từ nhà cung cấp mạng xã hội.',
    oauth_failed: 'Xác thực mạng xã hội thất bại. Vui lòng thử lại sau.',
  };
  return messages[errCode] || 'Đăng nhập bằng mạng xã hội thất bại.';
}

export function SocialProviderIcon({ provider }: { provider: SocialProviderId }) {
  switch (provider) {
    case 'google':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.86z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.93-2.89l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.31A7.22 7.22 0 0 1 4.9 12c0-.8.14-1.58.38-2.31V6.59H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.41l4-3.1z"
          />
          <path
            fill="#EA4335"
            d="M12 4.74c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.59l4 3.1C6.23 6.85 8.88 4.74 12 4.74z"
          />
        </svg>
      );
    case 'facebook':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#1877F2"
            d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.96h-1.51c-1.49 0-1.95.93-1.95 1.88v2.27h3.32l-.53 3.49h-2.79V24C19.61 23.08 24 18.09 24 12.07z"
          />
        </svg>
      );
    case 'discord':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#5865F2"
            d="M20.32 4.37a19.79 19.79 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.25a18.27 18.27 0 0 0-5.49 0c-.16-.39-.41-.87-.62-1.25a.08.08 0 0 0-.08-.04A19.74 19.74 0 0 0 3.67 4.37a.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-2a.08.08 0 0 0-.04-.11 13.11 13.11 0 0 1-1.87-.89.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.08.08 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.08.08 0 0 1 .08.01c.12.1.24.2.37.29a.08.08 0 0 1-.01.13 12.3 12.3 0 0 1-1.87.89.08.08 0 0 0-.04.11c.36.7.77 1.37 1.22 2a.08.08 0 0 0 .08.03 19.83 19.83 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42z"
          />
        </svg>
      );
    case 'github':
      return (
        <svg className="h-4 w-4 shrink-0 fill-current text-slate-100" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
        </svg>
      );
  }
}

interface SocialAuthButtonsProps {
  mode: 'login' | 'register';
  dividerLabel?: string;
}

export function SocialAuthButtons({ mode, dividerLabel }: SocialAuthButtonsProps) {
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<AuthProvidersResponse>({
    google: false,
    facebook: false,
    discord: false,
    github: false,
  });

  useEffect(() => {
    let active = true;
    void apiFetch<AuthProvidersResponse>('/api/auth/providers')
      .then((d) => {
        if (!active) return;
        setProviders({
          google: Boolean(d.google),
          facebook: Boolean(d.facebook),
          discord: Boolean(d.discord),
          github: Boolean(d.github),
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-10 w-full animate-pulse rounded-xl bg-sky-200/8" />
        {dividerLabel && (
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-sky-200/12" />
            <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
              {dividerLabel}
            </span>
            <div className="h-px flex-1 bg-sky-200/12" />
          </div>
        )}
      </div>
    );
  }

  const activeProviders = filterActiveSocialProviders(providers);
  if (activeProviders.length === 0) {
    return null;
  }

  const gridClass = activeProviders.length === 1 ? 'grid-cols-1' : 'grid-cols-2';

  return (
    <div>
      <div className="space-y-2">
        <div className={`grid gap-2.5 ${gridClass}`}>
          {activeProviders.map((provider, idx) => {
            const spanLast = activeProviders.length === 3 && idx === 2 ? 'col-span-2' : '';
            const actionText =
              activeProviders.length === 1
                ? mode === 'register'
                  ? `Đăng ký nhanh bằng ${provider.label}`
                  : `Tiếp tục với ${provider.label}`
                : provider.label;

            return (
              <a
                key={provider.id}
                href={`/api/auth/oauth/${provider.id}?intent=${mode}`}
                data-testid={`oauth-${provider.id}-btn`}
                className={`relative flex items-center justify-center gap-2 rounded-xl border border-sky-200/18 bg-[#040b1d]/85 px-3 py-2.5 text-xs font-semibold text-slate-100 transition ${provider.hoverClass} ${spanLast}`}
              >
                <SocialProviderIcon provider={provider.id} />
                <span>{actionText}</span>
              </a>
            );
          })}
        </div>
        <p className="text-center text-[11px] text-slate-400">
          {mode === 'register'
            ? 'Tự động tạo tài khoản CineFlow & đăng nhập chỉ với 1 chạm.'
            : 'Hỗ trợ đăng nhập & tự động liên kết tài khoản cùng email.'}
        </p>
      </div>

      {dividerLabel && (
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-sky-200/12" />
          <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
            {dividerLabel}
          </span>
          <div className="h-px flex-1 bg-sky-200/12" />
        </div>
      )}
    </div>
  );
}
