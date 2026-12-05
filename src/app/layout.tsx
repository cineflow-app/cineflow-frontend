import type { Metadata } from 'next';
import { AuthProvider } from '@/hooks/useAuth';
import { Navbar } from '@/components/Navbar';
import { StarfieldBackground } from '@/components/StarfieldBackground';
import './globals.css';

export const metadata: Metadata = {
  title: 'CineFlow — Rạp Phim Dưới Bầu Trời Đêm',
  description:
    'Ứng dụng web xem phim full-stack với giao diện bầu trời đêm xanh nhạt, phát HLS mượt mà và tự động lưu lịch sử xem.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen text-slate-100 antialiased selection:bg-sky-300/30 selection:text-sky-100">
        <StarfieldBackground />
        <AuthProvider>
          <Navbar />
          <main className="mx-auto min-h-[calc(100vh-11rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </main>
          <footer className="mt-16 border-t border-sky-200/10 bg-[#030816]/60 py-8 text-center text-xs text-slate-400 backdrop-blur-md">
            <p className="text-sky-200/80">
              ✦ CineFlow — Rạp phim dưới bầu trời sao ✦
            </p>
            <p className="mt-1 text-slate-500">
              Next.js App Router • Fastify TypeScript • PostgreSQL • HLS Streaming
            </p>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
