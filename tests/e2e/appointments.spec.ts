import { expect, type Page, test } from '@playwright/test';

// Appointments on sample data (FR_DAP_01–05; architecture §7 scenarios
// A1–A6), on the dev server with DATA_SOURCE=sample. `?tools=0` hides the
// sample tools except where the live test opens them.

const table = (page: Page) => page.getByRole('table', { name: 'Appointments' });
const row = (page: Page, name: string) =>
  table(page).getByRole('row', { name: `Open appointment details for ${name}` });

async function open(page: Page, query = '?tools=0') {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/appointments${query}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Appointments' })).toBeVisible();
  return errors;
}

test('Upcoming: every entry with name, date, time and status; calendar merge (FR_DAP_01, 02, 05)', async ({
  page,
}) => {
  const errors = await open(page);
  await expect(page.getByText('Showing 6 upcoming appointments')).toBeVisible();
  for (const name of ['Aisyah Rahman', 'Daniel Tan', 'Priya Nair', 'Farid Hassan', 'Kumar Selvam'])
    await expect(row(page, name)).toContainText(/Confirmed/);
  await expect(row(page, 'Department clinical review')).toContainText('Added in Google Calendar');
  await expect(row(page, 'Kumar Selvam')).toContainText('Not found in Google Calendar');
  await expect(page.locator('body')).not.toContainText(
    /Booked|Completed|Synced with Google Calendar/,
  );
  expect(errors).toEqual([]);
});

test('Past: Confirmed, Cancelled and Status unknown; split by Malaysia day (FR_DAP_02, 03)', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('tab', { name: 'Past' }).click();
  await expect(page).toHaveURL(/view=past/);
  await expect(page.getByText('Showing 4 past appointments')).toBeVisible();
  await expect(row(page, 'Nadia Ismail')).toContainText('Cancelled');
  await expect(row(page, 'Daniel Tan')).toContainText('Status unknown');
  await expect(page.locator('body')).not.toContainText(/Booked|Completed/);
});

test('detail panel: schedule, Meet link, Profile; no clinical notes', async ({ page }) => {
  await open(page);
  await row(page, 'Farid Hassan').click();
  const panel = page.getByRole('dialog', { name: 'Appointment details' });
  await expect(panel).toContainText('Video call');
  await expect(panel.getByRole('link', { name: 'Join video call' })).toHaveAttribute(
    'href',
    /^https:\/\/meet\.google\.com\//,
  );
  await expect(panel.getByRole('link', { name: /Profile/ })).toHaveAttribute(
    'href',
    '/patients/p-farid',
  );
  await expect(panel).not.toContainText(/Clinical Context|Reason for visit/);
});

test('Google Calendar fails (A6): the table stays, sync error with Retry (FR_DAP_05, NFR-03)', async ({
  page,
}) => {
  await open(page, '?tools=0&sample=calendar-error');
  await expect(page.getByText('Google Calendar sync error')).toBeVisible({ timeout: 3_000 });
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.getByText('Showing 5 upcoming appointments')).toBeVisible();
  await expect(page.getByText('Department clinical review')).toHaveCount(0);
});

test('live change: new row in place within 5 s, Toast, the open panel stays open (FR_DAP_04)', async ({
  page,
}) => {
  // Panel open on Aisyah's appointment; `fire=appointment` adds a live
  // booking 1.5 s after load (the dev sample tools' hook).
  await open(page, '?tools=0&appointment=a-1&fire=appointment');
  const panel = page.getByRole('dialog', { name: 'Appointment details' });
  await expect(panel).toContainText('Aisyah Rahman');
  await expect(page.getByText(/New appointment: Grace Wong/)).toBeVisible({ timeout: 5_000 });
  await expect(row(page, 'Grace Wong')).toBeVisible({ timeout: 5_000 });
  await expect(panel).toContainText('Aisyah Rahman');
});

test('1024px: no sideways scroll on the page or in the table', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await open(page);
  await expect(page.getByText('Showing 6 upcoming appointments')).toBeVisible();
  const overflow = await page.evaluate(() => {
    const t = document.querySelector('table')!.parentElement!;
    return [document.documentElement.scrollWidth - innerWidth, t.scrollWidth - t.clientWidth];
  });
  expect(overflow).toEqual([0, 0]);
});
