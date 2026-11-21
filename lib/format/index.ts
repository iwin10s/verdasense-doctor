/**
 * Display formatters, ported from the patient app's
 * lib/components/formatters.dart (same rules, same test cases).
 *
 * - "—" is ONLY for missing numbers (area, delta, percent). Missing names,
 *   dates or text aren't formatted: the caller hides the line.
 * - Negative numbers use U+2212 MINUS SIGN, not a hyphen.
 * - Dates and times are shown in Malaysia time (Asia/Kuala_Lumpur) and use
 *   U+00A0 NO-BREAK SPACE between their parts, exactly like the app. Strings
 *   are assembled from Intl formatToParts, never taken whole from Intl
 *   (which may insert U+202F before AM/PM).
 * - Rounding is half away from zero (Dart's roundToDouble), not Math.round.
 */

export const MINUS_SIGN = '−';
export const MISSING_NUMBER = '—';
export const APPROX_PREFIX = 'approx.';
export const TIME_ZONE = 'Asia/Kuala_Lumpur';
const NBSP = ' ';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'long',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});

interface ClockParts {
  year: number;
  month: number; // 1–12
  day: number;
  weekday: string;
  hour: number; // 0–23
  minute: number;
}

/** Calendar and clock fields of `value` in Malaysia time. */
export function clockParts(value: Date): ClockParts {
  const out: Record<string, string> = {};
  for (const p of partsFormatter.formatToParts(value)) out[p.type] = p.value;
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    weekday: out.weekday ?? '',
    hour: Number(out.hour) % 24,
    minute: Number(out.minute),
  };
}

const monthAbbr = (p: ClockParts): string => MONTHS[p.month - 1]!;

/** "14 Oct 2026" */
export const formatDate = (value: Date): string => {
  const p = clockParts(value);
  return [p.day, monthAbbr(p), p.year].join(NBSP);
};

/** "16 Sep" (chart axes and summaries). */
export const formatDayMonth = (value: Date): string => {
  const p = clockParts(value);
  return [p.day, monthAbbr(p)].join(NBSP);
};

/** "7 Oct" in `now`'s year, otherwise "7 Oct 2025". */
export const formatDateCompact = (value: Date, now: Date): string =>
  clockParts(value).year === clockParts(now).year ? formatDayMonth(value) : formatDate(value);

/** "10:30 AM" */
export const formatTime = (value: Date): string => {
  const p = clockParts(value);
  const hour12 = p.hour % 12 === 0 ? 12 : p.hour % 12;
  return `${hour12}:${String(p.minute).padStart(2, '0')}${NBSP}${p.hour < 12 ? 'AM' : 'PM'}`;
};

/** "14 Oct 2026, 10:30 AM" */
export const formatDateTime = (value: Date): string => `${formatDate(value)}, ${formatTime(value)}`;

/** "Thursday" */
export const formatWeekday = (value: Date): string => clockParts(value).weekday;

/** "Thu" */
export const formatWeekdayShort = (value: Date): string => clockParts(value).weekday.slice(0, 3);

/** "Thu, 23 Oct 2026" */
export const formatWeekdayDate = (value: Date): string =>
  `${formatWeekdayShort(value)},${NBSP}${formatDate(value)}`;

/** "Oct" */
export const formatMonthAbbr = (value: Date): string => monthAbbr(clockParts(value));

/** "October 2026" */
export const formatMonthYear = (value: Date): string => {
  const p = clockParts(value);
  return `${MONTHS_LONG[p.month - 1]!} ${p.year}`;
};

/** Rounds half away from zero at `decimals` places (Dart's roundToDouble). */
export function roundHalfAway(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const scaled = value * factor;
  const rounded = Math.sign(scaled) * Math.round(Math.abs(scaled));
  return rounded / factor + 0; // + 0 turns −0 into 0
}

function withGrouping(digits: string): string {
  const [int, frac] = digits.split('.');
  const grouped = int!.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac === undefined ? grouped : `${grouped}.${frac}`;
}

function sign(rounded: number): string {
  if (rounded < 0) return MINUS_SIGN;
  if (rounded > 0) return '+';
  return '';
}

const isMissing = (value: number | null | undefined): value is null | undefined =>
  value == null || Number.isNaN(value);

/**
 * Wound area: calibrated "18.4 cm²" (one decimal), uncalibrated "1,240 px²"
 * (whole pixels), missing "—", box-based "approx. 18.4 cm²".
 */
export function formatArea(
  value: number | null | undefined,
  opts: { calibrated: boolean; approximate?: boolean },
): string {
  if (isMissing(value)) return MISSING_NUMBER;
  const text = opts.calibrated
    ? `${withGrouping(roundHalfAway(value, 1).toFixed(1))} cm²`
    : `${withGrouping(roundHalfAway(value, 0).toFixed(0))} px²`;
  return opts.approximate ? `${APPROX_PREFIX} ${text}` : text;
}

