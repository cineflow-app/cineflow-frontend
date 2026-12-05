'use client';

import type { ReactNode } from 'react';
import { Clock, Film, ShieldCheck, Sparkles } from 'lucide-react';

interface AuthShellProps {
  badge: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ badge, title, subtitle, children }: AuthShellProps) {
  return (
    <div className="mx-auto my-6 max-w-5xl">
      <div className="glass-panel grid overflow-hidden rounded-3xl shadow-[0_28px_90px_rgba(3,10,28,0.9)] lg:grid-cols-[1.05fr_1fr]">
        {/* Left Starlight Cinema Showcase */}
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-sky-200/12 bg-gradient-to-br from-[#0b1f44]/90 via-[#061129]/95 to-[#030816] p-10 lg:flex">
          <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-sky-400/18 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-indigo-500/18 blur-3xl" />

          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2.5">
              <img
                src="/images/brand-icon.svg"
                alt="CineFlow"
                width={38}
                height={38}
                className="h-9 w-9 rounded-xl shadow-[0_0_20px_rgba(125,211,252,0.35)]"
              />
              <span className="text-xl font-extrabold tracking-tight text-white">
                Cine<span className="text-sky-300">Flow</span>
              </span>
            </div>

            <div className="space-y-3 pt-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/12 px-3 py-1 text-xs font-semibold text-sky-200">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                Rạp Phim Dưới Bầu Trời Đêm
              </span>
              <h2 className="starlight-text text-3xl leading-tight font-extrabold">
                Hàng chục nghìn bộ phim, phát mượt trên mọi thiết bị.
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Trải nghiệm không gian xem phim tối dịu mắt chuẩn điện ảnh với trình phát HLS nâng
                cao, tự động lưu mốc thời gian và kho phim miễn phí vô hạn.
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-3 pt-8">
            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/12 bg-[#040a1a]/60 p-3.5">
              <Film className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div>
                <p className="text-xs font-semibold text-white">Kho phim 30.000+ tựa phim thật</p>
                <p className="text-[11px] text-slate-400">
                  Xem Full miễn phí, chọn chất lượng HLS, phụ đề .vtt/.srt & chế độ rạp chiếu.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/12 bg-[#040a1a]/60 p-3.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div>
                <p className="text-xs font-semibold text-white">Đồng bộ tiến độ & Yêu thích</p>
                <p className="text-[11px] text-slate-400">
                  Tự động lưu đúng giây đang xem dở và đồng bộ danh sách yêu thích.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/12 bg-[#040a1a]/60 p-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <div>
                <p className="text-xs font-semibold text-white">Bảo mật chuẩn OWASP</p>
                <p className="text-[11px] text-slate-400">
                  Argon2id, HttpOnly Refresh Token Rotation & quản lý phiên thiết bị từ xa.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-7 sm:p-10">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1 text-xs font-semibold text-sky-200">
            <Sparkles className="h-3.5 w-3.5" />
            {badge}
          </div>
          <h1 className="starlight-text text-2xl font-extrabold sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
