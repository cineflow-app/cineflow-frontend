'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bookmark,
  Clock,
  Compass,
  FolderHeart,
  LogOut,
  Menu,
  Search,
  Shield,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { CommandSearch } from '@/components/layout/CommandSearch';

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push('/');
    router.refresh();
  };

  const navLinkClass = (href: string, mobile = false) =>
    `flex items-center gap-2 rounded-full font-medium transition-all ${
      mobile ? 'min-h-[44px] px-4 py-2.5 text-sm' : 'px-3.5 py-1.5 text-sm'
    } ${
      pathname === href
        ? 'bg-indigo-500/18 text-cyan-200 ring-1 ring-indigo-400/45 shadow-[0_0_20px_rgba(99,102,241,0.25)]'
        : 'text-slate-300 hover:bg-white/6 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#060712]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-xl font-bold tracking-tight text-white"
          >
            <img
              src="/images/brand-icon.svg"
              alt="CineFlow logo"
              width={32}
              height={32}
              className="h-8 w-8 rounded-xl shadow-[0_0_16px_rgba(125,211,252,0.28)] transition group-hover:scale-105"
            />
            <span>
              Cine
              <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-cyan-300 bg-clip-text text-transparent">
                Flow
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex">
            <Link href="/" className={navLinkClass('/')}>
              Trang chủ
            </Link>
            <Link href="/explore" className={navLinkClass('/explore')}>
              <Compass className="h-4 w-4" />
              Khám phá
            </Link>
            <Link href="/playlists" className={navLinkClass('/playlists')}>
              <FolderHeart className="h-4 w-4" />
              Bộ sưu tập
            </Link>
            <Link href="/party" className={navLinkClass('/party')}>
              <Users className="h-4 w-4" />
              Xem chung
            </Link>
            {user && (
              <>
                <Link href="/history" className={navLinkClass('/history')}>
                  <Clock className="h-4 w-4" />
                  Lịch sử xem
                </Link>
                <Link href="/watchlist" className={navLinkClass('/watchlist')}>
                  <Bookmark className="h-4 w-4" />
                  Yêu thích
                </Link>
              </>
            )}
            {user?.role === 'ADMIN' && (
              <Link href="/admin" className={navLinkClass('/admin')}>
                <Shield className="h-4 w-4" />
                Quản trị
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Tìm kiếm phim (Ctrl+K)"
            className="inline-flex items-center gap-2 rounded-full border border-sky-200/15 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-300/40 hover:bg-sky-950/60 hover:text-sky-100"
          >
            <Search className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden lg:inline">Tìm nhanh...</span>
            <kbd className="hidden rounded border border-sky-200/15 bg-[#040a1a] px-1.5 py-0.5 font-mono text-[10px] text-sky-200/80 lg:inline">
              Ctrl K
            </kbd>
          </button>

          {user ? (
            <>
              <Link
                href="/account"
                className="hidden items-center gap-2 rounded-full border border-sky-200/15 bg-sky-950/50 px-3.5 py-1.5 text-xs text-sky-100 transition hover:border-sky-300/45 hover:bg-sky-900/60 sm:flex"
              >
                <UserIcon className="h-3.5 w-3.5 text-sky-300" />
                <span>{user.name}</span>
                {user.role === 'ADMIN' && (
                  <span className="rounded-full bg-sky-300/20 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                    ADMIN
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden items-center gap-1.5 rounded-full border border-sky-200/15 bg-slate-900/60 px-3.5 py-1.5 text-sm text-slate-200 transition hover:border-sky-300/35 hover:bg-sky-950/60 hover:text-white sm:flex"
              >
                <LogOut className="h-4 w-4" />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="rounded-full px-4 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-sky-200/10 hover:text-white"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="starlight-btn rounded-full px-4 py-1.5 text-sm font-semibold transition"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200/15 bg-slate-900/60 text-sky-200 transition hover:border-sky-300/40 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-sky-200/10 bg-[#050d21]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              aria-current={pathname === '/' ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/', true)}
            >
              Trang chủ
            </Link>
            <Link
              href="/explore"
              aria-current={pathname === '/explore' ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/explore', true)}
            >
              <Compass className="h-4 w-4" />
              Khám phá
            </Link>
            <Link
              href="/playlists"
              aria-current={pathname === '/playlists' ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/playlists', true)}
            >
              <FolderHeart className="h-4 w-4" />
              Bộ sưu tập
            </Link>
            <Link
              href="/party"
              aria-current={pathname === '/party' ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/party', true)}
            >
              <Users className="h-4 w-4" />
              Xem chung
            </Link>
            {user && (
              <>
                <Link
                  href="/history"
                  aria-current={pathname === '/history' ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/history', true)}
                >
                  <Clock className="h-4 w-4" />
                  Lịch sử xem
                </Link>
                <Link
                  href="/watchlist"
                  aria-current={pathname === '/watchlist' ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/watchlist', true)}
                >
                  <Bookmark className="h-4 w-4" />
                  Yêu thích
                </Link>
                <Link
                  href="/account"
                  aria-current={pathname === '/account' ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/account', true)}
                >
                  <UserIcon className="h-4 w-4" />
                  Tài khoản ({user.name})
                </Link>
              </>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                aria-current={pathname === '/admin' ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass('/admin', true)}
              >
                <Shield className="h-4 w-4" />
                Quản trị
              </Link>
            )}
            <div className="mt-2 border-t border-sky-200/10 pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-sky-200/15 bg-sky-950/40 py-2.5 text-sm font-medium text-sky-100 transition hover:border-sky-300/40"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </button>
              ) : (
                <div className="flex gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-sky-200/15 text-sm font-medium text-slate-200"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="starlight-btn flex min-h-[44px] flex-1 items-center justify-center rounded-xl text-sm font-semibold"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
