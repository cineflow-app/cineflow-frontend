import { expect, test } from '@playwright/test';
import { loginAsDemo } from './helpers';

test.describe('10 — Watch Party: Join Code, Create Room, Invite Copy, Live Chat, Reactions & Close', () => {
  test('Invalid room code shows clean not-found screen with back button', async ({ page }) => {
    await page.goto('/party');
    await page.getByLabel('Mã phòng xem chung').fill('CF-NOPE');
    await page.getByRole('button', { name: /Vào phòng/i }).click();
    await page.waitForURL((u) => u.pathname.includes('/party/CF-NOPE'), { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: /Không tìm thấy phòng xem chung/i })).toBeVisible(
      { timeout: 15_000 },
    );
    await page.getByRole('link', { name: /Quay lại Sảnh Xem chung/i }).click();
    await page.waitForURL((u) => u.pathname === '/party', { timeout: 15_000 });
  });

  test('Full Watch Party lifecycle: create -> invite copy -> chat -> reactions -> cancel & confirm close', async ({
    page,
  }) => {
    await loginAsDemo(page);
    await page.goto('/party');

    // Refresh button
    await page.getByRole('button', { name: 'Làm mới' }).click();

    const uniqueRoomTitle = `E2E Party ${Date.now()}`;
    await page.locator('#party-room-title').fill(uniqueRoomTitle);
    await page.getByRole('button', { name: /Tạo phòng ngay/i }).click();

    await page.waitForURL((u) => u.pathname.startsWith('/party/CF-'), { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: uniqueRoomTitle })).toBeVisible({
      timeout: 15_000,
    });

    // Copy Invite link button
    await page.getByRole('button', { name: /Mời bạn bè/i }).click();

    // Send live chat message
    const chatMessage = `Chào phòng E2E ${Date.now()}`;
    await page.locator('input[placeholder*="Nhập tin nhắn"]').fill(chatMessage);
    await page.getByRole('button', { name: 'Gửi tin nhắn' }).click();
    await expect(page.getByText(chatMessage)).toBeVisible({ timeout: 10_000 });

    // Click multiple reaction buttons
    await page.getByRole('button', { name: 'Thả biểu cảm 🔥' }).click();
    await page.getByRole('button', { name: 'Thả biểu cảm ✨' }).click();

    // End Room ConfirmDialog: Cancel first, then Confirm
    await page.getByRole('button', { name: /Kết thúc phòng/i }).click();
    await page.getByRole('button', { name: 'Hủy' }).click();
    await expect(page.getByRole('button', { name: /Kết thúc phòng/i })).toBeVisible();

    await page.getByRole('button', { name: /Kết thúc phòng/i }).click();
    await page.getByRole('button', { name: 'Kết thúc phòng' }).last().click();
    await expect(page.getByText('Phòng đã kết thúc').first()).toBeVisible({ timeout: 10_000 });
  });
});
