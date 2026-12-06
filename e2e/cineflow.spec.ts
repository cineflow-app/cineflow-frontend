import { expect, test } from '@playwright/test';

test.describe('CineFlow E2E — Security, AI Chat, Anime & Streaming', () => {
  test('Home page loads with Obsidian Aurora UI, security headers, and real posters', async ({
    page,
  }) => {
    const response = await page.goto('/');
    expect(response?.headers()['x-content-type-options']).toBe('nosniff');
    expect(response?.headers()['x-frame-options']).toBe('SAMEORIGIN');

    await expect(page.getByRole('link', { name: /CineFlow/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Khám phá' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Tìm kiếm phim/i })).toBeVisible();

    const firstImg = page.locator('img[alt]').nth(1);
    await expect(firstImg).toBeVisible();
  });

  test('CineFlow AI Chat Box recommends real playable movies from Neon DB', async ({ page }) => {
    await page.goto('/');
    const openBtn = page.getByRole('button', { name: /Mở trợ lý chọn phim CineFlow AI/i });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    await expect(page.getByRole('heading', { name: 'CineFlow AI' })).toBeVisible();
    await page.getByRole('button', { name: 'Gợi ý Anime Vietsub hay nhất' }).click();

    // Expect at least one clickable /watch/ recommendation card from AI
    await expect(page.locator('a[href^="/watch/"]').first()).toBeVisible({ timeout: 15_000 });
  });

  test('Login page shows Split UI, password toggle, OAuth buttons, and 1-click Demo Login', async ({
    page,
  }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Google/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /GitHub/i })).toBeVisible();

    const pwdInput = page.locator('#login-password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');

    await page.getByTestId('demo-login-btn').click();
    await page.waitForURL((url) => url.pathname === '/', { timeout: 20_000 });
    await expect(page.getByRole('link', { name: /Demo User/i })).toBeVisible();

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

  test('Explore page shows Anime Vietsub HD and 100% playable tabs (no trailer-only TMDB tab)', async ({
    page,
  }) => {
    await page.goto('/explore');
    await expect(page.getByRole('button', { name: /Anime Vietsub HD/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /TMDB/i })).toHaveCount(0);

    await page.getByRole('button', { name: /Anime Vietsub HD/i }).click();
    await expect(page.locator('a[href^="/watch/youtube/"]').first()).toBeVisible({
      timeout: 15_000,
    });
  });

  test('Watch page plays modern Full HD movie cleanly', async ({ page }) => {
    await page.goto('/watch/bo-gia-web-drama-full');
    await expect(page.locator('iframe[title="CineFlow YouTube Full HD Player"]')).toBeVisible({
      timeout: 15_000,
    });
  });
});
