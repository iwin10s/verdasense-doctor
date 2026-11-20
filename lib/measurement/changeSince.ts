/**
 * "Change since <date>" (architecture §2.4, plan §3 items 10, 16 and 22).
 * Website-only: the patient app has no equivalent.
 *
 * change = (latest − baseline) / baseline, where the baseline is the earliest
 * calibrated, dated check of the latest run (trend rule 1b): the first check
 * unless the measuring method changed. Shown only when the trend shows a real
 * label (decreasing / no clear change / increasing); otherwise null ("—").
 */
import { latestRun, sameMethod } from '@/lib/measurement/areaTrendRules';
import { areaPointOf, areaTrendOf, type MeasureCheck } from '@/lib/measurement/woundSites';

export interface ChangeSince {
  /** Fraction: −0.333 is a third smaller. */
  readonly change: number;
  /** The baseline check's date (named in the label). */
  readonly since: Date;
}

export function changeSinceBaseline(checks: readonly MeasureCheck[]): ChangeSince | null {
  if (areaTrendOf(checks) === 'notEnoughData') return null;
  const run = latestRun(checks.map(areaPointOf));
  if (run.length < 2) return null;
  const values = sameMethod(run);
  const base = values[0]!;
  if (base <= 0) return null;
  return { change: (values[values.length - 1]! - base) / base, since: run[0]!.at };
}
