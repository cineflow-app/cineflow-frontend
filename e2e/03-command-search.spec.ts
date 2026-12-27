import { expect, test } from '@playwright/test';

test.describe('03 — Command Search (Ctrl+K) & Accent-Insensitive Vietnamese Search', () => {
  test('Opens via navbar button and Escape closes cleanly', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Tìm kiếm phim/i }).click();

    const dialog = page.getByRole('dialog', { name: /Tìm kiếm phim toàn cục/i });
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('Opens via Ctrl+K, matches accent-insensitive Vietnamese query and navigates to movie', async ({
    page,
  }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');

    const dialog = page.getByRole('dialog', { name: /Tìm kiếm phim toàn cục/i });
    await expect(dialog).toBeVisible();

    const searchInput = dialog.locator('input');
    await searchInput.fill('chuyen sinh');
    await expect(dialog.getByText(/Chuyển Sinh/i).first()).toBeVisible({ timeout: 15_000 });

    const firstLink = dialog.locator('a[href^="/movies/"], a[href^="/watch/"]').first();
    await firstLink.click();
    await page.waitForURL(
      (url) => url.pathname.startsWith('/movies/') || url.pathname.startsWith('/watch/'),
      { timeout: 20_000 },
    );
  });
});
