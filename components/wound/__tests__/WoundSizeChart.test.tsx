import { render, screen, within } from '@testing-library/react';

import {
  chartModel,
  chartSummary,
  DASHED_KEY,
  latestLine,
  MAX_VALUE_LABELS,
  METHOD_CHANGE_LABEL,
  niceAxis,
  ONE_CHECK_NOTE,
  runsOf,
  UNCALIBRATED_NOTE,
  WoundSizeChart,
} from '@/components/wound/WoundSizeChart';
import { formatArea } from '@/lib/format';
import {
  type ChartPoint,
  chartPointsFor,
  checkArea,
  groupWoundSites,
  isApproximate,
} from '@/lib/measurement';
import { SCENARIOS } from '@/tests/fixtures/scenarios';

// jsdom has no ResizeObserver; Recharts' ResponsiveContainer needs one.
beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterAll(() => vi.unstubAllGlobals());

// The app's test data (wound_size_chart_test.dart): noon MYT on each day.
const p = (month: number, day: number, value: number, approximate: boolean): ChartPoint => ({
  date: new Date(Date.UTC(2026, month - 1, day, 4)),
  value,
  approximate,
});
const MIXED = [
  p(9, 16, 26, true),
  p(9, 23, 23.5, true),
  p(10, 14, 14.2, false),
  p(11, 2, 12.4, false),
];
const NB = ' ';

const tableAreas = () =>
  within(screen.getByRole('table', { name: 'Wound size by check' }))
    .getAllByRole('row')
    .slice(1)
    .map((r) => r.querySelectorAll('td')[1]!.textContent);

describe('WoundSizeChart helpers (ported from the app)', () => {
  it('niceAxis: round steps, top strictly above the data, one decimal rule', () => {
    expect(niceAxis(26)).toEqual({ step: 10, maxY: 30, decimals: 0 });
    expect(niceAxis(20)).toMatchObject({ step: 5, maxY: 25 });
    expect(niceAxis(9)).toEqual({ step: 2.5, maxY: 10, decimals: 1 });
    expect(niceAxis(1240)).toEqual({ step: 500, maxY: 1500, decimals: 0 });
    expect(niceAxis(0).maxY).toBeGreaterThan(0);
  });
  it('runsOf groups consecutive points measured the same way', () => {
    expect(runsOf(MIXED)).toEqual([
      [0, 1],
      [2, 3],
    ]);
  });
  it('latest line and screen-reader summary match the app', () => {
    expect(latestLine(MIXED[3]!, true)).toBe(`Latest: 12.4${NB}cm² · 2${NB}Nov${NB}2026`);
    expect(chartSummary(MIXED, true)).toBe(
      `Wound size chart, 4 checks, from approximately 26.0 cm² on 16${NB}Sep to 12.4 cm² on 2${NB}Nov, ` +
        `measured differently from 14${NB}Oct`,
    );
    expect(chartSummary([p(10, 14, 14.2, false), p(11, 2, 12.4, false)], true)).toBe(
      `Wound size chart, 2 checks, from 14.2 cm² on 14${NB}Oct to 12.4 cm² on 2${NB}Nov`,
    );
    expect(chartSummary([], true)).toBe('Wound size chart, no checks yet');
  });
});

describe('WoundSizeChart states', () => {
  it('loading', () => {
    render(<WoundSizeChart points={[]} calibrated loading />);
    expect(screen.getByRole('status', { name: 'Loading wound size chart' })).toBeInTheDocument();
  });
  it('empty', () => {
    render(<WoundSizeChart points={[]} calibrated />);
    expect(screen.getByText('No checks yet')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });
  it('one check: its value, a note, and no dashed key', () => {
    const one = [p(11, 2, 4.2, false)];
    render(<WoundSizeChart points={one} calibrated />);
    expect(
      screen.getByRole('img', { name: `Wound size chart, 1 check, 4.2 cm² on 2${NB}Nov` }),
    ).toBeInTheDocument();
    expect(screen.getByText(ONE_CHECK_NOTE)).toBeInTheDocument();
    expect(screen.queryByText(DASHED_KEY)).toBeNull();
    expect(tableAreas()).toEqual(['4.2 cm²']);
  });
  it('mixed methods: dashed key, latest line, summary', () => {
    render(<WoundSizeChart points={MIXED} calibrated />);
    expect(screen.getByText(DASHED_KEY)).toBeInTheDocument();
    expect(
      screen.getByText(`Latest: 12.4${NB}cm² · 2${NB}Nov${NB}2026`, { normalizer: (s) => s }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: chartSummary(MIXED, true) })).toBeInTheDocument();
    expect(screen.queryByText(ONE_CHECK_NOTE)).toBeNull();
  });
  it('uncalibrated: px² note and unit', () => {
    render(<WoundSizeChart points={[p(11, 2, 11440, true)]} calibrated={false} />);
    expect(screen.getByText(UNCALIBRATED_NOTE)).toBeInTheDocument();
    expect(tableAreas()).toEqual(['approx. 11,440 px²']);
  });
  it('accepts points in any order (sorted by date)', () => {
    render(<WoundSizeChart points={[...MIXED].reverse()} calibrated />);
    expect(tableAreas()).toEqual(
      MIXED.map((x) => formatArea(x.value, { calibrated: true, approximate: x.approximate })),
    );
  });
});

