import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { AuthProvider } from '@/hooks/useAuth';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { WakeupBanner } from '@/components/ui/WakeupBanner';
import { BackToTop } from '@/components/ui/BackToTop';
import { AiChatWidget } from '@/components/ai/AiChatWidget';
import { Navbar } from '@/components/layout/Navbar';
import { PwaRegistrar } from '@/components/layout/PwaRegistrar';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { StarfieldBackground } from '@/components/layout/StarfieldBackground';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-be-vietnam',
});

export const viewport: Viewport = {
  themeColor: '#060712',
};

export const metadata: Metadata = {
  title: 'CineFlow — Rạp Phim Dưới Bầu Trời Đêm',
  description:
    'Ứng dụng web xem phim full-stack với giao diện bầu trời đêm xanh nhạt, phát HLS mượt mà và tự động lưu lịch sử xem.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'CineFlow',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`dark ${beVietnamPro.variable}`}>
      <head>
        <link rel="preconnect" href="https://archive.org" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://image.tmdb.org" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://archive.org" />
        <link rel="dns-prefetch" href="https://image.tmdb.org" />
      </head>
      <body className="min-h-screen font-sans text-slate-100 antialiased selection:bg-sky-300/30 selection:text-sky-100">
        <StarfieldBackground />
        <ScrollToTop />
        <PwaRegistrar />
        <AuthProvider>
          <ToastProvider>
            <WakeupBanner />
            <Navbar />
            <main className="animate-fade-in mx-auto min-h-[calc(100vh-11rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              {children}
            </main>
            <footer className="mt-16 border-t border-sky-200/10 bg-[#030816]/60 py-8 text-center text-xs text-slate-400 backdrop-blur-md">
              <p className="text-sky-200/80">✦ CineFlow v2.0 — Rạp phim dưới bầu trời sao ✦</p>
              <p className="mt-1 text-slate-500">
                Next.js App Router • Fastify Serverless • Neon PostgreSQL • HLS &amp; Archive Streaming
              </p>
            </footer>
            <BackToTop />
            <AiChatWidget />
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
