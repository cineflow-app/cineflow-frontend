'use client';

import { useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  Clock,
  Film,
  Radio,
  Star,
} from 'lucide-react';
import { computeCatalogAnalytics } from '@/lib/admin-analytics';
import type { Genre, Movie } from '@/types';

interface AdminAnalyticsDashboardProps {
  movies: Movie[];
  genres: Genre[];
}

export function AdminAnalyticsDashboard({ movies, genres }: AdminAnalyticsDashboardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const stats = useMemo(() => computeCatalogAnalytics(movies, genres), [movies, genres]);

  const maxGenreCount = Math.max(1, ...stats.topGenres.map((g) => g.count));
  const maxRatingCount = Math.max(1, ...stats.ratingBuckets.map((b) => b.count));

  // SVG Donut ring geometry (r = 38, circumference ≈ 238.76)
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const hlsDash = (stats.hlsPercentage / 100) * circumference;

  return (
    <section
      aria-label="Bảng phân tích kho phim CineFlow"
      className="glass-panel space-y-5 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <BarChart3 className="h-5 w-5 text-sky-300" />
            Phân tích Kho phim (Dữ liệu thực Neon DB)
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Tổng quan thể loại, phân bố điểm đánh giá và tỷ lệ nguồn phát HLS / Archive MP4.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#050d21]/80 px-3.5 py-1.5 text-xs font-medium text-sky-100 transition hover:border-sky-300/45"
        >
          {collapsed ? (
            <>
              Mở thống kê <ChevronDown className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Thu gọn <ChevronUp className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-5">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Tổng số phim</span>
                <Film className="h-4 w-4 text-sky-300" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                {stats.totalMovies}
              </p>
              <p className="mt-1 text-[11px] text-sky-200/80 tabular-nums">
                {stats.featuredCount} phim nổi bật trên Hero
              </p>
            </div>

            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Điểm trung bình</span>
                <Star className="h-4 w-4 text-sky-300" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                {stats.averageRating.toFixed(1)}
                <span className="ml-1 text-sm font-medium text-slate-400">/ 10</span>
              </p>
              <p className="mt-1 text-[11px] text-emerald-300/90 tabular-nums">
                {stats.highRatedCount} phim đạt từ 8.0★ trở lên
              </p>
            </div>

            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Tổng thời lượng</span>
                <Clock className="h-4 w-4 text-sky-300" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                {stats.totalHours}
                <span className="ml-1 text-sm font-medium text-slate-400">giờ</span>
              </p>
              <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                Sẵn sàng phát trực tuyến 24/7
              </p>
            </div>

            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Nguồn phát HLS</span>
                <Radio className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                {stats.hlsPercentage}%
              </p>
              <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                {stats.hlsCount} HLS • {stats.mp4Count} Archive MP4
              </p>
            </div>
          </div>

          {/* 3 Visual Charts Row */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Chart 1: Genre Distribution Horizontal Bar Chart */}
            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-4">
              <h3 className="text-sm font-semibold text-white">Top Thể loại trong kho</h3>
              <p className="mb-4 text-[11px] text-slate-400">Số lượng phim theo thể loại</p>
              {stats.topGenres.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">Chưa có dữ liệu thể loại.</p>
              ) : (
                <div className="space-y-3">
                  {stats.topGenres.map((g) => {
                    const widthPct = Math.max(8, Math.round((g.count / maxGenreCount) * 100));
                    return (
                      <div key={g.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-slate-200">{g.name}</span>
                          <span className="shrink-0 font-semibold text-sky-200 tabular-nums">
                            {g.count} phim ({g.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/90">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-sky-300 to-cyan-200 transition-all duration-500"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chart 2: Rating Distribution SVG Column Chart */}
            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-4">
              <h3 className="text-sm font-semibold text-white">Phân bố điểm đánh giá</h3>
              <p className="mb-4 text-[11px] text-slate-400">Số lượng phim theo thang điểm ★</p>
              <svg
                viewBox="0 0 260 150"
                role="img"
                aria-label="Biểu đồ cột phân bố điểm đánh giá phim"
                className="h-40 w-full"
              >
                <defs>
                  <linearGradient id="cfBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#bae6fd" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                </defs>
                {/* Baseline */}
                <line
                  x1="14"
                  y1="122"
                  x2="246"
                  y2="122"
                  stroke="rgba(186,230,253,0.16)"
                  strokeWidth="1"
                />
                {stats.ratingBuckets.map((bucket, idx) => {
                  const barWidth = 36;
                  const gap = 22;
                  const x = 24 + idx * (barWidth + gap);
                  const maxH = 92;
                  const h = bucket.count > 0 ? Math.max(8, (bucket.count / maxRatingCount) * maxH) : 2;
                  const y = 122 - h;
                  return (
                    <g key={bucket.label}>
                      <title>
                        {bucket.label}: {bucket.count} phim ({bucket.percentage}%)
                      </title>
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={h}
                        rx="6"
                        fill={bucket.count > 0 ? 'url(#cfBarGrad)' : 'rgba(148,163,184,0.18)'}
                      />
                      <text
                        x={x + barWidth / 2}
                        y={y - 6}
                        textAnchor="middle"
                        fill="#e0f2fe"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {bucket.count}
                      </text>
                      <text
                        x={x + barWidth / 2}
                        y="139"
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="10"
                      >
                        {bucket.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Chart 3: Stream Format Donut + Release Era Breakdown */}
            <div className="rounded-xl border border-sky-200/12 bg-[#040a1a]/75 p-4">
              <h3 className="text-sm font-semibold text-white">Định dạng &amp; Thập kỷ</h3>
              <p className="mb-3 text-[11px] text-slate-400">Cân bằng luồng phát và giai đoạn phim</p>

              <div className="flex items-center gap-4">
                <svg
                  viewBox="0 0 100 100"
                  role="img"
                  aria-label={`Tỷ lệ nguồn phát: ${stats.hlsPercentage}% HLS và ${100 - stats.hlsPercentage}% MP4`}
                  className="h-24 w-24 shrink-0"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="rgba(52, 211, 153, 0.25)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="10"
                    strokeDasharray={`${hlsDash} ${circumference}`}
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                  />
                  <text
                    x="50"
                    y="48"
                    textAnchor="middle"
                    fill="#f1f5f9"
                    fontSize="14"
                    fontWeight="800"
                  >
                    {stats.hlsPercentage}%
                  </text>
                  <text x="50" y="61" textAnchor="middle" fill="#94a3b8" fontSize="8">
                    HLS
                  </text>
                </svg>

                <div className="min-w-0 flex-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                      HLS Full HD
                    </span>
                    <span className="font-semibold text-white tabular-nums">{stats.hlsCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/60" />
                      Archive MP4
                    </span>
                    <span className="font-semibold text-white tabular-nums">{stats.mp4Count}</span>
                  </div>
                  <div className="border-t border-sky-200/10 pt-2">
                    {stats.eraBuckets.map((era) => (
                      <div
                        key={era.label}
                        className="flex items-center justify-between text-[11px] text-slate-400"
                      >
                        <span>
                          {era.label} ({era.range})
                        </span>
                        <span className="font-medium text-sky-200 tabular-nums">
                          {era.count} ({era.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
