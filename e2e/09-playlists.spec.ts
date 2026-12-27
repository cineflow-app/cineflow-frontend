import { expect, test } from '@playwright/test';
import { loginAsDemo } from './helpers';

test.describe('09 — Custom Playlists: Create, View Detail, Share, Confirm Delete & Trending API', () => {
  test('Top 10 Trending API returns ranked movies and Playlists full button lifecycle works', async ({
    page,
    request,
  }) => {
    const trendingRes = await request.get('/api/movies/trending?limit=10');
    expect(trendingRes.status()).toBe(200);
    const trending = await trendingRes.json();
    expect(Array.isArray(trending.movies)).toBe(true);
    expect(trending.movies.length).toBeGreaterThan(0);

    // Public playlists view
    await page.goto('/playlists');
    await expect(page.getByRole('heading', { name: /Bộ sưu tập phim/i })).toBeVisible();

    await loginAsDemo(page);
    await page.goto('/playlists');

    // Create new public playlist
    const uniqueTitle = `E2E Playlist ${Date.now()}`;
    await page.locator('input[placeholder*="Tên bộ sưu tập"]').fill(uniqueTitle);
    await page.locator('input[placeholder*="Mô tả ngắn"]').fill('Danh sách kiểm thử tự động');
    await page.getByRole('button', { name: /Tạo mới/i }).click();

    await expect(page.getByRole('heading', { name: uniqueTitle }).first()).toBeVisible({
      timeout: 15_000,
    });

    // Open playlist detail page & click Share button
    await page.getByRole('heading', { name: uniqueTitle }).first().click();
    await page.waitForURL((u) => u.pathname.startsWith('/playlists/'), { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: uniqueTitle })).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: /Chia sẻ bộ sưu tập/i }).click();

    // Return to /playlists -> test Delete ConfirmDialog Cancel then Confirm
    await page.getByRole('link', { name: /Quay lại Bộ sưu tập/i }).click();
    await page.waitForURL((u) => u.pathname === '/playlists', { timeout: 15_000 });

    const card = page.locator('.glass-panel', { hasText: uniqueTitle }).first();
    await card.getByRole('button', { name: 'Xóa bộ sưu tập' }).click();

    // Cancel keeps playlist intact
    await page.getByRole('button', { name: 'Hủy' }).click();
    await expect(page.getByRole('heading', { name: uniqueTitle }).first()).toBeVisible();

    // Confirm deletes playlist cleanly
    await card.getByRole('button', { name: 'Xóa bộ sưu tập' }).click();
    await page.getByRole('button', { name: 'Xóa bộ sưu tập' }).last().click();
    await expect(page.getByRole('heading', { name: uniqueTitle })).toHaveCount(0, {
      timeout: 10_000,
    });
  });
});
