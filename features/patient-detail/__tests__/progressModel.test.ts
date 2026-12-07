import { createSampleStore, fireSampleCheck, sampleRepositories } from '@/data/sample/repositories';
import {
  progressSummary,
  sitesOf,
  tissueHistory,
  tissueTimeline,
} from '@/features/patient-detail/model';
import { NOW } from '@/tests/fixtures/scenarios';

const NB = ' ';
const d = (s: string) => s.replace(/ /g, NB);

async function site(patient: string, index = 0) {
  const repos = sampleRepositories(createSampleStore(NOW, { latencyMs: 0 }));
  return sitesOf(await repos.checks.listForPatient(patient))[index]!;
}

describe('Progress model (sample = §13 scenarios on shifted timelines)', () => {
  it('S1 summary: trend, baseline → latest area, change since (§13 ↓ 33.3%), checks and range', async () => {
    expect(progressSummary(await site('p-aisyah'), NOW)).toEqual({
      trend: 'decreasing',
      area: `25.2${NB}cm² →${NB}16.8${NB}cm²`,
      change: '↓ 33.3% smaller',
      changeLabel: `Change since ${d('15 Oct')}`,
      checks: '6 checks',
      dateRange: `${d('15 Oct')} – ${d('19 Nov 2026')}`,
    });
  });
  it('S2 increasing: ↑ 24.4% larger', async () => {
    const s = progressSummary(await site('p-daniel'), NOW);
    expect([s.trend, s.change]).toEqual(['increasing', '↑ 24.4% larger']);
  });
  it('S6 method change: baseline is the first check of the latest run (↓ 15.0%)', async () => {
    const s = progressSummary(await site('p-farid'), NOW);
    expect([s.area, s.change]).toEqual([`30.0${NB}cm² →${NB}25.5${NB}cm²`, '↓ 15.0% smaller']);
  });
  it('S4 one check: not enough checks, latest area only, "—" change, one date', async () => {
    expect(progressSummary(await site('p-lim'), NOW)).toEqual({
      trend: 'notEnoughData',
      area: `4.2${NB}cm²`,
      change: null,
      changeLabel: 'Change since first check',
      checks: '1 check',
      dateRange: d('20 Nov 2026'),
    });
    const h = tissueHistory(await site('p-lim'));
    expect(h.rows).toHaveLength(1);
    expect(h.rows[0]!.tag).toBe('Baseline');
    expect(tissueTimeline(await site('p-lim'))[0]!.baseline).toBe(true);
    expect(h.granulationChange).toBeNull();
  });
  it('S1 tissue history: latest, previous, baseline; granulation change in points (never %)', async () => {
    const h = tissueHistory(await site('p-aisyah'));
    expect(h.rows.map((r) => [r.tag, r.percents])).toEqual([
      ['Latest', [65, 25, 10]],
      [null, [59, 29, 12]],
      ['Baseline', [35, 45, 20]],
    ]);
    expect(h.granulationChange).toBe(`Granulation +30 pts since ${d('15 Oct')}`);
  });
  it('S8: latest check has no tissue → no "Latest" tag on an older row; timeline marks it', async () => {
    const s = await site('p-nadia');
    const h = tissueHistory(s);
    expect(h.rows.map((r) => r.tag)).toEqual([null, 'Baseline']);
    const t = tissueTimeline(s);
    expect(t.map((i) => [i.hasTissue, i.latest])).toEqual([
      [true, false],
      [true, false],
      [false, true],
    ]);
    expect(t[2]!.area).toBe(`approx. 13.0${NB}cm²`);
  });
  it('timeline is oldest → newest (FR_HEA_02)', async () => {
    const t = tissueTimeline(await site('p-aisyah'));
    expect(t.map((i) => i.area)).toEqual(
      ['25.2', '23.8', '22.1', '20.5', '18.4', '16.8'].map((a) => `${a}${NB}cm²`),
    );
  });
  it('S7 no scale: px² area', async () => {
    expect(progressSummary(await site('p-kumar'), NOW).area).toBe(`approx. 11,440${NB}px²`);
  });
  it('two checks on the same day: one date, not a range', async () => {
    const store = createSampleStore(NOW, { latencyMs: 0 });
    fireSampleCheck(store, new Date(NOW.getTime() + 3600_000));
    const s = sitesOf(await sampleRepositories(store).checks.listForPatient('p-lim'))[0]!;
    expect(progressSummary(s, NOW).dateRange).toBe(d('20 Nov 2026'));
  });
});
