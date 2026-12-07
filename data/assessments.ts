/**
 * T.I.M.E. assessments (`time_assessments`, one per check; plan §3 decision
 * 45): the patient-confirmed tissue shares, infection, moisture and edge the
 * recommendation was based on. Read only. The patient's free-text `notes` and
 * the CV bookkeeping columns are not read in v1.
 *
 * `field_provenance` says, per field, where the confirmed value came from:
 * model_confirmed (the AI's value, accepted), manual_correction (the patient
 * changed it) or manual_entry (the patient typed it). Every row is
 * patient-confirmed by definition; corrected = manual_correction or
 * manual_entry.
 */
import { z } from 'zod';

import type { TissueShares } from '@/data/types';

export const ASSESSMENT_FIELDS = [
  'necrotic_pct',
  'slough_pct',
  'granulation_pct',
  'infection',
  'moisture',
  'edge',
  'notes',
] as const;
export type AssessmentField = (typeof ASSESSMENT_FIELDS)[number];

/** The fields the website shows, and may mark "(corrected)". */
export type ShownField = 'tissue' | 'infection' | 'moisture' | 'edge';

export interface TimeAssessment {
  id: string;
  checkId: string;
  tissue: TissueShares;
  infection: string;
  moisture: string;
  edge: string;
  assessedAt: Date;
  /** Shown fields the patient corrected or entered (tissue: any of the three shares). */
  corrected: ReadonlySet<ShownField>;
  /** How many shown values were corrected (each tissue share counts once). */
  correctedCount: number;
}

/** The columns the website selects. */
export const ASSESSMENT_COLUMNS =
  'id, wound_id, granulation_pct, slough_pct, necrotic_pct, infection, moisture, edge, field_provenance, created_at';

const source = z.object({ source: z.string() }).passthrough();

export const assessmentRowSchema = z.object({
  id: z.string(),
  wound_id: z.string(),
  granulation_pct: z.number(),
  slough_pct: z.number(),
  necrotic_pct: z.number(),
  infection: z.string(),
  moisture: z.string(),
  edge: z.string(),
  field_provenance: z.record(z.string(), source.nullish()).nullish(),
  created_at: z.string(),
});
export type AssessmentRow = z.input<typeof assessmentRowSchema>;

const CORRECTED_SOURCES = new Set(['manual_correction', 'manual_entry']);

export function parseAssessmentRow(row: unknown): TimeAssessment | null {
  if (row === null || row === undefined) return null;
  const r = assessmentRowSchema.parse(row);
  const isCorrected = (field: AssessmentField) =>
    CORRECTED_SOURCES.has(r.field_provenance?.[field]?.source ?? '');
  const tissueFields = ['granulation_pct', 'slough_pct', 'necrotic_pct'] as const;
  const correctedShares = tissueFields.filter(isCorrected).length;
  const corrected = new Set<ShownField>();
  if (correctedShares > 0) corrected.add('tissue');
  for (const f of ['infection', 'moisture', 'edge'] as const) if (isCorrected(f)) corrected.add(f);
  return {
    id: r.id,
    checkId: r.wound_id,
    tissue: { granulation: r.granulation_pct, slough: r.slough_pct, necrotic: r.necrotic_pct },
    infection: r.infection,
    moisture: r.moisture,
    edge: r.edge,
    assessedAt: new Date(r.created_at),
    corrected,
    correctedCount: correctedShares + corrected.size - (correctedShares > 0 ? 1 : 0),
  };
}

export interface AssessmentsRepository {
  /** The check's T.I.M.E. assessment, or null when the patient hasn't confirmed one. */
  forCheck(checkId: string): Promise<TimeAssessment | null>;
}
