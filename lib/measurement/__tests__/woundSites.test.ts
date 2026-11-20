// Ported from ~/VerdaSense/test/screens/home/wound_sites_test.dart (the
// measurement cases; app-only cases such as cache keys and bloc state are left out).
import {
  changeBetween,
  chartPointsFor,
  checkArea,
  checkRowsOf,
  DEFAULT_WOUND_SITE,
  groupWoundSites,
  type MeasureCheck,
  sameSourceRuns,
  UNNAMED_WOUND_LABEL,
  type WoundArea,
  woundSiteLabel,
  woundSiteOf,
} from '@/lib/measurement';

/** Local date in Malaysia time (the app's DateTime(y, m, d) on a Malaysian phone). */
const myt = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(Date.UTC(y, m - 1, d, h - 8, min));
const d = (day: number) => myt(2026, 10, day);

/** One square box of `side` px; with ppc 10 a 10 px side is 1 cm². */
function check(
  id: string,
  o: {
    site?: string | null;
    at?: Date | null;
    ppc?: number | null;
    side?: number;
    pixels?: number | null;
  } = {},
): MeasureCheck {
  const side = o.side ?? 10;
  return {
    id,
    createdAt: o.at ?? null,
    woundType: o.site ?? null,
    boxes: [{ width: side, height: side }],
    pixelsPerCm: o.ppc ?? null,
    maskPixels: o.pixels ?? null,
  };
}

describe('groupWoundSites', () => {
  it('groups by woundType; a missing woundType goes to Default Wound', () => {
    const sites = groupWoundSites([
      check('a', { site: 'Left leg', at: d(3) }),
      check('b', { at: d(2) }),
      check('c', { site: 'Left leg', at: d(1) }),
    ]);
    expect(sites.map((s) => [s.site, s.checks.length])).toEqual([
      ['Left leg', 2],
      [DEFAULT_WOUND_SITE, 1],
    ]);
  });
  it('checks are newest first; sites ordered by their latest check', () => {
    const sites = groupWoundSites([
      check('old-head', { site: 'Head', at: d(1) }),
      check('leg-1', { site: 'Leg', at: d(2) }),
      check('head-new', { site: 'Head', at: d(9) }),
      check('leg-2', { site: 'Leg', at: d(5) }),
    ]);
    expect(sites.map((s) => s.site)).toEqual(['Head', 'Leg']);
    expect(sites[0]!.checks.map((c) => c.id)).toEqual(['head-new', 'old-head']);
    expect(sites[0]!.checks[0]!.id).toBe('head-new'); // Dart: latestCheck
  });
  it('undated checks sort after dated ones; equal dates fall back to site name', () => {
    const sites = groupWoundSites([
      check('undated', { site: 'B' }),
      check('dated', { site: 'B', at: d(1) }),
      check('z', { site: 'Z', at: d(1) }),
    ]);
    expect(sites.map((s) => s.site)).toEqual(['B', 'Z']);
    expect(sites[0]!.checks.map((c) => c.id)).toEqual(['dated', 'undated']);
  });
  it('latest area and delta use boxArea, in cm² when calibrated', () => {
    const site = groupWoundSites([
      check('new', { site: 'Leg', at: d(5), ppc: 10, side: 10 }),
      check('old', { site: 'Leg', at: d(1), ppc: 10, side: 20 }),
    ])[0]!;
    expect(site.latestArea.calibrated).toBe(true);
    expect(site.latestArea.value).toBeCloseTo(1, 9);
    expect(site.areaDelta).toBeCloseTo(-3, 9);
    expect(site.previousComparableCheck!.id).toBe('old');
    expect(site.areaSeries.map((a) => a.value)).toEqual([4, 1]);
  });
  it('the delta skips checks measured differently (never cm² against px²)', () => {
    const site = groupWoundSites([
      check('new-cal', { site: 'Leg', at: d(9), ppc: 10, side: 10 }),
      check('mid-px', { site: 'Leg', at: d(5), side: 50 }),
      check('old-cal', { site: 'Leg', at: d(1), ppc: 10, side: 30 }),
    ])[0]!;
    expect(site.previousComparableCheck!.id).toBe('old-cal');
    expect(site.areaDelta).toBeCloseTo(-8, 9);
    expect(site.areaSeries).toHaveLength(2);
    expect(site.areaSeries.every((a) => a.calibrated)).toBe(true);
  });
  it('no comparable earlier check: delta and baseline are null', () => {
    const single = groupWoundSites([check('only', { site: 'Leg', at: d(1), ppc: 10 })])[0]!;
    expect(single.areaDelta).toBeNull();
    expect(single.previousComparableCheck).toBeNull();
    expect(single.areaSeries).toHaveLength(1);
    const mixed = groupWoundSites([
      check('new-px', { site: 'Leg', at: d(5) }),
      check('old-cal', { site: 'Leg', at: d(1), ppc: 10 }),
    ])[0]!;
    expect(mixed.latestArea.calibrated).toBe(false);
    expect(mixed.areaDelta).toBeNull();
  });
  it('empty input gives no sites', () => {
    expect(groupWoundSites([])).toEqual([]);
  });
  it('summaries are read-only', () => {
    const site = groupWoundSites([check('a', { site: 'Leg', at: d(1) })])[0]!;
    expect(() => (site.checks as MeasureCheck[]).push(check('b'))).toThrow();
  });
  it('woundSiteLabel shows the default site as "Unnamed wound"', () => {
    expect(woundSiteLabel(DEFAULT_WOUND_SITE)).toBe(UNNAMED_WOUND_LABEL);
    expect(woundSiteLabel('Left leg')).toBe('Left leg');
    expect(woundSiteOf(check('a'))).toBe(DEFAULT_WOUND_SITE);
  });
});

