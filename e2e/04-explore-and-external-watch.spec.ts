import { expect, test } from '@playwright/test';

test.describe('04 — Explore Tabs, Filters, YouTube HD Watch & Archive Watch', () => {
  test('All Explore tabs, region pills, sort dropdowns and archive categories work with 0 TMDB tab', async ({
    page,
  }) => {
    await page.goto('/explore');
    await expect(page.getByRole('button', { name: /TMDB/i })).toHaveCount(0);

    // Tab 1: Anime Vietsub HD
    await page.getByRole('button', { name: /Anime Vietsub HD/i }).click();
    await expect(page.locator('a[href^="/watch/youtube/"]').first()).toBeVisible({
      timeout: 15_000,
    });

    // Tab 2: Vietnam & International HD + Sort select + Region pills
    await page.getByRole('button', { name: /Việt Nam & Quốc Tế HD/i }).click();
    await page.getByRole('button', { name: 'Phim Việt Nam Full HD' }).click();
    await page.getByLabel('Sắp xếp phim Việt Nam và Quốc tế').selectOption('newest');
    await expect(page.locator('a[href^="/watch/youtube/"]').first()).toBeVisible({
      timeout: 15_000,
    });

    // Open a YouTube movie directly from Explore
    await page.locator('a[href^="/watch/youtube/"]').first().click();
    await page.waitForURL((u) => u.pathname.startsWith('/watch/youtube/'), { timeout: 20_000 });
    await expect(page.locator('iframe').first()).toBeVisible({ timeout: 15_000 });

    // Return to Explore -> Tab 3: Kho Phim Mở Rộng (Internet Archive)
    await page.goto('/explore');
    await page.getByRole('button', { name: /Kho Phim Mở Rộng/i }).click();
    await expect(page.getByLabel('Sắp xếp kho phim kinh điển')).toBeVisible();
    await page.getByRole('button', { name: 'Hoạt hình' }).click();
  });
});
