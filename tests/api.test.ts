import { describe, it, expect, vi, afterEach } from 'vitest';
import { ApiError, apiFetch, extractYoutubeEmbedUrl, formatDuration } from '@/lib/api';

describe('formatDuration', () => {
  it('formats seconds under 1 hour as m:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(599.9)).toBe('9:59');
  });

  it('formats 1 hour or more as h:mm:ss', () => {
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('safely handles negative, NaN, and Infinity inputs', () => {
    expect(formatDuration(-42)).toBe('0:00');
    expect(formatDuration(Number.NaN)).toBe('0:00');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('0:00');
  });
});

describe('ApiError', () => {
  it('preserves HTTP status, message, and field details', () => {
    const err = new ApiError(400, 'Validation failed', { email: ['Email không hợp lệ'] });
    expect(err.status).toBe(400);
    expect(err.message).toBe('Validation failed');
    expect(err.details?.email).toEqual(['Email không hợp lệ']);
  });
});

describe('apiFetch', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns parsed JSON on successful response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    const res = await apiFetch<{ ok: boolean }>('/api/health');
    expect(res).toEqual({ ok: true });
  });

  it('automatically refreshes session on 401 and retries original request once', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Expired' }), { status: 401 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ user: { id: 'u1' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ history: [] }), { status: 200 }));

    vi.stubGlobal('fetch', fetchMock);

    const res = await apiFetch<{ history: unknown[] }>('/api/history');
    expect(res).toEqual({ history: [] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/refresh');
  });

  it('throws ApiError with server message on failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Không tìm thấy phim.' }), { status: 404 }),
      ),
    );

    await expect(apiFetch('/api/movies/missing')).rejects.toMatchObject({
      status: 404,
      message: 'Không tìm thấy phim.',
    });
  });
});

describe('extractYoutubeEmbedUrl', () => {
  it('extracts nocookie embed URL from youtube.com and youtu.be links', () => {
    expect(extractYoutubeEmbedUrl('https://www.youtube.com/watch?v=R6MlUcmOul8')).toContain(
      'youtube-nocookie.com/embed/R6MlUcmOul8',
    );
    expect(extractYoutubeEmbedUrl('https://youtu.be/YE7VzlLtp-4')).toContain(
      'youtube-nocookie.com/embed/YE7VzlLtp-4',
    );
  });

  it('returns null for invalid or non-youtube URLs', () => {
    expect(extractYoutubeEmbedUrl(null)).toBeNull();
    expect(extractYoutubeEmbedUrl('https://example.com/video.mp4')).toBeNull();
  });
});
