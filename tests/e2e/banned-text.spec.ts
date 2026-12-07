import { expect, type Page, test } from '@playwright/test';

import { SAMPLE_SERVER } from './sampleServer';

// Banned-text scan (architecture §7; "Booked": plan §3 decision 28.1) over
// every page and state on sample data. Case-sensitive, as written in §7.
test.use({ baseURL: SAMPLE_SERVER });

const BANNED = /MRN|UMMC|Healing trend|Completed|Default Wound|HealingVision|Booked/;

/** The page's visible text and title must not contain a banned phrase. */
async function scan(page: Page, state: string) {
  // innerText follows CSS: undo uppercase labels so "HEALING TREND" can't slip by.
  await page.addStyleTag({ content: '* { text-transform: none !important; }' });
  const text = await page.evaluate(() => `${document.title}\n${document.body.innerText}`);
  expect(text.match(BANNED)?.[0] ?? null, `banned text on ${state}`).toBeNull();
}

interface PageState {
  name: string;
  path: string;
  /** Text that shows once the state has rendered. */
  ready: string | RegExp;
  act?: (page: Page) => Promise<void>;
}

const fill = (label: string, value: string) => async (page: Page) =>
  page.getByLabel(label, { exact: true }).fill(value);

const STATES: PageState[] = [
  { name: 'home', path: '/', ready: 'VerdaSense Clinic' },
  { name: 'sign-in', path: '/sign-in', ready: 'Forgot password?' },
  {
    name: 'sign-in, wrong password',
    path: '/sign-in',
    ready: 'Incorrect email or password',
    act: async (page) => {
      await fill('Email address', 'aria@example.test')(page);
      await fill('Password', 'not-the-password')(page);
      await page.getByRole('button', { name: 'Sign in' }).click();
    },
  },
  {
    name: 'sign-in, network error',
    path: '/sign-in?sample=error',
    ready: "Couldn't sign in",
    act: async (page) => {
      await fill('Email address', 'aria@example.test')(page);
      await fill('Password', 'sample-password')(page);
      await page.getByRole('button', { name: 'Sign in' }).click();
    },
  },
  { name: 'reset password', path: '/reset-password', ready: 'Send link' },
  {
    name: 'reset link sent',
    path: '/reset-password',
    ready: 'Check your email',
    act: async (page) => {
      await fill('Email address', 'aria@example.test')(page);
      await page.getByRole('button', { name: 'Send link' }).click();
    },
  },
  { name: 'update password', path: '/update-password', ready: 'Set a new password' },
  {
    name: 'update password, expired link',
    path: '/update-password?sample=link-expired',
    ready: 'This link has expired',
  },
  {
    name: 'update password, done',
    path: '/update-password',
    ready: 'Password updated',
    act: async (page) => {
      await fill('New password', 'a-new-password')(page);
      await fill('Confirm new password', 'a-new-password')(page);
      await page.getByRole('button', { name: 'Save password' }).click();
    },
  },
  { name: 'patients', path: '/patients', ready: 'Wound size trend' },
  { name: 'patients, page 2', path: '/patients?page=2', ready: 'Ben Carter' },
  { name: 'patients, empty', path: '/patients?sample=empty', ready: 'No patients yet' },
  { name: 'patients, error', path: '/patients?sample=error', ready: "Couldn't load patient data" },
  { name: 'patients, loading', path: '/patients?sample=loading', ready: 'Patients' },
  { name: 'patients, no match', path: '/patients?q=xyz', ready: "No patients match 'xyz'" },
  { name: 'patients, live update', path: '/patients?fire=1', ready: 'New check from' },
  { name: 'patient, not found', path: '/patients/p-nobody', ready: 'Patient not found' },
  {
    name: 'patient, error',
    path: '/patients/p-aisyah?sample=error',
    ready: "Couldn't load this patient",
  },
  { name: 'patient, live update', path: '/patients/p-lim?fire=1', ready: 'New check from' },
  {
    name: 'patient profile panel',
    path: '/patients/p-aisyah',
    ready: 'Number of wounds',
    act: (page) => page.getByRole('button', { name: 'Patient profile' }).click(),
  },
  {
    name: 'notes, save error',
    path: '/patients/p-lim?tab=notes&sample=save-error',
    ready: "Couldn't save the note",
    act: async (page) => {
      await page.getByRole('textbox', { name: 'Note for the patient' }).fill('A note');
      await page.getByRole('button', { name: 'Save note' }).click();
    },
  },
  {
    name: 'notes, discard dialog',
    path: '/patients/p-lim?tab=notes',
    ready: 'Discard unsaved note?',
    act: async (page) => {
      await page.getByRole('textbox', { name: 'Note for the patient' }).fill('A note');
      await page.getByRole('tab', { name: 'Checks' }).click();
    },
  },
  { name: 'appointments, upcoming', path: '/appointments', ready: 'Showing 6 upcoming' },
  { name: 'appointments, past', path: '/appointments?view=past', ready: 'Showing 4 past' },
  {
    name: 'appointments, empty',
    path: '/appointments?sample=empty',
    ready: 'No upcoming appointments',
  },
  {
    name: 'appointments, error',
    path: '/appointments?sample=error',
    ready: "Couldn't load appointments",
  },
  {
    name: 'appointments, calendar error',
    path: '/appointments?sample=calendar-error',
    ready: 'Google Calendar sync error',
  },
  {
    name: 'appointments, detail panel',
    path: '/appointments?appointment=a-4',
    ready: 'Join video call',
  },
  {
    name: 'appointments, missing calendar event panel',
    path: '/appointments?appointment=a-5',
    ready: 'Not found in Google Calendar',
  },
  {
    name: 'appointments, live update',
    path: '/appointments?fire=appointment',
    ready: 'New appointment',
  },
];

