/**
 * Architecture §13: every value must equal what the Flutter code produced
 * (run 20 Nov 2026). U+00A0 sits inside dates exactly as in Flutter's
 * formatters; the §13 table prints it as a space.
 */
import { formatArea, formatChangeSince, formatDayMonth, formatSignedArea } from '@/lib/format';
import {
  changeSinceBaseline,
  groupWoundSites,
  hasMeasuredArea,
  isApproximate,
  TREND_LABELS,
} from '@/lib/measurement';
import { SCENARIOS } from '@/tests/fixtures/scenarios';

const N = ' ';

/** Expected values from the Flutter harness (architecture §13). */
const EXPECTED: Record<
  string,
  { area: string; delta: string; trend: string; changeSince: string }
> = {
  S1: {
    area: '16.8 cm²',
    delta: `−1.6 cm² (since 13${N}Nov)`,
    trend: 'Getting smaller',
    changeSince: `since 16${N}Oct: ↓ 33.3% smaller`,
  },
  S2: {
    area: '11.2 cm²',
    delta: `+1.1 cm² (since 13${N}Nov)`,
    trend: 'Getting larger',
    changeSince: `since 30${N}Oct: ↑ 24.4% larger`,
  },
  S3a: {
    area: '14.2 cm²',
    delta: `−0.2 cm² (since 13${N}Nov)`,
    trend: 'No clear change',
    changeSince: `since 30${N}Oct: ↓ 3.4% smaller`,
  },
  S3b: {
    area: '14.9 cm²',
    delta: `+1.9 cm² (since 8${N}Nov)`,
    trend: 'No clear change',
    changeSince: `since 21${N}Oct: ↑ 1.4% larger`,
  },
  S4: { area: '4.2 cm²', delta: '—', trend: 'Not enough checks yet', changeSince: '—' },
  S5: {
    area: '6.0 cm²',
    delta: `−0.4 cm² (since 13${N}Nov)`,
    trend: 'Not enough checks yet',
    changeSince: '—',
  },
  S6: {
    area: '25.5 cm²',
    delta: `−1.5 cm² (since 13${N}Nov)`,
    trend: 'Getting smaller',
    changeSince: `since 30${N}Oct: ↓ 15.0% smaller`,
  },
  S7: { area: 'approx. 11,440 px²', delta: '—', trend: 'Not enough checks yet', changeSince: '—' },
  S8: { area: 'approx. 13.0 cm²', delta: '—', trend: 'Not enough checks yet', changeSince: '—' },
};

/** The same cell strings the Flutter harness printed. */
function actual(name: string) {
  const checks = SCENARIOS[name]!;
  const site = groupWoundSites(checks)[0]!;
  const a = site.latestArea;
  const area = hasMeasuredArea(site.checks[0]!)
    ? formatArea(a.value, { calibrated: a.calibrated, approximate: isApproximate(a) })
    : formatArea(null, { calibrated: true });
  const since =
    site.areaDelta === null || site.previousComparableCheck?.createdAt == null
      ? ''
      : ` (since ${formatDayMonth(site.previousComparableCheck.createdAt)})`;
  const cs = changeSinceBaseline(checks);
  return {
    area,
    delta: `${formatSignedArea(site.areaDelta, { calibrated: a.calibrated })}${since}`,
    trend: TREND_LABELS[site.trend],
    changeSince:
      cs === null ? '—' : `since ${formatDayMonth(cs.since)}: ${formatChangeSince(cs.change)}`,
  };
}

describe('architecture §13 scenarios match the Flutter values exactly', () => {
  it.each(Object.keys(EXPECTED))('%s', (name) => {
    expect(actual(name)).toEqual(EXPECTED[name]);
  });

  it('covers all nine scenarios', () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(Object.keys(EXPECTED).sort());
  });
});
