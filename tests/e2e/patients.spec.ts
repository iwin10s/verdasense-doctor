import { expect, type Page, test } from '@playwright/test';

import { openPatient, SAMPLE_SERVER, squash, trackErrors } from './sampleServer';

// Patients on sample data (FR_PAT_01–04; architecture §7.1, scenarios S1–S8
// and E). The roster's area, trend and note chip are the §13 values.
test.use({ baseURL: SAMPLE_SERVER });

const table = (page: Page) => page.getByRole('table', { name: 'Patients' });
const rows = (page: Page) => table(page).getByRole('row', { name: /^Open / });
const row = (page: Page, name: string) =>
  table(page).getByRole('row', { name: `Open ${name}`, exact: true });

async function openRoster(page: Page, query = '?tools=0') {
  await page.goto(`/patients${query}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Patients' })).toBeVisible();
  // The heading is server-rendered; the count appears only once the page has
  // hydrated and loaded the roster, so typing before it can be lost.
  await expect(page.getByText(/^\d+ patients?$/)).toBeVisible();
}

// Newest upload first (sample timelines shift by patient); Ben has no checks
// yet, so he is last, on page 2 (8 per page).
const PAGE_ONE: [name: string, area: string, trend: string, note: 'Added' | 'None'][] = [
  ['Lim Mei Ying', '4.2 cm²', 'Not enough checks yet', 'None'], // S4
  ['Aisyah Rahman', '16.8 cm²', 'Getting smaller', 'Added'], // S1 (latest site)
  ['Daniel Tan', '11.2 cm²', 'Getting larger', 'None'], // S2
  ['Priya Nair', '14.2 cm²', 'No clear change', 'Added'], // S3a
  ['Grace Wong', '14.9 cm²', 'No clear change', 'None'], // S3b
  ['Farid Hassan', '25.5 cm²', 'Getting smaller', 'Added'], // S6
  ['Kumar Selvam', 'approx. 11,440 px²', 'Not enough checks yet', 'None'], // S7
  ['Nadia Ismail', 'approx. 13.0 cm²', 'Not enough checks yet', 'None'], // S8
];

test('FR_PAT_01 roster: every patient, doctors excluded, §13 area, trend and note', async ({
  page,
}) => {
  const errors = trackErrors(page);
  await openRoster(page);
  await expect(page.getByText('9 patients', { exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(8);
  expect(
    await rows(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))),
  ).toEqual(PAGE_ONE.map(([name]) => `Open ${name}`));
  for (const [name, area, trend, note] of PAGE_ONE) {
    const cells = (await row(page, name).getByRole('cell').allTextContents()).map(squash);
    // The name cell also holds the avatar's initials.
    expect(cells.slice(0, 6), name).toEqual([
      expect.stringContaining(name),
      expect.any(String),
      area,
      expect.any(String),
      trend,
      note,
    ]);
  }
  await expect(row(page, 'Aisyah Rahman')).toContainText('Left leg, Unnamed wound');
  // The doctors' users rows never show (plan §4.2).
  await expect(table(page)).not.toContainText(/Aria Demo|Ben Demo/);

  await openRoster(page, '?tools=0&page=2');
  await expect(rows(page)).toHaveCount(1);
  const ben = (await row(page, 'Ben Carter').getByRole('cell').allTextContents()).map(squash);
  expect(ben.slice(0, 6)).toEqual([
    expect.stringContaining('Ben Carter'),
    '',
    '—',
    '',
    'Not enough checks yet',
    'None',
  ]);
  expect(errors).toEqual([]);
});

test('FR_PAT_02 search by name; no match names no MRN; Clear search', async ({ page }) => {
  await openRoster(page);
  const search = page.getByRole('searchbox', { name: 'Search patients by name' });
  await search.fill('MEI');
  await expect(page).toHaveURL(/q=MEI/);
  await expect(rows(page)).toHaveCount(1);
  await expect(row(page, 'Lim Mei Ying')).toBeVisible();
  await expect(page.getByText('1 patient', { exact: true })).toBeVisible();

  await search.fill('tan');
  await expect(rows(page)).toHaveCount(1);
  await expect(row(page, 'Daniel Tan')).toBeVisible();

  await search.fill('xyz');
  await expect(page.getByText("No patients match 'xyz'")).toBeVisible();
  await expect(
    page.getByText('Check the spelling, or try another part of the name.'),
  ).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/MRN|patient ID/i);

  // Two "Clear search" buttons: the no-match message's and the field's ✕.
  // Each is scoped to its own container and must clear the search.
  const noMatch = page.getByRole('status').filter({ hasText: "No patients match 'xyz'" });
  await noMatch.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toHaveValue('');
  await expect(page.getByText('9 patients', { exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(8);
  await expect(page).not.toHaveURL(/q=/);

  await search.fill('xyz');
  await expect(noMatch).toBeVisible();
  await search.locator('xpath=..').getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(page.getByText('9 patients', { exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(8);
  await expect(page).not.toHaveURL(/q=/);
});

/** The side panel's labels and values, in order (textContent: no CSS uppercase). */
async function profileFields(page: Page) {
  await page.getByRole('button', { name: 'Patient profile' }).click();
  const panel = page.getByRole('dialog', { name: 'Patient profile' });
  await expect(panel).toBeVisible();
  const labels = (await panel.locator('dt').allTextContents()).map(squash);
  const values = (await panel.locator('dd').allTextContents()).map(squash);
  return Object.fromEntries(labels.map((l, i) => [l, values[i]]));
}

test('FR_PAT_03 profile panel: personal and clinic details; missing fields hide their line', async ({
  page,
}) => {
  await openPatient(page, 'p-aisyah', 'Aisyah Rahman', '?tools=0');
  expect(await profileFields(page)).toEqual({
    'Full name': 'Aisyah Rahman',
    Email: 'aisyah@example.test',
    'Date of birth': '14 Mar 1981',
    'Clinic name': 'Demo Clinic',
    'Clinic address': '1 Demo Street, Kuala Lumpur',
    'Number of wounds': '2 (Left leg, Unnamed wound)',
    'Date joined': '1 Sep 2026',
  });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Patient profile' })).toHaveCount(0);

  // Ben: no email, phone, date of birth, checks or join date.
  await openPatient(page, 'p-ben', 'Ben Carter', '?tools=0');
  await expect(page.getByText('No checks yet')).toBeVisible();
  expect(await profileFields(page)).toEqual({
    'Full name': 'Ben Carter',
    'Clinic name': 'Demo Clinic',
    'Clinic address': '1 Demo Street, Kuala Lumpur',
  });
});

test('FR_PAT_04 empty clinic: "No patients yet"', async ({ page }) => {
  await openRoster(page, '?tools=0&sample=empty');
  await expect(page.getByText('No patients yet')).toBeVisible();
  await expect(
    page.getByText('Patients appear here once they register with your clinic.'),
  ).toBeVisible();
  await expect(page.getByRole('table', { name: 'Patients' })).toHaveCount(0);
});
