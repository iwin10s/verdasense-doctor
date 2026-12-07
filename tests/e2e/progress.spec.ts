import { expect, type Page, test } from '@playwright/test';

import {
  areasOf,
  openPatient,
  SAMPLE_SERVER,
  siteChip,
  squash,
  toasts,
  trackErrors,
} from './sampleServer';

// Patient detail, Progress tab, on sample data (FR_HEA_02, 04, 05;
// scenarios S1, S4, S5, S6, S8 and the dev "fire live event" hook).
test.use({ baseURL: SAMPLE_SERVER });

const summary = (page: Page) => page.getByRole('region', { name: 'Progress summary' });
const timeline = (page: Page) => page.getByRole('region', { name: 'Tissue map timeline' });
const timelineItems = (page: Page) => timeline(page).locator('ol > li');
// The area line only: the date and area spans touch ("16 Oct 202625.2 cm²").
const timelineAreas = (page: Page) =>
  timelineItems(page).locator(':scope > div:last-child > span:last-child');

/** The dates of the timeline items, as times (formatDate: "14 Oct 2026"). */
async function timelineTimes(page: Page) {
  const dates = await timelineItems(page).evaluateAll((els) =>
    els.map((e) => e.querySelector(':scope > div:last-child > span')?.textContent ?? ''),
  );
  return dates.map((d) => Date.parse(squash(d)));
}

test('FR_HEA_02 tissue map timeline: oldest to newest with legend; checks without tissue marked', async ({
  page,
}) => {
  const errors = trackErrors(page);
  await openPatient(page, 'p-aisyah', 'Aisyah Rahman', '?tools=0&tab=progress');
  await expect(timelineItems(page)).toHaveCount(6);
  expect(await areasOf(timelineAreas(page))).toEqual([
    '25.2 cm²',
    '23.8 cm²',
    '22.1 cm²',
    '20.5 cm²',
    '18.4 cm²',
    '16.8 cm²',
  ]);
  const times = await timelineTimes(page);
  expect(times.every((t) => !Number.isNaN(t))).toBe(true);
  expect([...times].sort((a, b) => a - b)).toEqual(times);
  await expect(timelineItems(page).last()).toHaveAttribute('aria-current', 'true');
  await expect(timeline(page).getByRole('img', { name: /^Tissue map, / })).toHaveCount(6);
  for (const tissue of ['Granulation', 'Slough', 'Necrotic'])
    await expect(timeline(page)).toContainText(tissue);

  // S6: the two box checks have no tissue result.
  await openPatient(page, 'p-farid', 'Farid Hassan', '?tools=0&tab=progress');
  await expect(timelineItems(page)).toHaveCount(6);
  await expect(timelineItems(page).nth(0)).toContainText('Tissue unavailable');
  await expect(timelineItems(page).nth(1)).toContainText('Tissue unavailable');
  await expect(timelineItems(page).filter({ hasText: 'Tissue unavailable' })).toHaveCount(2);

  // S8: the latest (box-only) check has none.
  await openPatient(page, 'p-nadia', 'Nadia Ismail', '?tools=0&tab=progress');
  await expect(timelineItems(page).last()).toContainText('Tissue unavailable');
  expect(errors).toEqual([]);
});

/** The summary's "Change since …: value" line. */
const changeLine = (page: Page) => summary(page).getByText(/^Change since /);
/** The timeline's dates as shown ("16 Oct 2026"), oldest first. */
const timelineDates = (page: Page) =>
  timelineItems(page).evaluateAll((els) =>
    els.map((e) => e.querySelector(':scope > div:last-child > span')?.textContent ?? ''),
  );