/**
 * What screen readers hear for a formatted area: "approx. 13.0 cm²" →
 * "approximately 13.0 cm²" (the app's spokenArea).
 */
export const spokenArea = (formatted: string): string =>
  formatted.startsWith(APPROX_PREFIX)
    ? `approximately${formatted.slice(APPROX_PREFIX.length)}`
    : formatted;

/** Signed area change: "−2.1 cm²" / "+1.3 cm²" / "0.0 cm²"; missing "—". */
export function formatSignedArea(
  delta: number | null | undefined,
  opts: { calibrated: boolean },
): string {
  if (isMissing(delta)) return MISSING_NUMBER;
  const decimals = opts.calibrated ? 1 : 0;
  const rounded = roundHalfAway(delta, decimals);
  const magnitude = withGrouping(Math.abs(rounded).toFixed(decimals));
  return `${sign(rounded)}${magnitude} ${opts.calibrated ? 'cm²' : 'px²'}`;
}

/**
 * Percentage, one decimal by default. Signed: "−29.2%" / "+4.0%" / "0.0%".
 * Unsigned: "62.0%", or "62%" with decimals 0. Missing "—".
 */
export function formatPercent(
  value: number | null | undefined,
  opts: { signed?: boolean; decimals?: number } = {},
): string {
  if (isMissing(value)) return MISSING_NUMBER;
  const decimals = opts.decimals ?? 1;
  const rounded = roundHalfAway(value, decimals);
  const magnitude = Math.abs(rounded).toFixed(decimals);
  if (opts.signed === false) return `${rounded < 0 ? MINUS_SIGN : ''}${magnitude}%`;
  return `${sign(rounded)}${magnitude}%`;
}

/**
 * "Change since <date>" value (architecture §2.4): an arrow and a word,
 * never colour or arrow alone. "↓ 33.3% smaller", "↑ 24.4% larger",
 * "→ 0.0% no change"; null → "—".
 */
export function formatChangeSince(change: number | null | undefined): string {
  if (isMissing(change)) return MISSING_NUMBER;
  const pct = formatPercent(Math.abs(change) * 100, { signed: false });
  if (pct === '0.0%') return `→ ${pct} no change`;
  return change < 0 ? `↓ ${pct} smaller` : `↑ ${pct} larger`;
}

/** The label above formatChangeSince: "Change since 16 Oct". */
export const changeSinceLabel = (since: Date, now: Date): string =>
  `Change since ${formatDateCompact(since, now)}`;

/** Tissue change in percentage points, never "%": "+35 pts", "−4 pts", "0 pts". */
export function formatTissueChange(points: number | null | undefined): string {
  if (isMissing(points)) return MISSING_NUMBER;
  const rounded = roundHalfAway(points, 0);
  return `${sign(rounded)}${Math.abs(rounded).toFixed(0)} pts`;
}

/**
 * "Dr. " + the display name exactly as stored; a name already starting with
 * "Dr" + space/period is returned unchanged. Null when there's no name (the
 * caller hides the line). Never derives a surname.
 */
export function formatDoctorName(displayName: string | null | undefined): string | null {
  const name = displayName?.trim();
  if (!name) return null;
  if (/^dr\.?\s/i.test(name)) return name;
  return `Dr. ${name}`;
}

const NAME_CONNECTORS = new Set(['bin', 'binti', 'bt', 'a/l', 'a/p']);

/** Up to two initials, skipping Malay and Indian connector words; null without a name. */
export function initialsOf(name: string | null | undefined): string | null {
  if (name == null) return null;
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !NAME_CONNECTORS.has(w.toLowerCase()));
  if (words.length === 0) return null;
  return words
    .slice(0, 2)
    .map((w) => String.fromCodePoint(w.codePointAt(0)!).toUpperCase())
    .join('');
}

/**
 * Whole-number percentages that sum to exactly 100, by largest remainder
 * (ties: earlier first). Negative or NaN count as 0; all-zero stays zero.
 */
export function roundPercentsTo100(values: readonly number[]): number[] {
  const clean = values.map((v) => (Number.isNaN(v) || v < 0 ? 0 : v));
  const total = clean.reduce((a, b) => a + b, 0);
  if (total <= 0) return clean.map(() => 0);
  const scaled = clean.map((v) => (v / total) * 100);
  const floors = scaled.map((v) => Math.floor(v));
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = scaled
    .map((_, i) => i)
    .sort((a, b) => {
      const byFraction = scaled[b]! - floors[b]! - (scaled[a]! - floors[a]!);
      return byFraction !== 0 ? byFraction : a - b;
    });
  for (const i of order) {
    if (left <= 0) break;
    floors[i]!++;
    left--;
  }
  return floors;
}
