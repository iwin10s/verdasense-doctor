import { expect, type Page, test } from '@playwright/test';

// The dev-only component gallery (architecture §8), in real browsers.
const KEY_ENTRIES = [
  'Button',
  'TextField',
  'AuthLayout',
  'DataTable',
  'Toast',
  'ChipGroup',
  'WoundImageFrame',
  'TissueCompositionBar',
  'StatTile',
  'WoundSizeChart',
];

async function openGallery(page: Page, width: number) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/dev/gallery');
  await expect(page.getByRole('heading', { level: 1, name: 'Component gallery' })).toBeVisible();
  // Charts mount on the client; wait until they're drawn.
  await expect(
    page.locator('section[aria-label="WoundSizeChart"] svg.recharts-surface').first(),
  ).toBeVisible();
  return errors;
}

for (const width of [1280, 1024]) {
  test.describe(`gallery at ${width}px`, () => {
    test('every entry renders, nothing overflows sideways, no console errors', async ({ page }) => {
      const errors = await openGallery(page, width);
      const regions = page.locator('section[aria-label]');
      const names = await regions.evaluateAll((els) =>
        els.map((e) => e.getAttribute('aria-label')),
      );
      for (const name of KEY_ENTRIES) expect(names).toContain(name);
      for (const box of await regions.evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect().height),
      ))
        expect(box).toBeGreaterThan(0);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test('auth card at true size; illustration from 1024px', async ({ page }) => {
      await openGallery(page, width);
      const art = page.getByTestId('auth-illustration').first();
      await expect(art).toBeVisible();
      const cardWidth = await art.evaluate((el) => el.parentElement!.getBoundingClientRect().width);
      expect(cardWidth).toBe(896);
    });

    test('charts: drawn, with no extra tab stop or application role', async ({ page }) => {
      await openGallery(page, width);
      const charts = page.locator('section[aria-label="WoundSizeChart"] [role="img"]');
      expect(await charts.count()).toBeGreaterThanOrEqual(5);
      const section = page.locator('section[aria-label="WoundSizeChart"]');
      expect(await section.locator('svg.recharts-surface').count()).toBeGreaterThanOrEqual(5);
      expect(await section.locator('[role="application"]').count()).toBe(0);
      expect(
        await section
          .locator('svg[tabindex]:not([tabindex="-1"]), svg *[tabindex]:not([tabindex="-1"])')
          .count(),
      ).toBe(0);
    });
  });
}

test('below 1024px the auth illustration is hidden', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto('/dev/gallery');
  await expect(page.getByTestId('auth-illustration').first()).toBeHidden();
});
