import { expect, type Page, test } from '@playwright/test';

import { SAMPLE_SERVER } from './sampleServer';

// NFR-03: each error state shows a descriptive message within 3 s, on sample
// data (scenario E, the sign-in errors, a failed note save). The clock starts
// when the page has loaded (or at the action that fails), so dev-server
// compile time isn't counted. A6 (Google Calendar fails) is in
// appointments.spec.ts.
test.use({ baseURL: SAMPLE_SERVER });

const WITHIN = { timeout: 3_000 };
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

for (const { name, path, message, retry } of [
  {
    name: 'Patients',
    path: '/patients?tools=0&sample=error',
    message: "Couldn't load patient data",
    retry: 'Retry',
  },
  {
    name: 'patient detail',
    path: '/patients/p-aisyah?tools=0&sample=error',
    message: "Couldn't load this patient",
    retry: 'Retry',
  },
  {
    name: 'Appointments',
    path: '/appointments?tools=0&sample=error',
    message: "Couldn't load appointments",
    retry: 'Try again',
  },
]) {
  test(`NFR-03 ${name} load error within 3 s, with a way to retry`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByText(message)).toBeVisible(WITHIN);
    await expect(page.getByText('Check your connection and try again.')).toBeVisible();
    await expect(page.getByRole('button', { name: retry })).toBeVisible();
  });
}

test('NFR-03 wrong password: "Incorrect email or password" within 3 s; no session', async ({
  page,
}) => {
  await page.goto('/sign-in');
  await field(page, 'Email address').fill('aria@example.test');
  await field(page, 'Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Incorrect email or password')).toBeVisible(WITHIN);
  await expect(page).toHaveURL(/\/sign-in/);

  // An unknown email gets the same message (FR_DAU_03 wording, sample session).
  await field(page, 'Email address').fill('nobody@example.test');
  await field(page, 'Password').fill('sample-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Incorrect email or password')).toBeVisible(WITHIN);
  await expect(page).toHaveURL(/\/sign-in/);
});

test('NFR-03 sign-in and reset-link network errors within 3 s', async ({ page }) => {
  await page.goto('/sign-in?sample=error');
  await field(page, 'Email address').fill('aria@example.test');
  await field(page, 'Password').fill('sample-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText(/^Couldn't sign in\./)).toBeVisible(WITHIN);

  await page.goto('/reset-password?sample=error');
  await field(page, 'Email address').fill('aria@example.test');
  await page.getByRole('button', { name: 'Send link' }).click();
  await expect(page.getByText(/^Couldn't send the link\./)).toBeVisible(WITHIN);
});

test('NFR-03 a failed note save says so within 3 s and keeps the text', async ({ page }) => {
  await page.goto('/patients/p-lim?tools=0&tab=notes&sample=save-error');
  const composer = page.getByRole('textbox', { name: 'Note for the patient' });
  await composer.fill('Keep the dressing dry.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(
    page.getByText("Couldn't save the note. Your text is still here; try again."),
  ).toBeVisible(WITHIN);
  await expect(composer).toHaveValue('Keep the dressing dry.');
});

test('NFR-03 a failed password update says so within 3 s', async ({ page }) => {
  await page.goto('/update-password?sample=error');
  await field(page, 'New password').fill('a-new-password');
  await field(page, 'Confirm new password').fill('a-new-password');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByText(/^Couldn't save the password\./)).toBeVisible(WITHIN);
});
