import { expect, test } from '@playwright/test';
import { attachErrorCollectors } from './helpers';

test.describe('01 — Navigation, Layout, BackToTop, Mobile Drawer & PWA', () => {
  test('Desktop navbar links, OWASP headers, zero broken images and zero JS/5xx errors', async ({
    page,
  }) => {
    const { pageErrors, serverErrors } = attachErrorCollectors(page);

    const response = await page.goto('/');
    expect(response?.headers()['x-content-type-options']).toBe('nosniff');
    expect(response?.headers()['x-frame-options']).toBe('SAMEORIGIN');

    // Verify all guest desktop navbar links & buttons work
    await expect(page.getByRole('link', { name: /CineFlow/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Trang chủ' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Khám phá' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Bộ sưu tập' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Xem chung' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Đăng nhập' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Đăng ký' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Tìm kiếm phim/i })).toBeVisible();

    const firstCard = page.locator('a[href^="/movies/"]').first();
    await expect(firstCard).toBeVisible({ timeout: 20_000 });

    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img'))
        .filter((img) => {
          const rect = img.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && img.complete && img.naturalWidth === 0;
        })
        .map((img) => img.src),
    );

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('; ')}`).toEqual([]);
    expect(serverErrors, `5xx errors: ${serverErrors.join('; ')}`).toEqual([]);
    expect(brokenImages, `Broken images: ${brokenImages.join(', ')}`).toEqual([]);
  });

  test('BackToTop button appears after scrolling down and returns smoothly to top', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const backToTop = page.getByRole('button', { name: 'Lên đầu trang' });
    await expect(backToTop).toHaveCount(0);

    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect(backToTop).toBeVisible({ timeout: 10_000 });

    await backToTop.click();
    await page.waitForFunction(() => window.scrollY < 40, { timeout: 10_000 });
  });

  test('Mobile viewport (390x844): zero horizontal overflow, drawer open/close & navigation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('a[href^="/movies/"]:has(h3)').first()).toBeVisible({
      timeout: 20_000,
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(2);

    const openMenuBtn = page.getByRole('button', { name: 'Mở menu điều hướng' });
    await openMenuBtn.click();
    await expect(page.getByRole('button', { name: 'Đóng menu điều hướng' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Xem chung' }).last()).toBeVisible();

    // Navigate via mobile menu link and verify drawer closes
    await page.getByRole('link', { name: 'Khám phá' }).last().click();
    await page.waitForURL((u) => u.pathname === '/explore', { timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Mở menu điều hướng' })).toBeVisible();
  });

  test('PWA manifest, Service Worker, offline page and Health API v3.0 are live', async ({
    request,
  }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe('CineFlow');
    expect(manifest.display).toBe('standalone');

    expect((await request.get('/sw.js')).status()).toBe(200);
    expect((await request.get('/offline.html')).status()).toBe(200);

    const healthRes = await request.get('/api/health');
    expect(healthRes.status()).toBe(200);
    const health = await healthRes.json();
    expect(health.status).toBe('ok');
    expect(health.database).toBe('connected');
    expect(['memory', 'upstash-redis']).toContain(health.cacheBackend);
  });
});
