import { createSampleStore, sampleRepositories } from '@/data/sample/repositories';
import { buildRoster, pageOf, type RosterRow, searchRoster } from '@/features/patients/roster';
import { NOW } from '@/tests/fixtures/scenarios';

async function sampleRoster(): Promise<RosterRow[]> {
  const repos = sampleRepositories(createSampleStore(NOW, { latencyMs: 0 }));
  const [patients, checks, notes] = await Promise.all([
    repos.patients.list(),
    repos.checks.listForClinic(),
    repos.notes.listForClinic(),
  ]);
  return buildRoster(patients, checks, notes);
}

describe('FR_PAT_01: roster of all patients, values match §13', () => {
  it('every sample patient; doctors excluded', async () => {
    const rows = await sampleRoster();
    expect(rows.map((r) => r.name).sort()).toEqual(
      [
        'Aisyah Rahman',
        'Ben Carter',
        'Daniel Tan',
        'Farid Hassan',
        'Grace Wong',
        'Kumar Selvam',
        'Lim Mei Ying',
        'Nadia Ismail',
        'Priya Nair',
      ].sort(),
    );
    expect(rows.some((r) => r.id.startsWith('d-'))).toBe(false);
  });
  it('area, trend and note chip per patient (§13 S1–S8)', async () => {
    const byName = Object.fromEntries((await sampleRoster()).map((r) => [r.name, r]));
    const expected: Record<string, [string, RosterRow['trend'], boolean]> = {
      'Aisyah Rahman': ['16.8 cm²', 'decreasing', true], // S1 (+ S5 on a second site)
      'Daniel Tan': ['11.2 cm²', 'increasing', false], // S2
      'Priya Nair': ['14.2 cm²', 'noClearChange', true], // S3a
      'Grace Wong': ['14.9 cm²', 'noClearChange', false], // S3b
      'Lim Mei Ying': ['4.2 cm²', 'notEnoughData', false], // S4
      'Farid Hassan': ['25.5 cm²', 'decreasing', true], // S6
      'Kumar Selvam': ['approx. 11,440 px²', 'notEnoughData', false], // S7
      'Nadia Ismail': ['approx. 13.0 cm²', 'notEnoughData', false], // S8
      'Ben Carter': ['—', 'notEnoughData', false], // no checks
    };
    // Number and unit are joined by U+00A0 so they never wrap apart.
    const nb = (a: string) => a.replace(/ (cm²|px²)$/, '\u00A0$1');
    for (const [name, [rawArea, trend, note]] of Object.entries(expected)) {
      const area = nb(rawArea);
      expect({
        name,
        area: byName[name]!.area,
        trend: byName[name]!.trend,
        note: byName[name]!.noteAdded,
      }).toEqual({ name, area, trend, note });
    }
  });
  it('sites: latest first, "Default Wound" shown as "Unnamed wound"', async () => {
    const aisyah = (await sampleRoster()).find((r) => r.name === 'Aisyah Rahman')!;
    expect(aisyah.sites).toBe('Left leg, Unnamed wound');
    expect((await sampleRoster()).find((r) => r.name === 'Ben Carter')!.sites).toBeNull();
  });
  it('sorted by latest upload, patients without checks last', async () => {
    const rows = await sampleRoster();
    expect(rows.at(-1)!.name).toBe('Ben Carter');
    const dated = rows.filter((r) => r.lastUpload).map((r) => r.lastUpload!.getTime());
    expect(dated).toEqual([...dated].sort((a, b) => b - a));
  });
  it('last upload uses lib/format (U+00A0 inside the date)', async () => {
    const row = (await sampleRoster()).find((r) => r.name === 'Daniel Tan')!;
    // Daniel's timeline sits 3 days back (PATIENT_SHIFT_DAYS): 20 Nov − 3.
    expect(row.lastUploadText).toBe('17\u00A0Nov\u00A02026');
  });
  it('last-check dates vary across the roster (shifted timelines)', async () => {
    const dates = new Set((await sampleRoster()).map((r) => r.lastUploadText).filter(Boolean));
    expect(dates.size).toBeGreaterThanOrEqual(6);
  });
});

describe('FR_PAT_02: search by name', () => {
  it('any part of the name, any case; trims; empty query = all', async () => {
    const rows = await sampleRoster();
    expect(searchRoster(rows, ' tan ').map((r) => r.name)).toEqual(['Daniel Tan']);
    expect(searchRoster(rows, 'MEI').map((r) => r.name)).toEqual(['Lim Mei Ying']);
    expect(searchRoster(rows, '')).toHaveLength(rows.length);
    expect(searchRoster(rows, 'zzz')).toEqual([]);
  });
});

describe('pageOf', () => {
  it('8 per page, clamped', () => {
    const items = Array.from({ length: 9 }, (_, i) => i);
    expect(pageOf(items, 1)).toEqual({ rows: [0, 1, 2, 3, 4, 5, 6, 7], page: 1 });
    expect(pageOf(items, 2)).toEqual({ rows: [8], page: 2 });
    expect(pageOf(items, 99).page).toBe(2);
    expect(pageOf(items, Number.NaN).page).toBe(1);
    expect(pageOf([], 3)).toEqual({ rows: [], page: 1 });
  });
});
