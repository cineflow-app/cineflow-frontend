import { expect, test } from '@playwright/test';
import { loginAsDemo } from './helpers';

test.describe('05 — Movie Detail Buttons, Scroll-to-Top, Watchlist/Playlist Modals & Watch Player', () => {
  test('Scroll-to-top holds when opening movies from Home, RelatedMovies, and Watch page', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const movieLinks = page.locator('a[href^="/movies/"]:has(h3)');
    await expect(movieLinks.first()).toBeVisible({ timeout: 20_000 });

    await page.evaluate(() => window.scrollTo(0, Math.min(1400, document.body.scrollHeight)));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);

    const count = await movieLinks.count();
    await movieLinks.nth(Math.min(count - 1, 6)).click();
    await page.waitForURL((url) => url.pathname.startsWith('/movies/'), { timeout: 20_000 });
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50);

    // Click related movie at bottom -> must reset scroll to top
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(350);
    const relatedLink = page.locator('a[href^="/movies/"]:has(h3)').first();
    if ((await relatedLink.count()) > 0 && (await relatedLink.isVisible())) {
      const prevPath = new URL(page.url()).pathname;
      await relatedLink.click();
      await page.waitForURL(
        (u) => u.pathname.startsWith('/movies/') && u.pathname !== prevPath,
        { timeout: 20_000 },
      );
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(600);
      expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50);
    }

    // Watch page loads player at top
    await page.goto('/watch/bo-gia-web-drama-full');
    await expect(page.locator('iframe[title="CineFlow YouTube Full HD Player"]')).toBeVisible({
      timeout: 15_000,
    });
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50);
  });

  test('Movie Detail interactive buttons: Watchlist toggle, SaveToPlaylist modal, Share button', async ({
    page,
  }) => {
    await loginAsDemo(page);
    await page.goto('/movies/bo-gia-web-drama-full');
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 });

    // Watchlist toggle button (add & restore cleanly)
    const addBtn = page.getByRole('button', { name: 'Thêm vào yêu thích' });
    const savedBtn = page.getByRole('button', { name: 'Đã lưu yêu thích' });
    if ((await addBtn.count()) > 0) {
      await addBtn.click();
      await expect(savedBtn).toBeVisible({ timeout: 10_000 });
      await savedBtn.click();
      await expect(addBtn).toBeVisible({ timeout: 10_000 });
    } else {
      await savedBtn.click();
      await expect(addBtn).toBeVisible({ timeout: 10_000 });
      await addBtn.click();
      await expect(savedBtn).toBeVisible({ timeout: 10_000 });
    }

    // Save to Playlist modal open & close button
    await page.getByRole('button', { name: 'Bộ sưu tập' }).click();
    const plModal = page.getByRole('dialog', { name: 'Lưu vào bộ sưu tập' });
    await expect(plModal).toBeVisible({ timeout: 10_000 });
    await plModal.getByRole('button', { name: 'Đóng hộp thoại' }).click();
    await expect(plModal).toHaveCount(0);

    // Share button works without crashing
    await page.getByRole('button', { name: 'Chia sẻ' }).click();
  });
});
