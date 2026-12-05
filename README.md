# CineFlow Frontend

[![Live Demo](https://img.shields.io/badge/Live_Demo-cineflow--frontend.vercel.app-38bdf8?style=flat-square&logo=vercel&logoColor=white)](https://cineflow-frontend.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=000)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

The web application for **CineFlow** — a Netflix-inspired movie & TV streaming platform styled in a signature **Starlight Dark Mode** theme.

## ✨ Features

- **SSR + ISR Instant Loading:** Server-rendered Home (`/`) and Explore (`/explore`) pages cached at the Vercel Edge with `revalidate`, plus dynamic `generateMetadata()` for rich OpenGraph previews on `/movies/[slug]`.
- **Netflix-Style Discovery:** Auto-rotating Hero Billboard with movie poster avatars, horizontal carousels by genre, Top Ranked row, Continue Watching progress bars, Quick Preview Modal with inline YouTube trailers, and an **Infinite Scroll** feed of 30,000+ free Public Domain movies.
- **Global Command Search (`Ctrl+K`):** Instant cross-catalog search across both CineFlow PostgreSQL movies and the Internet Archive catalog directly from the Navbar.
- **Advanced Video Player (`HLS.js` + MP4):** Adaptive HLS quality selector, playback speed (`0.5x–2x`), Theater Mode (`T`), `.vtt`/`.srt` subtitle upload, Picture-in-Picture (`P`), keyboard shortcuts, automatic resume-watching sync, and **8-second Auto Next Episode** countdown for TV series.
- **User & Admin Experience:** Watchlist, Watch History, 1–10★ Ratings & Reviews, `/account` (profile edit, password change, remote device session revocation), and `/admin` (1-click bulk sync, manual CRUD, genre tags, and episode management).

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Be Vietnam Pro font, Lucide Icons
- **Video:** `hls.js` + HTML5 Media API
- **Testing:** Vitest (`tests/`)

## 🚀 Getting Started

```bash
npm install
npm run dev
```

### Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `BACKEND_INTERNAL_URL` | Base URL of `cineflow-backend` used by `/api/*` rewrites & Server Components | `http://localhost:4000` |

## 🧪 Scripts

```bash
npm run dev      # Start local dev server (http://localhost:3000)
npm run test     # Run Vitest unit test suite
npm run build    # Production Next.js build
npm run start    # Serve production build
```
