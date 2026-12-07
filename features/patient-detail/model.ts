/**
 * The patient-detail Checks, Progress and Notes tabs as plain values (pure, unit-tested). Wound
 * sites, check rows and the selected check's measurements all come from
 * lib/measurement (the app's rules), formatted with lib/format.
 */
import type { TimeAssessmentView } from '@/components';
import type { TimeAssessment } from '@/data/assessments';
import type { Check, Doctor, DoctorNote, TissueShares } from '@/data/types';
import { detailCopy } from '@/features/patient-detail/copy';
import {
  changeSinceLabel,
  formatArea,
  formatChangeSince,
  formatDate,
  formatDateCompact,
  formatDateTime,
  formatDayMonth,
  formatDoctorName,
  formatTime,
  formatTissueChange,
  roundPercentsTo100,
} from '@/lib/format';
import {
  changeSinceBaseline,
  checkArea,
  checkRowsOf,
  groupWoundSites,
  hasMeasuredArea,
  isApproximate,
  type MeasuredAreaTrend,
  woundSiteLabel,
  type WoundSiteSummary,
} from '@/lib/measurement';

/** Keeps a number and its unit on one line ("16.8 cm²"). */
const keepUnit = (area: string) => area.replace(/(\d) (cm²|px²)$/, '$1 $2');

export interface SiteOption {
  id: string;
  label: string;
}

export const sitesOf = (checks: readonly Check[]): WoundSiteSummary[] => groupWoundSites(checks);

export const siteOptions = (sites: readonly WoundSiteSummary[]): SiteOption[] =>
  sites.map((s) => {
    const n = s.checks.length;
    return {
      id: s.site,
      label: `${woundSiteLabel(s.site)} (${n} ${n === 1 ? 'check' : 'checks'})`,
    };
  });

/** The site in the URL if it exists, else the most recent one. */
export const pickSite = (sites: readonly WoundSiteSummary[], requested: string | null) =>
  sites.find((s) => s.site === requested) ?? sites[0] ?? null;

export interface CheckRowView {
  id: string;
  date: string;
  time: string | null;
  area: string;
  /** "Granulation 65%" or "Tissue unavailable". */
  tissueSummary: string;
  review: { status: 'awaitingReview' | 'noteAdded'; doctorName: string | null };
}

export interface CheckDetailView {
  id: string;
  dateText: string | null;
  area: {
    value: number | null;
    state: 'calibrated' | 'uncalibrated' | 'notAvailable';
    method: 'box' | 'mask';
  };
  /** Change since the previous comparable check; null for the first or after a method change. */
  delta: { delta: number; calibrated: boolean; approximate: boolean; since: string | null } | null;
  tissue: TissueShares | null;
}

export const TISSUE_UNAVAILABLE = 'Tissue unavailable';

const tissueSummaryOf = (t: TissueShares | null) =>
  t
    ? `Granulation ${roundPercentsTo100([t.granulation, t.slough, t.necrotic])[0]}%`
    : TISSUE_UNAVAILABLE;

export function checkRows(
  site: WoundSiteSummary,
  notes: readonly DoctorNote[],
  doctors: readonly Doctor[],
): CheckRowView[] {
  const byCheck = new Map(notes.map((n) => [n.checkId, n]));
  const nameOf = (id: string) => formatDoctorName(doctors.find((d) => d.id === id)?.displayName);
  return checkRowsOf(site.checks).map((r) => {
    const check = r.check as Check;
    const note = byCheck.get(check.id);
    const area = hasMeasuredArea(check)
      ? formatArea(r.area.value, {
          calibrated: r.area.calibrated,
          approximate: isApproximate(r.area),
        })
      : formatArea(null, { calibrated: true });
    return {
      id: check.id,
      date: check.createdAt ? formatDate(check.createdAt) : '—',
      time: check.createdAt ? formatTime(check.createdAt) : null,
      area: keepUnit(area),
      tissueSummary: tissueSummaryOf(check.tissue),
      review: note
        ? { status: 'noteAdded', doctorName: nameOf(note.doctorId) }
        : { status: 'awaitingReview', doctorName: null },
    };
  });
}

export function checkDetail(site: WoundSiteSummary, checkId: string): CheckDetailView | null {
  const row = checkRowsOf(site.checks).find((r) => r.check.id === checkId);
  if (!row) return null;
  const check = row.check as Check;
  const measured = hasMeasuredArea(check);
  return {
    id: check.id,
    dateText: check.createdAt ? formatDate(check.createdAt) : null,
    area: {
      value: measured ? row.area.value : null,
      state: !measured ? 'notAvailable' : row.area.calibrated ? 'calibrated' : 'uncalibrated',
      method: isApproximate(row.area) ? 'box' : 'mask',
    },
    delta:
      row.delta === null
        ? null
        : {
            delta: row.delta,
            calibrated: row.area.calibrated,
            approximate: row.deltaApproximate,
            since: row.previous?.createdAt ? formatDayMonth(row.previous.createdAt) : null,
          },
    tissue: check.tissue,
  };
}

