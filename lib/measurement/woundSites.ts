/**
 * Wound-site grouping, change between checks and check rows, ported from the
 * patient app's lib/screens/home/wound_sites.dart (and chartPointsFor from
 * lib/screens/shared/area_mapping.dart). Pure functions over a minimal check
 * shape, so the website and the app show the same area, change and trend.
 */
import {
  type AreaPoint,
  type MeasuredAreaTrend,
  measuredAreaTrend,
} from '@/lib/measurement/areaTrendRules';
import {
  boxArea,
  type BoxSize,
  checkWoundArea,
  isApproximate,
  maskArea,
  type WoundArea,
} from '@/lib/measurement/woundArea';

/** The measurement fields of one check (a `wounds` row). */
export interface MeasureCheck {
  readonly id: string;
  readonly createdAt: Date | null;
  /** `wounds.wound_type`; null is grouped under DEFAULT_WOUND_SITE. */
  readonly woundType: string | null;
  readonly boxes: readonly BoxSize[];
  readonly pixelsPerCm: number | null;
  /** `tissue_composition.total_pixels`, or null without tissue data. */
  readonly maskPixels: number | null;
}

/** Site name stored for checks saved without a wound type. */
export const DEFAULT_WOUND_SITE = 'Default Wound';
/** How DEFAULT_WOUND_SITE is shown. Display only. */
export const UNNAMED_WOUND_LABEL = 'Unnamed wound';

export const woundSiteOf = (check: MeasureCheck): string => check.woundType ?? DEFAULT_WOUND_SITE;
export const woundSiteLabel = (site: string): string =>
  site === DEFAULT_WOUND_SITE ? UNNAMED_WOUND_LABEL : site;

/** The area shown for one check: mask area with the AI outline and a scale, otherwise box. */
export const checkArea = (check: MeasureCheck): WoundArea =>
  checkWoundArea({
    boxes: check.boxes,
    pixelsPerCm: check.pixelsPerCm,
    maskPixels: check.maskPixels,
  });

/** The check has something to measure (a box or a mask); otherwise show "—". */
export const hasMeasuredArea = (check: MeasureCheck): boolean =>
  check.boxes.length > 0 || (check.maskPixels ?? 0) > 0;

export const checkBoxArea = (check: MeasureCheck): WoundArea =>
  boxArea(check.boxes, check.pixelsPerCm);

export const areaPointOf = (check: MeasureCheck): AreaPoint => ({
  at: check.createdAt,
  box: checkBoxArea(check),
  mask: maskArea(check.maskPixels, check.pixelsPerCm),
});

export const areaTrendOf = (checks: readonly MeasureCheck[]): MeasuredAreaTrend =>
  measuredAreaTrend(checks.map(areaPointOf));

export interface AreaChange {
  readonly delta: number;
  readonly approximate: boolean;
}

/**
 * The change in shown area from `previous` to `latest`, or null when the two
 * differ in unit (cm² / px²) or method (mask / box), or either is undated.
 */
export function changeBetween(latest: MeasureCheck, previous: MeasureCheck): AreaChange | null {
  if (latest.createdAt === null || previous.createdAt === null) return null;
  const now = checkArea(latest);
  const before = checkArea(previous);
  if (now.calibrated !== before.calibrated || now.source !== before.source) return null;
  return { delta: now.value - before.value, approximate: isApproximate(now) };
}

export interface CheckRow {
  readonly check: MeasureCheck;
  readonly area: WoundArea;
  /** Change from the previous check in the same unit; null after a method change, for the baseline, or with no earlier check. */
  readonly delta: number | null;
  readonly deltaApproximate: boolean;
  /** Only the wound's oldest dated check. */
  readonly isBaseline: boolean;
  /** The check `delta` is measured from (its date is the "since" date). */
  readonly previous: MeasureCheck | null;
}

/** Newest first; checks without a date after dated ones. */
function newestFirst(a: MeasureCheck, b: MeasureCheck): number {
  const da = a.createdAt;
  const db = b.createdAt;
  if (da === null && db === null) return 0;
  if (da === null) return 1;
  if (db === null) return -1;
  return db.getTime() - da.getTime();
}

