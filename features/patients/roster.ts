/**
 * The Patients roster as plain rows (pure, unit-tested). Each patient's
 * area, trend and last upload come from their most recent wound site, via
 * lib/measurement (the same rules as the app; architecture §2.4); the note
 * column says whether that latest check has a doctor's note. Sorted by the
 * latest upload, newest first; patients without checks last, by name.
 */
import type { Check, DoctorNote, Patient } from '@/data/types';
import { formatArea, formatDate, initialsOf } from '@/lib/format';
import {
  groupWoundSites,
  hasMeasuredArea,
  isApproximate,
  type MeasuredAreaTrend,
  woundSiteLabel,
} from '@/lib/measurement';

export const ROSTER_PAGE_SIZE = 8;

/** Keeps a number and its unit on one line ("16.8 cm²"); "approx." may still wrap. */
const keepUnit = (area: string) => area.replace(/(\d) (cm²|px²)$/, '$1\u00A0$2');

export interface RosterRow {
  id: string;
  name: string | null;
  initials: string | null;
  /** "Left leg, Unnamed wound"; null without checks. */
  sites: string | null;
  /** Formatted latest area ("16.8 cm²", "approx. 11,440 px²", number and unit joined by U+00A0) or "—". */
  area: string;
  lastUpload: Date | null;
  lastUploadText: string | null;
  trend: MeasuredAreaTrend;
  noteAdded: boolean;
}

export function buildRoster(
  patients: readonly Patient[],
  checks: readonly Check[],
  notes: readonly DoctorNote[],
): RosterRow[] {
  const noted = new Set(notes.map((n) => n.checkId));
  const byPatient = new Map<string, Check[]>();
  for (const c of checks) {
    const list = byPatient.get(c.patientId);
    if (list) list.push(c);
    else byPatient.set(c.patientId, [c]);
  }
  const rows = patients.map((p): RosterRow => {
    const sites = groupWoundSites(byPatient.get(p.id) ?? []);
    const latestSite = sites[0];
    const latest = latestSite?.checks[0] as Check | undefined;
    const area = keepUnit(
      latestSite && latest && hasMeasuredArea(latest)
        ? formatArea(latestSite.latestArea.value, {
            calibrated: latestSite.latestArea.calibrated,
            approximate: isApproximate(latestSite.latestArea),
          })
        : formatArea(null, { calibrated: true }),
    );
    const lastUpload = latest?.createdAt ?? null;
    return {
      id: p.id,
      name: p.name,
      initials: initialsOf(p.name),
      sites: sites.length > 0 ? sites.map((s) => woundSiteLabel(s.site)).join(', ') : null,
      area,
      lastUpload,
      lastUploadText: lastUpload ? formatDate(lastUpload) : null,
      trend: latestSite?.trend ?? 'notEnoughData',
      noteAdded: latest ? noted.has(latest.id) : false,
    };
  });
  return rows.sort((a, b) => {
    if (a.lastUpload && b.lastUpload) return b.lastUpload.getTime() - a.lastUpload.getTime();
    if (a.lastUpload) return -1;
    if (b.lastUpload) return 1;
    return (a.name ?? '').localeCompare(b.name ?? '');
  });
}

/** Name search (FR_PAT_02): case-insensitive, any part of the name; no MRN or other fields. */
export function searchRoster(rows: readonly RosterRow[], query: string): RosterRow[] {
  const q = query.trim().toLocaleLowerCase();
  if (q === '') return [...rows];
  return rows.filter((r) => r.name?.toLocaleLowerCase().includes(q));
}

/** One page of rows (1-based), clamped to the last page. */
export function pageOf<T>(
  rows: readonly T[],
  page: number,
  size = ROSTER_PAGE_SIZE,
): { rows: T[]; page: number } {
  const last = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), last);
  return { rows: rows.slice((p - 1) * size, p * size), page: p };
}
