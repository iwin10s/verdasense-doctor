import { expect, type Page, test } from '@playwright/test';

import { openPatient, SAMPLE_SERVER, toasts, trackErrors } from './sampleServer';

// Patient detail, Notes tab, on sample data (FR_REC_01–03, 05; scenarios N1,
// N3 and the dev "fire live event" hook). Saved notes live in the page's
// sample store, so these tests move between tabs in-app (no reload).
test.use({ baseURL: SAMPLE_SERVER });

const DISCLAIMER = 'AI-generated. Review before advising the patient.';
const recommendation = (page: Page) =>
  page.getByRole('region', { name: 'Latest AI recommendation' });
const noteCard = (page: Page) => page.getByRole('region', { name: 'Clinical note' });
const previous = (page: Page) => page.getByRole('region', { name: 'Previous notes' });
const composer = (page: Page) => page.getByRole('textbox', { name: 'Note for the patient' });
const tab = (page: Page, name: string) =>
  page.getByRole('tablist', { name: 'Patient sections' }).getByRole('tab', { name });

const openNotes = (page: Page, id: string, name: string, extra = '') =>
  openPatient(page, id, name, `?tools=0&tab=notes${extra}`);

test('FR_REC_01, FR_REC_02 AI recommendation for the latest check: ready, withheld, failed, none', async ({
  page,
}) => {
  const errors = trackErrors(page);
  // S1: ready, with the disclaimer.
  await openNotes(page, 'p-aisyah', 'Aisyah Rahman');
  await expect(recommendation(page)).toContainText('Foam dressing');
  await expect(recommendation(page)).toContainText(
    'Suited to moderate fluid and mostly healthy tissue.',
  );
  await expect(recommendation(page)).toContainText(DISCLAIMER);
  await expect(recommendation(page)).toContainText('AI-generated');

  // S2: held back by the safety check; no recommendation, no disclaimer.
  await openNotes(page, 'p-daniel', 'Daniel Tan');
  await expect(recommendation(page)).toContainText('Suggestion withheld');
  await expect(recommendation(page)).toContainText(
    'The safety check held back a dressing suggestion for this check.',
  );
  await expect(recommendation(page)).not.toContainText(DISCLAIMER);

  // S3a: the service failed; Try again.
  await openNotes(page, 'p-priya', 'Priya Nair');
  await expect(recommendation(page)).toContainText('The recommendation service is unavailable');
  await expect(recommendation(page).getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(recommendation(page)).not.toContainText(DISCLAIMER);

  // S4: none yet.
  await openNotes(page, 'p-lim', 'Lim Mei Ying');
  await expect(recommendation(page)).toContainText('No recommendation yet for the latest check.');
  await expect(recommendation(page)).not.toContainText(DISCLAIMER);
  await expect(recommendation(page)).toContainText('AI-generated');
  expect(errors).toEqual([]);
});

test('FR_REC_03 write a note: save, Toast, the review chip flips', async ({ page }) => {
  await openPatient(page, 'p-lim', 'Lim Mei Ying', '?tools=0');
  await expect(page.getByRole('region', { name: 'Checks' })).toContainText('Awaiting review');

  await tab(page, 'Notes').click();
  await composer(page).fill('Keep the dressing dry. Send another check in 3 days.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(toasts(page)).toContainText('Note saved. Lim Mei Ying can now see it.');
  await expect(noteCard(page)).toContainText(
    'Keep the dressing dry. Send another check in 3 days.',
  );
  await expect(noteCard(page)).toContainText('Signed by Dr. Aria');
  await expect(composer(page)).toHaveCount(0);

  await tab(page, 'Checks').click();
  await expect(page.getByRole('region', { name: 'Checks' })).toContainText('Note added · Dr. Aria');

  // The roster's note column too (in-app navigation keeps the saved note).
  await page.getByRole('link', { name: 'Patients' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Patients' })).toBeVisible();
  await expect(
    page.getByRole('row', { name: 'Open Lim Mei Ying', exact: true }).getByRole('cell').nth(5),
  ).toHaveText('Added');
});

test('FR_REC_03 an empty note is not saved', async ({ page }) => {
  await openNotes(page, 'p-lim', 'Lim Mei Ying');
  await composer(page).fill('   ');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(page.getByText('Write the note before saving.')).toBeVisible();
  await expect(toasts(page)).not.toContainText('Note saved');
});

test('FR_REC_03 a live update while typing keeps the text, its focus and the check (§2.9)', async ({
  page,
}) => {
  // `fire=1`: a live check for Lim Mei Ying 1.5 s after load.
  await openNotes(page, 'p-lim', 'Lim Mei Ying', '&fire=1');
  const attach = page.getByText(/^Only 1 note can be saved per check\./);
  const before = await attach.textContent();
  await composer(page).fill('Half-written advice');
  // The live check must arrive while the text is being written.
  expect(await toasts(page).getByText('New check from').count()).toBe(0);

  await expect(toasts(page)).toContainText('New check from Lim Mei Ying · Head', {
    timeout: 5_000,
  });
  await expect(composer(page)).toHaveValue('Half-written advice');
  await expect(composer(page)).toBeFocused();
  await expect(attach).toHaveText(before!);
  await expect(page.getByRole('dialog', { name: 'Discard unsaved note?' })).toHaveCount(0);
});

test('FR_REC_05 edit a note: new text, author unchanged, "Edited by" the editor', async ({
  page,
}) => {
  await openNotes(page, 'p-aisyah', 'Aisyah Rahman');
  // N1: the latest check's note, written by Dr. Aria and edited by Dr. Ben.
  await expect(noteCard(page)).toContainText('Keep the foam dressing; change it daily.');
  await expect(noteCard(page)).toContainText('Signed by Dr. Aria');
  // Plan §4.4: the card names the last editor ("Edited by Dr. <editor>, <date>").
  await expect(noteCard(page)).toContainText(/Edited by Dr\. Ben, \d{1,2}\s\w{3}\s\d{4}/);

  // Edit Dr. Ben's note on an earlier check as Dr. Aria (the sample doctor).
  const bens = previous(page)
    .getByRole('listitem')
    .filter({ hasText: 'Dressing changed as planned' });
  await bens.getByRole('button', { name: /^Edit note/ }).click();
  await expect(composer(page)).toHaveValue(
    'Dressing changed as planned. Pain is lower than last week.',
  );
  // N1 now shows in the list, with its editor.
  await expect(
    previous(page).getByRole('listitem').filter({ hasText: 'Keep the foam dressing' }),
  ).toContainText(/Edited by Dr\.\s*Ben/);

  await composer(page).fill('Dressing changed as planned. Pain is lower; keep the leg raised.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(toasts(page)).toContainText('Note saved. Aisyah Rahman can now see it.');
  await expect(noteCard(page)).toContainText(
    'Dressing changed as planned. Pain is lower; keep the leg raised.',
  );
  await expect(noteCard(page)).toContainText('Signed by Dr. Ben');
  await expect(noteCard(page)).toContainText(/Edited by Dr\. Aria, \d{1,2}\s\w{3}\s\d{4}/);

  // Back on the latest check, the edited note is listed with its editor.
  // Each click replaces the URL from the params the page last rendered, so
  // wait for each step to land before the next: the selected check comes
  // from `?check=`, and clicking Notes before it lands brings back the old one.
  await tab(page, 'Checks').click();
  const checks = page.getByRole('region', { name: 'Checks' });
  await checks.getByRole('listitem').filter({ hasText: '16.8' }).getByRole('button').click();
  await expect(checks.locator('button[aria-current="true"]')).toContainText('16.8');
  await expect(page).toHaveURL(/check=S1-5/);
  await tab(page, 'Notes').click();
  await expect(tab(page, 'Notes')).toHaveAttribute('aria-selected', 'true');
  await expect(noteCard(page)).toContainText('Keep the foam dressing; change it daily.');
  const edited = previous(page)
    .getByRole('listitem')
    .filter({ hasText: 'Pain is lower; keep the leg raised.' });
  await expect(edited).toContainText(/Edited by Dr\.\s*Aria/);
  await expect(edited).toContainText('Dr. Ben');
});

// A long display name with markup characters, like the owner's real account:
// the sample doctors ("Aria", "Ben") are too short to overflow the footer.
const LONG_NAME =
  'Dr. "> Alexandra Catherine Montgomery-Wellington-Rahman binti Abdullah al-Rashid';

test('FR_REC_03, FR_REC_05 1024px: the note footer stays inside the card, in reading order; no sideways scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  for (const { id, name, line } of [
    { id: 'p-priya', name: 'Priya Nair', line: /^Saved / }, // n-2, never edited
    { id: 'p-aisyah', name: 'Aisyah Rahman', line: /^Edited by Dr\. / }, // N1
  ]) {
    await openNotes(page, id, name);
    const visibility = noteCard(page).getByText(/^The patient can see this note/);
    const saved = noteCard(page).getByText(line);
    await expect(visibility).toBeVisible();
    await expect(saved).toBeVisible();

    // Put the long name in the signer and editor text (text only, no markup).
    await visibility.getByText(/^Signed by /).evaluate((el, n) => {
      el.textContent = `Signed by ${n}`;
    }, LONG_NAME);
    await saved.evaluate((el, n) => {
      el.textContent = el.textContent!.replace(/^Edited by Dr\. [^,]+/, `Edited by ${n}`);
    }, LONG_NAME);
    await expect(visibility).toContainText(LONG_NAME);

    const card = (await noteCard(page).boundingBox())!;
    for (const [part, locator] of [
      ['visibility and signed by', visibility],
      ['saved/edited', saved],
    ] as const) {
      const box = (await locator.boundingBox())!;
      expect(box.x, `${name}, ${part}: left edge`).toBeGreaterThanOrEqual(card.x);
      expect(box.x + box.width, `${name}, ${part}: right edge`).toBeLessThanOrEqual(
        card.x + card.width,
      );
      expect(box.y + box.height, `${name}, ${part}: bottom edge`).toBeLessThanOrEqual(
        card.y + card.height,
      );
    }

    // Reading order: visibility note and signed by, then saved/edited, in the
    // DOM and on screen (same row to its right, or a row below).
    expect(
      await visibility.evaluate(
        (a, b) => Boolean(a.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING),
        await saved.elementHandle(),
      ),
      `${name}: DOM order`,
    ).toBe(true);
    const v = (await visibility.boundingBox())!;
    const s = (await saved.boundingBox())!;
    expect(s.x >= v.x + v.width - 1 || s.y >= v.y + v.height - 1, `${name}: on screen`).toBe(true);

    // Nothing in the card, or on the page, scrolls sideways.
    expect(
      await noteCard(page).evaluate((el) => el.scrollWidth - el.clientWidth),
      `${name}: card`,
    ).toBeLessThanOrEqual(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      `${name}: page`,
    ).toBeLessThanOrEqual(0);
  }
});

// T.I.M.E. assessment (plan §3 decision 45; safeguard, architecture §7.1).
const assessmentToggle = (page: Page) =>
  page.getByRole('button', { name: 'T.I.M.E. assessment', exact: true });
const assessment = (page: Page) => page.getByRole('region', { name: 'T.I.M.E. assessment' });

test("T.I.M.E. assessment: collapsed by default; opens and closes by keyboard and mouse; the selected check's values", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await openNotes(page, 'p-aisyah', 'Aisyah Rahman');
  await expect(assessmentToggle(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(assessment(page).getByText('Infection')).toBeHidden();

  await assessmentToggle(page).focus();
  await page.keyboard.press('Enter');
  await expect(assessmentToggle(page)).toHaveAttribute('aria-expanded', 'true');
  const section = assessment(page);
  await expect(section).toContainText('Patient-confirmed · 2 values corrected');
  await expect(
    section.getByRole('img', { name: 'Tissue: granulation 65%, slough 25%, necrotic 10%' }),
  ).toBeVisible();
  for (const label of ['Granulation', 'Slough', 'Necrotic'])
    await expect(section).toContainText(label);
  await expect(section.getByRole('definition')).toHaveText([
    'Not infected',
    'High (corrected)',
    'Non-advancing (corrected)',
  ]);
  await expect(section).toContainText(/Assessed \d{1,2}\s[A-Z][a-z]{2}\s\d{4}/);

  await page.keyboard.press('Space');
  await expect(assessmentToggle(page)).toHaveAttribute('aria-expanded', 'false');
  await assessmentToggle(page).click();
  await expect(assessmentToggle(page)).toHaveAttribute('aria-expanded', 'true');
  expect(errors).toEqual([]);
});

test('T.I.M.E. assessment: a check without one says so', async ({ page }) => {
  await openNotes(page, 'p-nadia', 'Nadia Ismail');
  await assessmentToggle(page).click();
  await expect(assessment(page)).toContainText('No T.I.M.E. assessment for this check.');
});

test('T.I.M.E. assessment 1024px: open section stays inside the column; no sideways scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await openNotes(page, 'p-aisyah', 'Aisyah Rahman');
  await assessmentToggle(page).click();
  const section = assessment(page);
  await expect(section).toContainText('Patient-confirmed');
  const box = (await section.boundingBox())!;
  for (const part of [
    section.getByRole('img', { name: /^Tissue: / }),
    section.getByText('Non-advancing (corrected)'),
    section.getByText(/^Assessed /),
  ]) {
    const b = (await part.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(box.x);
    expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width);
  }
  expect(await section.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});
