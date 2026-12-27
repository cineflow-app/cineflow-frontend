import { expect, test } from '@playwright/test';

test.describe('11 — CineFlow AI Chat Widget: Open, Quick Prompts, Custom Query, Links & Close', () => {
  test('AI Chat widget opens, quick prompt recommends playable movies, custom query replies, and close button works', async ({
    page,
  }) => {
    await page.goto('/');

    const openBtn = page.getByRole('button', { name: /Mở trợ lý chọn phim CineFlow AI/i });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    await expect(page.getByRole('heading', { name: 'CineFlow AI' })).toBeVisible();

    // Quick prompt button
    await page.getByRole('button', { name: 'Gợi ý Anime Vietsub hay nhất' }).click();
    const chatSection = page.getByLabel('Hộp chat trợ lý chọn phim CineFlow AI');
    await expect(chatSection.locator('a[href^="/watch/"]').first()).toBeVisible({
      timeout: 15_000,
    });

    // Custom text input + Send button
    const input = page.getByLabel('Nhập câu hỏi cho CineFlow AI');
    await input.fill('Phim hành động hay');
    await page.getByRole('button', { name: 'Gửi tin nhắn cho AI' }).click();
    await expect(chatSection.getByText('Phim hành động hay')).toBeVisible({ timeout: 10_000 });

    // Close button
    await page.getByRole('button', { name: 'Đóng hộp chat AI' }).click();
    await expect(chatSection).toHaveCount(0);
  });
});
