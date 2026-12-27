import { expect, test } from '@playwright/test';
import { loginAsAdmin, loginAsDemo } from './helpers';

test.describe('12 — Admin Dashboard RBAC & All 4 Tabs (Catalog, Moderation, Stream Health, Observability & Cron)', () => {
  test('Unauthenticated & non-admin users are strictly blocked from Admin APIs and /admin UI', async ({
    page,
    request,
  }) => {
    // 401 for anonymous requests across all protected Admin/Cron/User endpoints
    expect((await request.get('/api/reviews/admin/list')).status()).toBe(401);
    expect(
      (await request.post('/api/movies/admin/check-streams', { data: { limit: 3 } })).status(),
    ).toBe(401);
    expect((await request.get('/api/cron/stream-health')).status()).toBe(401);
    expect((await request.get('/api/observability/summary')).status()).toBe(401);
    expect((await request.get('/api/movies/recommendations')).status()).toBe(401);
    expect((await request.get('/api/auth/stats')).status()).toBe(401);

    // Demo user (role: USER) is denied access to /admin
    await loginAsDemo(page);
    await page.goto('/admin');
    await expect(page.getByText(/chỉ dành cho tài khoản Quản trị viên/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test('Admin logs in and exercises all 4 Admin tabs & interactive buttons cleanly', async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Quản trị CineFlow/i })).toBeVisible({
      timeout: 15_000,
    });

    // Tab 1: Kho phim & Phân tích
    await expect(page.getByRole('button', { name: /Kho phim & Phân tích/i })).toBeVisible();
    await expect(page.getByText(/Đồng bộ hàng loạt phim thật/i)).toBeVisible({ timeout: 15_000 });

    // Tab 2: Kiểm duyệt Bình luận — test filter buttons & search form
    await page.getByRole('button', { name: /Kiểm duyệt Bình luận/i }).click();
    await expect(page.getByRole('button', { name: /^Hiển thị \(/i })).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole('button', { name: /^Hiển thị \(/i }).click();
    await page.getByRole('button', { name: /^Đã ẩn \(/i }).click();
    await page.getByRole('button', { name: /^Tất cả \(/i }).click();
    await page.getByPlaceholder('Tìm nội dung, phim, user...').fill('Anime');
    await page.getByRole('button', { name: 'Lọc', exact: true }).click();

    // Tab 3: Sức khỏe Luồng phát — verify batch scan button
    await page.getByRole('button', { name: /Sức khỏe Luồng phát/i }).click();
    await expect(page.getByRole('button', { name: /Quét/i }).first()).toBeVisible({
      timeout: 15_000,
    });

    // Tab 4: Giám sát & Cron — verify runtime cards, level filter buttons, Refresh & Cron trigger
    await page.getByRole('button', { name: /Giám sát & Cron/i }).click();
    await expect(page.getByText(/Độ trễ Neon PostgreSQL/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Giám sát Sentry/i)).toBeVisible();

    for (const lvl of ['INFO', 'WARN', 'ERROR', 'Tất cả nhật ký']) {
      await page.getByRole('button', { name: lvl, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Làm mới' }).click();
    await page.getByRole('button', { name: /Chạy Cron Quét Ngay/i }).click();
    await expect(page.getByText(/Cron quét xong/i)).toBeVisible({ timeout: 30_000 });
  });
});
