'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(name, email, password);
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
    <div className="glass-panel mx-auto mt-10 max-w-md rounded-3xl p-8 shadow-[0_20px_60px_rgba(3,10,28,0.85)]">
      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1 text-xs text-sky-200">
        <Sparkles className="h-3.5 w-3.5" />
        Thành viên mới
      </div>
      <h1 className="text-2xl font-bold text-white">Tạo tài khoản</h1>
      <p className="mt-1 text-sm text-slate-400">
        Miễn phí — tự động lưu tiến độ xem phim của bạn.
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-400/35 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-sky-100/90">Tên hiển thị</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nguyễn Văn A"
            className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sky-100/90">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sky-100/90">
            Mật khẩu (tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số)
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Ví dụ: CineFlow2026"
            className="w-full rounded-xl border border-sky-200/15 bg-[#040b1d]/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-300/60"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="starlight-btn w-full rounded-full py-2.5 text-sm font-bold transition disabled:opacity-50"
        >
          {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-400">
        Đã có tài khoản?{' '}
        <Link href="/login" className="text-sky-300 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
