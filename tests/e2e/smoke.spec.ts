import { expect, test } from '@playwright/test';

import { SAMPLE_SERVER } from './sampleServer';

// "/" has no page of its own: it redirects (signed in → /patients,
// signed out → /sign-in). The Supabase proxy branch is unit-tested in
// tests/supabase/proxySession.test.ts.

test('production build without a session: "/" redirects to the sign-in screen', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});

test.describe('sample data (its doctor is signed in)', () => {
  test.use({ baseURL: SAMPLE_SERVER });

  test('"/" redirects to the patient list', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/patients$/);
    await expect(page.getByRole('heading', { name: 'Patients', level: 1 })).toBeVisible();
  });
});
