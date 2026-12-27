import { expect, test } from '@playwright/test';

test.describe('CineFlow E2E — Full Real-User Acceptance Suite', () => {
  test('Home page loads with security headers, zero JS/5xx errors, and valid poster images', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 500 && res.url().includes('cineflow')) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    const response = await page.goto('/');
    expect(response?.headers()['x-content-type-options']).toBe('nosniff');
    expect(response?.headers()['x-frame-options']).toBe('SAMEORIGIN');

    await expect(page.getByRole('link', { name: /CineFlow/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Khám phá' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Tìm kiếm phim/i })).toBeVisible();

    // Wait for movie cards to render and verify visible images actually loaded
    const firstCardLink = page.locator('a[href^="/movies/"]').first();
    await expect(firstCardLink).toBeVisible({ timeout: 20_000 });

    const brokenImages = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter((img) => {
          const rect = img.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && img.complete && img.naturalWidth === 0;
        })
        .map((img) => img.src);
    });

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('; ')}`).toEqual([]);
    expect(serverErrors, `5xx API errors: ${serverErrors.join('; ')}`).toEqual([]);
    expect(brokenImages, `Broken images: ${brokenImages.join(', ')}`).toEqual([]);
  });

  test('Scroll-to-top: clicking a movie from scrolled Home or RelatedMovies always opens at top', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const movieLinks = page.locator('a[href^="/movies/"]:has(h3)');
    await expect(movieLinks.first()).toBeVisible({ timeout: 20_000 });

    // Scroll far down on Home page like a real user browsing rows
    await page.evaluate(() => window.scrollTo(0, Math.min(1400, document.body.scrollHeight)));
    await page.waitForTimeout(300);
    const scrolledHomeY = await page.evaluate(() => window.scrollY);
    expect(scrolledHomeY).toBeGreaterThan(200);

    // Click a movie card located lower on the page
    const count = await movieLinks.count();
    const targetIdx = Math.min(count - 1, 6);
    await movieLinks.nth(targetIdx).click();
    await page.waitForURL((url) => url.pathname.startsWith('/movies/'), { timeout: 20_000 });

    // Wait for detail content, reviews, and related movies to settle
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(700);

    const detailScrollY = await page.evaluate(() => window.scrollY);
    expect(detailScrollY, 'Movie detail page should open at top (scrollY < 50)').toBeLessThan(50);

    // Now scroll to bottom ("Có thể bạn cũng thích") and click a related movie
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);

    const relatedLink = page.locator('a[href^="/movies/"]:has(h3)').first();
    if ((await relatedLink.count()) > 0 && (await relatedLink.isVisible())) {
      const prevPath = new URL(page.url()).pathname;
      await relatedLink.click();
      await page.waitForURL(
        (url) => url.pathname.startsWith('/movies/') && url.pathname !== prevPath,
        { timeout: 20_000 },
      );
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(700);

      const nextDetailScrollY = await page.evaluate(() => window.scrollY);
      expect(
        nextDetailScrollY,
        'Clicking a related movie at bottom must reset scrollY to top',
      ).toBeLessThan(50);
    }

    // Click Watch button and verify watch page also opens at top
    const watchLink = page.locator('a[href^="/watch/"]').first();
    await expect(watchLink).toBeVisible();
    await watchLink.click();
    await page.waitForURL((url) => url.pathname.startsWith('/watch/'), { timeout: 20_000 });
    await page.waitForTimeout(600);

    const watchScrollY = await page.evaluate(() => window.scrollY);
    expect(watchScrollY, 'Watch page should open at top (scrollY < 50)').toBeLessThan(50);
  });

  test('Command Search (Ctrl+K) finds movies and navigates cleanly', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Tìm kiếm phim/i }).click();

    const dialog = page.getByRole('dialog', { name: /Tìm kiếm phim toàn cục/i });
    await expect(dialog).toBeVisible();

    const searchInput = dialog.locator('input');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Anime');

    const resultLink = dialog.locator('a[href^="/movies/"], a[href^="/watch/"]').first();
    await expect(resultLink).toBeVisible({ timeout: 15_000 });
    await resultLink.click();
    await page.waitForURL(
      (url) => url.pathname.startsWith('/movies/') || url.pathname.startsWith('/watch/'),
      { timeout: 20_000 },
    );
  });

  test('CineFlow AI Chat Box recommends real playable movies from Neon DB', async ({ page }) => {
    await page.goto('/');
    const openBtn = page.getByRole('button', { name: /Mở trợ lý chọn phim CineFlow AI/i });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    await expect(page.getByRole('heading', { name: 'CineFlow AI' })).toBeVisible();
    await page.getByRole('button', { name: 'Gợi ý Anime Vietsub hay nhất' }).click();

    await expect(page.locator('a[href^="/watch/"]').first()).toBeVisible({ timeout: 15_000 });
  });

  test('Authenticated user journey: Demo Login -> Watchlist -> History -> Account -> Logout', async ({
    page,
    request,
  }) => {
    const providersRes = await request.get('/api/auth/providers');
    const providers = (await providersRes.json()) as Record<string, boolean>;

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

    const pwdInput = page.locator('#login-password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');

    await page.getByTestId('demo-login-btn').click();
    await page.waitForURL((url) => url.pathname === '/', { timeout: 25_000 });
    await expect(page.getByRole('link', { name: /Demo User/i })).toBeVisible({ timeout: 15_000 });

    // Visit History and Watchlist pages while logged in
    await page.goto('/history');
    await expect(page.getByRole('heading', { name: /Lịch sử xem/i })).toBeVisible({ timeout: 15_000 });

    await page.goto('/watchlist');
    await expect(page.getByRole('heading', { name: /Danh sách yêu thích/i })).toBeVisible({
      timeout: 15_000,
    });

    // Visit Account page & verify Cinema Stats + Sessions
    await page.getByRole('link', { name: /Demo User/i }).click();
    await page.waitForURL((url) => url.pathname === '/account', { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Quản lý Tài khoản' })).toBeVisible();
    await expect(page.getByTestId('cinema-stats-section')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Phiên hiện tại')).toBeVisible();

    // Logout cleanly
    const logoutBtn = page.getByRole('button', { name: /Đăng xuất/i }).first();
    await logoutBtn.click();
    await expect(page.getByRole('link', { name: 'Đăng nhập' }).first()).toBeVisible({
      timeout: 15_000,
    });
  });

  test('Register page shows only active social providers and validates password strength', async ({
    page,
    request,
  }) => {
    const providersRes = await request.get('/api/auth/providers');
    const providers = (await providersRes.json()) as Record<string, boolean>;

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

  test('Mobile viewport (390x844) renders without horizontal overflow and mobile menu works', async ({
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
    expect(overflow, 'Mobile homepage should not have horizontal overflow').toBeLessThanOrEqual(2);

    const menuBtn = page.getByRole('button', { name: /Mở menu điều hướng/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await expect(page.getByRole('link', { name: 'Khám phá' }).last()).toBeVisible();
  });

  test('Vietnamese accent-insensitive search finds accented titles via Ctrl+K', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Tìm kiếm phim/i }).click();

    const dialog = page.getByRole('dialog', { name: /Tìm kiếm phim toàn cục/i });
    await expect(dialog).toBeVisible();

    const searchInput = dialog.locator('input');
    await searchInput.fill('chuyen sinh');

    await expect(dialog.getByText(/Chuyển Sinh/i).first()).toBeVisible({ timeout: 15_000 });
  });

  test('PWA manifest, Service Worker, and v2.1 Health API are live and valid', async ({
    request,
  }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe('CineFlow');
    expect(manifest.display).toBe('standalone');

    const swRes = await request.get('/sw.js');
    expect(swRes.status()).toBe(200);

    const healthRes = await request.get('/api/health');
    expect(healthRes.status()).toBe(200);
    const health = await healthRes.json();
    expect(health.status).toBe('ok');
    expect(health.database).toBe('connected');
    expect(['memory', 'upstash-redis']).toContain(health.cacheBackend);

    const offlineRes = await request.get('/offline.html');
    expect(offlineRes.status()).toBe(200);
  });

  test('Top 10 Trending API returns ranked movies and Playlists page works end-to-end', async ({
    page,
    request,
  }) => {
    const trendingRes = await request.get('/api/movies/trending?limit=10');
    expect(trendingRes.status()).toBe(200);
    const trending = await trendingRes.json();
    expect(Array.isArray(trending.movies)).toBe(true);
    expect(trending.movies.length).toBeGreaterThan(0);

    // Public playlists page loads cleanly
    await page.goto('/playlists');
    await expect(page.getByRole('heading', { name: /Bộ sưu tập phim/i })).toBeVisible();

    // Demo login -> create playlist -> verify -> clean up
    await page.goto('/login');
    await page.getByTestId('demo-login-btn').click();
    await page.waitForURL((url) => url.pathname === '/', { timeout: 25_000 });

    await page.goto('/playlists');
    const uniqueTitle = `E2E Test List ${Date.now()}`;
    await page.locator('input[placeholder*="Tên bộ sưu tập"]').fill(uniqueTitle);
    await page.getByRole('button', { name: /Tạo mới/i }).click();

    await expect(page.getByRole('heading', { name: uniqueTitle }).first()).toBeVisible({
      timeout: 15_000,
    });

    // Clean up temporary test playlist
    const card = page.locator('.glass-panel', { hasText: uniqueTitle }).first();
    await card.getByRole('button', { name: /Xóa bộ sưu tập/i }).click();
    await expect(page.getByRole('heading', { name: uniqueTitle })).toHaveCount(0, {
      timeout: 10_000,
    });
  });

  test('Reviews pagination API & Admin RBAC protection for moderation and stream checker', async ({
    request,
  }) => {
    const moviesRes = await request.get('/api/movies?limit=1');
    expect(moviesRes.status()).toBe(200);
    const moviesData = await moviesRes.json();
    const firstMovie = moviesData.movies?.[0];
    expect(firstMovie?.id).toBeTruthy();

    const reviewsRes = await request.get(
      `/api/reviews/${firstMovie.id}?page=1&limit=5&sort=highest`,
    );
    expect(reviewsRes.status()).toBe(200);
    const reviewsData = await reviewsRes.json();
    expect(Array.isArray(reviewsData.reviews)).toBe(true);
    expect(typeof reviewsData.total).toBe('number');
    expect(typeof reviewsData.totalPages).toBe('number');
    expect(typeof reviewsData.hasMore).toBe('boolean');

    // Unauthenticated users must receive 401 on admin moderation & stream checker APIs
    const anonAdminReviews = await request.get('/api/reviews/admin/list');
    expect(anonAdminReviews.status()).toBe(401);

    const anonStreamCheck = await request.post('/api/movies/admin/check-streams', {
      data: { limit: 3 },
    });
    expect(anonStreamCheck.status()).toBe(401);

    // v2.7 Observability, Cron, Recommendations & Stats auth guards
    expect((await request.get('/api/cron/stream-health')).status()).toBe(401);
    expect((await request.get('/api/observability/summary')).status()).toBe(401);
    expect((await request.get('/api/movies/recommendations')).status()).toBe(401);
    expect((await request.get('/api/auth/stats')).status()).toBe(401);
  });

  test('Watch Party: create room -> send live chat & reaction -> close room cleanly', async ({
    page,
  }) => {
    await page.goto('/party');
    await expect(page.getByRole('heading', { name: /Xem phim chung dưới bầu trời sao/i })).toBeVisible();

    // Demo login
    await page.goto('/login');
    await page.getByTestId('demo-login-btn').click();
    await page.waitForURL((url) => url.pathname === '/', { timeout: 25_000 });

    // Create a Watch Party room from /party
    await page.goto('/party');
    const uniqueRoomTitle = `E2E Party ${Date.now()}`;
    await page.locator('#party-room-title').fill(uniqueRoomTitle);
    await page.getByRole('button', { name: /Tạo phòng ngay/i }).click();

    await page.waitForURL((url) => url.pathname.startsWith('/party/CF-'), { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: uniqueRoomTitle })).toBeVisible({
      timeout: 15_000,
    });

    // Send a realtime chat message
    const chatMessage = `Chào phòng E2E ${Date.now()}`;
    await page.locator('input[placeholder*="Nhập tin nhắn"]').fill(chatMessage);
    await page.getByRole('button', { name: 'Gửi tin nhắn' }).click();
    await expect(page.getByText(chatMessage)).toBeVisible({ timeout: 10_000 });

    // Send a quick reaction
    await page.getByRole('button', { name: 'Thả biểu cảm 🔥' }).click();

    // Close the room cleanly so active rooms stay tidy
    await page.getByRole('button', { name: /Kết thúc phòng/i }).click();
    await page.getByRole('button', { name: 'Kết thúc phòng' }).last().click();
    await expect(page.getByText('Phòng đã kết thúc').first()).toBeVisible({ timeout: 10_000 });
  });

  test('Forgot & Reset Password flow + Auth providers API work securely', async ({
    page,
    request,
  }) => {
    const providersRes = await request.get('/api/auth/providers');
    expect(providersRes.status()).toBe(200);
    const providers = await providersRes.json();
    expect(typeof providers.google).toBe('boolean');
    expect(typeof providers.facebook).toBe('boolean');
    expect(typeof providers.discord).toBe('boolean');
    expect(typeof providers.github).toBe('boolean');
    expect(typeof providers.emailReset).toBe('boolean');
    expect(providers.demo).toBe(true);

    // Navigate from Login -> Forgot Password
    await page.goto('/login');
    await page.getByRole('link', { name: 'Quên mật khẩu?' }).click();
    await page.waitForURL((url) => url.pathname === '/forgot-password', { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Quên mật khẩu' })).toBeVisible();

    // Anti-enumeration: non-existent email still gets clean 200 confirmation message
    await page.locator('#forgot-email').fill('nonexistent-e2e@cineflow.local');
    await page.getByRole('button', { name: /Gửi liên kết đặt lại mật khẩu/i }).click();
    await expect(page.getByText(/Đã tiếp nhận yêu cầu/i)).toBeVisible({ timeout: 15_000 });

    // Reset password page validates password strength & rejects forged tokens cleanly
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

  test('Social Reviews (v3.0): post review -> toggle Helpful like -> post & delete threaded reply', async ({
    page,
    request,
  }) => {
    // Unauthenticated guards on v3.0 social review endpoints
    expect((await request.post('/api/reviews/fake_id/like')).status()).toBe(401);
    expect(
      (await request.post('/api/reviews/fake_id/replies', { data: { content: 'hello' } })).status(),
    ).toBe(401);

    // Demo login
    await page.goto('/login');
    await page.getByTestId('demo-login-btn').click();
    await page.waitForURL((url) => url.pathname === '/', { timeout: 25_000 });

    // Open a real movie detail page
    await page.goto('/movies/bo-gia-web-drama-full');
    await expect(page.getByRole('button', { name: 'Hữu ích nhất' })).toBeVisible({ timeout: 15_000 });

    // Submit/update Demo review
    const reviewText = `E2E Review v3.0 hay tuyệt ${Date.now()}`;
    await page.locator('textarea[placeholder*="Chia sẻ cảm nhận"]').fill(reviewText);
    await page.getByRole('button', { name: /Gửi đánh giá|Cập nhật/i }).click();
    await expect(page.getByText(reviewText)).toBeVisible({ timeout: 15_000 });

    // Locate our review card, toggle Like -> verify "(1)"
    const card = page.locator('[data-testid="review-card"]', { hasText: reviewText }).first();
    const likeBtn = card.getByTestId('review-like-btn');
    await likeBtn.click();
    await expect(likeBtn).toContainText('(1)', { timeout: 10_000 });

    // Open reply input, submit threaded reply -> verify visible
    await card.getByTestId('review-reply-toggle').click();
    const replyText = `Phản hồi E2E ${Date.now()}`;
    await card.getByTestId('review-reply-input').fill(replyText);
    await card.getByTestId('review-reply-submit').click();
    await expect(card.getByText(replyText)).toBeVisible({ timeout: 10_000 });

    // Clean up reply and review so production DB stays tidy
    await card.getByRole('button', { name: 'Xóa phản hồi' }).first().click();
    await expect(card.getByText(replyText)).toHaveCount(0, { timeout: 10_000 });
    await page.getByRole('button', { name: /Xóa đánh giá của tôi/i }).click();
    await expect(page.getByText(reviewText)).toHaveCount(0, { timeout: 10_000 });
  });
});
