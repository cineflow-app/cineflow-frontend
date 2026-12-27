import { expect, test } from '@playwright/test';

test.describe('02 — Home Hero Carousel, MovieRow Arrows, Filters & QuickPreviewModal', () => {
  test('HeroBillboard next/prev buttons, Quick Preview modal open & close work cleanly', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const heroHeading = page.locator('h1').first();
    await expect(heroHeading).toBeVisible({ timeout: 20_000 });
    const firstTitle = (await heroHeading.textContent())?.trim() || '';

    // Next / Prev carousel buttons
    const nextBtn = page.getByRole('button', { name: 'Phim nổi bật tiếp theo' });
    if ((await nextBtn.count()) > 0) {
      await nextBtn.click();
      await expect(heroHeading).not.toHaveText(firstTitle, { timeout: 10_000 });
      await page.getByRole('button', { name: 'Phim nổi bật trước' }).click();
      await expect(heroHeading).toHaveText(firstTitle, { timeout: 10_000 });
    }

    // Quick Preview Modal button on Hero
    await page.getByRole('button', { name: /Xem nhanh & Trailer/i }).click();
    const modal = page.getByRole('dialog', { name: /Xem nhanh/i });
    await expect(modal).toBeVisible({ timeout: 10_000 });
    await expect(modal.getByRole('link', { name: 'Xem ngay' })).toBeVisible();
    await expect(modal.getByRole('link', { name: 'Chi tiết' })).toBeVisible();

    // Close modal button
    await modal.getByRole('button', { name: 'Đóng hộp xem nhanh' }).click();
    await expect(modal).toHaveCount(0);
  });

  test('Homepage search, sort, section-order, min-rating, genre pills and Reset button work', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // MovieRow horizontal scroll buttons
    const rightScrollBtn = page.getByRole('button', { name: /^Cuộn phải /i }).first();
    await expect(rightScrollBtn).toBeVisible({ timeout: 15_000 });
    await rightScrollBtn.click();
    const leftScrollBtn = page.getByRole('button', { name: /^Cuộn trái /i }).first();
    await leftScrollBtn.click();

    // Sort select
    await page.getByLabel('Sắp xếp phim').selectOption('rating');
    await expect(page.getByRole('button', { name: 'Đặt lại' })).toBeVisible();

    // Section order select & Min rating select
    await page.getByLabel('Sắp xếp thứ tự các hạng mục').selectOption('anime_first');
    await page.getByLabel('Điểm đánh giá tối thiểu').selectOption('8');

    // Genre filter pill
    const animePill = page.getByRole('button', { name: 'Anime', exact: true });
    if ((await animePill.count()) > 0) {
      await animePill.click();
    }

    // Reset button clears all active filters
    await page.getByRole('button', { name: 'Đặt lại' }).click();
    await expect(page.getByRole('button', { name: 'Đặt lại' })).toHaveCount(0);
  });
});
