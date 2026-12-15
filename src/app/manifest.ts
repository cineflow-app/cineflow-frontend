import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CineFlow — Rạp Phim Dưới Bầu Trời Đêm',
    short_name: 'CineFlow',
    description:
      'Ứng dụng xem phim & Anime Vietsub Full HD với giao diện Obsidian Aurora, tìm kiếm không dấu và đồng bộ tiến độ xuyên thiết bị.',
    start_url: '/',
    display: 'standalone',
    background_color: '#04050a',
    theme_color: '#060712',
    lang: 'vi',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/images/brand-icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
