/**
 * The sample data's wounds are the §13 scenarios on shifted timelines
 * (PATIENT_SHIFT_DAYS, so the roster shows varied dates). Shifting a whole
 * timeline must not change any §13 output: latest area, delta, trend and
 * change-since are identical; only the "since" dates move back by the
 * patient's shift.
 */
import { parseWoundRow } from '@/data/checks';
import { PATIENT_SHIFT_DAYS, sampleWounds } from '@/data/sample/rows';
import type { Check } from '@/data/types';
import { formatDayMonth } from '@/lib/format';
import { cellsOf, EXPECTED } from '@/tests/fixtures/expected13';
import { NOW } from '@/tests/fixtures/scenarios';

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "13 Nov" (U+00A0) moved back `days` days, formatted the same way. */
function shiftDate(text: string, days: number): string {
  return text.replace(/(\d{1,2})\u00A0([A-Z][a-z]{2})/g, (_, d: string, m: string) => {
    const at = new Date(Date.UTC(2026, MONTHS.indexOf(m), Number(d), 4) - days * DAY);
    return formatDayMonth(at);
  });
}

// Sample checks grouped by scenario (row ids are "<scenario>-<index>").
const byScenario = new Map<string, Check[]>();
for (const row of sampleWounds(NOW)) {
  const check = parseWoundRow(row);
  const scenario = check.id.slice(0, check.id.lastIndexOf('-'));
  byScenario.set(scenario, [...(byScenario.get(scenario) ?? []), check]);
}

describe('sample data = §13 scenarios on shifted timelines', () => {
  it('every scenario is in the sample data', () => {
    expect([...byScenario.keys()].sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  it.each(Object.keys(EXPECTED))(
    "%s: §13 outputs unchanged, since dates shifted by the patient's days",
    (name) => {
      const checks = byScenario.get(name)!;
      const shift = PATIENT_SHIFT_DAYS[checks[0]!.patientId] ?? 0;
      const expected = EXPECTED[name]!;
      expect(cellsOf(checks)).toEqual({
        area: expected.area,
        delta: shiftDate(expected.delta, shift),
        trend: expected.trend,
        changeSince: shiftDate(expected.changeSince, shift),
      });
    },
  );

  it('the shift really moves dates (Daniel, S2: since 13 Nov → 10 Nov)', () => {
    expect(cellsOf(byScenario.get('S2')!).delta).toBe('+1.1 cm² (since 10\u00A0Nov)');
  });
});
