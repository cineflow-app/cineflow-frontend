import { expect, test } from '@playwright/test';
import { loginAsDemo } from './helpers';

test.describe('08 — Account Cinema Stats, Profile Update, Watchlist, History & Logout', () => {
  test('Authenticated user navigates Account, Cinema Stats, Watchlist, History and logs out cleanly', async ({
    page,
  }) => {
    await loginAsDemo(page);

    // Account page: Cinema Stats + Sessions + Update display name (then restore)
    await page.getByRole('link', { name: /Demo User/i }).click();
    await page.waitForURL((u) => u.pathname === '/account', { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Quản lý Tài khoản' })).toBeVisible();
    await expect(page.getByTestId('cinema-stats-section')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Phiên hiện tại')).toBeVisible();

    // Test Save Changes button safely with same name
    await page.getByRole('button', { name: /Lưu thay đổi/i }).click();
    await expect(page.getByText('Đã cập nhật tên hiển thị!')).toBeVisible({ timeout: 10_000 });

    // Watchlist page renders cleanly
    await page.goto('/watchlist');
    await expect(page.getByRole('heading', { name: /Danh sách yêu thích/i })).toBeVisible({
      timeout: 15_000,
    });

    // History page renders cleanly
    await page.goto('/history');
    await expect(page.getByRole('heading', { name: /Lịch sử xem/i })).toBeVisible({
      timeout: 15_000,
    });

    // Logout button returns user to guest state
    await page.getByRole('button', { name: /Đăng xuất/i }).first().click();
    await expect(page.getByRole('link', { name: 'Đăng nhập' }).first()).toBeVisible({
      timeout: 15_000,
    });
  });
});
