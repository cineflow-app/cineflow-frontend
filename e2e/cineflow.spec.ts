import { expect, test } from '@playwright/test';

test.describe('CineFlow E2E — Auth, Catalog & UX', () => {
  test('Home page loads with Starlight Hero, Navbar, and real movie posters', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: /CineFlow/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Khám phá' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Tìm kiếm phim/i })).toBeVisible();

    // Verify at least one real movie poster loads with non-zero dimensions
    const firstImg = page.locator('img[alt]').nth(1);
    await expect(firstImg).toBeVisible();
  });

  test('Login page shows Split Starlight UI, password toggle, OAuth buttons, and 1-click Demo Login', async ({
    page,
  }) => {
    await page.goto('/login');

    // Split UI & OAuth buttons
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Google/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /GitHub/i })).toBeVisible();

    // Password visibility toggle
    const pwdInput = page.locator('#login-password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');

    // 1-Click Demo Login works end-to-end against Neon PostgreSQL
    await page.getByTestId('demo-login-btn').click();
    await page.waitForURL((url) => url.pathname === '/', { timeout: 20_000 });
    await expect(page.getByRole('link', { name: /Demo User/i })).toBeVisible();

    // Navigate to /account and confirm active session list renders
    await page.getByRole('link', { name: /Demo User/i }).click();
    await page.waitForURL((url) => url.pathname === '/account', { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Quản lý Tài khoản' })).toBeVisible();
    await expect(page.getByText('Phiên hiện tại')).toBeVisible();
  });

  test('Register page validates password strength in real time', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Tạo tài khoản' })).toBeVisible();

    const submitBtn = page.getByRole('button', { name: 'Tạo tài khoản ngay' });
    await expect(submitBtn).toBeDisabled();

    await page.locator('#reg-password').fill('CineFlow2026');
    await expect(submitBtn).toBeEnabled();
  });

  test('Explore page loads Infinite Archive catalog', async ({ page }) => {
    await page.goto('/explore');
    await expect(page.getByRole('heading', { name: /Khám phá hàng nghìn bộ phim/i })).toBeVisible();
    await expect(page.getByText(/FULL FREE/i).first()).toBeVisible({ timeout: 20_000 });
  });

  test('Watch page loads HLS and Archive MP4 video players without errors', async ({ page }) => {
    await page.goto('/watch/sintel');
    const video = page.locator('video').first();
    await expect(video).toBeVisible();
    await expect(page.getByText('Đang tải luồng phim...')).toBeHidden({ timeout: 20_000 });

    await page.goto('/watch/the-pied-piper-of-hamelin');
    await expect(page.locator('video').first()).toBeVisible();
    await expect(page.getByText('Đang tải luồng phim...')).toBeHidden({ timeout: 20_000 });
  });
});