describe('mask area and same-method rules', () => {
  const withMask = (id: string, site: string, at: Date, pixels?: number, side = 50) =>
    check(id, { site, at, ppc: 10, side, pixels: pixels ?? null });

  it('checkArea: mask with tissue data and a scale, else box', () => {
    const m = checkArea(withMask('a', 'Leg', myt(2026, 10, 1), 1200));
    expect([m.value, m.source]).toEqual([12, 'mask']);
    const b = checkArea(withMask('b', 'Leg', myt(2026, 10, 1)));
    expect([b.value, b.source]).toEqual([25, 'box']);
  });
  it('change: mask − mask when both have it (not approx.)', () => {
    const site = groupWoundSites([
      withMask('new', 'Leg', d(14), 1000),
      withMask('old', 'Leg', d(7), 1200),
    ])[0]!;
    expect(site.areaDelta).toBeCloseTo(-2, 9);
    expect(site.deltaApproximate).toBe(false);
  });
  it('change hidden when the last check used a different method', () => {
    const site = groupWoundSites([
      withMask('new', 'Leg', d(14), 1000, 40),
      withMask('old', 'Leg', d(7), undefined, 50),
    ])[0]!;
    expect(site.latestArea.source).toBe('mask');
    expect(site.areaDelta).toBeNull();
  });
  it('change box − box when both checks are box-based (approx.)', () => {
    const site = groupWoundSites([
      withMask('new', 'Leg', d(14), undefined, 40),
      withMask('old', 'Leg', d(7), undefined, 50),
    ])[0]!;
    expect(site.areaDelta).toBeCloseTo(16 - 25, 9);
    expect(site.deltaApproximate).toBe(true);
  });
  it('trend on the summary uses the rule', () => {
    const site = groupWoundSites([
      withMask('new', 'Leg', d(22), 800),
      withMask('old', 'Leg', d(1), 1200),
    ])[0]!;
    expect(site.trend).toBe('decreasing');
    expect(groupWoundSites([withMask('one', 'Arm', d(1))])[0]!.trend).toBe('notEnoughData');
  });
  it('chart runs break where the method changes', () => {
    const box: WoundArea = { value: 1, calibrated: true, source: 'box' };
    const mask: WoundArea = { value: 1, calibrated: true, source: 'mask' };
    expect(sameSourceRuns([box, box, mask, mask, box])).toEqual([[0, 1], [2, 3], [4]]);
    expect(sameSourceRuns([])).toEqual([]);
  });
});