for (const state of STATES) {
  test(`no banned text: ${state.name}`, async ({ page }) => {
    await page.goto(state.path);
    await state.act?.(page);
    await expect(page.getByText(state.ready).first()).toBeVisible({ timeout: 10_000 });
    await scan(page, state.name);
  });
}

// Every patient (S1–S8 and one without checks), on each tab and wound site.
const PATIENTS = [
  ['p-aisyah', 'Aisyah Rahman'],
  ['p-daniel', 'Daniel Tan'],
  ['p-priya', 'Priya Nair'],
  ['p-grace', 'Grace Wong'],
  ['p-lim', 'Lim Mei Ying'],
  ['p-farid', 'Farid Hassan'],
  ['p-kumar', 'Kumar Selvam'],
  ['p-nadia', 'Nadia Ismail'],
  ['p-ben', 'Ben Carter'],
] as const;

for (const [id, name] of PATIENTS) {
  test(`no banned text: ${name}, every tab and wound site`, async ({ page }) => {
    await page.goto(`/patients/${id}`);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    const tabs = page.getByRole('tablist', { name: 'Patient sections' }).getByRole('tab');
    if ((await tabs.count()) === 0) {
      await expect(page.getByText('No checks yet')).toBeVisible();
      await scan(page, name);
      return;
    }
    const sites = page.getByRole('radiogroup', { name: 'Wound' }).getByRole('radio');
    for (let s = 0; s < (await sites.count()); s++) {
      await sites.nth(s).click();
      for (const [tabName, ready] of [
        ['Checks', 'Wound area'],
        ['Progress', 'Tissue map timeline'],
        ['Notes', 'Latest AI recommendation'],
      ] as const) {
        await page.getByRole('tab', { name: tabName }).click();
        await expect(page.getByText(ready, { exact: true }).first()).toBeVisible();
        // Let the tab's own data (images, recommendation) arrive before scanning.
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
        await scan(page, `${name}, ${tabName}, site ${s + 1}`);
      }
      await page.getByRole('tab', { name: 'Checks' }).click();
    }
  });
}
