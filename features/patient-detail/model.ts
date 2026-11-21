/**
 * The patient-detail Checks tab as plain values (pure, unit-tested). Wound
 * sites, check rows and the selected check's measurements all come from
 * lib/measurement (the app's rules), formatted with lib/format.
 */
import type { Check, Doctor, DoctorNote, TissueShares } from '@/data/types';
import {
  formatArea,
  formatDate,
  formatDayMonth,
  formatDoctorName,
  formatTime,
  roundPercentsTo100,
} from '@/lib/format';
import {
  checkRowsOf,
  groupWoundSites,
  hasMeasuredArea,
  isApproximate,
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