// ---------------------------------------------------------------------------
// Progress tab (FR_HEA_01–05)

export interface ProgressSummaryView {
  trend: MeasuredAreaTrend;
  /** "25.2 cm² → 16.8 cm²" with a real trend, else the latest area. */
  area: string;
  /** "↓ 33.3% smaller"; null without a real trend ("—" in the label line). */
  change: string | null;
  /** "Change since 16 Sep", or "Change since first check" without a change. */
  changeLabel: string;
  checks: string;
  /** "16 Sep – 20 Oct 2026", or one date. */
  dateRange: string | null;
}

const areaText = (check: Check) => {
  const area = checkArea(check);
  return keepUnit(
    hasMeasuredArea(check)
      ? formatArea(area.value, { calibrated: area.calibrated, approximate: isApproximate(area) })
      : formatArea(null, { calibrated: true }),
  );
};
const countText = (n: number) => `${n} ${n === 1 ? 'check' : 'checks'}`;

export function progressSummary(site: WoundSiteSummary, now: Date): ProgressSummaryView {
  const latest = site.checks[0] as Check;
  const change = changeSinceBaseline(site.checks);
  const baseline = change
    ? (site.checks.find((c) => c.createdAt?.getTime() === change.since.getTime()) as
        Check | undefined)
    : undefined;
  const dated = site.checks.filter((c) => c.createdAt !== null).map((c) => c.createdAt!);
  const first = dated.at(-1);
  const last = dated[0];
  return {
    trend: site.trend,
    // U+00A0 keeps the arrow with the latest area when the line wraps.
    area: baseline ? `${areaText(baseline)} →\u00A0${areaText(latest)}` : areaText(latest),
    change: change ? formatChangeSince(change.change) : null,
    changeLabel: change ? changeSinceLabel(change.since, now) : 'Change since first check',
    checks: countText(site.checks.length),
    dateRange:
      first && last
        ? formatDate(first) === formatDate(last) // same day: one date
          ? formatDate(last)
          : `${formatDateCompact(first, last)} – ${formatDate(last)}`
        : null,
  };
}

export interface TissueHistoryRow {
  id: string;
  date: string;
  tag: 'Latest' | 'Baseline' | null;
  area: string;
  tissue: TissueShares;
  /** Whole percentages in legend order (granulation, slough, necrotic). */
  percents: number[];
}

export interface TissueHistoryView {
  /** Latest, the check before it and the first check with a tissue result. */
  rows: TissueHistoryRow[];
  /** "Granulation +30 pts since 16 Sep"; null with fewer than two results. */
  granulationChange: string | null;
}

const percentsOf = (t: TissueShares) => roundPercentsTo100([t.granulation, t.slough, t.necrotic]);

export function tissueHistory(site: WoundSiteSummary): TissueHistoryView {
  const withTissue = site.checks.filter((c) => (c as Check).tissue !== null) as Check[];
  const picks = [...new Set([withTissue[0], withTissue[1], withTissue.at(-1)])].filter(
    (c): c is Check => c !== undefined,
  );
  const rows = picks.map((c, i) => ({
    id: c.id,
    date: c.createdAt ? formatDate(c.createdAt) : '—',
    // "Latest" only when it is the site's latest check (a newer check may
    // have no tissue result); "Baseline" is the first check with one, also
    // when it is the only one (Stitch "Progress Tab (Head Wound)").
    tag:
      c.id === site.checks[0]!.id && picks.length > 1
        ? ('Latest' as const)
        : i === picks.length - 1
          ? ('Baseline' as const)
          : null,
    area: areaText(c),
    tissue: c.tissue!,
    percents: percentsOf(c.tissue!),
  }));
  const latest = withTissue[0];
  const base = withTissue.at(-1);
  const granulationChange =
    latest && base && latest !== base
      ? `Granulation ${formatTissueChange(percentsOf(latest.tissue!)[0]! - percentsOf(base.tissue!)[0]!)}` +
        (base.createdAt ? ` since ${formatDayMonth(base.createdAt)}` : '')
      : null;
  return { rows, granulationChange };
}

export interface TimelineItem {
  id: string;
  date: string;
  area: string;
  hasTissue: boolean;
  latest: boolean;
  /** The only check so far ("4.2 cm² (Baseline)"). */
  baseline: boolean;
}