/** Row values for one wound's checks, newest first, undated checks last. */
export function checkRowsOf(checks: readonly MeasureCheck[]): CheckRow[] {
  const sorted = [...checks].sort(newestFirst);
  const dated = sorted.filter((c) => c.createdAt !== null);
  const baseline = dated.length === 0 ? null : dated[dated.length - 1]!;
  return sorted.map((check, i) => {
    const area = checkArea(check);
    const isBaseline = check === baseline;
    let previous: MeasureCheck | null = null;
    for (const older of sorted.slice(i + 1)) {
      if (older.createdAt !== null && checkArea(older).calibrated === area.calibrated) {
        previous = older;
        break;
      }
    }
    const change = isBaseline || previous === null ? null : changeBetween(check, previous);
    return {
      check,
      area,
      delta: change?.delta ?? null,
      deltaApproximate: change?.approximate ?? isApproximate(area),
      isBaseline,
      previous: change === null ? null : previous,
    };
  });
}

/** Consecutive runs of `areas` measured the same way (indexes), for chart lines. */
export function sameSourceRuns(areas: readonly WoundArea[]): number[][] {
  const runs: number[][] = [];
  areas.forEach((area, i) => {
    if (i === 0 || area.source !== areas[i - 1]!.source) runs.push([]);
    runs[runs.length - 1]!.push(i);
  });
  return runs;
}

/** One wound site and its checks. */
export interface WoundSiteSummary {
  readonly site: string;
  /** Newest first. Never empty. */
  readonly checks: readonly MeasureCheck[];
  readonly latestArea: WoundArea;
  /** The newest earlier dated check measured in the same unit; the "since" check. */
  readonly previousComparableCheck: MeasureCheck | null;
  readonly areaDelta: number | null;
  readonly deltaApproximate: boolean;
  /** Each comparable check's shown area, oldest first, ending with latestArea. */
  readonly areaSeries: readonly WoundArea[];
  readonly trend: MeasuredAreaTrend;
}

function summarise(site: string, siteChecks: readonly MeasureCheck[]): WoundSiteSummary {
  const checks = [...siteChecks].sort(newestFirst);
  const latest = checks[0]!;
  const latestArea = checkArea(latest);
  let previous: MeasureCheck | null = null;
  const series: WoundArea[] = [latestArea];
  for (const check of checks.slice(1)) {
    const area = checkArea(check);
    if (area.calibrated !== latestArea.calibrated) continue;
    series.push(area);
    if (check.createdAt !== null) previous ??= check;
  }
  const change = previous === null ? null : changeBetween(latest, previous);
  return Object.freeze({
    site,
    checks: Object.freeze(checks),
    latestArea,
    previousComparableCheck: previous,
    areaDelta: change?.delta ?? null,
    deltaApproximate: change?.approximate ?? true,
    areaSeries: Object.freeze(series.reverse()),
    trend: areaTrendOf(checks),
  });
}

/** Groups checks by site; sites ordered by their latest check, newest first (ties by name). */
export function groupWoundSites(checks: readonly MeasureCheck[]): WoundSiteSummary[] {
  const bySite = new Map<string, MeasureCheck[]>();
  for (const check of checks) {
    const site = woundSiteOf(check);
    const list = bySite.get(site);
    if (list) list.push(check);
    else bySite.set(site, [check]);
  }
  const summaries = [...bySite.entries()].map(([site, list]) => summarise(site, list));
  summaries.sort((a, b) => {
    const byDate = newestFirst(a.checks[0]!, b.checks[0]!);
    return byDate !== 0 ? byDate : a.site < b.site ? -1 : a.site > b.site ? 1 : 0;
  });
  return summaries;
}

export interface ChartPoint {
  readonly date: Date;
  readonly value: number;
  readonly approximate: boolean;
}

/** Chart points for one wound: dated checks in the latest check's unit, oldest first. */
export function chartPointsFor(site: WoundSiteSummary): ChartPoint[] {
  const calibrated = site.latestArea.calibrated;
  const points: ChartPoint[] = [];
  for (const check of [...site.checks].reverse()) {
    if (check.createdAt === null) continue;
    const area = checkArea(check);
    if (area.calibrated !== calibrated) continue;
    points.push({ date: check.createdAt, value: area.value, approximate: isApproximate(area) });
  }
  return points;
}
