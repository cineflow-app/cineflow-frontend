import { expect, test } from '@playwright/test';

test.describe('07 — Auth, Active-Only OAuth Buttons, Register Meter & Forgot/Reset Password', () => {
  test('Login & Register show only server-active OAuth providers and hide unconfigured ones', async ({
    page,
    request,
  }) => {
    const providersRes = await request.get('/api/auth/providers');
    expect(providersRes.status()).toBe(200);
    const providers = (await providersRes.json()) as Record<string, boolean>;
    expect(typeof providers.google).toBe('boolean');
    expect(typeof providers.facebook).toBe('boolean');
    expect(typeof providers.discord).toBe('boolean');
    expect(typeof providers.github).toBe('boolean');
    expect(providers.demo).toBe(true);

    // Login page: password visibility toggle + invalid login error + active-only OAuth buttons
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
    for (const key of ['google', 'facebook', 'discord', 'github'] as const) {
      const btn = page.getByTestId(`oauth-${key}-btn`);
      if (providers[key]) {
        await expect(btn).toBeVisible({ timeout: 10_000 });
      } else {
        await expect(btn).toHaveCount(0);
      }
    }

    const loginPwd = page.locator('#login-password');
    await expect(loginPwd).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
    await expect(loginPwd).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ẩn mật khẩu' }).click();
    await expect(loginPwd).toHaveAttribute('type', 'password');

    // Invalid credentials show clean error message
    await page.locator('#login-email').fill('wrong@cineflow.local');
    await loginPwd.fill('WrongPass123');
    await page.getByRole('button', { name: 'Đăng nhập bằng Email' }).click();
    await expect(page.getByText(/không đúng/i)).toBeVisible({ timeout: 15_000 });

    // Register page: live 4-bar password meter + visibility toggle + active-only OAuth buttons
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Tạo tài khoản' })).toBeVisible();
    for (const key of ['google', 'facebook', 'discord', 'github'] as const) {
      const btn = page.getByTestId(`oauth-${key}-btn`);
      if (providers[key]) {
        await expect(btn).toBeVisible({ timeout: 10_000 });
      } else {
        await expect(btn).toHaveCount(0);
      }
    }

    const regSubmit = page.getByRole('button', { name: 'Tạo tài khoản ngay' });
    await expect(regSubmit).toBeDisabled();
    await page.locator('#reg-password').fill('CineFlow2026');
    await expect(regSubmit).toBeEnabled();
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
    await expect(page.locator('#reg-password')).toHaveAttribute('type', 'text');
  });

  test('Forgot Password & Reset Password buttons, strength meter and anti-enumeration work', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Quên mật khẩu?' }).click();
    await page.waitForURL((u) => u.pathname === '/forgot-password', { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Quên mật khẩu' })).toBeVisible();

    await page.locator('#forgot-email').fill('nonexistent-e2e@cineflow.local');
    await page.getByRole('button', { name: /Gửi liên kết đặt lại mật khẩu/i }).click();
    await expect(page.getByText(/Đã tiếp nhận yêu cầu/i)).toBeVisible({ timeout: 15_000 });

    await page.goto('/reset-password?token=invalid_e2e_token_0123456789abcdef');
    await expect(page.getByRole('heading', { name: 'Đặt lại mật khẩu' })).toBeVisible();

    const submitResetBtn = page.getByRole('button', { name: /Xác nhận đổi mật khẩu/i });
    await expect(submitResetBtn).toBeDisabled();
    await page.locator('#reset-password').fill('CineFlowNew2026');
    await page.locator('#reset-confirm-password').fill('CineFlowNew2026');
    await expect(submitResetBtn).toBeEnabled();
    await submitResetBtn.click();
    await expect(page.getByText(/không hợp lệ hoặc đã hết hạn/i)).toBeVisible({ timeout: 15_000 });
  });
});
