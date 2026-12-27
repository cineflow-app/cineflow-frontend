import { expect, type Page } from '@playwright/test';

export async function loginAsDemo(page: Page) {
  await page.goto('/login');
  await page.getByTestId('demo-login-btn').click();
  await page.waitForURL((url) => url.pathname === '/', { timeout: 25_000 });
  await expect(page.getByRole('link', { name: /Demo User/i })).toBeVisible({ timeout: 15_000 });
}

export async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await page.locator('#login-email').fill('admin@cineflow.local');
  await page.locator('#login-password').fill('Admin@123456');
  await page.getByRole('button', { name: 'Đăng nhập bằng Email' }).click();
  await page.waitForURL((url) => url.pathname === '/', { timeout: 25_000 });
  await expect(page.getByRole('link', { name: 'Quản trị' }).first()).toBeVisible({
    timeout: 15_000,
  });
}

export function attachErrorCollectors(page: Page) {
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 500 && res.url().includes('cineflow')) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return { pageErrors, serverErrors };
}
