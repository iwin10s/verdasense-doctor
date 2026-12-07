import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Shared helpers for the screen specs on sample data (architecture §7: most
 * Playwright specs run with DATA_SOURCE=sample). They target the 3101 dev
 * server that playwright.config.ts already starts with DATA_SOURCE=sample:
 * each spec sets `test.use({ baseURL: SAMPLE_SERVER })`, so the chromium and
 * webkit projects run it there instead of on the production build (which has
 * no data source). The sample store lives in the page, so every `goto`
 * starts from the same sample rows; in-app navigation keeps saved notes.
 */
export const SAMPLE_SERVER = 'http://localhost:3101';

/** Collects uncaught page errors; assert `[]` at the end of a test. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** Text with every run of whitespace (U+00A0 included) as one space. */
export const squash = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

/** The area in a row or tile ("16.8 cm²", "approx. 13.0 cm²", "approx. 11,440 px²"). */
export function areaIn(text: string | null): string | null {
  const m = squash(text).match(/(approx\. )?[\d,]+(\.\d)? (cm²|px²)/);
  return m ? m[0] : null;
}

/** The Toast region (aria-live). */
export const toasts = (page: Page) => page.getByRole('region', { name: 'Notifications' });

/** Waits for a patient detail page to finish loading (the name heading). */
export async function openPatient(page: Page, id: string, name: string, query = '') {
  await page.goto(`/patients/${id}${query}`);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

/** The wound-site chips on patient detail. */
export const siteChip = (page: Page, label: string) =>
  page.getByRole('radiogroup', { name: 'Wound' }).getByRole('radio', { name: label });

/** Area of each list item, in DOM order. */
export async function areasOf(items: Locator): Promise<(string | null)[]> {
  return (await items.allTextContents()).map(areaIn);
}
