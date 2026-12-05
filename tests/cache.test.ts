import { describe, it, expect, vi, afterEach } from 'vitest';
import { clearCached, getCached, setCached } from '@/lib/cache';

describe('Frontend client cache', () => {
  afterEach(() => {
    vi.useRealTimers();
    clearCached();
  });

  it('stores and retrieves data before TTL expires', () => {
    setCached('movies:all', [{ id: '1' }], 10_000);
    expect(getCached('movies:all')).toEqual([{ id: '1' }]);
  });

  it('returns null once TTL has expired', () => {
    vi.useFakeTimers();
    setCached('genres:all', ['Action'], 500);
    vi.advanceTimersByTime(501);
    expect(getCached('genres:all')).toBeNull();
  });

  it('clears only keys matching a prefix or clears all keys', () => {
    setCached('movies:a', 1, 10_000);
    setCached('movies:b', 2, 10_000);
    setCached('genres:all', 3, 10_000);

    clearCached('movies:');
    expect(getCached('movies:a')).toBeNull();
    expect(getCached('movies:b')).toBeNull();
    expect(getCached('genres:all')).toBe(3);

    clearCached();
    expect(getCached('genres:all')).toBeNull();
  });
});
