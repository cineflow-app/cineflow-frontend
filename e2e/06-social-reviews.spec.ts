import { expect, test } from '@playwright/test';
import { loginAsDemo } from './helpers';

test.describe('06 — Social Reviews: Sort Tabs, Rating Stars, Helpful Likes & Threaded Replies', () => {
  test('Public pagination API and unauthenticated 401 guards work', async ({ request }) => {
    const moviesRes = await request.get('/api/movies?limit=1');
    expect(moviesRes.status()).toBe(200);
    const firstMovie = (await moviesRes.json()).movies?.[0];
    expect(firstMovie?.id).toBeTruthy();

    for (const sort of ['newest', 'helpful', 'highest', 'lowest']) {
      const r = await request.get(`/api/reviews/${firstMovie.id}?page=1&limit=5&sort=${sort}`);
      expect(r.status()).toBe(200);
      const data = await r.json();
      expect(Array.isArray(data.reviews)).toBe(true);
    }

    expect((await request.post('/api/reviews/fake_id/like')).status()).toBe(401);
    expect(
      (await request.post('/api/reviews/fake_id/replies', { data: { content: 'hi' } })).status(),
    ).toBe(401);
    expect((await request.delete('/api/reviews/replies/fake_rep')).status()).toBe(401);
  });

  test('Full UI button flow: sort tabs, star picker, submit, like/unlike, reply/delete, cleanup', async ({
    page,
  }) => {
    await loginAsDemo(page);
    await page.goto('/movies/bo-gia-web-drama-full');

    // Click all 4 sort buttons
    for (const label of ['Hữu ích nhất', 'Điểm cao', 'Điểm thấp', 'Mới nhất']) {
      await page.getByRole('button', { name: label }).click();
    }

    // Star rating picker button (10 stars) + Submit review
    await page.getByRole('button', { name: 'Chấm 10 sao' }).click();
    const reviewText = `E2E Button Test Review ${Date.now()}`;
    await page.locator('textarea[placeholder*="Chia sẻ cảm nhận"]').fill(reviewText);
    await page.getByRole('button', { name: /Gửi đánh giá|Cập nhật/i }).click();
    await expect(page.getByText(reviewText)).toBeVisible({ timeout: 15_000 });

    // Helpful Like toggle ON -> (1) -> OFF
    const card = page.locator('[data-testid="review-card"]', { hasText: reviewText }).first();
    const likeBtn = card.getByTestId('review-like-btn');
    await likeBtn.click();
    await expect(likeBtn).toContainText('(1)', { timeout: 10_000 });
    await likeBtn.click();
    await expect(likeBtn).not.toContainText('(1)', { timeout: 10_000 });

    // Threaded reply open -> submit -> delete
    await card.getByTestId('review-reply-toggle').click();
    const replyText = `E2E Threaded Reply ${Date.now()}`;
    await card.getByTestId('review-reply-input').fill(replyText);
    await card.getByTestId('review-reply-submit').click();
    await expect(card.getByText(replyText)).toBeVisible({ timeout: 10_000 });

    await card.getByRole('button', { name: 'Xóa phản hồi' }).first().click();
    await expect(card.getByText(replyText)).toHaveCount(0, { timeout: 10_000 });

    // Delete own review cleanly
    await page.getByRole('button', { name: /Xóa đánh giá của tôi/i }).click();
    await expect(page.getByText(reviewText)).toHaveCount(0, { timeout: 10_000 });
  });
});
