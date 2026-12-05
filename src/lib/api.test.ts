import { describe, it, expect } from 'vitest';
import { ApiError, formatDuration } from './api';

describe('formatDuration', () => {
  it('formats seconds under 1 hour as m:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(599)).toBe('9:59');
  });

  it('formats 1 hour or more as h:mm:ss', () => {
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('clamps negative values safely to 0:00', () => {
    expect(formatDuration(-42)).toBe('0:00');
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
