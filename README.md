# CineFlow Frontend

Giao diện web xem phim **CineFlow** xây dựng bằng **Next.js (App Router, React 19) + TypeScript + Tailwind CSS v4 + HLS.js**, thiết kế theo phong cách **bầu trời đêm ngắm sao (Pale Sky Blue / Starlight)**.

## Tính năng nổi bật
- **Giao diện trời đêm ngắm sao:** Nền sao lấp lánh nhiều tầng (`StarfieldBackground`), ánh sáng cực quang xanh nhạt, hiệu ứng kính mờ glassmorphism, hỗ trợ `prefers-reduced-motion` và menu mobile responsive.
- **Trình phát HLS (`.m3u8` / `.mp4`):** Tự động đồng bộ tiến độ xem về PostgreSQL định kỳ, tự động tua lại đúng vị trí đang dở khi mở lại, hỗ trợ phím tắt (`Space`, `←`/`→`, `F`).
- **Same-Origin API Proxy:** Proxy `/api/*` sang Backend qua `next.config.ts` để `HttpOnly` cookie hoạt động ổn định trên mọi trình duyệt.

## Chạy Local (Development)

```powershell
cp .env.example .env.local
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000` (đảm bảo Backend đang chạy tại `http://localhost:4000` hoặc cập nhật `BACKEND_INTERNAL_URL` trong `.env.local`).

## Kiểm thử & Build
```powershell
npm run typecheck
npm test
npm run build
```