/** Every check, oldest → newest (FR_HEA_02); checks without tissue are marked. */
export const tissueTimeline = (site: WoundSiteSummary): TimelineItem[] =>
  [...site.checks].reverse().map((c, i, all) => ({
    id: c.id,
    date: c.createdAt ? formatDate(c.createdAt) : '—',
    area: areaText(c as Check),
    hasTissue: (c as Check).tissue !== null,
    latest: i === all.length - 1,
    baseline: all.length === 1,
  }));

export const checksCount = countText;

/** "6 serial checks" (Stitch tissue footer and timeline). */
export const serialChecks = (n: number) => `${n} serial ${n === 1 ? 'check' : 'checks'}`;

// ---------------------------------------------------------------------------
// Notes tab (FR_REC_01–05)

export interface CheckSummaryView {
  checkId: string;
  /** "14 Oct 2026" */
  date: string | null;
  /** "14 Oct 2026, 10:12 AM" */
  dateTime: string | null;
  area: string;
  site: string;
  /** "65% granulation"; null without a tissue result. */
  tissueLabel: string | null;
}

export function checkSummary(site: WoundSiteSummary, checkId: string): CheckSummaryView {
  const check = (site.checks.find((c) => c.id === checkId) ?? site.checks[0]) as Check;
  return {
    checkId: check.id,
    date: check.createdAt ? formatDate(check.createdAt) : null,
    dateTime: check.createdAt ? formatDateTime(check.createdAt) : null,
    area: areaText(check),
    site: woundSiteLabel(site.site),
    tissueLabel: check.tissue ? `${percentsOf(check.tissue)[0]}% granulation` : null,
  };
}

export interface NoteView {
  checkId: string;
  body: string;
  notedAt: string;
  author: string | null;
  checkDate: string | null;
  area: string;
  /** "Dr. Ben" when edited by a doctor, else null. */
  editedBy: string | null;
  /** "8 Oct 2026" (list) — the edit date when edited. */
  editedAt: string | null;
  /** "15 Oct 2026, 9:40 AM": last save (edit, or creation). */
  lastSaved: string;
}

const noteView = (
  note: DoctorNote,
  check: Check | undefined,
  doctors: readonly Doctor[],
): NoteView => {
  const nameOf = (id: string) => formatDoctorName(doctors.find((d) => d.id === id)?.displayName);
  return {
    checkId: note.checkId,
    body: note.body,
    notedAt: formatDateTime(note.createdAt),
    author: nameOf(note.doctorId),
    checkDate: check?.createdAt ? formatDate(check.createdAt) : null,
    area: check ? areaText(check) : '—',
    editedBy: note.updatedBy ? nameOf(note.updatedBy) : null,
    editedAt: note.updatedBy ? formatDate(note.updatedAt) : null,
    lastSaved: formatDateTime(note.updatedAt),
  };
};

/** The note on this check (one per check), or null. */
export function noteFor(
  site: WoundSiteSummary,
  notes: readonly DoctorNote[],
  doctors: readonly Doctor[],
  checkId: string,
): NoteView | null {
  const note = notes.find((n) => n.checkId === checkId);
  const check = site.checks.find((c) => c.id === checkId) as Check | undefined;
  return note ? noteView(note, check, doctors) : null;
}

/** Notes on this site's other checks, newest check first. */
export function previousNotes(
  site: WoundSiteSummary,
  notes: readonly DoctorNote[],
  doctors: readonly Doctor[],
  exceptCheckId: string,
): NoteView[] {
  return site.checks
    .filter((c) => c.id !== exceptCheckId)
    .map((c) => ({ check: c as Check, note: notes.find((n) => n.checkId === c.id) }))
    .filter((x): x is { check: Check; note: DoctorNote } => x.note !== undefined)
    .map(({ check, note }) => noteView(note, check, doctors));
}

export const notesCount = (n: number) => `${n} ${n === 1 ? 'note' : 'notes'}`;

/** The T.I.M.E. section's view of an assessment (plan §3 decision 45). */
export function assessmentView(a: TimeAssessment): TimeAssessmentView {
  return {
    tissue: a.tissue,
    infection: a.infection,
    moisture: a.moisture,
    edge: a.edge,
    assessedLine: detailCopy.notes.assessed(formatDate(a.assessedAt)),
    confirmation: detailCopy.notes.confirmed(a.correctedCount),
    corrected: {
      tissue: a.corrected.has('tissue'),
      infection: a.corrected.has('infection'),
      moisture: a.corrected.has('moisture'),
      edge: a.corrected.has('edge'),
    },
  };
}
