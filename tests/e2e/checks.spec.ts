import { expect, type Page, test } from '@playwright/test';

import {
  areaIn,
  areasOf,
  openPatient,
  SAMPLE_SERVER,
  siteChip,
  toasts,
  trackErrors,
} from './sampleServer';

// Patient detail, Checks tab, on sample data (FR_WMO_01, 03–05; scenarios
// S1, S5, S6, S8 and the dev "fire live event" hook).
test.use({ baseURL: SAMPLE_SERVER });

const list = (page: Page) => page.getByRole('region', { name: 'Checks' });
const checkRows = (page: Page) => list(page).getByRole('listitem');
const selected = (page: Page) => list(page).locator('button[aria-current="true"]');
const imageView = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: 'Image view' }).getByRole('radio', { name });
const woundArea = (page: Page) => page.getByText('Wound area', { exact: true }).locator('xpath=..');

test('FR_WMO_01 every check of the patient, newest first, per wound site', async ({ page }) => {
  const errors = trackErrors(page);
  await openPatient(page, 'p-aisyah', 'Aisyah Rahman', '?tools=0');
  await expect(siteChip(page, 'Left leg')).toHaveAttribute('aria-checked', 'true');
  await expect(checkRows(page)).toHaveCount(6);
  expect(await areasOf(checkRows(page))).toEqual([
    '16.8 cm²',
    '18.4 cm²',
    '20.5 cm²',
    '22.1 cm²',
    '23.8 cm²',
    '25.2 cm²',
  ]);
  await expect(selected(page)).toContainText('16.8');

  // The other site ("Default Wound" in the data) has its own checks.
  await siteChip(page, 'Unnamed wound').click();
  await expect(siteChip(page, 'Unnamed wound')).toHaveAttribute('aria-checked', 'true');
  await expect(checkRows(page)).toHaveCount(2);
  expect(await areasOf(checkRows(page))).toEqual(['6.0 cm²', '6.4 cm²']);

  // S6: outline checks after two box checks, all in one list.
  await openPatient(page, 'p-farid', 'Farid Hassan', '?tools=0');
  expect(await areasOf(checkRows(page))).toEqual([
    '25.5 cm²',
    '27.0 cm²',
    '28.5 cm²',
    '30.0 cm²',
    'approx. 38.0 cm²',
    'approx. 40.0 cm²',
  ]);
  expect(errors).toEqual([]);
});

test('FR_WMO_03 record details: Outline view, area and change; no change across a method change', async ({
  page,
}) => {
  await openPatient(page, 'p-aisyah', 'Aisyah Rahman', '?tools=0');
  await expect(imageView(page, 'Outline')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('img', { name: /^Check photo, .* \(Outline\)$/ })).toBeVisible();
  expect(areaIn(await woundArea(page).textContent())).toBe('16.8 cm²');
  await expect(page.getByText(/smaller by\s*1\.6\s*cm²\s*since/)).toBeVisible();

  await imageView(page, 'Photo').click();
  await expect(page.getByRole('img', { name: /^Check photo, .* \(Photo\)$/ })).toBeVisible();

  // S6: the latest outline check has a change; the first outline check after
  // the box checks has none (box and outline areas aren't compared).
  await openPatient(page, 'p-farid', 'Farid Hassan', '?tools=0');
  await expect(page.getByText(/smaller by\s*1\.5\s*cm²\s*since/)).toBeVisible();
  await checkRows(page).filter({ hasText: '30.0' }).getByRole('button').click();
  await expect(selected(page)).toContainText('30.0');
  expect(areaIn(await woundArea(page).textContent())).toBe('30.0 cm²');
  await expect(page.getByText(/smaller by|larger by/)).toHaveCount(0);

  // A box-only check: "approx." and no Outline view.
  await checkRows(page).filter({ hasText: '40.0' }).getByRole('button').click();
  await expect(selected(page)).toContainText('approx. 40.0');
  expect(areaIn(await woundArea(page).textContent())).toBe('approx. 40.0 cm²');
  await expect(imageView(page, 'Outline')).toBeDisabled();
});

test('FR_WMO_04 tissue map view, or disabled with a message when there is none', async ({
  page,
}) => {
  await openPatient(page, 'p-aisyah', 'Aisyah Rahman', '?tools=0');
  await imageView(page, 'Tissue map').click();
  await expect(imageView(page, 'Tissue map')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('img', { name: /^Check photo, .* \(Tissue map\)$/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tissue Classification' })).toBeVisible();
  for (const tissue of ['Granulation', 'Slough', 'Necrotic'])
    await expect(page.getByText(tissue, { exact: false }).first()).toBeVisible();

  // S8: the latest check is box-only, with no tissue result.
  await openPatient(page, 'p-nadia', 'Nadia Ismail', '?tools=0');
  await expect(selected(page)).toContainText('approx. 13.0');
  await expect(imageView(page, 'Tissue map')).toBeDisabled();
  await expect(page.getByText('Tissue breakdown unavailable for this check.')).toBeVisible();
  await expect(page.getByRole('img', { name: /^Check photo, .* \(Photo\)$/ })).toBeVisible();
});

test('FR_WMO_05 a new upload appears within 5 s, no reload; Toast; the selected check stays', async ({
  page,
}) => {
  // `fire=1`: the dev sample tools add a live check for Lim Mei Ying (Head,
  // 4.0 cm²) 1.5 s after load.
  await openPatient(page, 'p-lim', 'Lim Mei Ying', '?tools=0&fire=1');
  await page.evaluate(() => ((window as unknown as { marker: number }).marker = 1));
  await expect(checkRows(page)).toHaveCount(1);
  await expect(selected(page)).toContainText('4.2');

  await expect(toasts(page)).toContainText('New check from Lim Mei Ying · Head', {
    timeout: 5_000,
  });
  await expect(checkRows(page)).toHaveCount(2, { timeout: 5_000 });
  expect(await areasOf(checkRows(page))).toEqual(['4.0 cm²', '4.2 cm²']);
  await expect(selected(page)).toContainText('4.2');
  expect(areaIn(await woundArea(page).textContent())).toBe('4.2 cm²');
  // Same document: nothing reloaded.
  expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);

  // View jumps to the new check.
  await toasts(page).getByRole('button', { name: 'View' }).click();
  await expect(selected(page)).toContainText('4.0');
});
