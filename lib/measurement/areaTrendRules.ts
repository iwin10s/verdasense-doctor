/**
 * Area-trend rules, ported from the patient app's
 * lib/measurement/area_trend_rules.dart (same constants, same cases). The rule
 * never compares only the last two checks.
 */
import type { WoundArea } from '@/lib/measurement/woundArea';

export type MeasuredAreaTrend = 'decreasing' | 'noClearChange' | 'increasing' | 'notEnoughData';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Earliest age of the baseline check before the latest one. */
export const AREA_TREND_LOOKBACK_MIN_MS = 14 * DAY_MS;
/** Latest age of the baseline check before the latest one. */
export const AREA_TREND_LOOKBACK_MAX_MS = 28 * DAY_MS;
/** Preferred baseline age: the check nearest this inside the window. */
export const AREA_TREND_TARGET_MS = 21 * DAY_MS;
/** Minimum span from the first to the latest check used. */
export const AREA_TREND_MIN_SPAN_MS = 14 * DAY_MS;
/** A change of at least this much smaller (fraction) is "decreasing". */
export const AREA_TREND_DECREASE_THRESHOLD = 0.1;
/** A change of at least this much larger is "increasing". */
export const AREA_TREND_INCREASE_THRESHOLD = 0.1;

/** One check's areas for the rule. */
export interface AreaPoint {
  readonly at: Date | null;
  /** Box area (always available). */
  readonly box: WoundArea;
  /** Mask area, when the check has the AI outline and a scale. */
  readonly mask: WoundArea | null;
}

type DatedPoint = AreaPoint & { readonly at: Date };

/**
 * 1. Only calibrated, dated checks. 1b. Only the latest run (same method as the
 * latest check). 2. Fewer than 2, or under 14 days first → latest: not enough.
 * 3. Main: latest vs the check 14–28 days before it nearest 21 (tie → older).
 * 4. Fallback: the last 3 checks, 14+ days apart, same direction both steps.
 * 6. ≤ −10% decreasing, ≥ +10% increasing, else no clear change; baseline 0 →
 * not enough.
 */
export function measuredAreaTrend(points: readonly AreaPoint[]): MeasuredAreaTrend {
  const usable = latestRun(points);
  if (usable.length < 2) return 'notEnoughData';
  const latest = usable[usable.length - 1]!;
  if (latest.at.getTime() - usable[0]!.at.getTime() < AREA_TREND_MIN_SPAN_MS)
    return 'notEnoughData';

  // 3. Main comparison.
  let baseline: DatedPoint | null = null;
  let bestDistance: number | null = null;
  for (const p of usable.slice(0, -1)) {
    const age = latest.at.getTime() - p.at.getTime();
    if (age < AREA_TREND_LOOKBACK_MIN_MS || age > AREA_TREND_LOOKBACK_MAX_MS) continue;
    const distance = Math.abs(age - AREA_TREND_TARGET_MS);
    // Strictly nearer wins; on a tie the earlier-sorted (older) check stays.
    if (bestDistance === null || distance < bestDistance) {
      baseline = p;
      bestDistance = distance;
    }
  }
  if (baseline !== null) {
    const values = sameMethod([baseline, latest]);
    return classify(values[0]!, values[1]!);
  }

  // 4. Fallback: the last three checks.
  if (usable.length < 3) return 'notEnoughData';
  const last3 = usable.slice(-3);
  if (last3[2]!.at.getTime() - last3[0]!.at.getTime() < AREA_TREND_MIN_SPAN_MS)
    return 'notEnoughData';
  const v = sameMethod(last3);
  const step1 = v[1]! - v[0]!;
  const step2 = v[2]! - v[1]!;
  const sameDirection = (step1 < 0 && step2 < 0) || (step1 > 0 && step2 > 0);
  if (!sameDirection) return 'noClearChange';
  return classify(v[0]!, v[2]!);
}

/**
 * Rules 1 and 1b: calibrated, dated checks, oldest first, cut to the newest
 * consecutive run measured the same way as the latest check. Shared with
 * "Change since" so both use the same checks.
 */
export function latestRun(points: readonly AreaPoint[]): DatedPoint[] {
  const usable = points
    .filter((p): p is DatedPoint => p.at !== null && p.box.calibrated)
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  if (usable.length === 0) return [];
  const latestIsMask = usable[usable.length - 1]!.mask !== null;
  let start = usable.length - 1;
  while (start > 0 && (usable[start - 1]!.mask !== null) === latestIsMask) start--;
  return usable.slice(start);
}

/** Mask values if every point has one, otherwise box values for all. */
export function sameMethod(points: readonly AreaPoint[]): number[] {
  const allMask = points.every((p) => p.mask !== null);
  return points.map((p) => (allMask ? p.mask!.value : p.box.value));
}

function classify(from: number, to: number): MeasuredAreaTrend {
  if (from <= 0) return 'notEnoughData';
  const change = (to - from) / from;
  // Small epsilon so exactly ±10% (after floating-point maths) counts.
  const eps = 1e-9;
  if (change <= -AREA_TREND_DECREASE_THRESHOLD + eps) return 'decreasing';
  if (change >= AREA_TREND_INCREASE_THRESHOLD - eps) return 'increasing';
  return 'noClearChange';
}
