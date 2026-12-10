import { expect, test } from '@playwright/test';

// Runs against the production build (port 3100): dev-only routes must not ship.
for (const route of ['/dev', '/dev/gallery', '/dev/auth', '/dev/auth?state=error']) {
  test(`production build returns 404 for ${route}`, async ({ request }) => {
    const res = await request.get(route, { maxRedirects: 0 });
    expect(res.status()).toBe(404);
  });
}

test('production home page has no gallery link', async ({ page }) => {
  // "/" now redirects (to /sign-in without a session); the page it lands on
  // must not link to the gallery either.
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole('link', { name: /gallery/i })).toHaveCount(0);
});
