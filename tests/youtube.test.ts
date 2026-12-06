import { describe, expect, it } from 'vitest';
import { extractYoutubeId, getYoutubeEmbedUrl } from '@/lib/youtube';

describe('YouTube URL parser', () => {
  it('extracts video IDs from standard watch, short, embed, and shorts URLs', () => {
    expect(extractYoutubeId('https://www.youtube.com/watch?v=Lz8nvVp3MNE')).toBe('Lz8nvVp3MNE');
    expect(extractYoutubeId('https://youtu.be/JHLMP_iQWGo?t=120')).toBe('JHLMP_iQWGo');
    expect(extractYoutubeId('https://www.youtube-nocookie.com/embed/u9lj-c29dxI')).toBe('u9lj-c29dxI');
    expect(extractYoutubeId('https://m.youtube.com/shorts/UXqq0ZvbOnk')).toBe('UXqq0ZvbOnk');
  });

  it('returns null for non-YouTube URLs', () => {
    expect(extractYoutubeId('https://archive.org/download/test/movie.mp4')).toBeNull();
    expect(extractYoutubeId('https://cdn.example.com/master.m3u8')).toBeNull();
    expect(extractYoutubeId('')).toBeNull();
  });

  it('builds privacy-enhanced nocookie embed URLs', () => {
    expect(getYoutubeEmbedUrl('Lz8nvVp3MNE')).toContain(
      'https://www.youtube-nocookie.com/embed/Lz8nvVp3MNE',
    );
  });
});
