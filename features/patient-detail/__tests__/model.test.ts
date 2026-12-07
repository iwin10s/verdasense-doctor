import { createSampleStore, sampleRepositories } from '@/data/sample/repositories';
import {
  checkDetail,
  checkRows,
  pickSite,
  siteOptions,
  sitesOf,
  TISSUE_UNAVAILABLE,
} from '@/features/patient-detail/model';
import { NOW } from '@/tests/fixtures/scenarios';

async function patient(id: string) {
  const repos = sampleRepositories(createSampleStore(NOW, { latencyMs: 0 }));
  const [checks, notes, doctors] = await Promise.all([
    repos.checks.listForPatient(id),
    repos.notes.listForPatient(id),
    repos.doctors.list(),
  ]);
  return { sites: sitesOf(checks), notes, doctors };
}
const NB = ' ';

describe('Checks tab model (sample data = §13 scenarios)', () => {
  it('site chips: latest site first, counts, "Unnamed wound" for the stored default', async () => {
    const { sites } = await patient('p-aisyah');
    expect(siteOptions(sites)).toEqual([
      { id: 'Left leg', label: 'Left leg (6 checks)' },
      { id: 'Default Wound', label: 'Unnamed wound (2 checks)' },
    ]);
    expect(pickSite(sites, null)!.site).toBe('Left leg');
    expect(pickSite(sites, 'Default Wound')!.site).toBe('Default Wound');
    expect(pickSite(sites, 'nope')!.site).toBe('Left leg');
  });
  it('S1 rows: newest first, area, tissue summary, note with author', async () => {
    const { sites, notes, doctors } = await patient('p-aisyah');
    const rows = checkRows(sites[0]!, notes, doctors);
    expect(rows.map((r) => r.area)).toEqual(
      ['16.8', '18.4', '20.5', '22.1', '23.8', '25.2'].map((a) => `${a}${NB}cm²`),
    );
    expect(rows[0]!.tissueSummary).toBe('Granulation 65%');
    expect(rows[0]!.review).toEqual({ status: 'noteAdded', doctorName: 'Dr. Aria' });
    expect(rows[1]!.review).toEqual({ status: 'awaitingReview', doctorName: null });
  });
  it('S1 detail: §13 delta −1.6 cm² since the previous check (shifted 1 day: 12 Nov)', async () => {
    const { sites } = await patient('p-aisyah');
    const d = checkDetail(sites[0]!, sites[0]!.checks[0]!.id)!;
    expect(d.area).toEqual({ value: expect.closeTo(16.8, 9), state: 'calibrated', method: 'mask' });
    expect(d.delta!.delta).toBeCloseTo(-1.6, 9);
    expect(d.delta!.since).toBe(`12${NB}Nov`);
    expect(d.tissue).not.toBeNull();
  });
  it('the oldest check has no delta', async () => {
    const { sites } = await patient('p-aisyah');
    const oldest = sites[0]!.checks.at(-1)!;
    expect(checkDetail(sites[0]!, oldest.id)!.delta).toBeNull();
  });
  it('S8 latest: box-only check → approx. area, no tissue, no delta across the method change', async () => {
    const { sites, notes, doctors } = await patient('p-nadia');
    const rows = checkRows(sites[0]!, notes, doctors);
    expect(rows[0]!.area).toBe(`approx. 13.0${NB}cm²`);
    expect(rows[0]!.tissueSummary).toBe(TISSUE_UNAVAILABLE);
    const d = checkDetail(sites[0]!, sites[0]!.checks[0]!.id)!;
    expect(d.area.method).toBe('box');
    expect(d.tissue).toBeNull();
    expect(d.delta).toBeNull();
  });
  it('S7 latest: no scale → px², uncalibrated', async () => {
    const { sites } = await patient('p-kumar');
    const d = checkDetail(sites[0]!, sites[0]!.checks[0]!.id)!;
    expect(d.area.state).toBe('uncalibrated');
    expect(checkRows(sites[0]!, [], [])[0]!.area).toBe(`approx. 11,440${NB}px²`);
  });
  it('unknown check id → null', async () => {
    const { sites } = await patient('p-aisyah');
    expect(checkDetail(sites[0]!, 'nope')).toBeNull();
  });
});