test('FR_HEA_03 "Change since <baseline date>" with an arrow and a word; absent without a real trend', async ({
  page,
}) => {
  // §13 values; the baseline is the earliest check of the latest run, so the
  // label's date is that timeline item's date (S6: the first outline check).
  for (const { id, name, trend, value, baseline } of [
    {
      id: 'p-aisyah',
      name: 'Aisyah Rahman',
      trend: 'Getting smaller',
      value: '↓ 33.3% smaller',
      baseline: 0,
    }, // S1
    {
      id: 'p-daniel',
      name: 'Daniel Tan',
      trend: 'Getting larger',
      value: '↑ 24.4% larger',
      baseline: 0,
    }, // S2
    {
      id: 'p-farid',
      name: 'Farid Hassan',
      trend: 'Getting smaller',
      value: '↓ 15.0% smaller',
      baseline: 2,
    }, // S6
  ]) {
    await openPatient(page, id, name, '?tools=0&tab=progress');
    await expect(summary(page)).toContainText(trend);
    // formatDateCompact: the year shows only when it isn't this year's.
    const full = squash((await timelineDates(page))[baseline]!);
    const year = String(new Date().getFullYear());
    const since = full.endsWith(` ${year}`) ? full.slice(0, -year.length - 1) : full;
    await expect(changeLine(page)).toBeVisible();
    // The arrow and the visible word together, never the arrow alone.
    expect(squash((await changeLine(page).textContent()) ?? '')).toBe(
      `Change since ${since}: ${value}`,
    );
  }

  // "Not enough checks yet" (S4, S5, S7, S8): no baseline date, no arrow, "—".
  for (const { id, name, site } of [
    { id: 'p-lim', name: 'Lim Mei Ying' },
    { id: 'p-aisyah', name: 'Aisyah Rahman', site: 'Unnamed wound' },
    { id: 'p-kumar', name: 'Kumar Selvam' },
    { id: 'p-nadia', name: 'Nadia Ismail' },
  ] as { id: string; name: string; site?: string }[]) {
    await openPatient(page, id, name, '?tools=0&tab=progress');
    if (site) await siteChip(page, site).click();
    await expect(summary(page)).toContainText('Not enough checks yet');
    await expect(changeLine(page)).toBeVisible();
    expect(squash((await changeLine(page).textContent()) ?? '')).toBe(
      'Change since first check: —',
    );
    await expect(summary(page)).not.toContainText(/Change since \d/);
    await expect(summary(page)).not.toContainText(/[↓↑→]|smaller|larger|no change/);
  }
});

test('FR_HEA_04 wound site chips switch summary, chart and timeline; "Unnamed wound"', async ({
  page,
}) => {
  await openPatient(page, 'p-aisyah', 'Aisyah Rahman', '?tools=0&tab=progress');
  await expect(siteChip(page, 'Left leg')).toHaveAttribute('aria-checked', 'true');
  await expect(summary(page)).toContainText('Getting smaller');
  await expect(summary(page)).toContainText('6 checks');
  await expect(page.getByRole('heading', { name: 'Wound area (cm²)' })).toBeVisible();
  await expect(timelineItems(page)).toHaveCount(6);

  await siteChip(page, 'Unnamed wound').click();
  await expect(page).toHaveURL(/tab=progress/);
  await expect(siteChip(page, 'Unnamed wound')).toHaveAttribute('aria-checked', 'true');
  await expect(summary(page)).toContainText('Not enough checks yet');
  await expect(summary(page)).toContainText('2 checks');
  await expect(summary(page)).not.toContainText('Getting smaller');
  await expect(timelineItems(page)).toHaveCount(2);
  expect(await areasOf(timelineAreas(page))).toEqual(['6.4 cm²', '6.0 cm²']);
  await expect(page.locator('body')).not.toContainText('Default Wound');

  await siteChip(page, 'Left leg').click();
  await expect(summary(page)).toContainText('Getting smaller');
  await expect(timelineItems(page)).toHaveCount(6);
});

test('FR_HEA_05 a new upload adds the chart point and timeline item within 5 s; the open panel stays open', async ({
  page,
}) => {
  // `fire=1`: a live check for Lim Mei Ying (Head, 4.0 cm²) 1.5 s after load.
  await openPatient(page, 'p-lim', 'Lim Mei Ying', '?tools=0&tab=progress&fire=1');
  await expect(timelineItems(page)).toHaveCount(1);
  await expect(timelineItems(page)).toContainText('(Baseline)');
  // The chart's spoken summary counts its points.
  await expect(page.getByRole('img', { name: /^Wound size chart, 1 check,/ })).toBeVisible();

  await page.getByRole('button', { name: 'Patient profile' }).click();
  const panel = page.getByRole('dialog', { name: 'Patient profile' });
  await expect(panel).toBeVisible();

  await expect(toasts(page)).toContainText('New check from Lim Mei Ying · Head', {
    timeout: 5_000,
  });
  await expect(timelineItems(page)).toHaveCount(2, { timeout: 5_000 });
  expect(await areasOf(timelineAreas(page))).toEqual(['4.2 cm²', '4.0 cm²']);
  await expect(summary(page)).toContainText('2 checks');
  await expect(
    page.getByRole('img', { name: /^Wound size chart, 2 checks, from 4\.2\s.*to 4\.0\s/ }),
  ).toBeAttached();
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(/tab=progress/);
});