describe('checkRowsOf / changeBetween', () => {
  const c = (
    id: string,
    day: number,
    o: { pixels?: number; side?: number; ppc?: number | null } = {},
  ) =>
    check(id, {
      site: 'Leg',
      at: d(day),
      ppc: o.ppc === undefined ? 10 : o.ppc,
      side: o.side ?? 50,
      pixels: o.pixels ?? null,
    });

  it('newest first; oldest is Baseline; first after a method change has neither', () => {
    const rows = checkRowsOf([
      c('box1', 1, { side: 60 }),
      c('box2', 8, { side: 50 }),
      c('mask1', 15, { pixels: 1200 }),
      c('mask2', 22, { pixels: 1000 }),
    ]);
    expect(rows.map((r) => r.check.id)).toEqual(['mask2', 'mask1', 'box2', 'box1']);
    expect(rows[0]!.delta).toBeCloseTo(-2, 9);
    expect(rows[0]!.deltaApproximate).toBe(false);
    expect(rows[1]!.delta).toBeNull();
    expect(rows[1]!.isBaseline).toBe(false);
    expect(rows[2]!.delta).toBeCloseTo(25 - 36, 9);
    expect(rows[2]!.deltaApproximate).toBe(true);
    expect(rows[3]!.isBaseline).toBe(true);
    expect(rows[3]!.delta).toBeNull();
  });
  it('changeBetween: same unit and method only', () => {
    expect(
      changeBetween(c('a', 2, { pixels: 1000 }), c('b', 1, { pixels: 1200 }))!.delta,
    ).toBeCloseTo(-2, 9);
    expect(changeBetween(c('a', 2, { pixels: 1000 }), c('b', 1))).toBeNull();
    expect(changeBetween(c('a', 2, { ppc: null }), c('b', 1))).toBeNull();
  });
  it('Home summary uses the same rule', () => {
    expect(
      groupWoundSites([c('mask', 15, { pixels: 1200 }), c('box', 8)])[0]!.areaDelta,
    ).toBeNull();
    const same = groupWoundSites([c('m2', 15, { pixels: 1000 }), c('m1', 8, { pixels: 1200 })])[0]!;
    expect(same.areaDelta).toBe(changeBetween(same.checks[0]!, same.checks[1]!)!.delta);
  });
});

describe('undated checks', () => {
  const c = (id: string, at: Date | null, side = 50) =>
    check(id, { site: 'Leg', at, ppc: 10, side });

  it('history: undated last; never Baseline; no change either way', () => {
    const rows = checkRowsOf([c('undated', null, 70), c('old', d(1), 60), c('new', d(8), 50)]);
    expect(rows.map((r) => r.check.id)).toEqual(['new', 'old', 'undated']);
    expect(rows[0]!.delta).toBeCloseTo(25 - 36, 9);
    expect(rows[1]!.isBaseline).toBe(true);
    expect(rows[2]!.isBaseline).toBe(false);
    expect(rows[2]!.delta).toBeNull();
  });
  it('changeBetween skips undated checks as current or previous', () => {
    expect(changeBetween(c('a', null), c('b', d(1)))).toBeNull();
    expect(changeBetween(c('a', d(8)), c('b', null))).toBeNull();
  });
  it('Home: the change never uses an undated check', () => {
    const site = groupWoundSites([c('new', d(8)), c('undated', null, 70)])[0]!;
    expect(site.areaDelta).toBeNull();
    expect(site.previousComparableCheck).toBeNull();
  });
  it('chart points leave undated checks off', () => {
    const site = groupWoundSites([c('new', d(8)), c('old', d(1)), c('undated', null)])[0]!;
    expect(chartPointsFor(site).map((p) => p.date)).toEqual([d(1), d(8)]);
  });
});

it('Leg case end to end: the summary trend is "not enough" (latest run only)', () => {
  const leg = (
    at: number,
    ppc: number,
    w: number,
    h: number,
    pixels: number | null,
  ): MeasureCheck => ({
    id: String(at),
    createdAt: new Date(at),
    woundType: 'Leg',
    boxes: [{ width: w, height: h }],
    pixelsPerCm: ppc,
    maskPixels: pixels,
  });
  const site = groupWoundSites([
    leg(Date.UTC(2026, 4, 7, 2, 26), 33.5571269162689, 308.955, 479.552, null),
    leg(Date.UTC(2026, 5, 17, 18, 4), 31.0695334872614, 306.269, 537.313, null),
    leg(Date.UTC(2026, 10, 15, 10, 28, 33), 19.2664993676515, 418.433, 430.858, 91856),
    leg(Date.UTC(2026, 10, 15, 10, 30, 22), 44.9962406538412, 348.582, 499.701, 75636),
  ])[0]!;
  expect(site.trend).toBe('notEnoughData');
  expect(Math.abs(site.areaDelta! - (37.36 - 247.46))).toBeLessThan(0.1);
});