describe('FR_HEA_01: chart points equal the shown areas (§13 fixtures)', () => {
  it('S1 steady healing: six points, each the check area', () => {
    const site = groupWoundSites(SCENARIOS.S1!)[0]!;
    const points = chartPointsFor(site);
    render(<WoundSizeChart points={points} calibrated={site.latestArea.calibrated} />);
    const shown = [...site.checks].reverse().map((c) => {
      const a = checkArea(c);
      return formatArea(a.value, { calibrated: a.calibrated, approximate: isApproximate(a) });
    });
    expect(tableAreas()).toEqual(shown);
    // The literal §13 S1 series (Flutter values), not just code-vs-code.
    expect(tableAreas()).toEqual([
      '25.2 cm²',
      '23.8 cm²',
      '22.1 cm²',
      '20.5 cm²',
      '18.4 cm²',
      '16.8 cm²',
    ]);
  });
  it('S4 one check: one point, 4.2 cm²', () => {
    const site = groupWoundSites(SCENARIOS.S4!)[0]!;
    render(<WoundSizeChart points={chartPointsFor(site)} calibrated />);
    expect(tableAreas()).toEqual(['4.2 cm²']);
    expect(screen.getByText(ONE_CHECK_NOTE)).toBeInTheDocument();
  });
});

describe('WoundSizeChart robustness', () => {
  it('two checks at the same moment: no duplicate React keys', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const same = [p(10, 14, 14.2, false), p(10, 14, 14.0, false), p(11, 2, 12.4, false)];
    render(<WoundSizeChart points={same} calibrated />);
    expect(tableAreas()).toHaveLength(3);
    expect(spy.mock.calls.flat().join(' ')).not.toMatch(/same key/);
    spy.mockRestore();
  });
});

describe("chartModel (the app's structural cases)", () => {
  it('runs are never joined: two runs, the first (box) with two points', () => {
    const m = chartModel(MIXED)!;
    expect(m.runs).toEqual([
      [0, 1],
      [2, 3],
    ]);
    expect(m.shown[m.runs[0]![0]!]!.approximate).toBe(true);
    expect(m.shown[m.runs[1]![0]!]!.approximate).toBe(false);
    // Each row holds a value only for its own run.
    expect(m.rows.map((r) => Object.keys(r).filter((k) => k.startsWith('r')))).toEqual([
      ['r0'],
      ['r0'],
      ['r1'],
      ['r1'],
    ]);
  });
  it('x by real date in days, y from 0, max 30 step 10', () => {
    const m = chartModel(MIXED)!;
    expect(m.xs).toEqual([0, 7, 28, 47]);
    expect(m.minY).toBe(0);
    expect(m.axis).toMatchObject({ maxY: 30, step: 10 });
    expect(m.yTicks).toEqual([0, 10, 20, 30]);
  });
  it('single-point runs each get their own run (and dot)', () => {
    const m = chartModel([p(10, 1, 14, false), p(10, 8, 17, true), p(10, 20, 12, false)])!;
    expect(m.runs.map((r) => r.length)).toEqual([1, 1, 1]);
    expect(m.anyBox).toBe(true);
    expect(chartModel([p(10, 1, 14, false), p(10, 20, 12, false)])!.anyBox).toBe(false);
  });
  it('method changes sit half-way; only the latest is labelled', () => {
    expect(chartModel(MIXED)!.changes).toEqual([{ x: 17.5, labelled: true }]);
    const twice = chartModel([p(10, 1, 14, false), p(10, 8, 17, true), p(10, 20, 12, false)])!;
    expect(twice.changes).toEqual([
      { x: 3.5, labelled: false },
      { x: 13, labelled: true },
    ]);
    expect(chartModel([p(10, 14, 14.2, false), p(11, 2, 12.4, false)])!.changes).toEqual([]);
  });
  it(`value labels: every point up to ${MAX_VALUE_LABELS}, then only the newest`, () => {
    const pts = (n: number) => Array.from({ length: n }, (_, k) => p(9, 1 + k, 20 - k, false));
    expect(chartModel(pts(MAX_VALUE_LABELS))!.labelled).toEqual(
      pts(MAX_VALUE_LABELS).map((_, i) => i),
    );
    expect(chartModel(pts(MAX_VALUE_LABELS + 1))!.labelled).toEqual([MAX_VALUE_LABELS]);
  });
  it('x ticks are unique; no model for no points', () => {
    expect(chartModel([p(10, 14, 14.2, false), p(10, 14, 14.0, false)])!.xTicks).toEqual([0]);
    expect(chartModel([])).toBeNull();
  });
  it('"Latest" says approx. when the latest check is box-based', () => {
    render(<WoundSizeChart points={[p(9, 16, 26, true), p(10, 14, 18.4, true)]} calibrated />);
    expect(
      screen.getByText(`Latest: approx.${NB}18.4${NB}cm² · 14${NB}Oct${NB}2026`, {
        normalizer: (x) => x,
      }),
    ).toBeInTheDocument();
  });
  it('the method-change label text', () => {
    expect(METHOD_CHANGE_LABEL).toBe('Measured differently from here');
  });
});
// The chart's accessibility check (no tab stop / application role in the SVG)
// runs in Playwright (tests/e2e/gallery.spec.ts): Recharts draws no SVG in jsdom.
